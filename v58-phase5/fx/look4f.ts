// V5.8 Phase 4F - cinematic look: motivated lighting rig, shot-aware grade, environment AO / surface decals, deterministic effects.
// PURE and deterministic: the pipeline computes the per-shot look from (environment, time of day, beat mood, shot role, quality) and writes it
// into the story; the renderer only applies it. Same environment + time of day => same base rig (lighting continuity); the beat mood may only
// nudge the rig / grade inside fixed bounds (see BOUNDS, tested). No randomness at render time.
type V3 = [number, number, number];
export type Quality = 'off' | 'low' | 'high';
export type Dir = {p: V3; c: string; i: number; shadow?: boolean; spot?: {target: V3; angle: number; penumbra: number}};
export type Rig = {name: string; background: string; fog: {c: string; near: number; far: number} | null; ambient: {c: string; i: number}; hemi: {sky: string; ground: string; i: number};
  key: Dir; fill: Dir; rim: Dir; extra: Dir[]; practicals: {p: V3; c: string; i: number; d: number}[]};
export type Grade = {brightness: number; contrast: number; saturate: number; tint: {c: string; a: number}; vignette: number; lift: {c: string; a: number}};
export type Effect = {type: 'dust' | 'shaft' | 'floor-pool' | 'cycle-trail' | 'cycle-pulse' | 'scarcity-drift'; params: Record<string, unknown>; vol: {c: V3; s: V3}[]; decor?: boolean};

export const BOUNDS = {brightness: [.84, 1.05], contrast: [.95, 1.12], saturate: [.84, 1.1], tintA: .14, vignette: .22, liftA: .08, keyScale: [.85, 1.1]} as const;
export const MOOD = (emotion: string) => (['sad', 'worried', 'anxious', 'afraid', 'tired', 'angry', 'shocked'].includes(emotion) ? 'tense' : ['hopeful', 'happy', 'determined', 'proud', 'relieved'].includes(emotion) ? 'warm' : 'neutral');

const EXT_DAY = (fog: [number, number]): Rig => ({name: 'exterior-day', background: '#a9c4d8', fog: {c: '#a9c4d8', near: fog[0], far: fog[1]}, ambient: {c: '#fff6ea', i: .42}, hemi: {sky: '#cfe3f5', ground: '#8a7a62', i: .55},
  key: {p: [-4, 7, 5], c: '#fff0d6', i: 2.15, shadow: true}, fill: {p: [5, 3, 4], c: '#bcd3ee', i: .34}, rim: {p: [1, 5, -5], c: '#fff2d0', i: .62}, extra: [], practicals: []});
/** Base rig per environment + time of day (the continuity unit). */
export function baseRig(env: string, tod: string): Rig {
  if (env === 'site') return {...EXT_DAY([11, 36]), name: 'site-day'};
  if (env === 'store') return {...EXT_DAY([12, 38]), name: 'store-day'};
  if (env === 'door') return {...EXT_DAY([12, 38]), name: 'street-day'};
  if (env === 'home' && tod === 'night') return {name: 'kitchen-evening', background: '#1b2133', fog: null, ambient: {c: '#8796c4', i: .16}, hemi: {sky: '#2b3654', ground: '#4a3424', i: .2},
    // KEY = the pendant lamp as a soft SPOT pool over the table / chairs (pages, wallet, faces stay readable; walls fall off into evening)
    // placed IN FRONT of the actors (lamp colour, not the lamp's exact position): toon shading needs a frontal key or front-facing pages / wallet fall into the dark band
    key: {p: [-.2, 2.3, 1.7], c: '#ffc285', i: 16, shadow: true, spot: {target: [-.45, .7, -.4], angle: .9, penumbra: .9}},
    fill: {p: [3, 1.6, 3], c: '#ffcf96', i: .2},                              // warm bounce from the counter lamp side
    rim: {p: [-1.6, 2.1, -3.2], c: '#7f9ccf', i: .75},                        // cool evening light through the window behind
    extra: [{p: [-2.6, 2.0, -2.8], c: '#6f8fc9', i: .35}], practicals: [{p: [0, 1.95, -.3], c: '#ffbf7a', i: 1.6, d: 4.5}, {p: [2.8, 1.45, -1.7], c: '#ffc98a', i: .8, d: 3.5}]};
  if (env === 'home') return {name: 'kitchen-day', background: '#d9cdb8', fog: null, ambient: {c: '#fff4e6', i: .5}, hemi: {sky: '#f1ebe0', ground: '#b9a88e', i: .35},
    key: {p: [-3, 4, 3], c: '#ffe9cc', i: 1.7, shadow: true}, fill: {p: [4, 2.5, 3], c: '#dce8f6', i: .4}, rim: {p: [-1.6, 2.2, -3], c: '#fff3dc', i: .7}, extra: [], practicals: []};
  if (env === 'mind') return {name: 'mind-stage', background: '#0d1120', fog: {c: '#0d1120', near: 7, far: 19}, ambient: {c: '#9aa6ff', i: .48}, hemi: {sky: '#3a4378', ground: '#141826', i: .4},
    key: {p: [.6, 4.2, 3.6], c: '#e3e7ff', i: 2.1, shadow: true}, fill: {p: [-3.5, 1.5, 2.5], c: '#6d78c4', i: .28}, rim: {p: [0, 3.2, -4], c: '#9b86ff', i: .95}, extra: [], practicals: []};
  return {...EXT_DAY([12, 38]), name: 'default-day'};
}
/** Mood nudges the base rig inside BOUNDS.keyScale (tense: lower key / fill; warm: slightly brighter key). */
export function rigFor(env: string, tod: string, mood: string): Rig {
  const r = structuredClone(baseRig(env, tod)), k = mood === 'tense' ? .92 : mood === 'warm' ? 1.05 : 1;
  r.key.i = +(r.key.i * k).toFixed(3); r.fill.i = +(r.fill.i * (mood === 'tense' ? .85 : 1)).toFixed(3); return r;
}
/** Shot-aware grade (applied to the 3D layer only; narrator inset, captions and overlays stay ungraded and sharp). */
export function gradeFor(env: string, tod: string, mood: string, role: string, metaphor: string | null): Grade {
  const night = env === 'home' && tod === 'night', mind = env === 'mind', close = ['insert', 'reaction', 'tension-close', 'direct-address'].includes(role);
  let g: Grade = {brightness: 1, contrast: 1.03, saturate: 1.02, tint: {c: '#ffd9a8', a: .04}, vignette: close ? .12 : .08, lift: {c: '#203048', a: 0}};
  if (night) g = {brightness: .9, contrast: 1.06, saturate: .9, tint: {c: '#ff9a4a', a: .1}, vignette: .18, lift: {c: '#1a2a4a', a: .06}};
  else if (mind) g = {brightness: 1, contrast: 1.05, saturate: .95, tint: {c: '#7f8cff', a: .05}, vignette: .14, lift: {c: '#101836', a: .03}};
  else if (env === 'home') g = {...g, tint: {c: '#ffcf8f', a: .06}};
  if (mood === 'tense') g = {...g, saturate: +(g.saturate - .06).toFixed(3), contrast: +(g.contrast + .03).toFixed(3), tint: {...g.tint, a: +(g.tint.a * .7).toFixed(3)}};
  if (mood === 'warm') g = {...g, saturate: +(g.saturate + .04).toFixed(3), tint: {c: '#ffd08a', a: +Math.min(BOUNDS.tintA, g.tint.a + .03).toFixed(3)}};
  if (night && role === 'insert') g = {...g, brightness: 1.04, contrast: 1.04, lift: {...g.lift, a: 0}, vignette: .12};   // evening inserts: the object (wallet / page) must stay readable
  if (metaphor === 'scarcity') g = {...g, vignette: .14,   // the 4B scarcity beat already has its own closing vignette (fx4b); keep the sum restrained
    saturate: +(g.saturate - .04).toFixed(3)};
  const cl = (v: number, [lo, hi]: readonly [number, number]) => +Math.max(lo, Math.min(hi, v)).toFixed(3);   // every combination stays inside BOUNDS (any story, not only this one)
  return {...g, brightness: cl(g.brightness, BOUNDS.brightness), contrast: cl(g.contrast, BOUNDS.contrast), saturate: cl(g.saturate, BOUNDS.saturate), tint: {...g.tint, a: Math.min(BOUNDS.tintA, g.tint.a)}, vignette: Math.min(BOUNDS.vignette, g.vignette), lift: {...g.lift, a: Math.min(BOUNDS.liftA, g.lift.a)}};
}
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));
export function withinBounds(g: Grade) {
  return g.brightness === clamp(g.brightness, BOUNDS.brightness) && g.contrast === clamp(g.contrast, BOUNDS.contrast) && g.saturate === clamp(g.saturate, BOUNDS.saturate) && g.tint.a <= BOUNDS.tintA && g.vignette <= BOUNDS.vignette && g.lift.a <= BOUNDS.liftA;
}
/** Vignette opacity at a normalised screen point (0..1); used by the renderer gradient AND by the occlusion QC (faces must stay clear). */
export function vignetteAt(v: number, x: number, y: number) {
  const dx = (x - .5) / .5, dy = (y - .5) / .5, r = Math.sqrt(dx * dx * .8 + dy * dy * .55);   // ellipse matched to 9:16
  return v * Math.max(0, Math.min(1, (r - .62) / .5));
}

/** Effects motivated by the environment / metaphor; every effect carries world volumes for the occlusion QC. */
export function effectsFor(o: {env: string; tod: string; metaphor: string | null; quality: Quality; actorZ: number[]; from: number; to: number}): Effect[] {
  if (o.quality === 'off') return [];
  const hi = o.quality === 'high', fx: Effect[] = [];
  if (o.env === 'site') fx.push({type: 'dust', params: {n: hi ? 36 : 16, area: [7, 4], y: [.05, 1.25], zc: -.3, size: .008}, vol: [], decor: true});
  if (o.env === 'home' && hi) {   // window shaft: from the jalousie window (x -1.6, back wall z -2.2) down to the floor BEHIND the table (never in front of the seated actor)
    const night = o.tod === 'night', zFloor = Math.min(-1.25, Math.min(...o.actorZ) - .7);
    fx.push({type: 'shaft', params: {top: [-1.6, 1.85, -2.12], floor: [-1.35, .02, zFloor], w: 1.0, c: night ? '#8fb2ff' : '#fff0c8', a: night ? .09 : .07}, vol: [{c: [-1.5, .95, (-2.12 + zFloor) / 2], s: [1.25, 1.9, Math.abs(zFloor + 2.12) + .1]}]});
  }
  if (o.env === 'mind') fx.push({type: 'floor-pool', params: {c: '#b9c4ff', r: 1.15, a: .34}, vol: [], decor: true});
  if (o.metaphor === 'cycle') {   // a comet of light runs round the floor ring under Lito's feet, one pulse ring per lap: readable loop, below the knees only
    fx.push({type: 'cycle-trail', params: {r: .6, y: .1, z: .2, speed: .5, n: hi ? 16 : 8, c: '#ffd76a', size: .26, target: 'ring'}, vol: [{c: [0, .1, .2], s: [1.3, .1, .8]}]});
    fx.push({type: 'cycle-pulse', params: {r0: .62, r1: 1.05, y: .03, z: .2, period: 2, c: '#ff8a5a', target: 'ring'}, vol: [{c: [0, .03, .2], s: [2.2, .06, 1.4]}]});
  }
  if (o.metaphor === 'scarcity') {   // coins drift AWAY behind Lito and fade: what he has keeps leaving (never in front of him)
    const zb = Math.min(...o.actorZ) - .8;   // behind the title card too (card sits 0.5 m behind Lito)
    fx.push({type: 'scarcity-drift', params: {n: hi ? 12 : 6, r: .06, z0: zb, z1: zb - 1.6, x: [-.9, .9], y: [.6, 1.6], c: '#e8c35a', period: 3}, vol: [{c: [0, 1.1, zb - .8], s: [2.0, 1.2, 1.8]}]});
  }
  return fx;
}

/** Grounded colliders of a layout -> soft contact-AO footprints (generic, environment-agnostic, same data as the renderer / QC). */
export function aoFrom(colliders: {name: string; kind: string; min: V3; max: V3}[]) {
  return colliders.filter(c => c.min[1] < .05 && c.max[1] > .15 && !c.name.startsWith('canopy') && Math.abs((c.min[0] + c.max[0]) / 2) < 7 && Math.abs((c.min[2] + c.max[2]) / 2) < 6 && (c.max[0] - c.min[0]) < 9)
    .map(c => ({name: c.name, c: [(c.min[0] + c.max[0]) / 2, .004, (c.min[2] + c.max[2]) / 2] as V3, s: [c.max[0] - c.min[0] + .3, c.max[2] - c.min[2] + .3] as [number, number], a: c.kind === 'wall' ? .22 : .3}));
}
/** Procedural surface-detail decals per environment (multiply-blended noise planes lying ON existing surfaces). */
export function decalsFor(env: string): {p: V3; r: V3; s: [number, number]; seed: number; a: number; tile: number; tint: string}[] {
  const fl = (p: V3, s: [number, number], seed: number, a: number, tile: number, tint: string) => ({p, r: [-Math.PI / 2, 0, 0] as V3, s, seed, a, tile, tint});
  const wl = (p: V3, s: [number, number], seed: number, a: number, tile: number, tint: string) => ({p, r: [0, 0, 0] as V3, s, seed, a, tile, tint});
  if (env === 'site') return [fl([0, .003, 1.0], [12, 5.6], 11, .22, 4, '#5f523d'), wl([-.6, .66, -1.69], [6.3, 1.3], 12, .2, 3, '#6d6a62')];
  if (env === 'home') return [fl([.45, .003, .4], [6.9, 5.2], 21, .1, 5, '#7a6a55'), wl([.5, 1.5, -2.17], [7, 3], 22, .1, 3, '#8a7a62')];
  if (env === 'store' || env === 'door') return [fl([0, .015, .3], [9, 1.6], 31, .14, 5, '#6f6a60')];
  return [];
}
