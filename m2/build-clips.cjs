'use strict';
// M2: compile 8-second clip data from validated M1 plans + real narration timing.
// Narration is cut at the end of the last COMPLETE sentence inside the window; the voice file is
// copied unchanged from the V4 render folder (approved Chatterbox take, speed 0.75).
const fs = require('fs');
const path = require('path');
const {load} = require('../src/cli.cjs');
const {loadPlan} = require('../src/planner-interface.cjs');
const {validatePlan} = require('../src/validate.cjs');
const CAPS = require('../capabilities/v4-capabilities.json');

const ROOT = path.resolve(__dirname, '..');
const V4 = path.resolve(ROOT, '..', 'noa-engine');
const WINDOW = 8.0, FPS = 30, FRAMES = Math.round(WINDOW * FPS);

const CLIPS = [
  {id: 'vote-selling', narration: 'out/vote-selling-1795645186684/narration.wav'},
  {id: 'flood-story', narration: 'out/flood-story-1795637538330/narration.wav'},
];
const SHARED = ['public/rain.mp3', 'public/thunder.mp3'];

function build({id, narration}) {
  const ctx = load(id);
  const plan = loadPlan(id);
  const res = validatePlan(plan, ctx.analysis, ctx.timing, CAPS);
  if (!res.ok) throw Error(`${id}: plan does not validate: ${res.errors.map(e => e.msg).join('; ')}`);
  const t = ctx.timing;
  const full = t.sentenceSpans.filter(s => s.end <= WINDOW + 0.05);
  if (!full.length) throw Error(`${id}: no complete sentence inside ${WINDOW}s`);
  const last = full[full.length - 1].sentence;
  const lastWord = t.wordTimes[last][t.wordTimes[last].length - 1];
  const narrationEnd = Math.min(t.sentenceSpans[last].end, lastWord.end + 0.25);

  const shots = res.shots.filter(s => s.startFrame < FRAMES).map(s => ({
    ...s.shot, startFrame: s.startFrame, endFrame: Math.min(FRAMES, s.endFrame),
  }));
  // A trailing sliver (< 0.5 s) of the next shot is folded into the previous shot.
  while (shots.length > 1 && shots[shots.length - 1].endFrame - shots[shots.length - 1].startFrame < FPS / 2) {
    const sliver = shots.pop();
    shots[shots.length - 1].endFrame = sliver.endFrame;
  }
  const captions = [];
  for (let k = 0; k <= last; k++) ctx.analysis.sentences[k].words.forEach((w, i) => captions.push({text: w, start: t.wordTimes[k][i].start, end: t.wordTimes[k][i].end}));

  const pub = path.join(__dirname, 'public');
  fs.mkdirSync(path.join(pub, 'narration'), {recursive: true});
  fs.copyFileSync(path.join(V4, narration), path.join(pub, 'narration', `${id}.wav`));
  for (const f of SHARED) fs.copyFileSync(path.join(V4, f), path.join(pub, path.basename(f)));

  const clip = {
    id, fps: FPS, durationInFrames: FRAMES, logline: plan.logline, cast: plan.cast,
    narration: {file: `narration/${id}.wav`, source: `noa-engine/${narration}`, endFrame: Math.round(narrationEnd * FPS), lastSentence: last},
    captions, shots,
  };
  const out = path.join(__dirname, 'data', `${id}.clip.json`);
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(clip, null, 2));
  return clip;
}

if (require.main === module) {
  for (const c of CLIPS) {
    const clip = build(c);
    console.log(`${clip.id}: ${clip.shots.length} shots, narration to ${(clip.narration.endFrame / FPS).toFixed(2)}s (sentences 0-${clip.narration.lastSentence})`);
    for (const s of clip.shots) console.log(`  ${s.id} ${s.startFrame}-${s.endFrame} ${s.location.id}/${s.location.layout} ${s.camera.size} ${s.camera.angle} ${s.camera.move} -> ${s.camera.subject}`);
  }
}
module.exports = {build, CLIPS, WINDOW, FPS};
