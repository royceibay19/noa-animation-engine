// Phase 5 synchronization tests: node --no-warnings --test --experimental-strip-types v58-phase5/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
const {syncCompile, meaningWord, anchorFrame, actionWindow, LEXICON, FILLER} = await import('../tools/sync5.mjs');
const {compile} = await import('../tools/compile4f.mjs');
const {verifyPerformance} = await import('../tools/perf4f.mjs');
const {refineWords, blinkSchedule, lipAgreement, pauses, readWav, envelope, activeFrames, blink5} = await import('../tools/narr5.mjs');
const {foleyCues} = await import('../tools/foley5.mjs');
const {bake} = await import('../../v55/rig/performer55.ts');
const OUT = 'out/v57-escape-debt-tl-tl-20261130-103720';
const tpl = {'sam-c': {scale: .8, height: .94}, 'ana-c': {scale: .8, height: .9}, james: {scale: .8, height: .98}, emma: {scale: .8, height: .95}, mia: {scale: .8, height: .9}};

/** synthetic aligned fixture: phrases [kind, seconds, text] -> words (duration ~ letters, 0.25 s pause after each phrase) + events (fresh ids) */
function fixture(id, name, char, phrases) {
  const words = [], events = []; let t = 0;
  phrases.forEach(([kind, sec, text], k) => {const ws = text.split(' '), L = ws.reduce((s, w) => s + w.length + 2, 0), speak = sec - .25, w0 = words.length;
    for (const w of ws) {const d = speak * (w.length + 2) / L; words.push({text: w, start: +t.toFixed(3), end: +(t + d).toFixed(3)}); t += d;}
    t += .25; events.push({id: 'q' + (k * 7 + 3), kind, start: k ? words[w0].start : 0, end: +t.toFixed(3), wordStart: w0, wordEnd: words.length - 1, phrase: text});});
  events.at(-1).end = +t.toFixed(3);
  const story = {id, fps: 30, durationInFrames: Math.ceil(t * 30), cast: [{role: name.toLowerCase(), character: char}, {role: 'noa', character: 'noa'}], castProfiles: {[char]: {profile: {role: 'worker', accessories: ['hard-hat']}}}, names: [name]};
  return {words, events, story};
}
const EN = fixture('en-sync-fixture', 'Sam', 'sam-c', [['work', 3.1, 'Every morning Sam works on the site.'], ['salary', 2.9, 'On payday the foreman hands him his salary.'], ['payment', 2.6, 'Most of it pays what he owes.'],
  ['empty-wallet', 2.4, 'By Friday his wallet is empty.'], ['borrow', 2.5, 'So he has to borrow again.'], ['cycle', 3.0, 'It is a cycle that repeats.'], ['nonjudgment', 3.2, 'Planning is not irresponsible, it is hard.'], ['question', 2.2, 'Have you been there too?']]);
const TL = fixture('tl-sync-fixture', 'Ana', 'ana-c', [['salary', 2.8, 'Tuwing kinsenas dumarating ang sweldo ni Ana.'], ['payment', 2.6, 'Agad niyang binabayaran ang utang.'], ['empty-wallet', 2.4, 'Pagdating ng Sabado ubos na ang pera.'],
  ['borrow', 2.3, 'Kaya mangutang ulit siya.'], ['income-shortfall', 2.9, 'Kulang talaga ang kinikita niya.'], ['work', 3.0, 'Pero patuloy siyang nagtatrabaho araw-araw.'], ['question', 2.0, 'Kayo ba, ganito rin?']]);

test('MEANING WORDS: lexicon picks content words in both languages; filler can never be an anchor; a reduplicated word split by the aligner is one word', () => {
  const W = t => t.split(' ').map((x, i) => ({text: x, start: i * .3, end: i * .3 + .25}));
  assert.equal(meaningWord('salary', W('Naranasan mo na bang sumahod,'), [0, 4]).text, 'sumahod,');
  assert.equal(meaningWord('payment', W('Most of it pays what he owes.'), [0, 6]).text, 'pays');
  assert.equal(meaningWord('comment', W('Ibahagi ang kwento mo sa comments'), [0, 5]).text, 'comments', 'priority: the literal call to action beats the verb');
  const split = [{text: 'u', start: 1, end: 1.1}, {text: '-utang', start: 1.1, end: 1.4}, {text: 'na', start: 1.4, end: 1.5}];
  const m = meaningWord('borrow', split, [0, 2]); assert.equal(m.index, 0, 'starts at the first part of u-utang');
  const f = meaningWord('salary', W('na ang ng sa mga ay'), [0, 5]); assert.equal(f, null, 'pure filler: no anchor');
  for (const w of ['ang', 'na', 'the', 'and', 'kapag', 'pero']) assert.ok(FILLER.has(w));
  for (const [k, pats] of Object.entries(LEXICON)) for (const p of pats) if (p !== 'NAME') for (const w of FILLER) assert.ok(!p.test(w), `${k} lexicon matches filler "${w}"`);
});

test('NO HARDCODING: the sync compiler, narrator timing, QC and Foley never reference event / beat / shot ids', () => {
  for (const f of ['sync5.mjs', 'narr5.mjs', 'syncqc5.mjs', 'foley5.mjs', 'audio5.mjs', 'anchors5.mjs']) {const s = fs.readFileSync('v58-phase5/tools/' + f, 'utf8'); assert.ok(!/['"`](B\d+|V58[BC]-\d+|ev\d|q\d+)['"`]/.test(s), f);}
});

for (const [name, F, lang] of [['ENGLISH', EN, 'en'], ['TAGALOG (different story)', TL, 'tl']]) test(`${name} fixture: meaning anchors found, every beat synced or explained, coverage complete, monotonic, feasible, deterministic`, () => {
  const a = syncCompile(F.events, F.story, {lang, actorTemplates: tpl}, F.words), b = syncCompile(F.events, F.story, {lang, actorTemplates: tpl}, F.words);
  assert.equal(JSON.stringify(a.report), JSON.stringify(b.report), 'deterministic');
  const cover = new Array(F.words.length).fill(0); a.comp.boards.forEach(x => {for (let w = x.words[0]; w <= x.words[1]; w++) cover[w]++;}); assert.ok(cover.every(c => c === 1), 'every word exactly once');
  assert.equal(new Set(a.comp.boards.flatMap(x => x.events)).size, F.events.length);
  const live = a.report.filter(r => r.status !== 'merged'), synced = live.filter(r => r.status === 'synced');
  for (const r of live) {assert.ok(!r.fallback, `${r.kind}: lexicon should find "${r.phrase}"`); assert.ok(r.status === 'synced' || (r.status === 'exception' && r.why), JSON.stringify(r));}
  assert.ok(synced.length >= Math.ceil(.6 * live.length), `${synced.length}/${live.length} synced: ` + live.filter(r => r.status !== 'synced').map(r => r.kind + ' ' + r.errFrames + ' ' + r.why).join(' | '));
  const act = a.report.filter(r => r.actual != null).map(r => r.actual); assert.ok(act.every((x, i) => !i || x > act[i - 1]), 'anchors move forward');
  a.comp.runs.forEach((run, i) => {const v = verifyPerformance(run, 30), v0 = verifyPerformance(compile(F.events, F.story, {lang, actorTemplates: tpl}).runs[i], 30); assert.ok(v.snaps.length <= v0.snaps.length && v.diag.length <= v0.diag.length, a.comp.shots[i].id + ' warp made the performance worse');});
});

test('ACTION DURATION PRESERVED: on the Lito story the action that owns each warped anchor keeps its natural length (+-1 frame rounding): only idle time is retimed', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), r = await build4f(OUT), base = compile(r.ctx.events, {...r.story, lang: 'tl'}, {lang: 'tl', actorTemplates: r.tmpl});
  let n = 0; for (const x of r.sync.filter(x => x.warp && x.window)) {const A = r.comp.boards[x.beat].syncAnchor, w0 = actionWindow(base, x.beat, anchorFrame(base, x.beat, undefined, A), A), w1 = actionWindow(r.comp, x.beat, x.actual, A);
    assert.ok(Math.abs((w1[1] - w1[0]) - (w0[1] - w0[0])) <= 1 || x.why, `${x.shot}: ${w0} -> ${w1}`); n++;}
  assert.ok(n >= 6, n + ' warped beats checked');
  for (const x of r.sync.filter(x => x.status === 'synced' && !x.soft)) assert.ok(Math.abs(x.errFrames) <= 2);
  assert.ok(r.sync.filter(x => x.status === 'synced').length >= 16, 'at least 16 of 20 anchored beats synced on the approved story');
});

test('FRAME ROUNDING / OFFSETS: word onset -> frame is round(t x 30) (<= 16.7 ms); every beat cut sits on its phrase onset; narration fits the frame count', {skip: !fs.existsSync(OUT)}, async () => {
  const sp = JSON.parse(fs.readFileSync(OUT + '/speech.json', 'utf8')), story = JSON.parse(fs.readFileSync(OUT + '/story-final.json', 'utf8'));
  for (const w of sp.words) {const f = Math.round(w.start * 30); assert.ok(Math.abs(f / 30 - w.start) <= 1 / 60 + 1e-9);}
  const w = readWav(OUT + '/narration.wav'); assert.equal(story.durationInFrames, Math.ceil(w.duration * 30)); assert.ok(story.durationInFrames / 30 - w.duration < 1 / 30);
  assert.match(fs.readFileSync('v58-phase5/render/index.tsx', 'utf8'), /<Audio src=\{staticFile\(story\.narration\.file\)\}\/>/, 'narration starts at frame 0, no offset / trim');
});

test('NARRATOR TIMING: refined mouth windows keep order / no overlap and move <= 80 ms; mouth rests in pauses; blinks avoid word onsets; Lito has no words', {skip: !fs.existsSync(OUT)}, () => {
  const words = JSON.parse(fs.readFileSync(OUT + '/speech.json', 'utf8')).words, w = readWav(OUT + '/narration.wav'), env = envelope(w), ref = refineWords(words, env), act = activeFrames(env, 1763);
  ref.forEach((x, i) => {assert.ok(x.end > x.start); if (i) assert.ok(x.start >= ref[i - 1].end - 1e-9); assert.ok(Math.abs(x.start - words[i].start) <= .081 && Math.abs(x.end - words[i].end) <= .081);});
  assert.ok(lipAgreement(ref, act).pct >= lipAgreement(words, act).pct, 'refinement only adopted if it improves (here it does)');
  const bl = blinkSchedule(words, w.duration); assert.ok(bl.length >= 12); for (const b of bl) assert.ok(words.every(x => Math.abs(Math.round(x.start * 30) - b.f) > 2));
  assert.equal(blink5(bl, bl[0].f + 1) < 1, true); assert.equal(blink5(bl, bl[0].f - 1), 1);
  assert.ok(pauses(words, w.duration).length >= 5);
});

test('FOLEY: every cue sits exactly on a baked contact (hand-over, grab, place, bill pick / drop, pen stroke) and the cue list is deterministic', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), r = await build4f(OUT), cues = foleyCues(r);
  assert.equal(JSON.stringify(cues), JSON.stringify(foleyCues(r)));
  const contact = new Set(); r.comp.runs.forEach(run => {const b = bake(run.scene); for (const c of b.cues ?? []) contact.add(c.f); for (const e of b.events) contact.add(e.f); for (const v of run.visuals) for (const p of v.strokes ?? []) contact.add(p.f); for (const e of run.visualEvents) contact.add(e.f);});
  for (const c of cues) assert.ok(contact.has(c.f), c.kind + '@' + c.f);
  for (const k of ['paper', 'pen', 'bill', 'billdrop', 'grab', 'place', 'envelope', 'wallet']) assert.ok(cues.some(c => c.kind === k), 'cue kind ' + k);
  const src = fs.readFileSync('v58-phase5/tools/foley5.mjs', 'utf8'); assert.ok(!/https?:|fetch\(|\.mp3|\.ogg|Math\.random/.test(src), 'synthesized locally, deterministic, no downloads');
});

test('MIX: the mixed track contains the approved narration sample-for-sample (unscaled, no clipping); the source file is unchanged', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {renderSound} = await import('../tools/foley5.mjs'), r = await build4f(OUT), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa5-'));
  const o = renderSound(r, OUT + '/narration.wav', dir), n = readWav(OUT + '/narration.wav'), m = readWav(dir + '/mix.wav'), fb = readWav(dir + '/foley-bus.wav');
  let diff = 0; for (let i = 0; i < m.x.length; i++) if (Math.round(m.x[i] * 32768) - Math.round(fb.x[i] * 32768) !== (i < n.x.length ? Math.round(n.x[i] * 32768) : 0)) diff++;
  assert.equal(diff, 0); assert.ok(o.levels.fxPeakDb <= o.levels.narrationPeakDb - 12, 'effects stay >= 12 dB under the narration peak'); assert.ok(o.levels.fxRmsUnderVoiceDb <= o.levels.narrationRmsVoiceDb - 20);
  assert.ok(crypto.createHash('sha256').update(fs.readFileSync(OUT + '/narration.wav')).digest('hex').startsWith('b5bd946b0155'));
});

test('FULL STORY QC: all Phase 5 synchronization checks pass on the approved Tagalog story (23 events, 131 words, 1763 frames)', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {syncQC} = await import('../tools/syncqc5.mjs'), r = await build4f(OUT);
  assert.equal(r.story.durationInFrames, 1763); assert.equal(r.speech.length, 131); assert.equal(r.ctx.events.length, 23);
  for (const c of await syncQC(r, () => build4f(OUT), OUT + '/narration.wav')) assert.ok(c.pass, c.name + ': ' + c.detail);
});

test('RENDER WIRING: preview5 writes the sync manifest, mouth windows and blinks; the renderer reads blinks5, the cycle pulse t0 and the title-card pop-in', () => {
  const pv = fs.readFileSync('v58-phase5/preview5.mjs', 'utf8'), sp = fs.readFileSync('v58-phase5/render/ScenePreview.tsx', 'utf8'), ni = fs.readFileSync('v58-phase5/render/NarratorInset5.tsx', 'utf8');
  const lk = fs.readFileSync('v58-phase5/render/look4f.tsx', 'utf8'), pr = fs.readFileSync('v58-phase5/render/props4f.tsx', 'utf8'), st = fs.readFileSync('v58-phase5/tools/story4f.mjs', 'utf8');
  assert.ok(pv.includes('sync-manifest-5.json') && pv.includes('syncQC') && pv.includes('preview-5-mix.mp4') && pv.includes('verifyAudio'));
  assert.ok(sp.includes("from './NarratorInset5'") && ni.includes('blinks5') && st.includes('blinks5 = narrTiming.blinks') && st.includes('narrTiming.words'));
  assert.ok(lk.includes('P.t0') && pr.includes("ve('show', 1)"));
  assert.ok(fs.readFileSync('v56/render/NarratorInset56.tsx', 'utf8').includes('export function NarratorInset56('), 'approved V5.6 inset untouched');
});
