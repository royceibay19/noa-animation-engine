// M3 clip data: narration window that ENDS ON A COMPLETE SENTENCE (6-10.5 s) + a short 0.8 s tail filled
// with ambience and the settling action, so there is no dead air. Voice files are copied byte-identical.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4 = path.resolve(ROOT, '..', 'noa-engine');
const require = createRequire(import.meta.url);
const {load} = require('../src/cli.cjs');
const {loadPlan} = require('../src/planner-interface.cjs');
const {validatePlan} = require('../src/validate.cjs');
const CAPS = require('../capabilities/v4-capabilities.json');

const FPS = 30, MIN_S = 6, MAX_S = 10.5, TAIL_S = .8;
const SOURCES = {'vote-selling': 'out/vote-selling-1795645186684/narration.wav', 'flood-story': 'out/flood-story-1795637538330/narration.wav'};

export function build(id) {
  const ctx = load(id), plan = loadPlan(id);
  const res = validatePlan(plan, ctx.analysis, ctx.timing, CAPS);
  if (!res.ok) throw Error(`${id}: plan invalid: ${res.errors.map(e => e.msg).join('; ')}`);
  const t = ctx.timing;
  const ends = t.sentenceSpans.map(s => ({s: s.sentence, end: Math.min(s.end, t.wordTimes[s.sentence].at(-1).end + .2)}));
  const ok = ends.filter(e => e.end >= MIN_S && e.end <= MAX_S);
  const pick = ok.length ? ok[ok.length - 1] : ends.filter(e => e.end <= MAX_S).at(-1);
  const narrationEnd = pick.end, frames = Math.round((narrationEnd + TAIL_S) * FPS);
  // Shots that start after the narration ends belong to the next sentence: not in this clip.
  const shots = res.shots.filter(s => s.startFrame < Math.round(narrationEnd * FPS)).map(s => ({...s.shot, startFrame: s.startFrame, endFrame: Math.min(frames, s.endFrame)}));
  while (shots.length > 1 && shots.at(-1).endFrame - shots.at(-1).startFrame < FPS / 2) {const x = shots.pop(); shots.at(-1).endFrame = x.endFrame;}
  shots.at(-1).endFrame = frames;
  const words = [];
  for (let k = 0; k <= pick.s; k++) ctx.analysis.sentences[k].words.forEach((w, i) => words.push({text: w, start: t.wordTimes[k][i].start, end: t.wordTimes[k][i].end}));
  fs.mkdirSync(path.join(HERE, 'public', 'narration'), {recursive: true});
  fs.copyFileSync(path.join(V4, SOURCES[id]), path.join(HERE, 'public', 'narration', `${id}.wav`));
  fs.copyFileSync(path.join(V4, 'public', 'rain.mp3'), path.join(HERE, 'public', 'rain.mp3'));
  fs.copyFileSync(path.join(V4, 'public', 'thunder.mp3'), path.join(HERE, 'public', 'thunder.mp3'));
  const clip = {id, fps: FPS, durationInFrames: frames, narration: {file: `narration/${id}.wav`, source: `noa-engine/${SOURCES[id]}`, endFrame: Math.round(narrationEnd * FPS), lastSentence: pick.s}, words, shots, cast: plan.cast};
  fs.mkdirSync(path.join(HERE, 'data'), {recursive: true});
  fs.writeFileSync(path.join(HERE, 'data', `${id}.clip.json`), JSON.stringify(clip, null, 2));
  return clip;
}

export const CLIPS = ['vote-selling', 'flood-story'].map(id => ({
  id,
  qaFrames: n => {
    const c = JSON.parse(fs.readFileSync(path.join(HERE, 'data', `${id}.clip.json`), 'utf8'));
    return c.shots.flatMap(s => [s.startFrame + 3, Math.round((s.startFrame + s.endFrame) / 2), s.endFrame - 3]).filter(f => f >= 0 && f < n);
  },
}));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const id of ['vote-selling', 'flood-story']) {
    const c = build(id);
    console.log(`${id}: ${(c.durationInFrames / FPS).toFixed(2)} s, narration ends ${(c.narration.endFrame / FPS).toFixed(2)} s (sentences 0-${c.narration.lastSentence}), tail ${((c.durationInFrames - c.narration.endFrame) / FPS).toFixed(2)} s`);
    for (const s of c.shots) console.log(`  ${s.id} ${s.startFrame}-${s.endFrame} ${s.location.id} ${s.camera.size} ${s.camera.move} -> ${s.camera.subject}`);
  }
}
