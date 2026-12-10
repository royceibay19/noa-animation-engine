// M4 generic clip builder: node m4/build.mjs <storyId> [<storyId> ...]
// For ANY story with a validated M1 plan + approved narration: picks the narration window (ends on a complete
// sentence, 6-10.5 s, +0.8 s tail), stages it automatically (m4/rig/stage.ts) and writes m4/data/stories.json.
// No story ids appear in this file; the narration source comes from the M1 story registry (stories/stories.json).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {stage} from './rig/stage.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4 = path.resolve(ROOT, '..', 'noa-engine');
const PUBLIC = path.resolve(ROOT, 'm5', 'public');
const require = createRequire(import.meta.url);
const {load} = require('../src/cli.cjs');
const {loadPlan} = require('../src/planner-interface.cjs');
const {validatePlan} = require('../src/validate.cjs');
const CAPS = require('../capabilities/v4-capabilities.json');
const REGISTRY = JSON.parse(fs.readFileSync(path.join(ROOT, 'stories', 'stories.json'), 'utf8')).stories;
const FPS = 30, MIN_S = 6, MAX_S = 10.5, TAIL_S = .8;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

export function buildStory(id) {
  const reg = REGISTRY.find(s => s.id === id);
  if (!reg) throw Error(`story ${id} is not in stories/stories.json`);
  const run = /noa-engine\/(out\/[^\s(]+)/.exec(reg.from)?.[1];
  const narrSrc = run && path.join(V4, run, 'narration.wav');
  if (!narrSrc || !fs.existsSync(narrSrc)) throw Error(`${id}: no approved narration found (registry: ${reg.from})`);
  const ctx = load(id), plan = loadPlan(id);
  const res = validatePlan(plan, ctx.analysis, ctx.timing, CAPS);
  if (!res.ok) throw Error(`${id}: plan invalid: ${res.errors.map(e => e.msg).join('; ')}`);
  const t = ctx.timing;
  const ends = t.sentenceSpans.map(s => ({s: s.sentence, end: Math.min(s.end, t.wordTimes[s.sentence].at(-1).end + .2)}));
  const ok = ends.filter(e => e.end >= MIN_S && e.end <= MAX_S);
  const pick = ok.length ? ok.at(-1) : ends.filter(e => e.end <= MAX_S).at(-1);
  const narrEnd = Math.round(pick.end * FPS), frames = Math.round((pick.end + TAIL_S) * FPS);
  const shots = res.shots.filter(s => s.startFrame < narrEnd).map(s => ({...s.shot, startFrame: s.startFrame, endFrame: Math.min(frames, s.endFrame)}));
  while (shots.length > 1 && shots.at(-1).endFrame - shots.at(-1).startFrame < FPS / 2) {const x = shots.pop(); shots.at(-1).endFrame = x.endFrame;}
  shots.at(-1).endFrame = frames;
  const words = [];
  for (let k = 0; k <= pick.s; k++) ctx.analysis.sentences[k].words.forEach((w, i) => words.push({text: w, start: t.wordTimes[k][i].start, end: t.wordTimes[k][i].end, s: k, i}));
  const staged = stage({story: id, cast: plan.cast, shots});
  // approved narration, copied byte-identical (verified)
  fs.mkdirSync(path.join(PUBLIC, 'narration'), {recursive: true});
  const dest = path.join(PUBLIC, 'narration', `${id}.wav`);
  fs.copyFileSync(narrSrc, dest);
  if (sha(dest) !== sha(narrSrc)) throw Error(`${id}: narration copy differs from approved take`);
  return {
    id, fps: FPS, durationInFrames: frames,
    narration: {file: `narration/${id}.wav`, source: `noa-engine/${run}/narration.wav`, sha256: sha(narrSrc), endFrame: narrEnd, lastSentence: pick.s},
    words, cast: plan.cast, shots, runs: staged.runs, report: staged.report,
    sentences: ctx.analysis.sentences.map(s => ({id: s.id, text: s.text, words: s.words, claimHint: s.claimHint, negations: s.negations.map(n => ({cue: n.cue})), mustQualify: s.mustQualify})),
    names: ctx.analysis.names,
    planShots: plan.shots.map(s => ({id: s.id, beat: s.beat, meaning: {sourceNeeded: !!s.meaning.sourceNeeded}, overlay: s.overlay ? {text: s.overlay.text} : undefined, location: s.location, actions: s.actions, camera: s.camera})),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  if (!ids.length) {console.error('usage: node m4/build.mjs <storyId> [...]'); process.exit(2);}
  const out = ids.map(buildStory);
  fs.mkdirSync(path.join(HERE, 'data'), {recursive: true});
  fs.writeFileSync(path.join(HERE, 'data', 'stories.json'), JSON.stringify(out, null, 1));
  for (const s of out) {
    console.log(`== ${s.id}: ${(s.durationInFrames / FPS).toFixed(2)} s, ${s.shots.length} shots, ${s.runs.length} location runs`);
    for (const r of s.runs) console.log(`   ${r.location} f${r.from}-${r.to}: actors ${r.scene.actors.map(a => `${a.id}(${a.character})`).join(', ')}; props ${r.scene.props.map(p => p.id).join(', ')}; actions ${r.scene.actors.reduce((n, a) => n + a.actions.length, 0)}`);
    const rep = s.report;
    for (const [k, v] of Object.entries(rep)) if (v.length) console.log(`   ${k}: ${v.join(' | ')}`);
  }
}
