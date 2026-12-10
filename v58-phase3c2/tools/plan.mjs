// Phase 3C.2: plan every preview shot and print before/after visibility numbers.  node --experimental-strip-types plan.mjs <out folder> [report.json]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const {buildShots} = require('./build-shots.cjs');
const {planShot} = await import('../rig/planner.ts');
export async function planAll(folder) {
  const {preview, meta} = await buildShots(folder);
  const plans = []; let prev;
  preview.shots.forEach((shot, k) => { const pl = planShot(preview.runs[k], shot.camera.size, prev); plans.push(pl); if (pl.staging !== 'as-staged') prev = pl.staging; });
  return {preview, meta, plans};
}
if (process.argv[2]) {
  const {meta, plans} = await planAll(process.argv[2]);
  const f = m => ({ok: m.ok, face: +m.minFace.toFixed(2), hand: +m.minHand.toFixed(2), prop: +m.minProp.toFixed(2), fgCover: +m.fgCover.toFixed(2), off: m.offscreen.join('|'), inside: m.inside, room: m.outOfRoom});
  plans.forEach((p, i) => console.log(JSON.stringify({shot: p.id, kind: meta[i].kind, status: p.status, staging: p.staging, cands: `${p.passing}/${p.candidates}`, before: f(p.before), after: f(p.chosen), cam: p.cam.from.pos.map(x => +x.toFixed(2)), look: p.cam.from.look.map(x => +x.toFixed(2)), notes: p.notes})));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(plans.map((p, i) => ({kind: meta[i].kind, ...p, run: undefined})), null, 2));
}
