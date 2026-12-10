import * as V55 from '../rig/performer55.ts';
import {projector, PATHS} from '../tools/gait-metrics.ts';
const path = PATHS[process.argv[2] ?? 'walk screen-right'];
const frames = path[path.length - 1].f;
const b = V55.bake({fps: 30, frames, props: [], actors: [{id: 'a', character: 'sam', scale: .8, height: 1, seed: 7, path, emotions: [], actions: [], surface: 'ground', turn: true}]} as never);
const proj = projector([0, 1.35, 5.2], [0, .85, 0]);
let prev: any = null;
for (let f = 0; f <= frames; f++) {
  const P = V55.poseAt(b, 'a', f);
  const row = (['L', 'R'] as const).map(s => {const w = V55.svgToWorld(P.xf as never, V55.localToSvg(P.xf as never, P.legs[s].end), 0); const px = proj(w); return {s, pl: P.feet[s].planted, px, fw: P.feet[s].world};});
  if (prev) for (const r of row) {const q = prev.find((x: any) => x.s === r.s); const d = Math.hypot(r.px.x - q.px.x, r.px.y - q.px.y); if (r.pl && q.pl && d > 3) console.log(f, r.s, d.toFixed(1), 'world', q.fw.map((v: number) => v.toFixed(3)), '->', r.fw.map((v: number) => v.toFixed(3)), 'phase', b.phase.a[f].toFixed(3), 'spd', b.speed.a[f].toFixed(2), 'view', b.view.a[f].toFixed(2));}
  prev = row;
}
