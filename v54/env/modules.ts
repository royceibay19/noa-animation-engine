// V5.4 reusable environment modules (pure data builders on a Layout). Original procedural geometry only.
// Scale reference: characters ~1.6 m, doors 2.0-2.1 m, counters 0.8-1.0 m, tables 0.75 m, ceilings 3.0-3.2 m.
import {Layout, Rand} from './builder.ts';
import type {V3, Prim} from './builder.ts';

export const WALLS = ['#a9c7b4', '#e6c9a8', '#a8c3d9', '#e7b9b0', '#d9d3a6', '#c9b6d6', '#f0e2c4', '#b7cfa0'];
export const ROOFS = ['#7d8790', '#9a5a3f', '#6f7f5b', '#a84b3a', '#5f6b78'];
export const INK = '#2d2a28', STEEL = '#3b4146', WOOD = '#8a6544', DARKWOOD = '#5e4430', CONCRETE = '#a7a49c', ASPHALT = '#4a4c50';

/** Row house / store facade facing +z with its front at z. Collider = the house volume. */
export function house(L: Layout, R: Rand, x: number, z: number, w: number, o: {h?: number; d?: number; wall?: string; roof?: string; door?: number | null; lit?: boolean; awning?: boolean; second?: boolean; name?: string} = {}) {
  const h = o.h ?? R.range(2.7, 3.2), d = o.d ?? 3, wall = o.wall ?? R.pick(WALLS), roof = o.roof ?? R.pick(ROOFS);
  L.module('house');
  L.box([x, h / 2, z - d / 2], [w, h, d], wall);
  L.box([x, .15, z + .01], [w + .02, .3, .04], '#8d8a84');                                     // plinth
  // corrugated roof sheet with ribs (sloping back), fascia board
  const rz = z - d / 2 + .1;
  L.box([x, h + .32, rz], [w + .3, .05, d + .6], roof, {r: [.18, 0, 0]});
  for (let k = -w / 2 + .12; k < w / 2; k += .24) L.box([x + k, h + .35, rz], [.03, .04, d + .58], roof, {r: [.18, 0, 0], shadow: false});
  L.box([x, h + .05, z + .25], [w + .3, .16, .04], '#efe9dd');
  if (o.second) {                                                                                  // 2nd storey (wood / plywood)
    L.box([x, h + 1.25, z - d / 2 - .2], [w * .9, 2.2, d - .4], R.pick(['#9c7a55', '#b09070', '#c2b59b']));
    L.box([x, h + 2.45, z - d / 2 - .2], [w + .1, .05, d + .1], roof, {r: [.14, 0, 0]});
    windowAt(L, x, h + 1.3, z - .6 + .02, .9, .7, !!o.lit);
  }
  const door = o.door === undefined ? 0 : o.door;
  if (door !== null) {
    L.box([x + door, 1.04, z + .015], [.98, 2.1, .04], '#3d3530');                                 // frame
    L.box([x + door, 1.02, z + .03], [.86, 2.02, .04], o.lit ? '#5a3a26' : R.pick(['#6b4a33', '#7c5a3c', '#47515a', '#7a3f36']));
    L.sph([x + door + .32, 1.0, z + .06], .025, '#d6b96a', {shadow: false});
    L.box([x + door, .03, z + .25], [1.1, .06, .45], '#9a968e');                                    // step
  }
  for (const s of [-1, 1]) {                                                                         // windows with grilles
    const wx = x + (door ?? 0) + s * Math.min(w * .3, 1.1);
    if (Math.abs(wx - x) > w / 2 - .45) continue;
    windowAt(L, wx, 1.55, z + .02, .8, .7, !!o.lit && R.chance(.7));
  }
  if (o.awning) {L.box([x, 2.3, z + .45], [w * .8, .04, .9], R.pick(['#3f6fb0', '#c85a3c', '#4b8a5c']), {r: [-.25, 0, 0]}); L.module('awning');}
  if (R.chance(.35)) {L.box([x + w / 2 - .5, 2.3, z + .2], [.6, .4, .38], '#e8e8e2'); L.module('aircon');}       // window-type aircon
  if (R.chance(.5)) L.cyl([x - w / 2 + .1, h / 2, z + .08], .04, h, '#6d6d6a');                                     // downspout
  L.collide(o.name ?? `house@${x.toFixed(1)}`, 'building', [x - w / 2, 0, z - d], [x + w / 2, h + .5, z + .3]);
}

export function windowAt(L: Layout, x: number, y: number, z: number, w: number, h: number, lit: boolean) {
  L.box([x, y, z], [w + .1, h + .1, .05], '#e9e4d8');
  L.glow([x, y, z + .03], [w, h, .01], lit ? '#f6c97f' : '#9fc4dc');
  for (let k = -w / 2 + .1; k < w / 2; k += .14) L.box([x + k, y, z + .05], [.018, h, .018], STEEL, {shadow: false});   // grille
  L.box([x, y, z + .05], [w, .018, .018], STEEL, {shadow: false});
}

/** Sidewalk slabs with joints + curb, along x at z0..z1. */
export function sidewalk(L: Layout, x0: number, x1: number, z0: number, z1: number) {
  L.module('sidewalk');
  L.box([(x0 + x1) / 2, .06, (z0 + z1) / 2], [x1 - x0, .12, z1 - z0], '#b9b4aa');
  for (let x = x0 + 1; x < x1; x += 1) L.box([x, .121, (z0 + z1) / 2], [.02, .002, z1 - z0], '#8f8b84', {shadow: false});
  L.box([(x0 + x1) / 2, .09, z1], [x1 - x0, .18, .12], '#d1cdc3');                                  // curb
}

/** Open drainage canal with steel grates every 1.2 m (along x at z). */
export function drainage(L: Layout, x0: number, x1: number, z: number) {
  L.module('drainage');
  L.box([(x0 + x1) / 2, .005, z], [x1 - x0, .01, .4], '#2c2f2e');
  L.box([(x0 + x1) / 2, .03, z - .21], [x1 - x0, .06, .04], '#8a877f');
  L.box([(x0 + x1) / 2, .03, z + .21], [x1 - x0, .06, .04], '#8a877f');
  for (let x = x0 + .6; x < x1; x += 1.2) for (let k = -.25; k <= .25; k += .07) L.box([x + k, .035, z], [.02, .015, .38], STEEL, {shadow: false});
}

export function road(L: Layout, x0: number, x1: number, z0: number, z1: number) {
  L.module('road');
  L.box([(x0 + x1) / 2, .005, (z0 + z1) / 2], [x1 - x0, .01, z1 - z0], ASPHALT);
  for (let x = x0 + .5; x < x1; x += 2.2) L.box([x, .012, (z0 + z1) / 2], [1.1, .004, .09], '#e9e3c9', {shadow: false});
}

/** Utility pole with crossarm + transformer; wires to the next pole are added by wires(). */
export function pole(L: Layout, x: number, z: number, h = 6.2) {
  L.module('pole');
  L.cyl([x, h / 2, z], .09, h, '#8b8a83');
  L.box([x, h - .3, z], [1.4, .1, .1], '#6d6b64');
  if (Math.abs(x) % 3 < 1.5) {L.cyl([x + .25, h - 1, z + .12], .18, .5, '#7d8a8d'); L.module('transformer');}
  L.collide(`pole@${x.toFixed(1)}`, 'pole', [x - .12, 0, z - .12], [x + .12, h, z + .12]);
}
export function wires(L: Layout, x0: number, x1: number, z: number, h = 5.9) {
  for (const dy of [0, .25, .45]) L.box([(x0 + x1) / 2, h - dy - .15, z], [x1 - x0, .012, .012], '#1f1f1f', {shadow: false});
}

/** Tree (round canopy = mango / acacia; or banana) with a swaying canopy. Collider = trunk only. */
export function tree(L: Layout, R: Rand, x: number, z: number, s = 1, kind: 'round' | 'banana' = 'round') {
  L.module(`tree-${kind}`);
  const prims: Prim[] = [];
  if (kind === 'round') {
    L.cyl([x, 1.1 * s, z], .12 * s, 2.2 * s, '#6b4e35');
    for (let i = 0; i < 6; i++) prims.push({t: 'sph', p: [R.range(-.6, .6) * s, (2.4 + R.range(-.2, .5)) * s, R.range(-.5, .5) * s], s: [.65 * s, .65 * s, .65 * s].map(v => v * R.range(.8, 1.2)) as V3, c: R.pick(['#3f6b45', '#4c7a3f', '#386440', '#567f45'])});
  } else {
    L.cyl([x, .9 * s, z], .08 * s, 1.8 * s, '#7f8a4c');
    for (let i = 0; i < 6; i++) {const a = i / 6 * Math.PI * 2; prims.push({t: 'box', p: [Math.cos(a) * .45 * s, 1.9 * s, Math.sin(a) * .45 * s], s: [.9 * s, .03, .28 * s], c: '#5d8f3c', r: [0, -a, .5]});}
  }
  L.anim({kind: 'sway', pivot: [x, 1.4 * s, z], axis: 'z', amp: .035, freq: R.range(.5, .8), phase: R.range(0, 6), prims});
  L.collide(`tree@${x.toFixed(1)},${z.toFixed(1)}`, 'tree', [x - .15 * s, 0, z - .15 * s], [x + .15 * s, 2.2 * s, z + .15 * s]);
  L.collide(`canopy@${x.toFixed(1)},${z.toFixed(1)}`, 'tree', [x - .9 * s, 1.9 * s, z - .8 * s], [x + .9 * s, 3.2 * s, z + .8 * s]);
}
export function plantPot(L: Layout, x: number, z: number) {
  L.module('plant');
  L.cyl([x, .16, z], .14, .32, '#a0654a'); L.sph([x, .45, z], .22, '#3f6b45');
}

/** Interior shell: floor tiles, back wall at zBack, optional side walls; jalousie windows on the back wall. */
export function room(L: Layout, R: Rand, o: {w: number; zBack: number; zFront: number; wall: string; lower?: string; floor: [string, string]; windows: number[]; h?: number; sides?: boolean}) {
  const h = o.h ?? 3.2;
  L.module('room');
  for (let x = -o.w / 2; x < o.w / 2; x += .6) for (let z = o.zBack; z < o.zFront; z += .6) L.box([x + .3, -.01, z + .3], [.6, .02, .6], (Math.round(x / .6) + Math.round(z / .6)) % 2 ? o.floor[0] : o.floor[1], {shadow: false});
  const WH = 6;   // walls continue plain above the room's 3.2 m detail height: no shot sees their top edge (V5.1 set-edge)
  L.box([0, WH / 2, o.zBack - .05], [o.w, WH, .1], o.wall);
  if (o.lower) L.box([0, .55, o.zBack + .01], [o.w, 1.1, .04], o.lower);
  L.box([0, .06, o.zBack + .03], [o.w, .12, .03], '#6f6a62');
  L.collide('back-wall', 'wall', [-o.w / 2, 0, o.zBack - .1], [o.w / 2, WH, o.zBack]);
  if (o.sides) for (const s of [-1, 1]) {
    L.box([s * o.w / 2, WH / 2, (o.zBack + o.zFront) / 2 - .5], [.1, WH, o.zFront - o.zBack - 1], o.wall);
    L.collide(`side-wall${s}`, 'wall', [s * o.w / 2 - .05, 0, o.zBack], [s * o.w / 2 + .05, WH, o.zFront - 1]);
  }
  for (const x of o.windows) {                                                                           // jalousie windows
    L.box([x, 1.85, o.zBack + .02], [1.3, 1.1, .06], '#e9e4d8');
    L.glow([x, 1.85, o.zBack + .05], [1.18, .98, .01], '#cfe8f4');
    for (let y = 1.42; y < 2.32; y += .12) L.box([x, y, o.zBack + .08], [1.16, .05, .02], '#bcd2dc', {r: [-.5, 0, 0], shadow: false});
  }
  void R;
}
export function ceilingLight(L: Layout, x: number, z: number, h = 3.1, i = 1.5) {
  L.box([x, h, z], [1.1, .05, .18], '#f4f6f2'); L.glow([x, h - .03, z], [1.0, .01, .12], '#ffffff'); L.light([x, h - .2, z + .2], '#f4f6ff', i, 7);
}
export function ceilingFan(L: Layout, R: Rand, x: number, z: number, h = 3.0) {
  L.module('fan');
  L.cyl([x, h - .15, z], .015, .3, STEEL);
  L.anim({kind: 'spin', pivot: [x, h - .32, z], axis: 'y', amp: 1, freq: R.range(1.2, 1.6), phase: R.range(0, 6),
    prims: [...[0, 1, 2].map((i): Prim => ({t: 'box', p: [Math.cos(i * 2.09) * .32, 0, Math.sin(i * 2.09) * .32], s: [.5, .015, .1], c: '#ede7dc', r: [0, -i * 2.09, 0]})), {t: 'cyl', p: [0, 0, 0], s: [.08, .08, .08], c: STEEL} as Prim]});
}

export function desk(L: Layout, x: number, z: number, w = 1.2, d = .6, h = .75, c = WOOD, name = 'desk') {
  L.module('desk');
  L.box([x, h, z], [w, .05, d], c);
  for (const sx of [-1, 1]) L.box([x + sx * (w / 2 - .04), h / 2, z], [.05, h, d - .05], DARKWOOD);
  L.box([x, h * .55, z - d / 2 + .03], [w - .1, h * .5, .02], DARKWOOD, {shadow: false});
  L.collide(`${name}@${x.toFixed(1)},${z.toFixed(1)}`, 'furniture', [x - w / 2, 0, z - d / 2], [x + w / 2, h + .03, z + d / 2]);
}
export function chair(L: Layout, x: number, z: number, c = '#2f7bbf', backZ = -1) {
  L.module('chair');
  L.box([x, .45, z], [.42, .04, .42], c);
  L.box([x, .7, z + backZ * .21], [.42, .45, .04], c);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.box([x + sx * .18, .22, z + sz * .18], [.03, .44, .03], STEEL, {shadow: false});
}
export function armchairDesk(L: Layout, x: number, z: number) {      // school armchair: seat + writing tablet
  L.module('armchair');
  chair(L, x, z, '#b98a55');
  L.box([x + .2, .72, z + .08], [.28, .03, .45], '#c9a06a');
  L.collide(`armchair@${x.toFixed(1)},${z.toFixed(1)}`, 'furniture', [x - .25, 0, z - .25], [x + .35, .75, z + .32]);
}
export function bench(L: Layout, x: number, z: number, w = 1.6, c = WOOD) {
  L.module('bench'); L.box([x, .45, z], [w, .05, .35], c); for (const sx of [-1, 1]) L.box([x + sx * (w / 2 - .1), .22, z], [.06, .44, .3], DARKWOOD);
  L.collide(`bench@${x.toFixed(1)}`, 'furniture', [x - w / 2, 0, z - .18], [x + w / 2, .48, z + .18]);
}
export function cabinet(L: Layout, x: number, z: number, w = .9, h = 1.8, c = '#c9c1ad') {
  L.module('cabinet'); L.box([x, h / 2, z], [w, h, .45], c); L.box([x, h / 2, z + .23], [.02, h - .1, .01], '#8c8577', {shadow: false});
  L.collide(`cabinet@${x.toFixed(1)}`, 'furniture', [x - w / 2, 0, z - .23], [x + w / 2, h, z + .23]);
}
/** Shelf with rows of small colourful goods (instanced boxes). */
export function goodsShelf(L: Layout, R: Rand, x: number, z: number, w: number, h: number, rows: number) {
  L.module('shelf');
  L.box([x, h / 2, z - .12], [w, h, .04], DARKWOOD);
  for (let r = 0; r < rows; r++) {
    const y = .35 + r * (h - .4) / Math.max(1, rows - 1);
    L.box([x, y, z], [w, .03, .26], WOOD, {shadow: false});
    for (let gx = -w / 2 + .07; gx < w / 2 - .05; gx += R.range(.09, .14)) L.box([x + gx, y + .08, z + R.range(-.04, .04)], [.08, R.range(.1, .16), .08], R.pick(['#d4473a', '#f2c443', '#3d7fc4', '#5aa457', '#f08a3c', '#ffffff', '#8c4fb0']), {shadow: false});
  }
}
export function bed(L: Layout, x: number, z: number, o: {rail?: boolean; blanket?: string} = {}) {
  L.module('bed');
  L.box([x, .32, z], [.95, .12, 1.95], '#d9dde0'); L.box([x, .45, z], [.9, .14, 1.9], '#f4f4f0');
  L.box([x, .56, z - .78], [.6, .1, .3], '#ffffff'); L.box([x, .54, z + .25], [.92, .06, 1.2], o.blanket ?? '#8fb3c9');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl([x + sx * .43, .16, z + sz * .9], .02, .32, STEEL, {shadow: false});
  if (o.rail) L.box([x, .9, z - .97], [.95, .7, .04], '#c7ced3');
  L.collide(`bed@${x.toFixed(1)},${z.toFixed(1)}`, 'furniture', [x - .48, 0, z - 1], [x + .48, .62, z + 1]);
}
/** Ceiling-rail privacy curtain (light, swaying slightly). */
export function curtain(L: Layout, R: Rand, x: number, z: number, w: number, c = '#a9cfe0') {
  L.module('curtain');
  L.box([x, 2.55, z], [w, .03, .03], '#d8dcdf', {shadow: false});
  const prims: Prim[] = [];
  for (let k = -w / 2 + .1; k < w / 2; k += .2) prims.push({t: 'box', p: [k, -1.05, (Math.round(k * 5) % 2) * .05], s: [.21, 2.1, .02], c});
  L.anim({kind: 'sway', pivot: [x, 2.55, z], axis: 'x', amp: .015, freq: R.range(.3, .5), phase: R.range(0, 6), prims});
  L.collide(`curtain@${x.toFixed(1)}`, 'furniture', [x - w / 2, .4, z - .05], [x + w / 2, 2.55, z + .05]);
}

/** Market stall: table, produce crates, tarp canopy on poles (tarp sways). */
export function stall(L: Layout, R: Rand, x: number, z: number, w = 1.8, d = .8) {
  L.module('stall');
  const top = d < .6 ? .6 : .82;
  L.box([x, top, z], [w, .05, d], '#9c7a50');
  L.box([x, top / 2, z + d / 2 - .02], [w, top - .02, .03], R.pick(['#5d8fbf', '#c45a42', '#e0b648']));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl([x + sx * (w / 2 + .05), 1.15, z + sz * (d / 2 + .1)], .03, 2.3, '#7d7d76');
  for (let i = 0; i < 4; i++) {
    if (d < .6 && (i === 1 || i === 2)) continue;   // slim stall: the middle stays clear (money / goods change hands there)
    const cx = x - w / 2 + .25 + i * (w - .5) / 3;
    const low = d < .6, trayH = low ? .04 : .16;
    L.box([cx, top + .03 + trayH / 2, z + .05 * d / .8], [.38, trayH, Math.min(.32, d - .12)], '#b8915c');
    const fruit = R.pick(['#e8a52f', '#c23b2c', '#5d9a3a', '#f2d24b', '#8a4c9c', '#e07a3a']);
    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, top + .03 + trayH + .03, z + (k < 3 ? -.04 : .1) * d / .8], low ? .04 : .055, fruit, {shadow: false});
  }
  L.anim({kind: 'sway', pivot: [x, 2.3, z], axis: 'x', amp: .02, freq: R.range(.6, .9), phase: R.range(0, 6),
    prims: [{t: 'box', p: [0, .02, 0], s: [w + .3, .03, 1.3], c: R.pick(['#2f6db5', '#d8572f', '#3f8f4f', '#e3b33a']), r: [.12, 0, 0]}]});
  if (d < .6) {   // real heights per section: clear middle (table top) and the two produce ends
    L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - .45, 0, z - d / 2 - .03], [x + .45, top + .03, z + d / 2 + .03]);
    for (const sd of [-1, 1]) L.collide(`stall-end${sd}@${x.toFixed(1)}`, 'furniture', [sd < 0 ? x - w / 2 - .1 : x + .45, 0, z - d / 2 - .03], [sd < 0 ? x - .45 : x + w / 2 + .1, top + .16, z + d / 2 + .03]);
  } else L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, 1.1, z + d / 2 + .03]);
  L.collide(`stall-roof@${x.toFixed(1)}`, 'structure', [x - w / 2 - .15, 2.2, z - d / 2 - .25], [x + w / 2 + .15, 2.4, z + d / 2 + .25]);
}

/** Construction: orange / white barrier, sandbags, survey stake, rebar, concrete wall segment, excavator. */
export function barrier(L: Layout, x: number, z: number, rot = 0) {
  L.module('barrier');
  for (let i = 0; i < 4; i++) L.box([x + (i - 1.5) * .3 * Math.cos(rot), .55, z - (i - 1.5) * .3 * Math.sin(rot)], [.3, .18, .05], i % 2 ? '#f2f0ea' : '#e8641e', {r: [0, rot, 0]});
  for (const s of [-1, 1]) L.box([x + s * .55 * Math.cos(rot), .3, z - s * .55 * Math.sin(rot)], [.05, .6, .3], '#d9d9d2', {r: [0, rot, 0]});
  L.collideBox(`barrier@${x.toFixed(1)}`, 'structure', [x, .35, z], [1.25, .7, .35]);
}
export function sandbags(L: Layout, R: Rand, x: number, z: number, n = 6) {
  L.module('sandbags');
  for (let i = 0; i < n; i++) L.box([x + (i % 3 - 1) * .42 + R.range(-.03, .03), .1 + Math.floor(i / 3) * .17, z + R.range(-.03, .03)], [.4, .16, .28], R.pick(['#c9b98f', '#bfae84', '#d2c39a']), {r: [0, R.range(-.15, .15), 0]});
  L.collideBox(`sandbags@${x.toFixed(1)}`, 'structure', [x, .2, z], [1.3, .4, .35]);
}
export function stake(L: Layout, x: number, z: number) {
  L.module('stake'); L.box([x, .35, z], [.05, .7, .05], '#d6b57a'); L.box([x, .67, z], [.06, .08, .06], '#d63c2e', {shadow: false});
}
export function concreteWall(L: Layout, R: Rand, x: number, z: number, w: number, h: number, done: number) {
  L.module('concrete-wall');
  const built = w * done;
  L.box([x - w / 2 + built / 2, h / 2, z], [built, h, .35], '#b1aea6');
  for (let k = -w / 2 + .15; k < w / 2; k += .3) {                                                        // exposed rebar beyond the built part
    const top = k + w / 2 < built ? h + R.range(.2, .45) : R.range(.4, h * .7);
    L.cyl([x + k, top / 2, z], .012, top, '#7a4a32', {shadow: false});
  }
  for (let k = -w / 2 + built; k < w / 2; k += .9) L.box([x + k + .45, h * .3, z + .2], [.88, h * .6, .03], '#c79a5b');   // formwork plywood
  L.collide(`wall@${x.toFixed(1)}`, 'structure', [x - w / 2, 0, z - .2], [x + w / 2, h + .45, z + .2]);
}
export function excavator(L: Layout, x: number, z: number, rot = .4) {
  L.module('excavator');
  const c = Math.cos(rot), s = Math.sin(rot), at = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c];
  for (const sz of [-.55, .55]) {const [px, pz] = at(0, sz); L.box([px, .3, pz], [2.0, .5, .4], '#2e2e2c', {r: [0, rot, 0]});}
  {const [px, pz] = at(-.1, 0); L.box([px, .95, pz], [1.6, .7, 1.3], '#e2b23a', {r: [0, rot, 0]});}
  {const [px, pz] = at(.35, -.2); L.box([px, 1.55, pz], [.75, .7, .75], '#e2b23a', {r: [0, rot, 0]}); L.glow([px + .2 * c, 1.6, pz - .2 * s + .38], [.5, .4, .01], '#9fc4dc');}
  {const [px, pz] = at(1.4, .3); L.box([px, 1.6, pz], [1.8, .22, .22], '#d9a52f', {r: [0, rot, -.55]});}
  {const [px, pz] = at(2.3, .3); L.box([px, .75, pz], [.22, 1.3, .22], '#d9a52f', {r: [0, rot, .25]}); L.box([px + .15, .2, pz], [.5, .3, .5], '#3a3a36', {r: [0, rot, 0]});}
  L.collideBox('excavator', 'vehicle', [x + .5 * c, 1.1, z - .5 * s], [3.4, 2.2, 2.2]);
}
