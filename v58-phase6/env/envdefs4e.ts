// V5.8 Phase 4E - living cinematic environments.
// Each 4E environment = the APPROVED V5.4 family layout (unchanged) + a 4E enrichment pass that adds depth layers (foreground / middle ground /
// background), surface detail drawn as thin geometry (formwork lines, tile grids, gravel), household / site / store objects, deterministic ambient
// motion (spin / sway parts), lights and prop anchors. They are registered as NEW family keys (`<base>@4e`) in the V5.4 family table, so the SAME
// layout data feeds the renderer (EnvSet), the occlusion catalog (colliders + primitives) and the walkability / dynamic checks: geometry parity by
// construction. Everything is seeded and pure (no randomness at render time). Signs are language-neutral pictograms (no claims, no brand names).
import {FAMILY, LOCATIONS54} from '../../v54/env/families.ts';
import type {Family, EnvCtx} from '../../v54/env/families.ts';
import {Layout, Rand} from '../../v54/env/builder.ts';
import type {Prim} from '../../v54/env/builder.ts';
import {LOCATIONS} from '../../m4/rig/locations.ts';
type V3 = [number, number, number];

const night = (c: EnvCtx) => c.timeOfDay === 'night';
const flat = (L: Layout, p: V3, s: V3, c: string) => L.box(p, s, c, {shadow: false});
/** Decorative animated parts that are allowed to have no collider (small, never between camera and action); every other anim has a collider. */
export const DECOR_ANIMS = new Set(['mote', 'strip', 'tarp-edge']);

// ------------------------------------------------------------------ construction site (Lito's workplace)
function site4e(L: Layout, R: Rand, c: EnvCtx) {
  // surface: formwork lines + tie-rod dots on the concrete wall face (wall front at z -1.7, x -3.8..2.6), gravel speckles on the ground
  for (const y of [.33, .66, 1.0]) flat(L, [-.6, y, -1.695], [6.3, .012, .008], '#8f8b82');
  for (let x = -3.6; x <= 2.4; x += .6) for (const y of [.5, .85]) L.cyl([x, y, -1.694], .012, .006, '#6e6a62', {r: [Math.PI / 2, 0, 0], shadow: false});
  for (let i = 0; i < 70; i++) flat(L, [R.range(-4.5, 4.5), .004, R.range(-1.5, 2.8)], [R.range(.03, .08), .006, R.range(.03, .07)], R.pick(['#8a7d66', '#6f6553', '#9a8f78']));
  // middle ground, against the wall: scaffolding with a work tarp, cement mixer (drum turns), hollow-block pallet, wheelbarrow
  for (const x of [-3.4, -2.5, -1.6]) for (const z of [-1.62, -1.32]) L.cyl([x, 1.2, z], .022, 2.4, '#a9adb0');
  for (const y of [.9, 1.8]) for (const z of [-1.62, -1.32]) L.box([-2.5, y, z], [1.86, .03, .03], '#a9adb0');
  L.box([-2.5, 1.83, -1.47], [1.9, .04, .3], '#b48a58');
  L.collide('scaffold', 'structure', [-3.45, 0, -1.66], [-1.55, 2.42, -1.28]);
  L.anim({kind: 'sway', pivot: [-2.5, 2.38, -1.3], axis: 'x', amp: .04, freq: .35, phase: 1.1, prims: [{t: 'box', p: [0, -.28, 0], s: [1.5, .56, .01], c: '#3e6fa8'}]});
  L.collide('scaffold-tarp', 'structure', [-3.25, 1.75, -1.42], [-1.75, 2.42, -1.18]);
  L.box([2.2, .2, -1.25], [.62, .4, .5], '#c9962f'); L.cyl([2.05, .12, -1.0], .09, .05, '#2b2b2b', {r: [0, 0, Math.PI / 2]}); L.cyl([2.35, .12, -1.0], .09, .05, '#2b2b2b', {r: [0, 0, Math.PI / 2]});
  L.anim({kind: 'spin', pivot: [2.2, .72, -1.25], axis: 'x', amp: 0, freq: .22, phase: 0, prims: [{t: 'cyl', p: [0, 0, 0], s: [.26, .5, .26], c: '#e2b23c', r: [0, 0, Math.PI / 2]}, {t: 'box', p: [0, .262, 0], s: [.5, .02, .06], c: '#8a6a1c'}, {t: 'box', p: [0, -.262, 0], s: [.5, .02, .06], c: '#8a6a1c'}]});
  L.collide('cement-mixer', 'prop', [1.88, 0, -1.52], [2.52, 1.0, -.98]);
  L.box([1.55, .06, -.95], [.8, .12, .6], '#9a7650');
  for (let k = 0; k < 6; k++) {const x = 1.55 + ((k % 3) - 1) * .25, y = .18 + Math.floor(k / 3) * .125; L.box([x, y, -.95], [.23, .12, .5], k % 2 ? '#b3afa5' : '#a7a399'); flat(L, [x, y, -.695], [.1, .06, .004], '#7d7a72');}
  L.collide('block-pallet', 'prop', [1.14, 0, -1.26], [1.96, .5, -.64]);
  L.box([-1.95, .32, -.75], [.62, .16, .4], '#4d7a5b', {r: [.18, 0, 0]}); L.cyl([-1.62, .12, -.75], .12, .05, '#2b2b2b', {r: [0, 0, Math.PI / 2]});
  for (const dz of [-.14, .14]) L.box([-2.35, .3, -.75 + dz], [.5, .025, .025], '#6b5a44', {r: [0, 0, .35]});
  L.collide('wheelbarrow', 'prop', [-2.6, 0, -1.0], [-1.55, .48, -.5]);
  // language-neutral hazard pictogram on the hoarding at the right end of the wall
  L.box([3.3, 1.05, -1.86], [.72, .55, .03], '#f2c230'); flat(L, [3.3, 1.05, -1.84], [.62, .45, .005], '#f2c230');
  L.cyl([3.3, 1.02, -1.838], .17, .006, '#1e1e1e', {r: [Math.PI / 2, 0, 0], shadow: false}); L.cyl([3.3, 1.06, -1.834], .1, .006, '#f2c230', {r: [Math.PI / 2, 0, 0], shadow: false}); flat(L, [3.3, .97, -1.832], [.22, .03, .004], '#f2c230');
  // foreground (low, at the frame sides, never above knee height): hollow-block stack left, cones right
  for (let k = 0; k < 6; k++) L.box([-1.75 + ((k % 2) - .5) * .25, .065 + Math.floor(k / 2) * .125, 1.55], [.23, .12, .19], k % 2 ? '#b3afa5' : '#a7a399');
  L.collide('fg-blocks', 'prop', [-2.0, 0, 1.44], [-1.5, .38, 1.66]);
  for (const [x, z] of [[1.7, 1.75], [2.9, .35], [-2.85, .55]] as [number, number][]) {
    L.cyl([x, .03, z], .14, .04, '#e8662a'); L.cyl([x, .17, z], .1, .24, '#e8662a'); L.cyl([x, .2, z], .085, .05, '#f4f1ea'); L.cyl([x, .36, z], .05, .12, '#e8662a');
    L.collide(`cone@${x}`, 'prop', [x - .15, 0, z - .15], [x + .15, .42, z + .15]);
  }
  // background: palms behind the wall (crowns sway), a distant tower crane whose jib turns slowly
  for (const [x, z, s] of [[-5.2, -5.4, 1.1], [4.6, -6.4, 1.25], [7.2, -5.2, 1.0]] as [number, number, number][]) {
    L.cyl([x, 1.7 * s, z], .1 * s, 3.4 * s, '#7a6247', {r: [0, 0, .06]});
    const leaves: Prim[] = Array.from({length: 7}, (_, i) => {const a = i / 7 * Math.PI * 2; return {t: 'box', p: [Math.cos(a) * .55 * s, 0, Math.sin(a) * .55 * s], s: [1.1 * s, .03, .26 * s], c: i % 2 ? '#4f8a3a' : '#5d9a44', r: [0, -a, .35]};});
    L.anim({kind: 'sway', pivot: [x + .2, 3.4 * s, z], axis: 'z', amp: .05, freq: .3 + (x % 1 + 1) * .05, phase: x, prims: leaves});
    L.collide(`palm@${x}`, 'tree', [x - .15, 0, z - .15], [x + .15, 3.4 * s, z + .15]); L.collide(`palm-crown@${x}`, 'tree', [x - 1.1 * s, 3.1 * s, z - 1.1 * s], [x + 1.1 * s, 3.7 * s, z + 1.1 * s]);
  }
  L.box([6.5, 4.0, -13], [.3, 8, .3], '#e0b32a'); for (let y = .5; y < 8; y += .8) L.box([6.5, y, -12.84], [.3, .03, .02], '#b08a20');
  L.anim({kind: 'spin', pivot: [6.5, 8.1, -13], axis: 'y', amp: 0, freq: .012, phase: 1, prims: [{t: 'box', p: [1.8, 0, 0], s: [5.2, .22, .22], c: '#e0b32a'}, {t: 'box', p: [-1.2, -.1, 0], s: [.8, .5, .4], c: '#9a9a9a'}]});
  L.collide('tower-crane', 'structure', [3.0, 0, -16.5], [10.0, 8.4, -9.5]);
  L.module('4e-site');
  void c;
}

// ------------------------------------------------------------------ family kitchen (home)
function kitchen4e(L: Layout, R: Rand, c: EnvCtx) {
  // tiled backsplash above the counter run (x .7..3.1), with grout lines
  flat(L, [1.9, 1.28, -2.145], [2.4, .66, .008], '#e6ece6');
  for (let y = .99; y <= 1.6; y += .15) flat(L, [1.9, y, -2.14], [2.4, .006, .004], '#c6cfc8');
  for (let x = .72; x <= 3.1; x += .15) flat(L, [x, 1.28, -2.14], [.006, .64, .004], '#c6cfc8');
  // household objects on the counter and walls: dish rack with plates, kettle on the burner, utensil rail, framed picture, rice sack, baseboard
  L.box([1.55, 1.0, -1.95], [.38, .06, .26], '#9fb4c2'); for (let k = 0; k < 3; k++) L.cyl([1.45 + k * .1, 1.1, -1.95], .09, .012, '#f4f2ec', {r: [Math.PI / 2, 0, 0]});
  L.cyl([2.15, 1.12, -1.85], .08, .14, '#b9c0c4'); L.box([2.06, 1.14, -1.85], [.08, .02, .02], '#b9c0c4', {r: [0, 0, .5]}); L.box([2.15, 1.21, -1.85], [.09, .015, .015], '#2b2b2b');
  L.box([1.9, 1.72, -2.14], [.9, .02, .02], '#8a8f93'); for (let k = 0; k < 4; k++) L.box([1.6 + k * .2, 1.62, -2.13], [.04, .18, .01], ['#8a8f93', '#b07a4a', '#8a8f93', '#b07a4a'][k]);
  L.box([.5, 1.95, -2.15], [.5, .36, .02], '#7a5a3a'); flat(L, [.5, 1.95, -2.138], [.44, .3, .004], '#bfd6e2'); flat(L, [.5, 1.88, -2.135], [.44, .12, .004], '#8fb37a'); L.cyl([.61, 2.02, -2.134], .04, .004, '#f2e3a0', {r: [Math.PI / 2, 0, 0], shadow: false});
  L.box([2.85, .22, -1.05], [.34, .44, .26], '#d9cba6'); flat(L, [2.85, .25, -.918], [.3, .05, .004], '#5a7fae');
  L.collide('rice-sack', 'prop', [2.67, 0, -1.19], [3.03, .45, -.91]);
  flat(L, [0, .05, -2.145], [7.8, .1, .01], '#8a7258');
  // stand fan: the blades now turn (the V5.4 fan was static)
  L.anim({kind: 'spin', pivot: [-2.4, 1.05, -1.29], axis: 'z', amp: 0, freq: 1.6, phase: 0, prims: [0, 1, 2].map(i => ({t: 'box' as const, p: [Math.cos(i * 2.094) * .1, Math.sin(i * 2.094) * .1, 0] as V3, s: [.17, .06, .006] as V3, c: '#bcd2de', r: [0, 0, i * 2.094] as V3}))});
  L.collide('stand-fan', 'prop', [-2.66, 0, -1.55], [-2.14, 1.3, -1.2]);
  // evening: warm table lamp glow on the counter (the pendant lamp already brightens at night in the V5.4 family)
  if (night(c)) {L.glow([-1.6, 1.85, -2.146], [1.18, .98, .01], '#26345a');   // dark evening sky in the window pane (behind the jalousie slats)
    L.glow([2.95, 1.42, -2.0], [.12, .12, .12], '#ffd9a0'); L.light([2.8, 1.5, -1.5], '#ffc98a', 1.2, 4);}
  L.module('4e-kitchen');
  void R;
}

// ------------------------------------------------------------------ sari-sari store
function store4e(L: Layout, R: Rand, c: EnvCtx) {
  const z = -.9;
  L.box([1.12, .32, -.62], [.42, .64, .36], '#f4f6f8'); L.box([1.12, .66, -.62], [.44, .05, .38], '#3d7fc4');
  L.collide('ice-cooler', 'prop', [.9, 0, -.81], [1.34, .69, -.43]);
  L.box([-1.1, 1.62, z + .03], [.42, .58, .03], '#2f3b36'); for (let k = 0; k < 5; k++) flat(L, [-1.14, 1.82 - k * .1, z + .05], [R.range(.18, .3), .014, .004], '#e8e4d8');
  for (const dx of [-.28, .28]) L.cyl([-2.55 + dx, .32, -.25], .3, .03, '#2b2b2b', {r: [Math.PI / 2, 0, 0]});
  L.box([-2.55, .45, -.25], [.6, .03, .03], '#b5413a', {r: [0, 0, .25]}); L.box([-2.42, .52, -.25], [.03, .4, .03], '#b5413a'); L.box([-2.72, .62, -.25], [.25, .03, .08], '#2b2b2b');
  L.collide('bicycle', 'prop', [-2.9, 0, -.33], [-2.2, .75, -.17]);
  L.anim({kind: 'sway', pivot: [1.18, 2.42, z + .2], axis: 'x', amp: .06, freq: .45, phase: 2, prims: [{t: 'cyl', p: [0, -.3, 0], s: [.11, .16, .11], c: '#a5643c'}, {t: 'sph', p: [0, -.16, 0], s: [.16, .12, .16], c: '#4f8a3a'}]});
  L.collide('hanging-plant', 'prop', [1.0, 1.9, z + .02], [1.36, 2.45, z + .38]);
  for (let x = -3.5; x <= 3.5; x += .5) flat(L, [x, .005, .2], [.012, .008, 1.3], '#8f8b84');
  L.module('4e-store');
  void c;
}

// ------------------------------------------------------------------ barangay street doorstep (home exterior)
function doorstep4e(L: Layout, R: Rand, c: EnvCtx) {
  flat(L, [0, .01, -.5], [.7, .015, .4], '#8a5a3c');
  L.cyl([1.15, .4, -.62], .24, .8, '#2f6fb3'); flat(L, [1.15, .81, -.62], [.36, .01, .36], '#28609c');
  L.collide('water-drum', 'prop', [.9, 0, -.87], [1.4, .82, -.37]);
  L.box([-1.0, .22, -.6], [.8, .05, .3], '#8a6a48'); for (const dx of [-.33, .33]) L.box([-1.0 + dx, .1, -.6], [.05, .2, .26], '#6b5038');
  L.collide('door-bench', 'furniture', [-1.42, 0, -.76], [-.58, .26, -.44]);
  for (const x of [-.55, .55]) L.anim({kind: 'sway', pivot: [x, 2.05, -.6], axis: 'x', amp: .04, freq: .5, phase: x * 4, prims: [{t: 'cyl', p: [0, -.3, 0], s: [.1, .14, .1], c: '#b56b45'}, {t: 'sph', p: [0, -.18, 0], s: [.14, .1, .14], c: '#5d9a44'}]});
  for (const x of [-.55, .55]) L.collide(`hanging-pot@${x}`, 'prop', [x - .16, 1.6, -.76], [x + .16, 2.08, -.44]);
  for (let x = -6; x <= 6; x += .6) flat(L, [x, .012, .1], [.012, .006, 1.9], '#bdb7ab');
  L.module('4e-doorstep');
  void R; void c;
}

// ------------------------------------------------------------------ abstract mind space (no colliders: nothing solid between camera and character)
function mind4e(L: Layout, R: Rand, c: EnvCtx) {
  L.cyl([0, -.02, 0], 6, .04, '#1d2236', {shadow: false});
  for (const r of [1.3, 2.4, 3.6]) for (let i = 0; i < 64; i++) {const a = i / 64 * Math.PI * 2; flat(L, [Math.sin(a) * r, .002, Math.cos(a) * r], [.1, .004, .012], '#2b3352');}
  L.cyl([0, .001, .2], 1.0, .004, '#262c46', {shadow: false});
  flat(L, [0, 3, -7], [24, 10, .1], '#151a2a'); for (const [y, col] of [[1.2, '#1a2033'], [2.4, '#181d30'], [3.6, '#161b2d']] as [number, string][]) flat(L, [0, y, -6.9], [24, .7, .05], col);
  for (let i = 0; i < 26; i++) {const a = R.range(0, Math.PI * 2), d = R.range(2.6, 5.5), x = Math.sin(a) * d, z = -Math.abs(Math.cos(a)) * d - .6, y = R.range(.4, 3.2);
    L.anim({kind: 'sway', pivot: [x, y, z], axis: R.pick(['x', 'z'] as const), amp: .25, freq: R.range(.05, .12), phase: R.range(0, 6), prims: [{t: 'sph', p: [0, .15, 0], s: [.025, .025, .025], c: '#b9c4ff', glow: true}]});}
  L.light([0, 3.4, 1.2], '#c9d2ff', 1.6, 8);
  L.module('4e-mind');
  void c;
}

// ------------------------------------------------------------------ registry
type Def4e = {key: string; base: string; describe: string; tags: string[]; outdoor: boolean; enrich: (L: Layout, R: Rand, c: EnvCtx) => void;
  anchors: Record<string, {p: V3; kind: string; note: string}>; times: string[]; traffic?: {lane: string; from: V3; to: V3; kind: 'jeepney' | 'tricycle' | 'car'; color: string; seconds: number}};
export const ENV4E: Record<string, Def4e> = {
  site: {key: 'flood_control_site/default@4e', base: 'flood_control_site/default', describe: 'construction site at an unfinished concrete wall: scaffolding, mixer, block pallet, wheelbarrow, cones, palms, distant crane', tags: ['workplace:construction', 'payday:construction'], outdoor: true, enrich: site4e, times: ['day'],
    anchors: {workbench: {p: [0, .57, .4], kind: 'surface', note: 'staged bench top (counting / block work)'}, blockPallet: {p: [1.55, .5, -.95], kind: 'surface', note: 'pallet of hollow blocks'}, wallFace: {p: [-.6, .65, -1.7], kind: 'wall', note: 'concrete wall front face'}},
    traffic: {lane: 'embankment-road', from: [-15, 0, -10.6], to: [15, 0, -10.6], kind: 'jeepney', color: '#d9534f', seconds: 4.2}},
  home: {key: 'family_kitchen/table@4e', base: 'family_kitchen/table', describe: 'home kitchen with a dining table: tiled backsplash, dish rack, kettle, utensil rail, picture, rice sack, turning stand fan', tags: ['home'], outdoor: false, enrich: kitchen4e, times: ['day', 'night'],
    anchors: {table: {p: [0, .785, -.3], kind: 'surface', note: 'dining table top'}, seat: {p: [-1.05, .45, -.3], kind: 'seat', note: 'chair at the table end (writing seat)'}, wallBoard: {p: [-.25, 1.62, -2.12], kind: 'wall', note: 'budget board on the back wall (labels readable in the wide shot)'}}},
  store: {key: 'sari_sari_store/default@4e', base: 'sari_sari_store/default', describe: 'neighbourhood sari-sari store: ice cooler, slate board without text, parked bicycle, hanging plant, street paving', tags: ['credit', 'store'], outdoor: true, enrich: store4e, times: ['day'],
    anchors: {counter: {p: [0, 1.03, -.9], kind: 'surface', note: 'store counter ledge (behind the customers; not reachable in the 2D rig plane)'}, customer: {p: [-.4, 0, .2], kind: 'stand', note: 'customer standing mark'}}},
  door: {key: 'barangay_street/doorstep@4e', base: 'barangay_street/doorstep', describe: 'barangay street at a house doorstep: doormat, water drum, bench, hanging plants, paving', tags: ['address', 'intro', 'street'], outdoor: true, enrich: doorstep4e, times: ['day'],
    anchors: {doorstep: {p: [.1, 0, .55], kind: 'stand', note: 'speaker mark in front of the house'}}},
  mind: {key: 'mind_space/stage@4e', base: 'mind_space/default', describe: 'abstract mind stage: ring floor, layered dark backdrop, slow light motes, soft key light', tags: ['mind'], outdoor: false, enrich: mind4e, times: ['day'],
    anchors: {stage: {p: [0, 0, .2], kind: 'stand', note: 'centre of the stage'}}},
};

let done = false;
/** Registers the 4E families in the V5.4 family table (idempotent; called from Node AND from the renderer bundle so both build the same layouts). */
export function register4e() {
  if (done) return; done = true;
  for (const d of Object.values(ENV4E)) {
    const base: Family | undefined = FAMILY[d.base];
    const def = base?.def ?? (LOCATIONS as Record<string, never>)[d.base];
    const fam: Family = {key: d.key, id: (base?.id ?? d.base.split('/')[0]), layout: (base?.layout ?? 'default') + '@4e', outdoor: d.outdoor, describe: d.describe, def,
      build(L, R, c) {if (base) base.build(L, R, c); d.enrich(L, new Rand(L.seed ^ 0x4e4e), c);}};
    (FAMILY as Record<string, Family>)[d.key] = fam; (LOCATIONS54 as Record<string, unknown>)[d.key] = def;
  }
}
register4e();

/** Two extra narrator-inset positions (lower corners, above the call-to-action / name-tag band) so Noa can stay on screen in more compositions. */
export const INSET_EXTRA: Record<string, {x: number; y: number}> = {'bottom-right': {x: .835, y: .72}, 'bottom-left': {x: .165, y: .72}};

/** Vehicles for a shot: one distant pass on the family's background lane, centred on the shot, deterministic. */
export function trafficFor(envName: string, from: number, to: number, seed: number, fps = 30) {
  const d = ENV4E[envName]; if (!d?.traffic) return [];
  const t = d.traffic, n = Math.round(t.seconds * fps), mid = Math.round((from + to) / 2), f0 = mid - Math.round(n / 2) + (seed % 9) - 4, dir = seed % 2 ? 1 : -1;
  return [{id: `traffic-${envName}-${from}`, kind: t.kind, lane: t.lane, from: (dir > 0 ? t.from : t.to) as V3, to: (dir > 0 ? t.to : t.from) as V3, f0, f1: f0 + n, color: t.color}];
}
