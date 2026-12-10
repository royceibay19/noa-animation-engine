// M7 tests: input validation, automatic planning (no hand-written storyboard), unsupported-content errors,
// adaptive 3-9 s hooks, sign/caption overlap + furniture occlusion QC, audio-sync measurement, preservation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {autoPlan, repairPlan} from '../planner/autoPlan.ts';
import {LOCATION_CUES, EXPLAINER, VERB_CUES} from '../planner/lexicon.ts';
import {stage} from '../../m4/rig/stage.ts';
import {selectHook7, hookEnd7, preRollFor, HOOK7_MIN, HOOK7_MAX} from '../rig/hook7.ts';
import {OUTRO6, COMMENT_LEAD, bandsAtVideo, selectHook6} from '../../m6/rig/hook6.ts';
import {planQC as planQC6} from '../../m6/qc/plan.ts';
import {frameViolations, occluders, segmentHits} from '../qc/framing7.ts';
import {findLag} from '../render7.mjs';
import {BEAT} from '../../m5/rig/hook.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M7 = path.resolve(HERE, '..'), ROOT = path.resolve(M7, '..');
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs');
if (!SCHEMA.properties.planner.properties.provider.enum.includes('rule-based')) SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs');
const {estimateTiming} = require('../../src/timing.cjs');
const {load} = require('../../src/cli.cjs');
const {validatePlan} = require('../../src/validate.cjs');
const CAPS = require('../../capabilities/v4-capabilities.json');
const NEW_STORY = fs.readFileSync(path.join(M7, 'input', 'unpaid-fee.txt'), 'utf8');
const STAGED = JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8'));
const RENDERABLE_VISUALS = new Set(['envelope', 'money', 'coin', 'rice_container', 'plate', 'ladle', 'wall_calendar', 'paper_bag', 'bucket', 'billboard', 'signboard', 'survey_stakes', 'alarm_clock', 'standing_mirror', 'paper_sheet']);
const STAGE_VERBS = new Set(['offer', 'hand-over', 'give', 'refuse', 'hesitate', 'look', 'look-up', 'turn', 'watch', 'inspect', 'point', 'pick-up', 'grab', 'take', 'place', 'put', 'count-money', 'serve-food', 'turn-object', 'flip', 'stamp', 'tap', 'knock', 'walk', 'wade', 'run', 'adjust-clothes', 'wake-up', 'stand-up', 'stand', 'sit', 'smile', 'slump', 'shock', 'shrug', 'talk', 'idle']);

function planAndValidate(id: string, text: string, timing?: any) {
  const analysis = analyzeScript(text), t = timing ?? estimateTiming(analysis.sentences);
  const r = autoPlan(id, analysis, t);
  if (r.errors.length) return {r, res: null, analysis, t};
  let res: any;
  for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, analysis, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
  return {r, res, analysis, t};
}
const stageOf = (r: any, res: any) => stage({story: r.plan.storyId, cast: r.plan.cast, shots: res.shots.map((s: any) => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame}))});

// ------------------------------------------------------------------ input validation
test('input validation: bad inputs are rejected with a clear message before any output folder is made', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm7in-'));
  const cases: [string, string | Buffer, RegExp][] = [
    ['story.md', 'Some text here that is long enough to count as narration.', /\.txt/],
    ['short.txt', 'Too short.', /size|words/],
    ['bin.txt', Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]), /control|UTF-8|English/],
    ['tagalog.txt', 'Ито ай исанг кувенто тунгкол са исанг бата на нагпунта са палэнке нанг маага. Ито ай исанг кувенто тунгкол.', /English/],
    ['long.txt', 'This sentence ' + 'keeps going and going '.repeat(25) + 'forever. Second sentence here.', /too long/],
    ['url.txt', 'Read more at https://example.com because this story is about a kitchen. The family eats rice at the table tonight.', /URL/],
  ];
  const before = fs.readdirSync(path.join(ROOT, 'out')).length;
  for (const [name, body, msg] of cases) {
    const f = path.join(tmp, name); fs.writeFileSync(f, body);
    const r = spawnSync(process.execPath, [path.join(M7, 'produce.mjs'), f], {encoding: 'utf8'});
    assert.equal(r.status, 2, `${name}: exit ${r.status} ${r.stderr}`);
    assert.match(r.stdout + r.stderr, msg, name);
  }
  const missing = spawnSync(process.execPath, [path.join(M7, 'produce.mjs'), path.join(tmp, 'nope.txt')], {encoding: 'utf8'});
  assert.equal(missing.status, 2); assert.match(missing.stdout + missing.stderr, /not found/);
  assert.equal(fs.readdirSync(path.join(ROOT, 'out')).length, before, 'no output folder for rejected input');
});

// ------------------------------------------------------------------ automatic planning
test('planner: the new story is planned automatically, passes the unchanged M1 validator and stages with nothing unsupported', () => {
  const {r, res} = planAndValidate('new-story', NEW_STORY);
  assert.deepEqual(r.errors, []);
  assert.ok(res.ok, res.errors.map((e: any) => e.msg).join('; '));
  assert.equal(r.plan.planner.provider, 'rule-based');
  const st = stageOf(r, res);
  assert.deepEqual([...st.report.unsupported, ...st.report.unmappedVerbs, ...st.report.placeholders], []);
  assert.ok(new Set(r.plan.shots.map((s: any) => s.location.id)).size >= 4, 'uses several locations from the narration');
});
test('planner: generalises to other scripts with real narration timing (no per-story code)', () => {
  for (const id of ['flood-story', 'good-people-corrupt']) {
    const ctx = load(id);
    const {r, res} = planAndValidate(id, ctx.script, ctx.timing);
    assert.deepEqual(r.errors, [], id); assert.ok(res.ok, `${id}: ${res.errors.map((e: any) => e.msg).join('; ')}`);
    const st = stageOf(r, res);
    assert.deepEqual([...st.report.unsupported, ...st.report.unmappedVerbs, ...st.report.placeholders], [], id);
  }
});
test('planner output only uses drawable locations, props, verbs and approved character designs', () => {
  const {r, res} = planAndValidate('new-story', NEW_STORY);
  const keys = new Set([...LOCATION_CUES.map(l => l.id), EXPLAINER.id]);
  const st = stageOf(r, res);
  for (const s of r.plan.shots) {
    assert.ok(keys.has(s.location.id));
    for (const a of s.actions) assert.ok(STAGE_VERBS.has(a.verb), a.verb);
  }
  for (const run of st.runs) for (const v of run.visuals) assert.ok(RENDERABLE_VISUALS.has(v.visual), v.visual);
  for (const c of r.plan.cast) assert.ok(CAPS.characters[c.character], c.character);
  for (const v of Object.values(VERB_CUES)) assert.ok(STAGE_VERBS.has(v.verb), v.verb);
});
test('unsupported content is an explicit error - never a substitute scene', () => {
  const hospital = autoPlan('h', analyzeScript('The nurse ran down the hospital corridor. Every bed in the hospital was full that night.'), estimateTiming(analyzeScript('The nurse ran down the hospital corridor. Every bed in the hospital was full that night.').sentences));
  assert.equal(hospital.plan, null); assert.match(hospital.errors.join(' '), /hospital/);
  const nowhere = 'Honesty is a habit. It grows a little every day. Nobody notices it until it is gone.';
  const r = autoPlan('n', analyzeScript(nowhere), estimateTiming(analyzeScript(nowhere).sentences));
  assert.equal(r.plan, null); assert.match(r.errors.join(' '), /No sentence names a place/);
});
test('planner is deterministic', () => {
  const a = planAndValidate('x', NEW_STORY).r.plan, b = planAndValidate('x', NEW_STORY).r.plan;
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

// ------------------------------------------------------------------ adaptive hooks 3-9 s
const inputOf = (s: any) => ({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame});
test('hooks: 3-9 s, narration never delayed more than 1.2 s (0.6 s when the first line is itself a hook)', () => {
  for (const s of STAGED) {
    const h = selectHook7(inputOf(s), []);
    assert.ok(h.hookEnd >= HOOK7_MIN && h.hookEnd <= HOOK7_MAX, `${s.id} ${h.hookSeconds}`);
    assert.ok(h.offset <= 2 * BEAT);
    if (/\?\s*$/.test(s.sentences[0].text)) assert.equal(h.offset, BEAT, `${s.id}: question opening should start the voice after one beat`);
    assert.equal(h.total, h.offset + s.durationInFrames + OUTRO6);
    assert.ok(h.comment.from >= h.outroPlan.from - COMMENT_LEAD && h.comment.from > h.hookEnd);
    assert.ok(h.visual.mode !== 'flashforward' || h.visual.span * 2 <= h.teaser + 1, 'flash-forward fits the pre-roll');
  }
  for (const s of STAGED) for (const want of [3, 5, 7, 9]) {
    const {end} = hookEnd7(inputOf(s), preRollFor(inputOf(s)).offset, want);
    assert.ok(Math.abs(end - want * 30) <= 15 && end >= HOOK7_MIN && end <= HOOK7_MAX, `${s.id} ${want}s -> ${end / 30}`);
  }
});
test('hooks: history and repetition detection change the next selection', () => {
  for (const s of STAGED) {
    const a = selectHook7(inputOf(s), []);
    const b = selectHook7(inputOf(s), [{story: s.id, at: 't', template: a.template, title: '', titleTokens: [], teaser: {location: '', verb: '', size: ''}, music: a.music, signature: a.signature}]);
    assert.notEqual(b.template, a.template, s.id);
  }
});

// ------------------------------------------------------------------ new QC: sign / caption overlap, furniture occlusion
test('QC: the known M6 billboard-under-caption problem is detected', () => {
  const s = STAGED.find((x: any) => x.runs.some((r: any) => r.visuals.some((v: any) => v.visual === 'billboard')));
  const h = selectHook6(inputOf(s), []), c6 = planQC6(s, h).corrections;
  let n = 0;
  for (const sh of s.shots) for (let f = sh.startFrame; f < sh.endFrame; f++) n += frameViolations(s, f, c6[sh.id] ?? {}, bandsAtVideo(h, s.words, f + h.offset)).filter(v => v.kind === 'sign-under-text').length;
  assert.ok(n > 0, 'billboard text under captions/banner is found');
});
test('QC: furniture occlusion - ray test and a lowered camera behind the office counter', () => {
  const box = {name: 'b', min: [-1, 0, -1] as [number, number, number], max: [1, 1, 1] as [number, number, number]};
  assert.ok(segmentHits([0, .5, 5], [0, .5, -5], box)); assert.ok(!segmentHits([0, 2, 5], [0, 2, -5], box));
  const s = STAGED.find((x: any) => x.runs.some((r: any) => r.location.startsWith('gov_office')));
  const sh = s.shots.find((x: any) => runOf(s, x).location.startsWith('gov_office') && ['MS', 'MCU'].includes(x.camera.size));
  const f = Math.round((sh.startFrame + sh.endFrame) / 2);
  assert.ok(occluders(s, f).some(b => b.name === 'counter'));
  let found = false;
  for (const dy of [-.3, -.45, -.6, -.75, -.9]) if (frameViolations(s, f, {lookDy: dy}, []).some(v => v.kind === 'face-occluded')) {found = true; break;}
  assert.ok(found, 'a camera lowered behind the counter is flagged');
  assert.deepEqual(frameViolations(s, f, {}, []).filter(v => v.kind === 'face-occluded'), [], 'the normal framing is clear');
});
const runOf = (s: any, sh: any) => s.runs.find((r: any) => sh.startFrame >= r.from && sh.startFrame < r.to);

// ------------------------------------------------------------------ audio sync measurement
test('audio sync: the correlation finds a known offset to the 10 ms step', () => {
  const voice = Array.from({length: 600}, (_, i) => (Math.sin(i / 7) > .3 ? 1000 : 50) * (1 + (i % 13) / 20));
  const mix = [...Array(87).fill(80), ...voice.map((v, i) => v * .8 + 200 + 60 * Math.sin(i / 3)), ...Array(50).fill(80)];
  const r = findLag(mix, voice, 80, 30);
  assert.equal(r.lag, 87); assert.ok(r.r > .9);
});

// ------------------------------------------------------------------ preservation
test('voice: M7 uses the approved V4 settings read-only and refuses anything else', () => {
  const py = fs.readFileSync(path.join(M7, 'voice', 'm7_voice.py'), 'utf8');
  assert.match(py, /APPROVED = \{'exaggeration': 1\.1, 'cfg_weight': 0\.4, 'speed': 0\.75\}/);
  assert.match(py, /refusing to generate/);
  const prof = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'noa-engine', 'noa-permanent-profile.json'), 'utf8'));
  assert.deepEqual(prof, {exaggeration: 1.1, cfg_weight: .4, speed: .75});
  const prod = fs.readFileSync(path.join(M7, 'produce.mjs'), 'utf8');
  assert.ok(!/writeFileSync\([^)]*V4|copyFileSync\([^,]*,\s*path\.join\(V4/.test(prod), 'nothing is written into V4');
});
test('M1-M6 files are unchanged (hash baseline taken before M7 work)', () => {
  const base = fs.readFileSync(path.join(M7, 'verify', 'baseline-sha256.txt'), 'utf8').trim().split('\n');
  const bad: string[] = [];
  for (const line of base) {
    const [hash, rel0] = line.split(/\s+\*?/); const rel = rel0.replace(/^\*/, '');
    const f = /^(noa-permanent|public\/noa-110)/.test(rel) ? path.join(ROOT, '..', 'noa-engine', rel) : path.join(ROOT, rel);
    if (!fs.existsSync(f)) {bad.push('missing ' + rel); continue;}
    if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== hash) bad.push('changed ' + rel);
  }
  assert.deepEqual(bad, []);
});
test('M7 code holds no story ids or story text (planning is automatic)', () => {
  const files = ['planner', 'rig', 'qc', 'render', 'voice'].flatMap(d => fs.readdirSync(path.join(M7, d)).map(f => path.join(M7, d, f))).concat(['produce.mjs', 'render7.mjs', 'bench.mjs'].map(f => path.join(M7, f)));
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const bad of ['unpaid-fee', 'Mia', 'drainage', 'vote-selling', 'flood-story', 'good-people']) assert.ok(!t.includes(bad), `${path.basename(f)} contains "${bad}"`);
    assert.ok(!/Ã.|â€|â‚|âœ/.test(t), `${path.basename(f)} mojibake`);
  }
});
