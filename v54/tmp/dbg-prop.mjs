import fs from 'node:fs';
import {frameState51} from '../../v51/rig/sceneState51.ts';
import {propWorld, poseAt, propState} from '../../m4/rig/performer.ts';
import {envBoxes} from '../qc/envqc.ts';
const it = JSON.parse(fs.readFileSync('v54/data/render.json', 'utf8'))[0], story = it.story;
for (const f of [296, 301, 306, 690, 696, 702]) {
  const shot = story.shots.find(s => f >= s.startFrame && f < s.endFrame);
  const st = frameState51(story, f, story.corrections[shot.id] ?? {});
  const p = propWorld(st.b, 'money', f, id => poseAt(st.b, id, f)).pos, h = propState(st.b, 'money', f).holder;
  const box = envBoxes(story, st.run, f).find(b => /stall@0/.test(b.name));
  console.log(f, shot.id, shot.camera.size, shot.camera.angle, 'cam', st.cam.pos.map(v => v.toFixed(2)).join(','), 'money', p.map(v => v.toFixed(2)).join(','), 'holder', h?.actor ?? '-', 'box', box.min.map(v => v.toFixed(2)) + ' / ' + box.max.map(v => v.toFixed(2)));
}
