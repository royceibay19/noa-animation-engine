// V5.2 tests: Unicode, Filipino contractions, numbers / peso amounts, code switching, English<->Tagalog parity,
// Tagalog caption grouping, Tagalog alignment + shared-storyboard timing, localisation, English regression against
// V5.1/M3/M6, missing models, voice-language guard (never mixing voices), input / approval gates, preservation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {nfc, expandToken, numberToTagalog, readPesos, pesoAmounts, numbersIn, sentencesOf, wordsOf, isLinker} from '../lang/tl.ts';
import {parity} from '../lang/parity.ts';
import {groupCaptions52, MAX_CHARS} from '../lang/captions52.ts';
import {groupCaptions} from '../../m3/rig/captions.ts';
import {alignTagalog, sharedTiming, tlWords, similar} from '../lang/timing-tl.ts';
import {STRINGS, commentLines, tagalogCommentKind, localiseOverlay} from '../lang/strings.ts';
import {bandsAtVideo52} from '../qc/bands52.ts';
import {bandsAtVideo} from '../../m6/rig/hook6.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {selectCameras} from '../../v51/rig/select51.ts';
import {planQC as planQC51} from '../../v51/qc/plan51.ts';
import {planQC as planQC52} from '../qc/plan52.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), V52 = path.resolve(HERE, '..'), ROOT = path.resolve(V52, '..'), V4 = path.resolve(ROOT, '..', 'noa-engine');
const EN = fs.readFileSync(path.join(V52, 'input', 'unfinished-bridge.en.txt'), 'utf8'), TL = fs.readFileSync(path.join(V52, 'input', 'unfinished-bridge.tl.txt'), 'utf8');
const STORY = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', 'm7-unpaid-fee-20261126-200033', 'story.json'), 'utf8'));
const PY = path.join(V4, '.venv-sync', 'Scripts', 'python.exe');
const hookOf = (s: any) => selectHook7({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame}, []);
const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const timed = (text: string, step = .32) => {let t = 0; return wordsOf(text).map(w => {const x = {text: w, start: t, end: t + .3}; t += step; return x;});};

// ------------------------------------------------------------------ text: Unicode, contractions, numbers, pesos
test('Unicode: NFC, curly apostrophes and quotes, ñ kept as one letter', () => {
  const decomposed = 'Santo Niño';
  assert.equal(nfc(decomposed), 'Santo Niño'); assert.equal(nfc(decomposed).length, 10);
  assert.equal(nfc('ako’y “oo”'), 'ako\'y "oo"');
  assert.deepEqual(wordsOf('Si Niño ay — nandito.'), ['Si', 'Niño', 'ay', 'nandito.']);
  const g = groupCaptions52(timed('Pumunta si Niño sa kusina.'), 'tl');
  assert.ok(g.some(x => x.text.includes('Niño')));
});
test('Filipino contractions expand for matching (captions keep the script text)', () => {
  assert.deepEqual(expandToken("'Di"), ['hindi']); assert.deepEqual(expandToken('ako’y'), ['ako', 'ay']);
  assert.deepEqual(expandToken("libo't"), ['libo', 'at']); assert.deepEqual(expandToken("sa'yo"), ['sa', 'iyo']);
  assert.deepEqual(expandToken("'yung"), ['iyong']); assert.deepEqual(expandToken("'wag"), ['huwag']); assert.deepEqual(expandToken('Bakit?'), ['bakit']);
  const g = groupCaptions52(timed("'Di ko alam kung bakit 'yan ang sinabi niya."), 'tl');
  assert.equal(g.map(x => x.text).join(' '), "'Di ko alam kung bakit 'yan ang sinabi niya.");
});
test('Tagalog numerals and peso amounts (reading form for a future engine; captions keep digits)', () => {
  assert.equal(numberToTagalog(0), 'sero'); assert.equal(numberToTagalog(21), "dalawampu't isa"); assert.equal(numberToTagalog(15), 'labinlima');
  assert.equal(numberToTagalog(1500), "isang libo't limandaan"); assert.equal(numberToTagalog(2026), "dalawang libo't dalawampu't anim");
  assert.equal(numberToTagalog(1_000_000), 'isang milyong'.replace(/g$/, '') + ''); assert.throws(() => numberToTagalog(-1));
  assert.equal(readPesos('Nagbayad siya ng ₱1,500.'), "Nagbayad siya ng isang libo't limandaang piso.");
  assert.deepEqual(pesoAmounts('₱1,500 o P2,000 o PHP 300 o 500 piso'), [300, 500, 1500, 2000]);
  assert.deepEqual(numbersIn('tatlong taon at ₱1,500', 'tl'), [3, 1500]); assert.deepEqual(numbersIn('three years and ₱1,500', 'en'), [3, 1500]);
  assert.deepEqual(numbersIn('isang sulat', 'tl'), [], '"isang" is the article, not a number');
});
test('code switching (Taglish): English words inside Tagalog sentences caption and align normally', () => {
  const g = groupCaptions52(timed('Noong isang linggo, dinala ni Alex ang isang sulat sa permits office, at tinatakan ito ng clerk.'), 'tl');
  for (const x of g) {assert.ok(x.text.length <= MAX_CHARS + 6, x.text); assert.ok(!/\b(sa|ng|ang|ni|si|isang|na)$/i.test(x.text), `caption ends on a binding word: "${x.text}"`);}
  assert.ok(g.some(x => /permits office/.test(x.text)));
  assert.ok(similar('office', 'office') === 1 && similar('kaniyang', 'kanyang') > .75 && similar('ulan', 'olan') === 1);
});
test('Tagalog captions: never end on a linker (mag-isang, maraming) or particle; every caption fits', () => {
  assert.ok(isLinker('mag-isang') && isLinker('maraming') && !isLinker('lang') && !isLinker('kusina'));
  const g = groupCaptions52(timed(TL), 'tl');
  for (const x of g) {
    const last = x.text.split(' ').at(-1)!;
    assert.ok(/[.,?!]$/.test(last) || !isLinker(last), `ends on linker: ${x.text}`);
    assert.ok(x.text.length <= MAX_CHARS + 6, x.text);
  }
  assert.deepEqual(g.map(x => x.text).join(' '), wordsOf(TL).join(' '), 'no word lost or reordered');
});

// ------------------------------------------------------------------ parity (shared storyboard needs parallel scripts)
test('parity: the approved test pair matches; mechanical mistranslations are caught', () => {
  assert.deepEqual(parity(EN, TL).issues.filter(i => i.level === 'error'), []);
  const S = sentencesOf(TL), set = (i: number, s: string) => S.map((x, k) => k === i ? s : x).join(' ');
  const errs = (tl: string) => parity(EN, tl).issues.filter(i => i.level === 'error').map(i => i.check);
  assert.deepEqual(errs(set(3, 'Ganoon din ang sinabi nito apat na taon na ang nakalipas.')), ['numbers']);
  assert.ok(errs(set(0, 'Bakit dumaraan pa rin si Alex sa tulay na natapos na?')).includes('negation'));
  assert.ok(errs(set(1, 'Tuwing umaga, naglalakad siya sa tabi ng ilog papunta sa trabaho.')).includes('names'));
  assert.ok(errs(set(9, 'Patuloy kang magtatanong.')).includes('question'));
  assert.deepEqual(errs(S.slice(0, 9).join(' ')), ['sentence count']);
  assert.deepEqual(parity('He paid ₱1,500 for the form.', 'Nagbayad siya ng ₱2,000 para sa form.').issues.filter(i => i.level === 'error').map(i => i.check), ['peso amounts', 'numbers']);
});

// ------------------------------------------------------------------ Tagalog timing
test('Tagalog alignment: contractions, spelling variants, dropped and unscripted words; shared timing follows the Tagalog narration', () => {
  const script = "'Di siya umuwi. Hinintay niya ang kanyang ina sa kusina hanggang gabi.";
  const said = ['Hindi', 'siya', 'umuwi.', 'Hinintay', 'niya', 'ang', 'kaniyang', 'ina', 'sa', 'kusina', 'eh', 'ano', 'ba', 'yun', 'hanggang', 'gabi.'];
  let t = .2; const speech = {ready: true, duration: 7, words: said.map(w => {const x = {text: w, start: t, end: t + .28}; t += .36; return x;})};
  const a = alignTagalog(script, speech);
  assert.ok(a.alignment.matchRate >= .85, String(a.alignment.matchRate));
  assert.equal(a.alignment.insertions.length, 1, 'unscripted "eh ano ba yun" reported');
  const flat = a.wordTimes.flat();
  for (let i = 1; i < flat.length; i++) assert.ok(flat[i].start >= flat[i - 1].start - 1e-9);
  const en = [{id: 's0', words: ['He', 'did', 'not', 'go', 'home.']}, {id: 's1', words: ['She', 'waited', 'for', 'her', 'mother', 'in', 'the', 'kitchen', 'until', 'night.']}];
  const tm = sharedTiming(en, a);
  assert.ok(Math.abs(tm.wordTimes[1][0].start - a.wordTimes[1][0].start) < 1e-9, 'English anchor = Tagalog sentence start');
  assert.ok(tm.wordTimes[1].at(-1)!.end <= a.wordTimes[1].at(-1)!.end + 1e-9);
  assert.throws(() => sharedTiming(en.slice(0, 1), a), /sentence count/);
  assert.equal(tlWords(a)[0].text, "'Di", 'captions keep the script spelling');
  const junk = alignTagalog(script, {ready: true, duration: 5, words: ['the', 'quick', 'brown', 'fox'].map((w, i) => ({text: w, start: i, end: i + .5}))});
  assert.ok(junk.alignment.matchRate < .3, 'a wrong-language transcript cannot pass the 0.85 threshold');
});

// ------------------------------------------------------------------ localisation
test('localised strings: English identical to the V5.1 sources; Tagalog CTA kind from the closing question', () => {
  const src = ['m5/rig/hook.ts', 'm6/render/Brand.tsx', 'm6/rig/hook6.ts', 'v51/render/Player51.tsx', 'v51/render/Scene51.tsx'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  for (const k of ['yesno1', 'yesno2', 'why1', 'what1', 'open2', 'fictionalCharacter', 'sourceNote', 'brandLine', 'subscribe', 'subscribed'] as const) assert.ok(src.includes(STRINGS.en[k]), `${k} "${STRINGS.en[k]}"`);
  assert.deepEqual(tagalogCommentKind('Bakit hindi natapos ang tulay?'), {kind: 'open', why: true});
  assert.deepEqual(tagalogCommentKind('Patuloy ka bang magtatanong, o titigil ka na?'), {kind: 'yesno', why: false});
  assert.equal(tagalogCommentKind('Ano ang gagawin mo?').kind, 'open');
  assert.deepEqual(commentLines('tl', 'yesno', ''), {line1: 'OO O HINDI?', line2: 'I-COMMENT SA IBABA'});
  assert.deepEqual(commentLines('en', 'open', 'WHY DO YOU THINK?'), {line1: 'WHY DO YOU THINK?', line2: 'TELL US IN THE COMMENTS'});
  assert.equal(localiseOverlay('ALEX (fictional)', 'tl'), 'ALEX (kathang-isip)'); assert.equal(localiseOverlay('ALEX (fictional)', 'en'), 'ALEX (fictional)');
});

// ------------------------------------------------------------------ English regression (V5.2 English == V5.1)
test('English regression: captions == M3, text bands == M6 on every frame, camera + framing QC == V5.1', () => {
  assert.deepEqual(groupCaptions52(STORY.words, 'en'), groupCaptions(STORY.words));
  const hook = hookOf(STORY);
  for (let f = 0; f < hook.total; f++) assert.deepEqual(bandsAtVideo52(hook, STORY.words, f, 'en'), bandsAtVideo(hook, STORY.words, f), `f${f}`);
  const st = {...STORY, camera51: Object.fromEntries(selectCameras(STORY).map(x => [x.shot, x.move]))};
  const a = planQC51(st, hook), b = planQC52(st, hook);
  assert.deepEqual(b.corrections, a.corrections); assert.deepEqual(b.camera51, a.camera51);
  assert.deepEqual(b.findings, a.findings);
});
test('V5.2 renderer forks only localise text: imports point at the V5.1 camera / scene state, music fix kept', () => {
  const scene = fs.readFileSync(path.join(V52, 'render', 'Scene52.tsx'), 'utf8'), player = fs.readFileSync(path.join(V52, 'render', 'Player52.tsx'), 'utf8');
  assert.match(scene, /from '\.\.\/\.\.\/v51\/rig\/sceneState51\.ts'/); assert.match(scene, /const st = frameState\(story, frame, c\)/);
  assert.match(player, /musicSegments\(/); assert.match(player, /KaraokeCaptions words=\{story\.words\}[^>]*lang=\{story\.lang/);
  assert.match(fs.readFileSync(path.join(V52, 'qc', 'plan52.ts'), 'utf8'), /bandsAtVideo52\(hook, story\.words, sf \+ hook\.offset, story\.lang/);
});

// ------------------------------------------------------------------ models, voice guard, gates (nothing written)
test('missing model: the multilingual transcriber fails clearly (exit 3) instead of downloading', () => {
  const r = spawnSync(PY, [path.join(V52, 'voice', 'v52_transcribe.py'), path.join(ROOT, 'out', 'm7-unpaid-fee-20261126-200033', 'narration.wav'), path.join(os.tmpdir(), 'x.json'), 'tl', '--detect-only'],
    {encoding: 'utf8', env: {...process.env, HF_HUB_OFFLINE: '1', NOA_V52_WHISPER: 'large-v3', PYTHONWARNINGS: 'ignore'}});
  assert.equal(r.status, 3); assert.match(r.stderr, /MISSING MODEL/);
});
test('never mixing voices: the approved English recording passes as English and is rejected as Tagalog', () => {
  const wav = path.join(ROOT, 'out', 'm7-unpaid-fee-20261126-200033', 'narration.wav');
  const run = (l: string) => spawnSync(PY, [path.join(V52, 'voice', 'v52_transcribe.py'), wav, path.join(os.tmpdir(), 'x.json'), l, '--detect-only'], {encoding: 'utf8', env: {...process.env, HF_HUB_OFFLINE: '1', PYTHONWARNINGS: 'ignore'}});
  const en = run('en'), tl = run('tl');
  assert.equal(en.status, 0, en.stderr); assert.equal(JSON.parse(en.stdout.trim().split(/\r?\n/).at(-1)!).detected, 'en');
  assert.equal(tl.status, 4); assert.equal(JSON.parse(tl.stdout.trim().split(/\r?\n/).at(-1)!).ok, false);
});
test('gates: approval, parallel scripts, Tagalog strings, voice availability and language mixing stop before any output folder', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v52g-')), en = path.join(tmp, 'x.en.txt'), tl = path.join(tmp, 'x.tl.txt');
  fs.writeFileSync(en, EN); fs.writeFileSync(tl, TL);
  const ap = (o: any) => {const f = path.join(tmp, `ap-${Math.random().toString(36).slice(2)}.json`); fs.writeFileSync(f, JSON.stringify(o)); return f;};
  const good = {scripts: {en: {sha256: sha(en)}, tl: {sha256: sha(tl)}}, tlStrings: {status: 'approved'}};
  const bad = path.join(tmp, 'bad.tl.txt'); fs.writeFileSync(bad, sentencesOf(TL).slice(0, 9).join(' '));
  const P = (a: string[]) => spawnSync(process.execPath, [path.join(V52, 'produce52.mjs'), ...a], {encoding: 'utf8'});
  const before = fs.readdirSync(path.join(ROOT, 'out')).length;
  const cases: [string[], RegExp][] = [
    [[en, '--lang=en'], /approved/],
    [[en, '--lang=en', `--approved=${ap({scripts: {en: {sha256: 'x'}}})}`], /not the approved one/],
    [[tl, '--lang=tl', `--approved=${ap(good)}`], /plan-script/],
    [[bad, '--lang=tl', `--plan-script=${en}`, `--approved=${ap({...good, scripts: {...good.scripts, tl: {sha256: sha(bad)}}})}`], /sentence count/],
    [[tl, '--lang=tl', `--plan-script=${en}`, `--approved=${ap({...good, tlStrings: {status: 'needs-approval'}})}`], /on-screen texts/],
    [[tl, '--lang=tl', `--plan-script=${en}`, `--approved=${ap(good)}`], /no approved Tagalog voice engine/],
    [[tl, '--lang=tl', `--plan-script=${en}`, `--approved=${ap(good)}`, `--voice-from=${path.join(ROOT, 'out', 'v51-unfinished-bridge-20261127-024152')}`], /voices are never mixed/],
    [[en, '--lang=fr', `--approved=${ap(good)}`], /--lang must be en or tl/],
  ];
  for (const [a, re] of cases) {const r = P(a); assert.equal(r.status, 2, `${a.join(' ')}: ${r.stdout}${r.stderr}`); assert.match(r.stdout + r.stderr, re);}
  const M = (a: string[]) => spawnSync(process.execPath, [path.join(V52, 'make52.mjs'), ...a], {encoding: 'utf8'});
  let r = M(['--topic=Test', '--lang=en', `--script-en=${en}`]); assert.equal(r.status, 2); assert.match(r.stderr, /approve/);
  r = M(['--lang=en', `--script-en=${en}`, '--approve']); assert.equal(r.status, 2); assert.match(r.stderr, /topic/);
  r = M(['--topic=Test', '--lang=xx']); assert.equal(r.status, 2);
  r = M(['--topic=Test', '--lang=tl', `--script-tl=${tl}`, '--approve']); assert.equal(r.status, 2); assert.match(r.stderr, /English version too/);
  assert.equal(fs.readdirSync(path.join(ROOT, 'out')).length, before, 'no output folder for rejected input');
});
test('topic-only input: a Claude drafting request is written (no local planner pretends to write stories)', () => {
  const r = spawnSync(process.execPath, [path.join(V52, 'make52.mjs'), '--topic=Test drafting topic xyz', '--lang=both', '--draft'], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const f = path.join(V52, 'drafts', 'test-drafting-topic-xyz', 'draft-request.md'), txt = fs.readFileSync(f, 'utf8');
  assert.match(txt, /Test drafting topic xyz/); assert.match(txt, /EXACTLY one Tagalog sentence per English sentence/); assert.match(txt, /permits office/);
  fs.rmSync(path.dirname(f), {recursive: true});
});
test('preservation: V4 voice files, M0-M7, V5.1 and every earlier output unchanged since the V5.2 baseline', () => {
  const r = spawnSync(process.execPath, [path.join(V52, 'tools', 'hashcheck.mjs')], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
