// V5.4 location families (pure, seeded). Each family = staging data (M4 LocationDef: marks, anchors, subjects, paths)
// + a seeded layout generator (geometry, signs, lights, animated parts, colliders, pedestrian paths, vehicle lanes).
// Improved families keep their M4 staging data EXACTLY (so V5.3.1 staging / QC stay valid) and get new geometry.
// Signs are generic and neutral (no seals, no real names, no factual claims); story sign text comes from the plan.
import {LOCATIONS as M4_LOCATIONS} from '../../m4/rig/locations.ts';
import type {LocationDef} from '../../m4/rig/locations.ts';
import {Layout, Rand} from './builder.ts';
import {house, sidewalk, drainage, road, pole, wires, tree, plantPot, room, ceilingLight, ceilingFan, desk, chair, armchairDesk, bench, cabinet, goodsShelf, bed, curtain, stall, barrier, sandbags, stake, concreteWall, excavator, windowAt, WALLS, STEEL, WOOD, DARKWOOD} from './modules.ts';

export type EnvCtx = {timeOfDay: string; weather: string};
export type Family = {key: string; id: string; layout: string; outdoor: boolean; describe: string; def: LocationDef; build: (L: Layout, R: Rand, c: EnvCtx) => void; legacySet?: string};

const night = (c: EnvCtx) => c.timeOfDay === 'night';

// ------------------------------------------------------------------ improved families (M4 staging data unchanged)
const barangayStreet: Family = {key: 'barangay_street/doorstep', id: 'barangay_street', layout: 'doorstep', outdoor: true, describe: 'barangay street at a house doorstep', def: M4_LOCATIONS['barangay_street/doorstep'],
  build(L, R, c) {
    road(L, -9, 9, 1.55, 6);
    sidewalk(L, -9, 9, -1, 1.15); drainage(L, -9, 9, 1.35);
    // the actor's house: door at x = 0, front at z = -1 (M4 doorstep)
    house(L, R, 0, -1, 2.8, {lit: night(c), name: 'home', h: 2.9});
    if (night(c)) {L.glow([0, 1.02, -.93], [.8, 1.9, .01], '#ffb469'); L.light([0, 1.2, -.4], '#ffaa5e', 2.4, 4.5);}
    let x = -1.4;
    while (x > -9) {const w = R.range(2.3, 3.1); house(L, R, x - w / 2, -1 - R.range(0, .25), w, {lit: night(c) && R.chance(.6), second: R.chance(.35), awning: R.chance(.3)}); x -= w + R.range(.05, .3);}
    house(L, R, 2.6, -1.1, 2.2, {lit: night(c), awning: true, wall: '#e6c9a8', name: 'corner-store'});
    L.sign([2.6, 2.45, -.62], 1.6, .34, '#c74b3a', '#ffffff', ['SARI-SARI STORE']);
    // side street gap (x 3.7..5.3) with a background lane; houses continue after it
    road(L, 3.7, 5.3, -9, -1); house(L, R, 6.8, -1, 2.6, {lit: night(c) && R.chance(.5), second: true});
    for (let z = -4; z > -12; z -= 3.4) {house(L, R, 2.4, z, 2.4, {d: 2.4}); house(L, R, 6.6, z, 2.4, {d: 2.4});}
    L.lanes.push({name: 'side-street', pts: [[4.5, 0, -10], [4.5, 0, -1.4]], width: 1.4});
    L.paths.push({name: 'sidewalk', pts: [[-6, 0, -.35], [3.4, 0, -.35]], width: .5});
    for (const px of [-6.5, -1.6, 3.4]) pole(L, px, 1.05);
    wires(L, -6.5, -1.6, 1.05); wires(L, -1.6, 3.4, 1.05);
    tree(L, R, -4.2, -.75, .9);
    for (const px of [-.75, .75]) plantPot(L, px, -.65);
    // street light (lit at night)
    L.cyl([-2.6, 1.9, 1.5], .06, 3.8, '#545a5e'); L.box([-2.25, 3.75, 1.5], [.7, .06, .08], '#545a5e');
    if (night(c)) {L.glow([-1.92, 3.68, 1.5], [.16, .05, .1], '#d9ecff'); L.light([-1.92, 3.5, 1.5], '#bcd7ff', 3, 9);}
    // laundry line (sways)
    L.box([-1.4, 2.25, -.85], [2.4, .01, .01], '#dddddd', {shadow: false});
    L.anim({kind: 'sway', pivot: [-1.4, 2.25, -.85], axis: 'x', amp: .06, freq: .9, phase: 1, prims: [-.8, -.3, .3, .7].map((dx, i) => ({t: 'box' as const, p: [dx, -.22, 0] as [number, number, number], s: [.3, .42, .01] as [number, number, number], c: ['#d86d6d', '#e8e2c8', '#6d9bd8', '#e8c86d'][i]}))});
    // generic campaign tarpaulins on a wire (no real names)
    L.box([0, 2.85, .4], [12, .012, .012], '#222222', {shadow: false});
    for (const [i, tx] of [-3.5, 3.6].entries()) L.sign([tx, 2.55, .4], 1.1, .55, i ? '#f2f2f2' : '#1f4fa0', i ? '#c4202b' : '#ffd23f', ['VOTE WISELY']);
  }};

const familyKitchen: Family = {key: 'family_kitchen/table', id: 'family_kitchen', layout: 'table', outdoor: false, describe: 'home kitchen with a dining table', def: M4_LOCATIONS['family_kitchen/table'],
  build(L, R, c) {
    const kw = R.pick([['#e3cfa6', '#cdb68a'], ['#cfe0d2', '#a9c4ae'], ['#f0d9c4', '#d9b79a'], ['#d8e2ea', '#b3c4d1']]);
    room(L, R, {w: 8, zBack: -2.2, zFront: 3, wall: kw[0], lower: kw[1], floor: R.pick([['#d9cfbd', '#b7aa94'], ['#c9d3d6', '#a9b5b9'], ['#e1d2b4', '#c9b28d']]), windows: [-1.6]});
    if (R.chance(.6)) plantPot(L, -2.5, -.9); if (R.chance(.5)) L.box([-.2, 1.9, -2.13], [.5, .38, .02], R.pick(['#e6c34b', '#7fb5d6', '#d98c7a']), {shadow: false});
    L.box([-3, 3, .4], [.1, 6, 5.2], '#d6be93'); L.collide('left-wall', 'wall', [-3.05, 0, -2.2], [-2.95, 6, 3]);
    // counter run: sink + two-burner stove + rice cooker + upper cabinets (right side of the back wall)
    L.box([1.9, .45, -1.85], [2.4, .9, .6], '#efe8da'); L.box([1.9, .92, -1.85], [2.5, .04, .64], '#9aa0a3');
    L.box([1.2, .9, -1.85], [.55, .05, .4], '#c8ced2'); L.cyl([1.2, 1.12, -2.05], .015, .35, STEEL);
    L.box([2.3, .97, -1.85], [.6, .08, .4], '#2b2b2b'); L.cyl([2.15, 1.02, -1.85], .09, .02, '#555'); L.cyl([2.45, 1.02, -1.85], .09, .02, '#555');
    L.cyl([2.85, 1.05, -1.85], .13, .22, '#f4f1ea'); L.sph([2.85, 1.17, -1.85], .11, '#e9e4da');
    L.box([1.9, 2.25, -2.0], [2.4, .7, .35], '#e6dcc8');
    L.collide('kitchen-counter', 'furniture', [.7, 0, -2.2], [3.1, .95, -1.53]);
    // plastic table + chairs (M4 anchor: table top centre (0, .785, -.3), 1.4 x .8)
    L.box([0, .76, -.3], [1.5, .04, .9], '#e4e1d6');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl([sx * .68, .38, -.3 + sz * .38], .028, .76, '#d8d4c8');
    L.collide('dining-table', 'furniture', [-.75, .72, -.75], [.75, .78, .15]);
    for (const [x, z] of [[-1.05, -.3], [1.05, -.3], [0, -1.0]]) chair(L, x, z, '#2f7bbf');
    // wall clock, calendar wall stays free (M4 wall anchor), electric fan, curtains
    L.cyl([.9, 2.35, -2.12], .17, .03, '#ffffff', {r: [Math.PI / 2, 0, 0]}); L.box([.9, 2.35, -2.1], [.01, .12, .01], INKC);
    L.cyl([-2.4, .5, -1.4], .04, 1.0, '#e8e8e8'); L.cyl([-2.4, 1.05, -1.33], .22, .06, '#d9e4ec', {r: [Math.PI / 2, 0, 0]});
    L.box([-1.6, 2.38, -2.09], [1.5, .08, .04], DARKWOOD);
    L.anim({kind: 'sway', pivot: [-1.6, 2.35, -2.06], axis: 'x', amp: .02, freq: .4, phase: 0, prims: [-.62, .62].map(dx => ({t: 'box' as const, p: [dx, -.45, 0] as [number, number, number], s: [.32, .9, .02] as [number, number, number], c: '#e9a7a0'}))});
    L.box([0, 2.6, -.3], [.01, .9, .01], '#222222'); L.glow([0, 2.12, -.3], [.12, .12, .12], '#ffe0a0');
    L.light([0, 2.05, -.3], '#ffc98a', night(c) ? 3.2 : 1.2, 6);
    void R;
  }};
const INKC = '#2d2a28';

const govOffice: Family = {key: 'gov_office/office_floor', id: 'gov_office', layout: 'office_floor', outdoor: false, describe: 'public service office with a front counter', def: M4_LOCATIONS['gov_office/office_floor'],
  build(L, R) {
    const ow = R.pick([['#c9d6cf', '#8fa39a'], ['#e5e0cf', '#b4a98a'], ['#d3dbe6', '#8d9db3']]);
    room(L, R, {w: 10, zBack: -2.6, zFront: 3, wall: ow[0], lower: ow[1], floor: R.pick([['#cfd3cc', '#b9beb6'], ['#d6cfc2', '#bdb3a2']]), windows: R.chance(.5) ? [-2.6, 3.0] : [-2.6, 1.5, 3.4]});
    L.sign([-.4, 2.68, -2.53], 1.6, .22, '#1f4d3c', '#ffffff', ['PUBLIC SERVICE OFFICE']);
    L.box([-.4, 2.1, -2.54], [1.5, .8, .04], '#9a7b55');
    for (const [x, y, cc] of [[-.85, 2.2, '#f4f1e6'], [-.45, 2.0, '#f7e7a6'], [-.05, 2.22, '#e6f0f7'], [.2, 1.98, '#f4f1e6']] as [number, number, string][]) L.box([x, y, -2.51], [.3, .36, .01], cc, {shadow: false});
    L.sign([1.4, 2.3, -2.53], .7, .35, '#2a3a52', '#ffd34d', ['NOW SERVING', '07']);
    for (const x of [-1.6, .2, 2.0]) {desk(L, x, -2.05, 1.2, .5); L.box([x + .2, .9, -2.15], [.38, .26, .03], '#2d3438'); if (Math.abs(x - .2) > .1) chair(L, x, -1.55, '#3e5f8a', 1);}
    for (const x of [3.6, 4.05]) cabinet(L, x, -2.25, .42, 1.3, '#8b9497');
    L.box([-3.4, 1.05, -2.53], [1.0, 2.1, .05], '#6b5440');
    // service counter (M4 anchor: top (0, .8, .22), 2.6 x .5)
    L.box([0, .39, .35], [2.8, .78, .22], '#5f7d73'); L.box([0, .8, .22], [2.9, .05, .55], '#d9c9a8');
    L.collide('service-counter', 'furniture', [-1.45, 0, -.05], [1.45, .83, .5]);
    L.cyl([.95, .87, .2], .025, .1, '#3a2a22'); L.box([1.12, .82, .2], [.14, .015, .1], '#7a1f1f');
    // queue chairs along the left wall (waiting area) + plants
    for (let i = 0; i < 4; i++) chair(L, -4.4, -1.2 + i * .55, '#c45a42', 1);
    L.collide('waiting-chairs', 'furniture', [-4.65, 0, -1.45], [-4.15, .95, .95]);
    plantPot(L, 4.4, -1.4); plantPot(L, -2.9, -2.2);
    for (const x of [-1.5, 1.5]) ceilingLight(L, x, -.6, 3.2, 1.8);
    ceilingFan(L, R, 0, -1.4, 3.2);
    L.paths.push({name: 'office-aisle', pts: [[-3.4, 0, -1.2], [3.2, 0, -1.2]], width: .5});
  }};

const riverbank: Family = {key: 'riverbank/default', id: 'riverbank', layout: 'default', outdoor: true, describe: 'muddy riverbank with a project sign', def: M4_LOCATIONS['riverbank/default'],
  build(L, R, c) {
    L.box([0, -.02, 2], [40, .04, 12], '#82745c', {shadow: false});
    L.box([0, .01, -4.2], [40, .04, 5], '#476f79', {shadow: false}); L.module('river');
    L.box([0, .12, -1.6], [40, .28, .9], '#6d6450', {r: [.25, 0, 0]});                                  // embankment edge
    for (let i = 0; i < 22; i++) L.sph([(i - 11) * .62 + R.range(-.1, .1), .12, -1.7 + R.range(-.25, .2)], R.range(.1, .22), R.pick(['#8a8579', '#77736a', '#9a9488']), {shadow: false});
    for (let i = 0; i < 14; i++) {const gx = R.range(-6, 6), gz = R.range(-1.2, 2.5); if (Math.abs(gx) < 1.4 && gz > -.4) continue; for (let k = 0; k < 4; k++) L.box([gx + R.range(-.08, .08), .12, gz + R.range(-.08, .08)], [.02, .24, .02], '#6f8f43', {r: [R.range(-.3, .3), 0, R.range(-.3, .3)], shadow: false});}
    // far bank: stilt houses + trees (background layer)
    for (let x = -9; x < 9; x += R.range(2.2, 3)) {house(L, R, x, -7.2, 2, {h: 2.2, d: 1.8, door: R.chance(.5) ? 0 : null, lit: night(c) && R.chance(.4)}); for (const s of [-1, 1]) L.cyl([x + s * .8, .3, -7.1], .05, .9, '#6b4e35');}
    tree(L, R, -4.6, -1.0, 1.1); tree(L, R, 4.2, -.6, .9, 'banana'); tree(L, R, -6.8, .8, 1.2);
    // bamboo fence along the left
    for (let z = -1; z < 2.5; z += .25) L.cyl([-3.2, .5, z], .03, 1.0, '#b9a36a');
    L.box([-3.2, .8, .75], [.04, .04, 3.5], '#a79157');
    // M4 sign anchor (.95, 1.35, -.153): the plan's sign prop is drawn there; its posts are part of the prop
    L.paths.push({name: 'river-path', pts: [[-2.8, 0, -.95], [2.8, 0, -.95]], width: .5});
    L.lanes.push({name: 'far-road', pts: [[-9, 0, -9.2], [9, 0, -9.2]], width: 1.6}); road(L, -10, 10, -10, -8.4);
    if (c.weather !== 'clear') L.module('puddles');
  }};

// ------------------------------------------------------------------ rebuilt V4 family (removes the V4 set's fixed sign text)
const floodedStreet: Family = {key: 'flooded_street/default', id: 'flooded_street', layout: 'default', outdoor: true, describe: 'flooded street in heavy rain', def: M4_LOCATIONS['flooded_street/default'],
  build(L, R) {
    L.box([0, -.02, -5], [40, .04, 40], '#655e54', {shadow: false});
    for (const side of [-1, 1]) {
      // houses on both sides FACE the street (front toward x = 0)
      for (let i = 0; i < 5; i++) {const m = L.mark(); house(L, R, 0, 0, 2.8, {h: R.range(2.6, 3.2), d: 2.4, door: R.chance(.6) ? 0 : null, second: R.chance(.4), wall: R.pick(WALLS), lit: R.chance(.3)}); L.place(m, side * (2.45 + (i % 2) * .15), -2.6 - i * 3.0, -side * Math.PI / 2);}
      L.box([side * 2.05, .13, -6], [.42, .26, 21], '#8d8779');
      for (const z of [-1.2, -7.2, -13.2]) pole(L, side * 1.95, z, 3.9);
      wires(L, side * 1.95 - .01, side * 1.95 + .01, -6, 3.85);
    }
    L.box([-1.9, 1.25, -1.3], [1.0, 1.8, .7], '#9c9374'); L.collide('kiosk', 'building', [-2.4, 0, -1.65], [-1.4, 2.25, -.95]);
    L.box([-1.9, 2.2, -1.2], [1.2, .08, 1.0], '#8e5b50'); L.box([-1.9, 1.42, -.94], [.8, .55, .04], '#353e3c');
    for (let k = -.36; k <= .36; k += .12) L.box([-1.9 + k, 1.42, -.9], [.03, .58, .03], '#77766d', {shadow: false});
    const tri = L.mark(); L.box([0, .55, 0], [.9, .55, .5], '#2f6fb0'); L.box([.55, .7, 0], [.3, .2, .45], '#d8d8d2'); for (const [wx, wz] of [[-.3, .28], [.3, .28], [-.3, -.28]]) L.cyl([wx, .2, wz], .2, .08, '#1e1e1e', {r: [Math.PI / 2, 0, 0]}); L.box([-.1, 1.05, 0], [1.1, .05, .7], '#2f6fb0'); L.collideBox('tricycle', 'vehicle', [0, .6, 0], [1.2, 1.2, .8]); L.place(tri, 1.6, -3.4, -.2); L.module('tricycle');
    L.box([0, 2.25, -4], [5.2, .012, .012], '#222222', {shadow: false});
    L.anim({kind: 'sway', pivot: [0, 2.25, -4], axis: 'x', amp: .1, freq: 1.2, phase: 0, prims: [-1.7, -1.1, -.5, .2, 1.1, 1.7].map((dx, i) => ({t: 'box' as const, p: [dx, -.36, 0] as [number, number, number], s: [.42, .55, .035] as [number, number, number], c: ['#b4b6b1', '#8d6b71', '#658b9c'][i % 3]}))});
    L.module('water'); L.module('debris'); L.module('rain');
    L.paths.push({name: 'wading-lane', pts: [[-1.05, 0, -7.5], [-1.05, 0, -2.0]], width: .5});
  }};

// ------------------------------------------------------------------ new families
const def = (o: Partial<LocationDef> & Pick<LocationDef, 'marks' | 'anchors' | 'subjects'>, set: string, light = 'street', surface = 'floor', amb: string | null = null): LocationDef =>
  ({set, lightingEnv: light, surface, ambience: amb ? [{id: amb, gain: .3}] : [], ...o});

const sariSari: Family = {key: 'sari_sari_store/default', id: 'sari_sari_store', layout: 'default', outdoor: true, describe: 'neighbourhood sari-sari store window with a counter',
  def: def({marks: {left: {pos: [-.75, 0, .35]}, center: {pos: [0, 0, .2]}, right: {pos: [.75, 0, .3]}, background: {pos: [0, 0, -1.18]}, offscreen: {pos: [2.6, 0, .6]}},
    anchors: {counter: {type: 'counter', center: [0, 1.0, -.82], size: [1.5, .22], access: [[0, 0, -.45], [.55, 0, -.45], [-.55, 0, -.45], [0, 0, -1.18], [.5, 0, -1.18], [-.5, 0, -1.18]]}, ground: {type: 'ground', center: [1.1, .03, .1], size: [.8, .6], access: [[.8, 0, .3]]}},
    subjects: {store: [0, 1.35, -1.1], counter: [0, 1.05, -.82], street: [0, 1.2, 1.2]}, entrance: [-2.6, 0, .8], path: [[-2.3, 0, .8], [2.3, 0, .8]], interior: [0, 1.3, -2.4]}, 'sari_sari_store', 'street', 'concrete', 'amb_night'),
  build(L, R, c) {
    L.box([0, -.02, 2], [24, .04, 10], '#7b776f', {shadow: false}); sidewalk(L, -8, 8, -.9, .9); drainage(L, -8, 8, 1.1); road(L, -8, 8, 1.35, 5);
    // store: lower wall + counter ledge, upper wall, pillars; window with grille; interior shelves
    const W = 2.6, z = -.9;
    L.module('sari-sari-store');
    L.box([0, .45, z - .05], [W, .9, .12], '#e6c9a8'); L.box([0, 1.0, z + .02], [1.7, .05, .32], WOOD);
    L.box([0, 2.55, z - .05], [W, .9, .12], '#e6c9a8');
    for (const s of [-1, 1]) L.box([s * (W / 2 - .2), 1.5, z - .05], [.4, 3, .12], '#d9b896');
    // grille with an open serving gap in the middle (the vendor's face stays readable)
    for (let k = -.82; k <= .82; k += .12) if (Math.abs(k) > .38) L.box([k, 1.55, z + .04], [.018, 1.05, .018], STEEL, {shadow: false});
    for (const sd of [-1, 1]) L.box([sd * .4, 1.55, z + .04], [.04, 1.05, .04], STEEL, {shadow: false});
    L.box([0, 3.0, z - 1.1], [W + .4, .06, 2.6], R.pick(['#7d8790', '#9a5a3f']), {r: [.12, 0, 0]});
    L.box([0, 1.5, z - 2.0], [W, 3, .1], '#cdb28f'); L.box([-W / 2, 1.5, z - 1], [.1, 3, 2], '#cdb28f'); L.box([W / 2, 1.5, z - 1], [.1, 3, 2], '#cdb28f');
    goodsShelf(L, R, 0, z - 1.8, 2.2, 1.9, 4);
    for (let k = -.6; k <= .6; k += .3) L.anim({kind: 'sway', pivot: [k, 2.05, z - .05], axis: 'x', amp: .05, freq: .8, phase: k * 3, prims: [{t: 'box', p: [0, -.25, 0], s: [.09, .5, .01], c: R.pick(['#e0423a', '#f2c443', '#3d7fc4', '#ffffff'])}]});
    L.sign([0, 2.62, z + .03], 2.2, .42, '#c74b3a', '#ffffff', ['SARI-SARI STORE']);
    L.glow([0, 2.0, z - 1.95], [.15, .15, .15], '#ffe3a8'); L.light([0, 1.9, z - .6], '#ffc77a', night(c) ? 2.4 : 1.2, 4);
    L.collide('store-back', 'wall', [-W / 2, 0, z - 2.05], [W / 2, 3.1, z - 1.95]);
    for (const sd of [-1, 1]) L.collide(`store-side${sd}`, 'wall', [sd * W / 2 - .2, 0, z - 2.05], [sd * W / 2 + .2, 3.1, z + .05]);
    L.collide('store-front-wall', 'wall', [-W / 2, 0, z - .11], [W / 2, .9, z + .01]);
    L.collide('store-lintel', 'wall', [-W / 2, 2.1, z - .11], [W / 2, 3.1, z + .01]);
    L.collide('store-roof', 'structure', [-W / 2 - .2, 2.9, z - 2.4], [W / 2 + .2, 3.1, z + .4]);
    L.collide('store-counter', 'furniture', [-.85, 0, z - .2], [.85, 1.03, z + .2]);
    // soft-drink crates + bench + neighbours + tree + pole
    for (let i = 0; i < 2; i++) {L.box([1.75, .14 + i * .27, -.55], [.5, .26, .36], '#d33f35'); for (let k = 0; k < 6; k++) L.cyl([1.6 + (k % 3) * .14, .32 + i * .27, -.62 + Math.floor(k / 3) * .14], .025, .12, '#3d2a1e', {shadow: false});}
    L.collide('crates', 'prop', [1.5, 0, -.73], [2.0, .55, -.37]);
    bench(L, -1.95, -.55, 1.2, '#4f7fb0');
    house(L, R, -4.1, -1.0, 2.6, {lit: night(c), second: R.chance(.5)}); house(L, R, 4.2, -1.2, 2.4, {lit: night(c), door: null});
    tree(L, R, 2.9, -2.6, 1.0); pole(L, -2.6, .9); wires(L, -6, -2.6, .9);
    // no walking path / traffic here: the street is between the camera and the store (it would cover the story)
  }};

const market: Family = {key: 'market/default', id: 'market', layout: 'default', outdoor: true, describe: 'open-air wet and dry market aisle',
  // the front stall is slim (0.5 m): the vendor (just behind it) and a customer (front access) both reach its middle
  def: def({marks: {left: {pos: [-.8, 0, .35]}, center: {pos: [0, 0, .25]}, right: {pos: [.8, 0, .3]}, background: {pos: [0, 0, -.92]}, offscreen: {pos: [2.6, 0, .5]}},
    anchors: {stall: {type: 'counter', center: [0, .63, -.55], size: [1.6, .4], access: [[0, 0, -.2], [.4, 0, -.2], [-.4, 0, -.2], [.6, 0, -.2], [-.6, 0, -.2], [0, 0, -.92], [.6, 0, -.92], [-.6, 0, -.92]]}},
    subjects: {stall: [0, .85, -.55], market: [0, 1.4, -2]}, entrance: [-2.6, 0, .6], path: [[-2.4, 0, .5], [2.4, 0, .5]], interior: [0, 1.4, -3]}, 'market', 'street', 'concrete', 'amb_night'),
  build(L, R) {
    L.box([0, -.02, -2], [24, .04, 16], '#6c675d', {shadow: false}); L.module('market-floor');
    for (let x = -6; x <= 6; x += 1.5) L.box([x, -.005, -2], [.04, .01, 16], '#57534b', {shadow: false});   // floor joints (contrast)
    stall(L, R, 0, -.55, 1.9, .5); stall(L, R, -2.3, -.95, 1.8); stall(L, R, 2.3, -.85, 1.8);
    for (const x of [-2.6, 0, 2.6]) stall(L, R, x + R.range(-.2, .2), -4.0, 1.9);
    for (const x of [-4.6, 4.6]) stall(L, R, x, -2.3, 1.7);
    // hanging bulbs, crates, buckets, scale
    for (const x of [-2.3, 0, 2.3]) {L.box([x, 2.6, -.7], [.01, .5, .01], '#222222', {shadow: false}); L.glow([x, 2.32, -.7], [.1, .1, .1], '#ffe7b0');}
    L.light([0, 2.2, -.4], '#ffdca0', 1.4, 5);
    for (let i = 0; i < 6; i++) L.box([R.range(-3.6, 3.6), .15, R.range(-2.6, -1.8)], [.45, .3, .32], R.pick(['#3a78b5', '#d84c3a', '#e6c34b', '#5a9a4a']));
    L.box([.75, .68, -.55], [.16, .1, .16], '#e8e8e8'); L.box([.75, .76, -.55], [.2, .02, .2], '#c8ccd0');
    L.sign([-2.3, 2.62, -.95], 1.1, .28, '#2f6db5', '#ffffff', ['GULAY']); L.sign([2.3, 2.62, -.85], 1.1, .28, '#d8572f', '#ffffff', ['PRUTAS']);
    L.paths.push({name: 'aisle', pts: [[-3.5, 0, -2.4], [3.5, 0, -2.4]], width: .6});
    L.lanes.push({name: 'back-road', pts: [[-10, 0, -7.5], [10, 0, -7.5]], width: 1.6}); road(L, -10, 10, -8.4, -6.6);
    house(L, R, -5, -9, 3, {h: 3.4, second: true}); house(L, R, 0, -9.2, 3.4, {h: 3.6, awning: true}); house(L, R, 5, -9, 3, {h: 3.2});
  }};

const classroom: Family = {key: 'classroom/default', id: 'classroom', layout: 'default', outdoor: false, describe: 'public-school classroom with a blackboard and armchairs',
  def: def({marks: {left: {pos: [-.7, 0, .1]}, center: {pos: [0, 0, -.2]}, right: {pos: [.75, 0, .1]}, background: {pos: [-.2, 0, -1.4]}, offscreen: {pos: [2.6, 0, .3]}},
    anchors: {desk: {type: 'table', center: [1.05, .76, -.95], size: [1.1, .55], access: [[.55, 0, -.95], [1.05, 0, -.45]]}, wall: {type: 'wall', center: [-.4, 1.45, -2.13], size: [2.2, .9], access: [[-.4, 0, -1.6]]}},
    subjects: {blackboard: [-.4, 1.7, -2.15], classroom: [0, 1.3, -1], desk: [1.05, .85, -.95]}, entrance: [-2.8, 0, .2], path: [[-2.4, 0, .4], [2.4, 0, .4]], interior: [0, 1.4, -2]}, 'classroom', 'street', 'floor', 'amb_room'),
  build(L, R) {
    const cw = R.pick([['#f1e4bf', '#8fb38a'], ['#f3e9d2', '#d0a35b'], ['#e9f0dc', '#7fa3c2']]);
    room(L, R, {w: 9, zBack: -2.2, zFront: 4, wall: cw[0], lower: cw[1], floor: R.pick([['#b8a88c', '#a69679'], ['#c2b6a0', '#ab9f88']]), windows: [3.3, -3.6]});
    for (let i = 0; i < 5; i++) L.box([-3.6 + i * .35 + R.range(-.05, .05), 2.75, -2.12], [.3, .3, .01], R.pick(['#e0423a', '#f2c443', '#3d7fc4', '#5aa457', '#f08a3c']), {shadow: false});
    L.box([-.4, 1.65, -2.13], [3.2, 1.25, .06], '#6b4f35'); L.box([-.4, 1.65, -2.1], [3.0, 1.1, .02], '#2f5b46'); L.module('blackboard');
    L.sign([-.4, 1.88, -2.08], 1.6, .36, '#2f5b46', '#f4f4ea', ['Good morning, class!']);
    L.sign([-.4, 1.45, -2.08], 1.0, .3, '#2f5b46', '#f4f4ea', ['2 + 3 = 5']);
    L.box([-.4, 1.0, -2.05], [3.0, .04, .08], '#6b4f35');
    desk(L, 1.05, -.95, 1.1, .55, .76, '#7d5a3c', 'teacher-desk');
    L.box([1.25, .82, -.95], [.25, .06, .18], '#d4473a'); L.box([.85, .8, -.9], [.3, .02, .22], '#f4f1e6');
    for (const sx of [-1, 1]) for (let row = 0; row < 3; row++) for (let k = 0; k < 2; k++) armchairDesk(L, sx * (2.0 + k * .8), -.6 + row * 1.0);
    L.sign([3.0, 2.2, -2.12], 1.2, .7, '#f7d14b', '#2d2a28', ['CLASS RULES', 'Listen - Share - Be kind']);
    for (const x of [-2.6, 2.6]) ceilingFan(L, R, x, -.3, 3.15);
    ceilingLight(L, 0, -.8, 3.15, 1.6);
    L.box([-3.6, 1.05, -2.15], [.9, 2.1, .05], '#7a5a3c');
    L.paths.push({name: 'back-aisle', pts: [[-3.2, 0, -1.6], [3.4, 0, -1.6]], width: .4});
  }};

const hospital: Family = {key: 'hospital_ward/default', id: 'hospital_ward', layout: 'default', outdoor: false, describe: 'public hospital ward with beds and privacy curtains',
  def: def({marks: {left: {pos: [-.75, 0, .2]}, center: {pos: [0, 0, .1]}, right: {pos: [.8, 0, .2]}, background: {pos: [.2, 0, -1.5]}, offscreen: {pos: [2.7, 0, .4]}},
    anchors: {bedside: {type: 'table', center: [-1.5, .72, -.95], size: [.45, .4], access: [[-1.0, 0, -.6]]}, station: {type: 'counter', center: [2.3, .95, -1.1], size: [1.4, .45], access: [[2.3, 0, -.55], [1.7, 0, -.55]]}},
    subjects: {ward: [0, 1.3, -1.2], bed: [-2.3, .7, -1.3], station: [2.3, 1.05, -1.1]}, entrance: [-2.9, 0, .4], path: [[-2.4, 0, .6], [2.4, 0, .6]], interior: [0, 1.4, -2]}, 'hospital_ward', 'street', 'floor', 'amb_room'),
  build(L, R) {
    const hw = R.pick([['#dcebe3', '#9cc9b5'], ['#e8eef2', '#a7c4d6'], ['#f0ece0', '#b9d3c0']]);
    room(L, R, {w: 9, zBack: -2.3, zFront: 4, wall: hw[0], lower: hw[1], floor: R.pick([['#e4e6e2', '#d3d7d2'], ['#e2e0d8', '#cfcabd']]), windows: [-2.3, .4]});
    if (R.chance(.6)) plantPot(L, 3.9, .2);
    bed(L, -2.1, -1.3, {rail: true, blanket: '#8fb3c9'}); bed(L, -3.6, -1.3, {rail: true, blanket: '#c9b48f'});
    curtain(L, R, -2.85, -.7, 1.4); curtain(L, R, -1.3, -2.0, .9, '#bcd8c4');
    L.box([-1.5, .36, -.95], [.45, .72, .4], '#eeeeea'); L.collide('bedside-cabinet', 'furniture', [-1.73, 0, -1.15], [-1.27, .74, -.75]);
    L.cyl([-1.55, .9, -1.6], .015, 1.8, '#c8ced2'); L.box([-1.55, 1.75, -1.6], [.25, .015, .015], '#c8ced2'); L.box([-1.45, 1.6, -1.6], [.1, .18, .04], '#e9f2f7');
    L.box([2.3, .47, -1.1], [1.5, .95, .45], R.pick(['#b9d6df', '#c9dcc4'])); L.box([2.3, .97, -1.1], [1.6, .05, .55], '#f0f0ea');
    L.collide('nurse-station', 'furniture', [1.5, 0, -1.4], [3.1, 1.0, -.82]);
    L.sign([2.3, 2.35, -2.27], 1.4, .3, '#2f7a6a', '#ffffff', ["NURSES' STATION"]);
    L.box([2.0, 1.03, -1.2], [.3, .2, .03], '#2d3438'); L.cyl([2.7, 1.05, -1.15], .04, .12, '#7fb5d6');
    L.box([3.9, .5, -1.7], [.55, .5, .5], '#4a4f55'); L.cyl([3.9, .25, -1.45], .22, .03, '#2d2d2d', {r: [0, 0, Math.PI / 2]}); L.module('wheelchair');
    for (const x of [-2, 1.5]) ceilingLight(L, x, -.8, 3.2, 1.7);
    L.paths.push({name: 'ward-aisle', pts: [[-1.0, 0, -.45], [3.6, 0, -.45]], width: .5});
  }};

const polling: Family = {key: 'polling_area/default', id: 'polling_area', layout: 'default', outdoor: false, describe: 'school room used as a voting area (registration table, voting tables, ballot box)',
  def: def({marks: {left: {pos: [-.75, 0, .3]}, center: {pos: [0, 0, .2]}, right: {pos: [.8, 0, .3]}, background: {pos: [0, 0, -1.35]}, offscreen: {pos: [2.7, 0, .5]}},
    anchors: {table: {type: 'counter', center: [0, .78, -.75], size: [1.8, .5], access: [[0, 0, -.25], [.6, 0, -.25], [-.6, 0, -.25], [0, 0, -1.3]]}},
    subjects: {table: [0, .95, -.75], booths: [-2.4, 1.0, -1.2], ballot_box: [.75, 1.0, -.75], room: [0, 1.3, -1.2]}, entrance: [-2.8, 0, .5], path: [[-2.5, 0, .6], [2.5, 0, .6]], interior: [0, 1.4, -2]}, 'polling_area', 'street', 'floor', 'amb_room'),
  build(L, R) {
    const pw = R.pick([['#efe6cf', '#c9b37f'], ['#e6eee0', '#9dbb88'], ['#f2e3d6', '#c79a7a']]);
    room(L, R, {w: 9, zBack: -2.2, zFront: 4, wall: pw[0], lower: pw[1], floor: R.pick([['#bfb6a2', '#ada38f'], ['#c6c0b2', '#b0a996']]), windows: [-3.4, 3.4]});
    desk(L, 0, -.75, 1.9, .55, .76, '#8a6544', 'registration-table');
    L.box([0, .45, -.48], [1.9, .6, .02], '#ffffff');
    L.box([.75, .93, -.75], [.38, .32, .32], '#f4f4f0'); L.box([.75, 1.1, -.75], [.2, .01, .03], '#2d2a28'); L.module('ballot-box');
    L.box([-.45, .79, -.7], [.5, .02, .3], '#f4f1e6');
    for (const x of [-2.25, -1.3, 1.45, 2.4].slice(0, R.chance(.5) ? 4 : 3)) {desk(L, x, -1.65, .85, .45, .76, '#9c7a50', 'voting-table'); L.box([x, 1.0, -1.88], [.8, .45, .02], '#c8a878'); for (const sd of [-1, 1]) L.box([x + sd * .4, 1.0, -1.7], [.02, .45, .35], '#c8a878'); chair(L, x, -1.2, R.pick(['#3e5f8a', '#c45a42']), 1);}
    L.sign([0, 2.5, -2.17], 1.8, .35, '#1f4fa0', '#ffffff', ['VOTING AREA']);
    L.sign([3.2, 2.2, -2.17], 1.0, .45, '#ffffff', '#1f4fa0', ['PLEASE', 'FORM A LINE']);
    for (let i = 0; i < 4; i++) L.cyl([2.0 + i * .5, .45, .4], .03, .9, '#b9b9b3'); L.box([2.75, .85, .4], [1.5, .03, .03], '#c4202b', {shadow: false});
    L.collide('queue-rope', 'structure', [1.95, 0, .35], [3.55, .9, .45]);
    ceilingFan(L, R, 0, -.4, 3.15); ceilingLight(L, -2, -.8, 3.15, 1.5); ceilingLight(L, 2, -.8, 3.15, 1.5);
  }};

const floodControlBase: Family = {key: 'flood_control_site/default', id: 'flood_control_site', layout: 'default', outdoor: true, describe: 'unfinished flood-control wall at a riverbank (construction site)',
  def: def({marks: {left: {pos: [-.7, 0, .45]}, center: {pos: [0, 0, .3]}, right: {pos: [.75, 0, .4]}, background: {pos: [-.4, 0, -.6]}, offscreen: {pos: [2.8, 0, .7]}},
    anchors: {sign: {type: 'sign', center: [1.45, 1.35, -.45], size: [1.0, .58], access: [[1.05, 0, -.05]]}, ground: {type: 'ground', center: [-.6, .03, -.2], size: [2.4, .6], access: [[-.6, 0, .2]]}},
    subjects: {site: [0, 1.1, -1.5], wall: [-.5, 1.0, -1.6], river: [0, .4, -4], riverbank: [-1.35, .72, -1.1]}, entrance: [-2.8, 0, .8], path: [[-2.4, 0, .9], [2.4, 0, .9]], interior: [0, 1.0, -3]}, 'flood_control_site', 'riverbank', 'mud', 'rain'),
  build(L, R, c) {siteBase(L, R, c, true);}};
function siteBase(L: Layout, R: Rand, c: EnvCtx, wall: boolean) {
    L.box([0, -.02, 2], [40, .04, 12], '#7e705a', {shadow: false});
    L.box([0, .01, -5.2], [40, .04, 5], '#4a6e76', {shadow: false}); L.module('river');
    if (wall) {concreteWall(L, R, -.6, -1.9, 6.4, 1.3, .45); concreteWall(L, R, 5.6, -2.0, 4, 1.3, .2);}
    else {L.box([0, .12, -2.4], [40, .28, .9], '#6d6450', {r: [.25, 0, 0]}); for (let i = 0; i < 16; i++) L.sph([(i - 8) * .7 + R.range(-.1, .1), .12, -2.5 + R.range(-.2, .2)], R.range(.1, .2), R.pick(['#8a8579', '#77736a']), {shadow: false});}
    for (let i = 0; i < 7; i++) stake(L, -2.6 + i * .75 + R.range(-.05, .05), -1.2 + R.range(-.08, .08));
    barrier(L, -2.2, .1, .2); barrier(L, 2.6, -.2, -.3);
    sandbags(L, R, -3.4, -1.0); sandbags(L, R, 3.4, -1.25, 5);
    excavator(L, 4.4, -3.6, .6);
    for (let i = 0; i < 5; i++) L.box([-4 + i * .4, .05 + (i % 2) * .05, -2.6], [.12, .1, 2.2], '#8a7a62', {r: [0, .1 * i, 0]});
    L.module('rebar-pile');
    for (let i = 0; i < 9; i++) L.sph([R.range(-5, 5), .03, R.range(-.8, 2.6)], R.range(.25, .55), c.weather !== 'clear' ? '#4f5a5a' : '#6f6553', {s: [R.range(.3, .6), .01, R.range(.2, .4)], shadow: false});
    tree(L, R, -5.6, -.6, 1.1); tree(L, R, 6.2, .8, .9, 'banana');
    for (let x = -9; x < 9; x += R.range(2.2, 3)) house(L, R, x, -8.6, 2, {h: 2.2, d: 1.8, door: R.chance(.5) ? 0 : null});
    L.lanes.push({name: 'embankment-road', pts: [[-10, 0, -10.6], [10, 0, -10.6]], width: 1.6}); road(L, -11, 11, -11.4, -9.8);
    L.paths.push({name: 'site-path', pts: [[-2.5, 0, -.9], [3.0, 0, -.9]], width: .5});
}
const floodControl: Family = {...floodControlBase};

/** Unfinished bridge variant (piers in the river, deck stops mid-span). */
const bridgeSite: Family = {...floodControl, key: 'flood_control_site/bridge', layout: 'bridge', describe: 'unfinished bridge at a river crossing (construction site)',
  def: {...floodControl.def, subjects: {...floodControl.def.subjects, bridge: [0, 1.6, -4.5]}},
  build(L, R, c) {
    siteBase(L, R, c, false);
    for (let i = 0; i < 4; i++) {const x = -3 + i * 2.2; L.box([x, 1.2, -4.6], [.5, 2.4, .6], '#b1aea6'); L.collide(`pier${i}`, 'structure', [x - .25, 0, -4.9], [x + .25, 2.4, -4.3]); for (let k = -1; k <= 1; k++) L.cyl([x + k * .15, 2.7, -4.6], .015, .6, '#7a4a32', {shadow: false});}
    L.box([-1.9, 2.5, -4.6], [3.0, .25, 1.4], '#bdb9b0'); L.collide('deck', 'structure', [-3.4, 2.37, -5.3], [-.4, 2.63, -3.9]);
    L.module('bridge-piers-deck');
  }};

export const FAMILIES: Family[] = [barangayStreet, familyKitchen, govOffice, riverbank, floodedStreet, sariSari, market, classroom, hospital, polling, floodControl, bridgeSite];
/** Legacy families kept with their V4 / M4 set (bedroom, explainer space) + coarse colliders. */
export const LEGACY_KEEP: Record<string, (L: Layout) => void> = {
  'bedroom/default': L => {L.collide('bed', 'furniture', [-2.6, 0, -2.4], [-.7, .8, -.4]); L.collide('nightstand', 'furniture', [-.55, 0, -2.3], [-.15, .66, -2.0]); L.collide('back-wall', 'wall', [-5, 0, -2.6], [5, 3.2, -2.45]);},
  'mind_space/default': () => {},
};
export const FAMILY = Object.fromEntries(FAMILIES.map(f => [f.key, f]));
/** V5.4 staging library: M4 locations + the new families (same LocationDef shape; staging code unchanged). */
export const LOCATIONS54: Record<string, LocationDef> = {...M4_LOCATIONS, ...Object.fromEntries(FAMILIES.map(f => [f.key, f.def]))};

export function buildLayout(key: string, seed: number, ctx: EnvCtx): Layout {
  const L = new Layout(key, seed), R = new Rand(seed ^ 0x5a17);
  const f = FAMILY[key];
  if (f) f.build(L, R, ctx); else if (LEGACY_KEEP[key]) LEGACY_KEEP[key](L); else throw Error(`no V5.4 environment for location ${key}`);
  return L;
}
void [windowAt, WOOD, DARKWOOD, bench, cabinet];
