// Phase 3C.2 root-cause diagnostic (read-only): for each Phase 3C.1 preview shot, resolve the REAL camera the renderer used and
// ray-test face / hands / props against the set's solid boxes. Usage: node --experimental-strip-types diagnose.mjs <out folder>
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const {buildShots} = require('./build-shots.cjs');
const {frameState51} = await import('../../v57/rig/sceneState56.ts');
const {poseAt, propWorld} = await import('../../v55/rig/performer55.ts');
const {pointVisibility, foregroundCover} = await import('../rig/occlusion.ts');
const {preview, meta} = await buildShots(process.argv[2]);
const rows = [];
for (let k = 0; k < preview.shots.length; k++) {
  const shot = preview.shots[k], run = preview.runs[k], m = meta[k];
  const wallet = run.visuals.some(v => v.visual === 'wallet58');   // 3C.1 renders wallet shots on a clear insert set with its own camera
  for (const u of [.2, .5, .8]) {
    const f = Math.round(shot.startFrame + (shot.endFrame - shot.startFrame - 1) * u);
    const st = frameState51(preview, f, {});
    const cam = st.cam, set = run.set, out = {shot: shot.id, kind: m.kind, set, wallet, u, cam: cam.pos.map(x => +x.toFixed(2)).join(','), look: cam.look.map(x => +x.toFixed(2)).join(',')};
    const subj = Math.hypot(...[0, 1, 2].map(i => st.subject[i] - cam.pos[i]));
    const fc = foregroundCover(cam, set, subj); out.fgCover = +fc.cover.toFixed(2); out.fgBy = JSON.stringify(fc.by);
    for (const id of st.ids) {
      const p = st.poses[id], h = st.heads[id];
      const face = pointVisibility(cam, h, set);
      out[id + ':face'] = `${face.visible.toFixed(2)}${face.onScreen ? '' : ' OFF'}${face.blockedBy ? ' ' + face.blockedBy : ''}`;
      for (const hand of ['L', 'R']) {const v = pointVisibility(cam, p.handWorld[hand], set); out[id + ':hand' + hand] = `${v.visible.toFixed(2)}${v.onScreen ? '' : ' OFF'}${v.blockedBy ? ' ' + v.blockedBy : ''} y=${p.handWorld[hand][1].toFixed(2)}`;}
    }
    for (const v of run.visuals) {const pos = propWorld(st.b, v.id, f, id => st.poses[id] ?? poseAt(st.b, id, f)).pos; const pv = pointVisibility(cam, pos, set); out['prop:' + v.id] = `${pv.visible.toFixed(2)}${pv.onScreen ? '' : ' OFF'}${pv.blockedBy ? ' ' + pv.blockedBy : ''}`;}
    rows.push(out);
  }
}
for (const r of rows) console.log(JSON.stringify(r));
