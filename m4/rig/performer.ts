// Reusable performance engine: locomotion + action library + physical prop interaction + SFX cues.
// Pure TypeScript (no React) so it is unit-testable in Node and identical at render time.
import {p, add, sub, scale, lerpP, len, rot, smooth, clamp01, solveArm, solveTwoBone, BONES, REST, shoulder, hip, restHand, restFoot, ARM_REACH, mirror, arcLerp} from '../../m3/rig/skeleton.ts';
import type {P, Limb, Side} from '../../m3/rig/skeleton.ts';
import {faceAt, noise, noise2, hash, blinkAt, lipAt} from '../../m3/rig/face.ts';
import type {Face, EmotionKey} from '../../m3/rig/face.ts';

export type V3 = [number, number, number];
export type Hand = Side;
type Base = {start: number; end: number};
export type Action = Base & (
  | {type: 'grab'; prop: string; hand?: Hand; hold?: 'chest' | 'side' | 'up'}
  | {type: 'place'; prop: string; hand?: Hand; at: V3}
  | {type: 'give'; prop: string; hand?: Hand; to: string; toHand?: Hand}
  | {type: 'receive'; from: string; hand?: Hand}
  | {type: 'point'; target: V3 | string; hand?: Hand}
  | {type: 'refuse'; hand?: Hand}
  | {type: 'count'; item: 'bill' | 'coin'; count: number; hand?: Hand; coins?: string[]; stackAt?: V3}
  | {type: 'react'; kind: 'shock' | 'sad' | 'joy' | 'fear' | 'shrug'}
  | {type: 'look'; target: V3 | string}
  | {type: 'hesitate'; target: V3 | string; hand?: Hand}
  | {type: 'holdHigh'; prop: string}
  | {type: 'tap'; target: V3; hand?: Hand; count?: number}
  | {type: 'flip'; prop: string; hand?: Hand}
  | {type: 'offer'; to: string; hand?: Hand}
  | {type: 'move'; at: V3; hand?: Hand; cue?: string}
  | {type: 'sit'; seatY: number}
  | {type: 'stand'}
);
export type ActorDef = {
  id: string; character: string; scale: number; height: number; seed: number;
  path: {f: number; x: number; z: number}[]; yaw?: {f: number; v: number}[];
  emotions: EmotionKey[]; actions: Action[]; surface: string; words?: {text: string; start: number; end: number}[];
  sitting?: {seatY: number};
  present?: [number, number];
};
/** carry: pose a hand keeps while holding this prop between actions ('chest' default, 'side' for heavy items, 'none' = action-only). */
export type PropDef = {id: string; kind: string; rest: V3; holdOffset?: V3; heldBy?: {actor: string; hand: Hand}; carry?: 'chest' | 'side' | 'none'};
export type Scene = {fps: number; frames: number; actors: ActorDef[]; props: PropDef[]};
export type Cue = {f: number; id: string; gain: number; actor?: string; n: number};
type Ev = {f: number; kind: 'attach' | 'detach' | 'transfer'; prop: string; actor?: string; hand?: Hand; at?: V3};

const PLANE_W = 1.6, TOP = 2.18, MIN_R = 58;
const TAP_K1 = .3, TAP_K2 = .6; // tap: reach / knocks / retract fractions (shared by motion and sound)
const STRIDE_WALK = .78, STRIDE_RUN = 1.35; // world units per full gait cycle (x actor scale)

// ------------------------------------------------------------------ baking (once per scene)
export type Baked = {startHands: Map<string, P>; scene: Scene; roots: Record<string, V3[]>; speed: Record<string, number[]>; vx: Record<string, number[]>; traveled: Record<string, number[]>; phase: Record<string, number[]>; events: Ev[]; cues: Cue[]; actors: Record<string, ActorDef>; props: Record<string, PropDef>; diagnostics: string[]};
const strideOf = (speed: number, scale: number) => (STRIDE_WALK + (STRIDE_RUN - STRIDE_WALK) * smooth((speed - 1.4) / .5)) * scale;

/** Trapezoidal velocity profile (accelerate 25%, cruise, decelerate 25%): peak speed only 1.33x average. */
export function trapezoid(x: number) {
  const u = clamp01(x), a = .25, vmax = 1 / (1 - a);
  if (u < a) return vmax * u * u / (2 * a);
  if (u > 1 - a) return 1 - vmax * (1 - u) * (1 - u) / (2 * a);
  return vmax * (a / 2 + (u - a));
}
function rootAt(a: ActorDef, f: number): V3 {
  const k = a.path;
  if (f <= k[0].f) return [k[0].x, 0, k[0].z];
  for (let i = 0; i + 1 < k.length; i++) if (f <= k[i + 1].f) {
    const u = trapezoid((f - k[i].f) / Math.max(1, k[i + 1].f - k[i].f));
    return [k[i].x + (k[i + 1].x - k[i].x) * u, 0, k[i].z + (k[i + 1].z - k[i].z) * u];
  }
  const l = k[k.length - 1]; return [l.x, 0, l.z];
}

const contactU: Record<string, number> = {grab: .55, give: .5, receive: .5, place: .6, flip: .45};
export const contactFrame = (a: Action) => Math.round(a.start + (a.end - a.start) * (contactU[a.type] ?? .5));

export function bake(scene: Scene): Baked {
  const roots: Record<string, V3[]> = {}, speed: Record<string, number[]> = {}, vx: Record<string, number[]> = {}, traveled: Record<string, number[]> = {}, phase: Record<string, number[]> = {};
  const cues: Cue[] = [], events: Ev[] = [], diagnostics: string[] = [];
  const actors = Object.fromEntries(scene.actors.map(a => [a.id, a]));
  const props = Object.fromEntries(scene.props.map(q => [q.id, q]));
  for (const a of scene.actors) {
    const r: V3[] = [], s: number[] = [], v: number[] = [], d: number[] = [];
    let acc = 0;
    for (let f = 0; f <= scene.frames; f++) {
      r.push(rootAt(a, f));
      const prev = f ? r[f - 1] : r[0];
      const dx = r[f][0] - prev[0], dz = r[f][2] - prev[2], step = Math.hypot(dx, dz);
      acc += step; d.push(acc); s.push(step * scene.fps); v.push(step > 1e-6 ? dx / step : 0);
    }
    // Gait phase is INTEGRATED (d phase = d distance / current stride) so a changing stride never makes feet slide.
    // M4 fix: start mid-stance (phase .25) so the first planted foot is under the body, like every later stance.
    const raw: number[] = [.25];
    for (let f = 1; f <= scene.frames; f++) raw.push(raw[f - 1] + (d[f] - d[f - 1]) / strideOf(s[f], a.scale));
    // M4 fix: when motion stops, finish the step over ~12 frames (phase to the next half-step + one more), so the
    // trailing foot comes forward and both feet land under the body instead of being left behind and dragged.
    const ph = raw.slice();
    let added = 0;
    for (let f = 1; f <= scene.frames; f++) {
      if (s[f] <= .02 && s[f - 1] > .02) {
        const at = raw[f] + added, need = Math.ceil(at * 2) / 2 + .5 - at;
        for (let g = f; g <= scene.frames; g++) ph[g] = raw[g] + added + need * smooth((g - f) / 12);
        added += need;
      } else if (f > 0 && ph[f] < raw[f] + added - 1e-9) ph[f] = raw[f] + added;
    }
    roots[a.id] = r; speed[a.id] = s; vx[a.id] = v; traveled[a.id] = d; phase[a.id] = ph;
    // Footstep cues at heel strike of each foot (cycle crossing 0 for L, .5 for R).
    let prevC = -1;
    for (let f = 1; f <= scene.frames; f++) {
      if (s[f] < .05) {prevC = -1; continue;}
      const c = ph[f] % 1;
      if (prevC >= 0 && ((prevC > .9 && c < .1) || (prevC < .5 && c >= .5))) cues.push({f, id: `step_${a.surface}`, gain: s[f] > 1.6 ? .9 : .6, actor: a.id, n: f});
      prevC = c;
    }
    // Action contact events + cues.
    for (const act of a.actions) {
      const fc = contactFrame(act), hand = ('hand' in act && act.hand) || 'R';
      if (act.type === 'grab') {events.push({f: fc, kind: 'attach', prop: act.prop, actor: a.id, hand}); cues.push({f: fc, id: `grab_${props[act.prop]?.kind ?? 'generic'}`, gain: .7, actor: a.id, n: fc});}
      if (act.type === 'place') {events.push({f: fc, kind: 'detach', prop: act.prop, at: act.at}); cues.push({f: fc, id: `place_${props[act.prop]?.kind ?? 'generic'}`, gain: .7, actor: a.id, n: fc});}
      if (act.type === 'give') {events.push({f: fc, kind: 'transfer', prop: act.prop, actor: act.to, hand: act.toHand ?? (hand === 'R' ? 'L' : 'R')}); cues.push({f: fc, id: `give_${props[act.prop]?.kind ?? 'generic'}`, gain: .8, actor: a.id, n: fc});}
      if (act.type === 'flip') cues.push({f: fc, id: 'paper_flip', gain: .8, actor: a.id, n: fc});
      if (act.type === 'move' && act.cue) cues.push({f: Math.round(act.start + (act.end - act.start) * .5), id: act.cue, gain: .75, actor: a.id, n: act.start});
      if (act.type === 'offer') cues.push({f: Math.round(act.start + (act.end - act.start) * .15), id: 'paper', gain: .55, actor: a.id, n: act.start});
      if (act.type === 'refuse') cues.push({f: Math.round(act.start + (act.end - act.start) * .2), id: 'cloth_swish', gain: .6, actor: a.id, n: act.start});
      if (act.type === 'react' && act.kind === 'shock') cues.push({f: Math.round(act.start + (act.end - act.start) * .1), id: 'whoosh_short', gain: .6, actor: a.id, n: act.start});
      if (act.type === 'sit' || act.type === 'stand') cues.push({f: Math.round((act.start + act.end) / 2), id: 'chair_creak', gain: .6, actor: a.id, n: act.start});
      if (act.type === 'tap') {const n = act.count ?? 2, kw = (TAP_K2 - TAP_K1) / n; for (let i = 0; i < n; i++) cues.push({f: Math.round(act.start + (act.end - act.start) * (TAP_K1 + (i + .5) * kw)), id: 'tap_wood', gain: .7, actor: a.id, n: act.start + i});}
      if (act.type === 'count') {
        const n = act.count, dur = act.end - act.start;
        for (let i = 0; i < n; i++) {
          if (act.item === 'bill') cues.push({f: Math.round(act.start + dur * (i + .45) / n), id: 'bill_flick', gain: .7, actor: a.id, n: i});
          else {
            const coin = act.coins?.[i]; if (!coin) {diagnostics.push(`${a.id}: count action lacks coin ${i}`); continue;}
            const pick = Math.round(act.start + dur * (i + .35) / n), drop = Math.round(act.start + dur * (i + .75) / n);
            const at: V3 = [act.stackAt![0], act.stackAt![1] + i * .009, act.stackAt![2]];
            events.push({f: pick, kind: 'attach', prop: coin, actor: a.id, hand}, {f: drop, kind: 'detach', prop: coin, at});
            cues.push({f: drop, id: 'coin_clink', gain: .8, actor: a.id, n: i});
          }
        }
      }
    }
  }
  events.sort((x, y) => x.f - y.f);
  cues.sort((x, y) => x.f - y.f);
  return {startHands: new Map(), scene, roots, speed, vx, traveled, phase, events, cues, actors, props, diagnostics};
}

// ------------------------------------------------------------------ prop state
export type PropState = {holder?: {actor: string; hand: Hand}; at?: V3};
export function propState(b: Baked, id: string, f: number): PropState {
  const def = b.props[id];
  let st: PropState = def.heldBy ? {holder: def.heldBy} : {at: def.rest};
  for (const e of b.events) {
    if (e.f > f) break;
    if (e.prop !== id) continue;
    if (e.kind === 'attach' || e.kind === 'transfer') st = {holder: {actor: e.actor!, hand: e.hand!}};
    if (e.kind === 'detach') st = {at: e.at};
  }
  return st;
}

/** Which prop (if any) an actor holds in a hand at frame f, and since when (-Infinity if held from the start). */
export function heldIn(b: Baked, actor: string, hand: Hand, f: number): {prop: string; since: number} | null {
  let out: {prop: string; since: number} | null = null;
  for (const pr of Object.values(b.props)) if (pr.heldBy && pr.heldBy.actor === actor && pr.heldBy.hand === hand) out = {prop: pr.id, since: -Infinity};
  for (const e of b.events) {
    if (e.f > f) break;
    if ((e.kind === 'attach' || e.kind === 'transfer') && e.actor === actor && e.hand === hand) out = {prop: e.prop, since: e.f};
    else if (out && e.prop === out.prop) out = null; // detached or handed to someone else
  }
  return out;
}

// ------------------------------------------------------------------ coordinate mapping
type Xf = {root: V3; s: number; h: number; bs: number; dx: number; dy: number; lean: number};
const rad = (d: number) => d * Math.PI / 180;
/** Body-local SVG point -> final SVG point (squash -> body rotate+translate -> cast height). Same order as the renderer. */
export function localToSvg(x: Xf, q: P): P {
  let r = p(200 + (q.x - 200) * x.bs, q.y);
  r = add(rot(sub(r, p(200, 550)), rad(x.lean)), p(200, 550));
  r = add(r, p(x.dx, x.dy));
  return p(200 + (r.x - 200) * x.h, 556 + (r.y - 556) * x.h);
}
export function svgToLocal(x: Xf, q: P): P {
  let r = p(200 + (q.x - 200) / x.h, 556 + (q.y - 556) / x.h);
  r = sub(r, p(x.dx, x.dy));
  r = add(rot(sub(r, p(200, 550)), rad(-x.lean)), p(200, 550));
  return p(200 + (r.x - 200) / x.bs, r.y);
}
export const svgToWorld = (x: Xf, q: P, zOff = .03): V3 => [x.root[0] + (q.x / 400 - .5) * PLANE_W * x.s, x.root[1] + (TOP - q.y / 600 * 2.4) * x.s, x.root[2] + zOff];
export const worldToSvg = (x: Xf, w: V3): P => p(((w[0] - x.root[0]) / (PLANE_W * x.s) + .5) * 400, (TOP - (w[1] - x.root[1]) / x.s) * 250);

// ------------------------------------------------------------------ pose
export type LegDraw = {root: P; joint: P; end: P; ctrl: P; foreshortened: boolean};
export type Pose = {
  xf: Xf; yaw: number; headTilt: number; arms: Record<Hand, Limb>; legs: Record<Hand, LegDraw>;
  face: Face; blink: number; gaze: P; mouth: {speaking: boolean; width: number; open: number};
  handFront: Record<Hand, boolean>; handWorld: Record<Hand, V3>; root: V3; diagnostics: string[];
};

/** Action weight. Capturing actions start at full weight (they begin exactly at the current pose);
 *  chained actions hold full weight to their end and for a few frames after, while the successor takes over. */
const env = (a: Action, f: number, captures = false, chainedOut = false) => {
  // Releases are slower than attacks (like real muscles letting go): out-blend up to 10 frames / a third of the action.
  const dur = a.end - a.start, bIn = Math.min(8, dur / 4), bOut = Math.min(10, dur / 3);
  if (f < a.start || f > a.end + (chainedOut ? 3 : 0)) return 0;
  const wIn = captures ? 1 : smooth((f - a.start) / bIn);
  const wOut = chainedOut ? 1 : smooth((a.end - f) / bOut);
  return wIn * wOut;
};
const CAPTURES = new Set(['grab', 'place', 'give', 'receive', 'point', 'refuse', 'hesitate', 'tap', 'flip', 'offer', 'move']);
const handOf = (a: Action): Hand => ('hand' in a && a.hand) || 'R';
/** Hand position (body-local SVG) at the frame before an action starts. Memoized per actor/action. */
function startHand(b: Baked, id: string, ai: number, hand: Hand): P {
  const key = `${id}|${ai}|${hand}`;
  let v = b.startHands.get(key);
  if (!v) {v = poseAt(b, id, b.actors[id].actions[ai].start - 1).arms[hand].end; b.startHands.set(key, v);}
  return v;
}
const HOLD: Record<string, Record<Hand, P>> = {chest: {L: p(170, 300), R: p(230, 300)}, side: {L: REST.handL, R: mirror(REST.handL)}, up: {L: p(160, 225), R: p(240, 225)}};
/** Reach easing: starts from rest (zero velocity, no lurch), slight natural overshoot near the end, settles at 1. */
const easeOutBack = (u: number) => {const x = clamp01(u); return smooth(x) + .1 * Math.sin(Math.PI * x) * x * x;};
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
/** Approximate length of the shoulder-arc path between two hand positions. */
const arcLen = (c: P, x: P, y: P) => {let L = 0, prev = x; for (let i = 1; i <= 8; i++) {const q = arcLerp(c, x, y, i / 8); L += len(sub(q, prev)); prev = q;} return L;};
/** Cumulative phase breakpoints proportional to path lengths (each phase gets at least 12% of the action). */
const phaseBreaks = (lengths: number[]) => {
  const w = lengths.map(l => Math.max(l, 1)), tot = w.reduce((s, x) => s + x, 0);
  const share = w.map(x => Math.max(.12, x / tot)), norm = share.reduce((s, x) => s + x, 0);
  let acc = 0; return share.slice(0, -1).map(x => (acc += x / norm));
};

function yawAt(b: Baked, a: ActorDef, f: number) {
  if (a.yaw?.length) {
    const k = a.yaw; if (f <= k[0].f) return k[0].v;
    for (let i = 0; i + 1 < k.length; i++) if (f <= k[i + 1].f) return k[i].v + (k[i + 1].v - k[i].v) * smooth((f - k[i].f) / Math.max(1, k[i + 1].f - k[i].f));
    return k[k.length - 1].v;
  }
  // Auto: turn toward lateral travel direction.
  const w = smooth(b.speed[a.id][f] / .4);
  return Math.max(-.65, Math.min(.65, b.vx[a.id][f] * .75)) * w;
}

function sitAmount(a: ActorDef, f: number) {
  let s = a.sitting ? 1 : 0;
  for (const act of [...a.actions].sort((x, y) => x.start - y.start)) {
    if (act.type === 'sit' && f >= act.start) s = smooth((f - act.start) / Math.max(1, act.end - act.start));
    if (act.type === 'stand' && f >= act.start) s = 1 - smooth((f - act.start) / Math.max(1, act.end - act.start));
  }
  return s;
}
const seatYOf = (a: ActorDef) => (a.actions.find(x => x.type === 'sit') as {seatY: number} | undefined)?.seatY ?? a.sitting?.seatY ?? .45;

export function poseAt(b: Baked, id: string, f: number, opts: {reference?: boolean} = {}): Pose {
  const a = b.actors[id], fps = b.scene.fps, t = f / fps, seed = a.seed, diag: string[] = [];
  const ref = !!opts.reference;
  const root = b.roots[id][Math.max(0, Math.min(b.scene.frames, f))];
  const spd = b.speed[id][Math.max(0, Math.min(b.scene.frames, f))] ?? 0;
  // M4 fix: walk weight from speed averaged over +-5 frames, so arm swing / gait settle over ~1/3 s, not one frame.
  const spdAvg = (() => {let s2 = 0, n = 0; for (let g = f - 5; g <= f + 5; g++) {const v = b.speed[id][Math.max(0, Math.min(b.scene.frames, g))]; s2 += v ?? 0; n++;} return s2 / n;})();
  const gw = ref ? 0 : smooth(spdAvg / .4), run = smooth((spdAvg - 1.4) / .5);
  const fi = Math.max(0, Math.min(b.scene.frames, f));
  const stride = strideOf(spd, a.scale);
  const cyc = b.phase[id][fi] % 1; void cyc;
  const yaw = ref ? 0 : yawAt(b, a, f), bs = 1 - Math.abs(yaw) * .18;
  const sit = ref ? 0 : sitAmount(a, f);

  // --- body offset (bob / breathing / sit drop / sway) and lean
  const breathe = ref ? 0 : Math.sin(t * 1.8 + seed) * .8 * (1 - gw);
  const bob = gw * Math.abs(Math.sin(cyc * Math.PI * 2)) * (4 + 4 * run);
  const hipSvgY = (TOP - seatYOf(a) / a.scale) * 250;
  const drop = sit * Math.max(0, hipSvgY - 365);
  let dy = -bob + breathe + drop;

  // --- M4: where each foot is (planted / swinging) this frame, and the hip drop needed for the legs to reach it.
  // V4 stickman legs are straight at rest (hip-to-ground 183 vs leg 184), so a planted foot to the side can only
  // touch the ground if the hips lower a little - like a real walker's knee bend.
  const fcl = Math.max(0, Math.min(b.scene.frames, f));
  const feetPlan = {} as Record<Hand, {wx: number; lift: number}>;
  for (const s of ['L', 'R'] as Hand[]) {
    const off = s === 'R' ? .5 : 0;
    const pf = b.phase[id][fcl] + off, n = Math.floor(pf), c = pf - n;
    const plantX = (m: number) => plantWorldX(b, id, m - off);
    if (c < .5 || ref) feetPlan[s] = {wx: ref ? root[0] : plantX(n), lift: 0};
    else {const q = (c - .5) / .5; feetPlan[s] = {wx: plantX(n) + (plantX(n + 1) - plantX(n)) * smooth(q), lift: Math.sin(Math.PI * q) * (22 + 18 * run)};}
  }
  if (!ref) {
    const kl = 400 / (PLANE_W * a.scale);
    let need = 0;
    for (const s of ['L', 'R'] as Hand[]) {
      const hx = restFoot(s).x - hip(s).x + (feetPlan[s].wx - root[0]) * kl / (a.height * bs);
      const reachV = Math.sqrt(Math.max(0, (BONES.thigh + BONES.shin - .5) ** 2 - hx * hx));
      need = Math.max(need, (restFoot(s).y - hip(s).y) - reachV);
    }
    dy = Math.max(dy, need + .5); // a floor, not an addition: the walk bob must not lift the hips out of reach
  }
  let dx = ref ? 0 : noise2(seed + 3, t * .35) * 2.5 * (1 - gw);
  let lean = gw * run * 7 * Math.sign(b.vx[id][f] || 0) + (ref ? 0 : noise(seed + 9, t * .4) * .8);
  let headTilt = ref ? 0 : noise2(seed + 5, t * .5) * 1.6;
  let headYaw = 0;
  const gaze = ref ? p(0, 0) : p(Math.round(noise(seed + 11, t * .6) * 2) / 2 * .5, 0);

  // --- base hands: rest + idle drift, or walk/run swing
  const hands: Record<Hand, P> = {L: restHand('L'), R: restHand('R')};
  for (const s of ['L', 'R'] as Hand[]) {
    const sh = shoulder(s);
    const restV = sub(restHand(s), sh);
    const idle = ref ? p(0, 0) : p(noise(seed + (s === 'L' ? 21 : 37), t * .45) * 3.5, noise(seed + (s === 'L' ? 23 : 39), t * .4) * 3);
    const phase = cyc * Math.PI * 2 + (s === 'L' ? Math.PI : 0);
    const swingAmp = (18 + 6 * (hash(seed * 13 + Math.floor(b.traveled[id][f] / stride)) - .5)) * gw;
    const walkHand = add(sh, rot(restV, rad(Math.sin(phase) * swingAmp * (s === 'L' ? -1 : 1))));
    const runHand = add(sh, p((s === 'L' ? -14 : 14) + Math.sin(phase) * 18, 62 - Math.cos(phase) * 14));
    const loco = lerpP(walkHand, runHand, run);
    hands[s] = add(lerpP(restHand(s), loco, gw), idle);
    if (sit > 0) hands[s] = lerpP(hands[s], s === 'L' ? p(150, 352) : p(250, 352), sit * .8);
  }

  // --- carrying: a hand that holds a prop keeps a carry pose between actions (no drooping back to rest),
  // eased in over 8 frames from the moment it took hold so attaching never pops.
  if (!ref) for (const s of ['L', 'R'] as Hand[]) {
    const held = heldIn(b, id, s, f);
    if (!held) continue;
    const mode = b.props[held.prop].carry ?? 'chest';
    if (mode === 'none') continue;
    const k = smooth((f - held.since) / 8);
    const carryPose = mode === 'side' ? add(restHand(s), p(s === 'L' ? 6 : -6, -18)) : HOLD.chest[s];
    hands[s] = arcLerp(shoulder(s), hands[s], add(carryPose, p(noise(seed + (s === 'L' ? 81 : 83), t * .5) * 2, 0)), k);
  }

  // --- action layers
  let emoOverride: {e: string; w: number} | undefined;
  const xfNow = (): Xf => ({root, s: a.scale, h: a.height, bs, dx, dy, lean});
  const toLocal = (w: V3) => svgToLocal(xfNow(), worldToSvg(xfNow(), w));
  const targetWorld = (tg: V3 | string): V3 => {
    if (typeof tg !== 'string') return tg;
    if (b.props[tg]) {
      const st = propState(b, tg, f);
      if (st.holder && st.holder.actor !== id) return propWorld(b, tg, f, actor => poseAt(b, actor, f)).pos;
      return st.at ?? b.props[tg].rest;
    }
    const r = b.roots[tg]?.[f]; if (!r) return [0, 1, 0];
    const o = b.actors[tg];
    return [r[0], r[1] + 1.55 * o.scale * o.height, r[2]];
  };
  const meetWorld = (giver: string, recv: string, fc: number): V3 => {
    const g = b.roots[giver][fc], r = b.roots[recv][fc], sg = b.actors[giver].scale;
    return [(g[0] + r[0]) / 2, 1.0 * sg, Math.max(g[2], r[2]) + .05];
  };
  const setEmo = (e: string, w: number) => {if (!emoOverride || w > emoOverride.w) emoOverride = {e, w};};
  for (const [ai, act] of a.actions.entries()) {
    const hand = handOf(act);
    // Hand-path actions start from the hand's ACTUAL pose the frame before they begin (captured once), so they
    // take over at full weight with no discontinuity. If the same hand's next action follows immediately they
    // also skip their blend-out, so chained motions flow straight through (pot -> plate).
    const captures = CAPTURES.has(act.type);
    const chainedOut = a.actions.some(o => o !== act && handOf(o) === hand && CAPTURES.has(o.type) && o.start >= act.end - 2 && o.start <= act.end + 3);
    const w = env(act, f, captures, chainedOut);
    if (w <= 0 || ref) continue;
    const u = Math.min(1, (f - act.start) / Math.max(1, act.end - act.start));
    const from = captures ? startHand(b, id, ai, hand) : hands[hand];
    const other: Hand = hand === 'R' ? 'L' : 'R';
    const side = hand === 'R' ? 1 : -1;
    // Layer blending swings the hand around the shoulder (arc), never through it.
    // Hand paths inside actions also swing around the shoulder (never straight through it).
    const hl = (x: P, y: P, k: number) => arcLerp(shoulder(hand), x, y, k);
    const blendHand = (s: Hand, q: P, k = w) => {hands[s] = arcLerp(shoulder(s), hands[s], q, k);};
    switch (act.type) {
      case 'grab': {
        const st = propState(b, act.prop, act.start);
        const pw = st.at ?? b.props[act.prop].rest;
        if (Math.abs(pw[2] - root[2]) > .45) diag.push(`${id} grab ${act.prop}: object ${Math.abs(pw[2] - root[2]).toFixed(2)} m out of reach depth`);
        const tgt = toLocal(pw), hold = HOLD[act.hold ?? 'chest'][hand];
        const antic = add(from, p(-side * 8, -6));
        const q = u < .15 ? hl(from, antic, smooth(u / .15)) : u < .55 ? hl(antic, tgt, easeOutBack(seg(u, .15, .55))) : u < .7 ? add(tgt, p(0, -4 * smooth(seg(u, .55, .7)))) : hl(add(tgt, p(0, -4)), hold, smooth(seg(u, .7, 1)));
        blendHand(hand, q);
        lean += w * side * 3 * Math.sin(Math.PI * Math.min(1, u / .7));
        headTilt += w * 6 * Math.sin(Math.PI * Math.min(1, u / .8));
        break;
      }
      case 'place': {
        const tgt = toLocal(act.at), hold = HOLD.chest[hand];
        const q = u < .6 ? hl(from, tgt, smooth(u / .6)) : hl(tgt, restHand(hand), smooth(seg(u, .6, 1)));
        blendHand(hand, q); headTilt += w * 5;
        break;
      }
      case 'give': {
        const meet = toLocal(meetWorld(id, act.to, contactFrame(act)));
        const hold = HOLD.chest[hand];
        const q = u < .5 ? hl(from, meet, easeOutBack(u / .5)) : hl(meet, restHand(hand), smooth(seg(u, .55, 1)));
        blendHand(hand, q); lean += w * side * 4 * Math.sin(Math.PI * u);
        break;
      }
      case 'receive': {
        const giveAct = b.actors[act.from]?.actions.find(x => x.type === 'give' && x.to === id);
        const fc = giveAct ? contactFrame(giveAct) : act.start + (act.end - act.start) / 2;
        const meet = toLocal(meetWorld(act.from, id, fc)), hold = HOLD.chest[hand];
        const q = u < .1 ? from : u < .5 ? hl(from, meet, smooth(seg(u, .1, .5))) : hl(meet, hold, smooth(seg(u, .55, 1)));
        blendHand(hand, q);
        break;
      }
      case 'point': {
        const tgt = toLocal(targetWorld(act.target)), sh = shoulder(hand);
        const dir = scale(sub(tgt, sh), 1 / Math.max(1, len(sub(tgt, sh))));
        const ext = add(sh, scale(dir, ARM_REACH * .93));
        const tremor = p(noise(seed + 41, t * 3) * 1.5, noise(seed + 43, t * 3) * 1.5);
        const antic = add(from, scale(dir, -10));
        const q = u < .1 ? hl(from, antic, smooth(u / .1)) : u < .38 ? hl(antic, ext, easeOutBack(seg(u, .1, .38))) : u < .66 ? add(ext, tremor) : hl(ext, restHand(hand), smooth(seg(u, .66, 1)));
        blendHand(hand, q); headYaw += w * Math.max(-.35, Math.min(.35, dir.x * .4));
        break;
      }
      case 'refuse': {
        const palm = p(200 + side * 34, 280);
        const q = u < .15 ? from : u < .35 ? hl(from, add(palm, p(0, 8)), easeOutBack(seg(u, .15, .35))) : u < .7 ? palm : hl(palm, restHand(hand), smooth(seg(u, .7, 1)));
        blendHand(hand, q);
        const shake = u > .2 && u < .8 ? Math.sin((u - .2) / .6 * Math.PI * 4) * .24 * (1 - (u - .2) / .6) : 0;
        headYaw += w * shake; lean -= w * 3 * side; setEmo('determined', w);
        break;
      }
      case 'hesitate': {
        // An aborted reach: travel ~55% toward the target but never past 85% of arm length.
        const tgt = toLocal(targetWorld(act.target)), sh = shoulder(hand);
        let part = hl(from, tgt, .55);
        const pv = sub(part, sh), pr = len(pv);
        if (pr > ARM_REACH * .85) part = add(sh, scale(pv, ARM_REACH * .85 / pr));
        const q = u < .45 ? hl(from, part, smooth(u / .45)) : u < .6 ? add(part, p(noise(seed + 51, t * 6) * 3, 0)) : hl(part, HOLD.chest[hand], smooth(seg(u, .6, 1)));
        blendHand(hand, q); setEmo('fear', w * .9); headTilt -= w * 4;
        break;
      }
      case 'count': {
        const n = act.count, k = u * n, i = Math.min(n - 1, Math.floor(k)), sub01 = k - i;
        if (act.item === 'bill') {
          blendHand(other, HOLD.chest[other]);
          const pinch = add(HOLD.chest[other], p(side * 10, -6)), out = add(HOLD.chest[hand], p(side * 24, 8));
          const q = sub01 < .4 ? hl(out, pinch, smooth(sub01 / .4)) : hl(pinch, out, smooth((sub01 - .4) / .6));
          blendHand(hand, q); headTilt += w * 8;
        } else {
          const coin = act.coins?.[i];
          const pw = coin ? (b.props[coin].rest) : root;
          const stack: V3 = [act.stackAt![0], act.stackAt![1] + i * .009, act.stackAt![2]];
          const a1 = toLocal(pw), a2 = toLocal([stack[0], stack[1] + .02, stack[2]]);
          const q = sub01 < .35 ? hl(add(a2, p(0, -14)), a1, smooth(sub01 / .35)) : sub01 < .75 ? hl(a1, a2, smooth((sub01 - .35) / .4)) : hl(a2, add(a2, p(0, -14)), smooth((sub01 - .75) / .25));
          blendHand(hand, q); headTilt += w * 10;
        }
        break;
      }
      case 'react': {
        const k = act.kind;
        const up = smooth(seg(u, .05, .4)), settle = smooth(seg(u, .44, 1));
        if (k === 'shock') {
          // Startle: both hands swing up and out beside the face (arc paths), then settle toward the chest.
          const shL = shoulder('L'), shR = shoulder('R');
          blendHand('L', arcLerp(shL, arcLerp(shL, hands.L, p(112, 205), up), p(168, 285), settle * .7), w);
          blendHand('R', arcLerp(shR, arcLerp(shR, hands.R, p(288, 205), up), p(232, 285), settle * .7), w);
          dy += w * (u < .08 ? 4 * smooth(u / .08) : -6 * up * (1 - settle)); headTilt -= w * 6 * up * (1 - settle * .5); setEmo('shocked', w);
        } else if (k === 'shrug') {
          const s2 = Math.sin(Math.PI * seg(u, .1, .8));
          blendHand('L', add(hands.L, p(-22 * s2, -32 * s2)), w); blendHand('R', add(hands.R, p(22 * s2, -32 * s2)), w); dy -= w * 4 * s2; headTilt += w * 5 * s2; setEmo('curious', w);
        } else if (k === 'sad') {dy += w * 8 * smooth(u * 2); headTilt += w * 9; setEmo('sad', w);}
        else if (k === 'fear') {blendHand('L', p(180, 235), w * up); blendHand('R', p(220, 235), w * up); dy += w * 5; setEmo('fear', w);}
        else if (k === 'joy') {
          // Happy lift: hands rise beside the face (not a full overhead throw) with a small bounce.
          const lift = smooth(seg(u, 0, .55));
          blendHand('L', p(116, 208), w * lift); blendHand('R', p(284, 208), w * lift);
          dy -= w * 6 * Math.abs(Math.sin(u * Math.PI * 3)) * lift; setEmo('happy', w);
        }
        break;
      }
      case 'look': {
        const tgt = toLocal(targetWorld(act.target));
        headYaw += w * Math.max(-.45, Math.min(.45, (tgt.x - 200) / 260));
        gaze.x += w * Math.max(-1, Math.min(1, (tgt.x - 200) / 120)); gaze.y += w * Math.max(-1, Math.min(1, (tgt.y - 150) / 150));
        break;
      }
      case 'holdHigh': {
        // "Hold high to keep dry": the approved proportions only reach ~face height, so the carrying hand is raised
        // beside the head and the free arm balances out to the side (with a small wading sway).
        const up = smooth(seg(u, 0, .25)), down = smooth(seg(u, .9, 1)), k = up * (1 - down);
        const sway = noise(seed + 71, t * 1.2) * 4;
        blendHand('R', arcLerp(shoulder('R'), hands.R, p(302 + sway, 168), k), w);
        blendHand('L', arcLerp(shoulder('L'), hands.L, p(108, 318 + sway), k), w);
        lean -= w * k * 2.5;
        break;
      }
      case 'tap': {
        // Reach 0-30%, knock n times 30-60%, retract 60-100%. Fixed fractions are shared with the SFX cues in bake(),
        // so each knock sound lands exactly on its contact frame.
        const tgt = toLocal(act.target), n = act.count ?? 2;
        const k1 = TAP_K1, k2 = TAP_K2, kw = (k2 - k1) / n;
        const knock = u > k1 && u < k2 ? -Math.abs(Math.sin((u - k1) / kw * Math.PI)) * 10 * side : 0;
        const q = u < k1 ? hl(from, tgt, smooth(u / k1)) : u < k2 ? add(tgt, p(knock, 0)) : hl(tgt, restHand(hand), smooth(seg(u, k2, 1)));
        blendHand(hand, q);
        break;
      }
      case 'offer': {
        // Hold the hand out toward the other actor (no transfer); slight forward lean.
        const r = b.roots[act.to]?.[f] ?? root;
        const meet = toLocal([(root[0] + r[0]) / 2 + (r[0] > root[0] ? -.05 : .05), 1.0 * a.scale, Math.max(root[2], r[2]) + .05]);
        const q = u < .3 ? hl(from, meet, easeOutBack(u / .3)) : u < .8 ? add(meet, p(noise(seed + 61, t * 2.5) * 3, noise(seed + 63, t * 2.5) * 2)) : hl(meet, HOLD.chest[hand], smooth(seg(u, .8, 1)));
        blendHand(hand, q); lean += w * side * 3;
        break;
      }
      case 'move': {
        // Chained with the same hand's next action? Then stay at the target and let the next action start from
        // here (pot -> plate in one motion) instead of rushing back to the carry pose in between.
        const tgt = toLocal(act.at), hold = HOLD.chest[hand];
        const chained = a.actions.some(o => o !== act && ((('hand' in o && o.hand) || 'R') === hand) && o.start >= act.end - 2 && o.start <= act.end + 3);
        const settle = add(tgt, p(0, Math.sin(seg(u, .5, .8) * Math.PI) * 5));
        const q = u < .5 ? hl(from, tgt, smooth(u / .5)) : chained || u < .8 ? settle : hl(tgt, hold, smooth(seg(u, .8, 1)));
        blendHand(hand, q); headTilt += w * 5;
        break;
      }
      case 'flip': {
        const st = propState(b, act.prop, act.start), pw = st.at ?? b.props[act.prop].rest;
        // Lift the page by its bottom edge up past centre; the page completes the turn on its own (prop animation).
        const bottom = toLocal([pw[0], pw[1] - .28, pw[2]]), top = toLocal([pw[0], pw[1] + .06, pw[2]]);
        // Phase timing proportional to the distance each phase travels (reach, lift, return), so no phase rushes.
        const [b1, b2] = phaseBreaks([arcLen(shoulder(hand), from, bottom), arcLen(shoulder(hand), bottom, top), arcLen(shoulder(hand), top, restHand(hand))]);
        const q = u < b1 ? hl(from, bottom, smooth(u / b1)) : u < b2 ? hl(bottom, top, smooth(seg(u, b1, b2))) : hl(top, restHand(hand), smooth(seg(u, b2, 1)));
        blendHand(hand, q); headTilt -= w * 4;
        break;
      }
    }
  }

  const xf: Xf = {root, s: a.scale, h: a.height, bs, dx, dy, lean};
  // Keep hands at least MIN_R from the shoulder: arms swing around the shoulder instead of folding through it
  // (minimum elbow angle ~54 deg). Direction is preserved, so the path stays continuous.
  for (const s of ['L', 'R'] as Hand[]) {
    const sh = shoulder(s), v = sub(hands[s], sh), r = len(v);
    if (r < MIN_R) hands[s] = add(sh, r > 1e-6 ? scale(v, MIN_R / r) : p(s === 'L' ? -MIN_R : MIN_R, 0));
    if (!ref && r > ARM_REACH + 6) diag.push(`${id} ${s} hand target ${(r - ARM_REACH).toFixed(0)} units out of reach at f${f}`);
  }
  const arms = {L: solveArm('L', hands.L), R: solveArm('R', hands.R)};

  // --- legs: feet planted on the ground (world), knees by IK; sitting knees foreshortened toward camera.
  // M4 fix (fork of M3): TRUE foot planting. Each foot's world x is fixed from heel strike until it lifts again,
  // then swings to the next plant point (computed from the baked path). Walk starts/stops no longer drag a
  // planted foot (M3 scaled the foot offset by the walk weight, which slid feet at gait onset/offset).
  const legs = {} as Record<Hand, LegDraw>;
  const k = 400 / (PLANE_W * a.scale);
  const fc = Math.max(0, Math.min(b.scene.frames, f));
  void fc;
  for (const s of ['L', 'R'] as Hand[]) {
    const {wx, lift} = feetPlan[s];
    // Final-SVG target: the rest foot spacing is part of the body (scaled by height and squash); the plant offset
    // is world-exact. Ground stays at the drawing's ground line. Mapped back through the full inverse (incl. height).
    const restOff = (restFoot(s).x - 200) * xf.h; // not squashed by body turn: planted feet stay put when the torso turns
    const groundSvg = p(200 + restOff + (wx - root[0]) * k, 556 + (restFoot(s).y - 556) * xf.h - lift * gw * xf.h);
    const footLocal = svgToLocal(xf, groundSvg);
    const h = hip(s);
    if (sit > .01) {
      const knee = add(h, p((s === 'L' ? -1 : 1) * 18, 22));
      const ik = solveTwoBone(h, footLocal, BONES.thigh, BONES.shin, s === 'L' ? 1 : -1);
      const j = lerpP(ik.joint, knee, sit), e = footLocal;
      legs[s] = {root: h, joint: j, end: e, ctrl: sub(scale(j, 2), lerpP(h, e, .5)), foreshortened: true};
    } else {
      const ik = solveTwoBone(h, footLocal, BONES.thigh, BONES.shin, solveSign(s));
      legs[s] = {root: h, joint: ik.joint, end: ik.end, ctrl: ik.ctrl, foreshortened: false};
    }
  }

  const face = faceAt(a.emotions, f, emoOverride);
  const lip = a.words ? lipAt(a.words, f, fps) : {speaking: false, width: 1, open: 0};
  const torso = (q: P) => q.x > 140 && q.x < 260 && q.y > 215 && q.y < 387;
  const handWorld = {L: svgToWorld(xf, localToSvg(xf, arms.L.end)), R: svgToWorld(xf, localToSvg(xf, arms.R.end))};
  return {
    xf, yaw, headTilt: headTilt + (ref ? 0 : face.tilt), arms, legs, face, blink: ref ? 1 : blinkAt(seed, f, fps), gaze,
    mouth: {speaking: lip.speaking, width: lip.width, open: lip.open}, handFront: {L: torso(arms.L.end), R: torso(arms.R.end)},
    handWorld, root, diagnostics: diag, ...(headYaw ? {yaw: Math.max(-1, Math.min(1, yaw + headYaw))} : {}),
  } as Pose;
}

/** World x where a foot is planted when the actor's gait phase reaches `ph` (heel strike). Before any walking the
 *  foot rests under the body at the start; strikes beyond the baked path land under the final position. A planted
 *  foot is placed a quarter stride ahead along the travel direction (picture-plane component). */
function plantWorldX(b: Baked, id: string, ph: number): number {
  const phs = b.phase[id], r = b.roots[id];
  if (ph <= 0) return r[0][0];
  if (phs[phs.length - 1] < ph) return r[r.length - 1][0];
  let lo = 0, hi = phs.length - 1;
  while (lo < hi) {const m = (lo + hi) >> 1; if (phs[m] >= ph) hi = m; else lo = m + 1;}
  const a = b.actors[id];
  return r[lo][0] + strideOf(b.speed[id][lo], a.scale) / 4 * (b.vx[id][lo] || 0);
}

// Knee bend direction consistent with V4 rest pose.
const KNEE_L = (() => {const r = solveTwoBone(REST.hipL, REST.footL, BONES.thigh, BONES.shin, 1); return Math.abs(r.ctrl.x - 169) < 1 ? 1 : -1;})();
const solveSign = (s: Hand) => s === 'L' ? KNEE_L : -KNEE_L;

/** World position of a prop at frame f (held props follow the hand socket exactly; free props rest where placed). */
export function propWorld(b: Baked, id: string, f: number, poseOf: (actor: string) => Pose): {pos: V3; held: boolean} {
  const st = propState(b, id, f);
  if (st.holder) {
    // Always the holding hand's socket: one rule for every prop, so nothing can float between hands.
    const base = poseOf(st.holder.actor).handWorld[st.holder.hand];
    const o = b.props[id].holdOffset ?? [0, 0, .02];
    return {pos: [base[0] + o[0], base[1] + o[1], base[2] + o[2]], held: true};
  }
  return {pos: st.at!, held: false};
}
