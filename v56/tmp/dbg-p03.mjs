import fs from 'node:fs';
import {frameState51} from '../rig/sceneState56.ts';
import {project, visibleHeight} from '../../m6/rig/camera.ts';
const D = process.argv[2], SID = process.argv[3] ?? 'P03', s = JSON.parse(fs.readFileSync(D + '/story-final.json', 'utf8')), sh = s.shots.find(x => x.id === SID);
for (const f of [sh.startFrame + 5, Math.round((sh.startFrame + sh.endFrame) / 2), sh.endFrame - 5]) {
  const st = frameState51(s, f, s.corrections[SID]);
  console.log('f' + f);
  for (const id of st.ids) {
    const a = st.b.actors[id], h = st.heads[id], p = project(st.cam, h);
    console.log(`   ${id}(${a.character}) root=${st.poses[id].root.map(v => v.toFixed(2))} scr=${p.x.toFixed(2)},${p.y.toFixed(2)} d=${p.depth.toFixed(1)} r=${(.4 * a.scale * a.height / visibleHeight(st.cam, p.depth)).toFixed(3)} present=${JSON.stringify(a.present)}`);
  }
}
