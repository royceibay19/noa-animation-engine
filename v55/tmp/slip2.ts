import * as V55 from '../rig/performer55.ts';
import {PATHS} from '../tools/gait-metrics.ts';
const path = PATHS['walk screen-right'];
const b = V55.bake({fps: 30, frames: 140, props: [], actors: [{id: 'a', character: 'sam', scale: .8, height: 1, seed: 7, path, emotions: [], actions: [], surface: 'ground', turn: true}]} as never);
for (let f = 104; f <= 114; f++) {const P = V55.poseAt(b, 'a', f); console.log(f, b.phase.a[f].toFixed(5), b.speed.a[f].toFixed(3), P.feet.L.planted, P.feet.L.world.map(v => v.toFixed(3)).join(','), P.feet.R.planted, P.feet.R.world.map(v => v.toFixed(3)).join(','), b.roots.a[f][0].toFixed(3));}
