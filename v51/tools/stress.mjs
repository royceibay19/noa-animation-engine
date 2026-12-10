// Dev stress check: every family at intensity 1.5 on every shot -> what the safety QC does.  node v51/tools/stress.mjs <story.json> [families]
import fs from 'node:fs';
import {selectCameras, parseCameraArg} from '../rig/select51.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {planQC} from '../qc/plan51.ts';
const story = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const fams = (process.argv[3] ?? 'dolly-in,dolly-out,truck,pan,tilt,pedestal,arc,crane').split(',');
const hook = selectHook7({story: story.id, sentences: story.sentences, words: story.words, names: story.names, planShots: story.planShots, clipShots: story.shots, clipFrames: story.durationInFrames, narrationEnd: story.narration.endFrame}, []);
for (const fam of fams) {
  const arg = story.shots.map(s => `${s.id}:${fam}@1.5`).join(',');
  const p = parseCameraArg(arg, story.shots.map(s => s.id));
  const sel = selectCameras(story, {overrides: p.overrides});
  const q = planQC({...story, camera51: Object.fromEntries(sel.map(x => [x.shot, x.move]))}, hook);
  console.log(fam, q.cameraDecisions.map(d => `${d.shot}:${d.outcome}${d.outcome !== 'accepted' ? '(' + d.reason.slice(0, 90) + ')' : ''}`).join('  '));
}
