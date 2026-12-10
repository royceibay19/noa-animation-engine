// V5.5 performer (derived from m4/rig/performer.ts, which stays untouched). Same action library, prop physics and cues;
// NEW locomotion (diagnosed in v55/verify/diag-gait54.json):
//   * travel heading (0 = facing the camera, +pi/2 = facing screen right, pi = facing away) integrated per frame with a
//     turn-rate limit and look-ahead, held at stops, eased to a three-quarter front at rest (turn-capable artwork) or to
//     front (front-only artwork); explicit yaw keys only steer the body while it stands
//   * feet planted in WORLD x AND z (V5.4 planted x only: 2.7 m slip walking toward / away from the camera); depth is
//     drawn with a fixed ground-slope projection (DEPTH_Y); legs solved in 3D (knee bends toward the travel direction)
//   * stride length tied to speed and gait style (walk / run / tired), walk duty 0.56 (double support), run 0.38 (flight)
//   * arms swing OPPOSITE their own leg along the travel direction, driven by the actual foot positions (V5.4 swung both
//     arms the same screen direction on every frame); carrying hands keep their carry pose
//   * weight shift over the stance foot, bob, run / tired lean, deterministic (frame-based, no time / random)
//   * anatomical sides: rig 'L' is the character's anatomical RIGHT (viewer's left of the front drawing) - see ANATOMY.
// Pure TypeScript (no React) so it is unit-testable in Node and identical at render time.
import {p, add, sub, scale, lerpP, len, rot, smooth, clamp01, solveTwoBone, BONES, REST, shoulder as shoulderF, hip as hipF, restHand as restHandF, restFoot, ARM_REACH, mirror, arcLerp} from '../../m3/rig/skeleton.ts';
const shoulder = shoulderF, restHand = restHandF;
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
export type GaitStyle = 'walk' | 'run' | 'tired';
export type ActorDef = {
  id: string; character: string; scale: number; height: number; seed: number;
  /** V5.5: the character has turn artwork (three-quarter / profile / back drafts); false = front-only drawing. */
  turn?: boolean;
  /** V5.5: height of the floor the actor stands on (raised sidewalk slabs); default 0. */
  groundY?: number;
  /** V5.5: gait style keys (default walk; speeds above ~1.6 m/s blend into a run automatically). */
  gait?: {f: number; style: GaitStyle}[];
  path: {f: number; x: number; z: number}[]; yaw?: {f: number; v: number}[];
  emotions: EmotionKey[]; actions: Action[]; surface: string; words?: {text: string; start: number; end: number}[];
  sitting?: {seatY: number};
  present?: [number, number];
};
/** carry: pose a hand keeps while holding this prop between actions ('chest' default, 'side' for heavy items, 'none' = action-only). */
export type PropDef = {id: string; kind: string; rest: V3; holdOffset?: V3; heldBy?: {actor: string; hand: Hand}; carry?: 'chest' | 'side' | 'none';
  /** V5.5: a prop that comes into being in heldBy's hand at this frame (a bowl taken out for feeding); hidden before. */
  from?: number};
export type Scene = {fps: number; frames: number; actors: ActorDef[]; props: PropDef[]};
export type Cue = {f: number; id: string; gain: number; actor?: string; n: number};
type Ev = {f: number; kind: 'attach' | 'detach' | 'transfer'; prop: string; actor?: string; hand?: Hand; at?: V3};

const PLANE_W = 1.6, TOP = 2.18, MIN_R = 58;
const TAP_K1 = .3, TAP_K2 = .6; // tap: reach / knocks / retract fractions (shared by motion and sound)
/** Ground-slope projection of depth onto the drawing (svg units of y per svg unit toward the camera): a foot 1 m nearer
 *  the camera is drawn 0.28 m lower. Matches the production cameras (eye ~1.2-1.5 m, 3-5 m away) to within ~0.1. */
export const DEPTH_Y = .28;
/** Stance fraction of the gait cycle: walking has double support (> .5), running a flight phase (< .5). */
const DUTY_WALK = .56, DUTY_RUN = .38;
/** Anatomy of the flat rig: rig side 'L' is drawn on the viewer's left of the FRONT drawing = the character's RIGHT. */
export const ANATOMY = {L: 'right', R: 'left'} as const;
export const rigSideOf = (anatomical: 'left' | 'right'): Hand => anatomical === 'right' ? 'L' : 'R';
export const wrapAngle = (a: number) => {let x = a; while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x;};

// ------------------------------------------------------------------ baking (once per scene)
export type Baked = {startHands: Map<string, P>; scene: Scene; roots: Record<string, V3[]>; speed: Record<string, number[]>; vx: Record<string, number[]>; traveled: Record<string, number[]>; phase: Record<string, number[]>; events: Ev[]; cues: Cue[]; actors: Record<string, ActorDef>; props: Record<string, PropDef>; diagnostics: string[];
  /** V5.5: travel heading (rad, 0 = toward the camera, +pi/2 = screen right), drawn body heading, unit travel dir (x,z), gait style + run weight. */
  heading: Record<string, number[]>; view: Record<string, number[]>; dir: Record<string, [number, number][]>; style: Record<string, GaitStyle[]>; runW: Record<string, number[]>};
/** V5.5: world metres per full gait cycle, tied to speed (and actor scale): ~0.92 m at 1.1 m/s walk (cadence ~1.2 Hz),
 *  ~1.7 m at 2.5 m/s run; a tired walk takes 20 % shorter steps. */
export const strideOf = (speed: number, scale: number, style: GaitStyle = 'walk') => {
  const v = Math.max(0, speed), run = style === 'tired' ? 0 : smooth((v - 1.4) / .5);
  const walk = .62 + .5 * Math.min(v, 1.6), runL = 1.0 + .45 * Math.min(v, 3.2);
  return (walk + (runL - walk) * run) * (style === 'tired' ? .8 : 1) * scale;
};
const styleAt = (a: ActorDef, f: number): GaitStyle => {let s: GaitStyle = 'walk'; for (const k of a.gait ?? []) if (k.f <= f) s = k.style; return s;};

/** Trapezoidal velocity profile (accelerate 25%, cruise, decelerate 25%): peak speed only 1.33x average. */
export function trapezoid(x: number) {
  const u = clamp01(x), a = .25, vmax = 1 / (1 - a);
  if (u < a) return vmax * u * u / (2 * a);
  if (u > 1 - a) return 1 - vmax * (1 - u) * (1 - u) / (2 * a);
  return vmax * (a / 2 + (u - a));
}
function rootAt(a: ActorDef, f: number): V3 {
  const k = a.path, y = a.groundY ?? 0;
  if (f <= k[0].f) return [k[0].x, y, k[0].z];
  for (let i = 0; i + 1 < k.length; i++) if (f <= k[i + 1].f) {
    const u = trapezoid((f - k[i].f) / Math.max(1, k[i + 1].f - k[i].f));
    return [k[i].x + (k[i + 1].x - k[i].x) * u, y, k[i].z + (k[i + 1].z - k[i].z) * u];
  }
  const l = k[k.length - 1]; return [l.x, y, l.z];
}

const contactU: Record<string, number> = {grab: .55, give: .5, receive: .5, place: .6, flip: .45};
export const contactFrame = (a: Action) => Math.round(a.start + (a.end - a.start) * (contactU[a.type] ?? .5));

export function bake(scene: Scene): Baked {
  const roots: Record<string, V3[]> = {}, speed: Record<string, number[]> = {}, vx: Record<string, number[]> = {}, traveled: Record<string, number[]> = {}, phase: Record<string, number[]> = {};
  const cues: Cue[] = [], events: Ev[] = [], diagnostics: string[] = [];
  const style: Record<string, GaitStyle[]> = {}, heading: Record<string, number[]> = {}, view: Record<string, number[]> = {}, dir: Record<string, [number, number][]> = {}, runW: Record<string, number[]> = {};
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
    const sty: GaitStyle[] = [];
    for (let f = 0; f <= scene.frames; f++) sty.push(styleAt(a, f));
    for (let f = 1; f <= scene.frames; f++) raw.push(raw[f - 1] + (d[f] - d[f - 1]) / strideOf(s[f], a.scale, sty[f]));
    // M4 fix: when motion stops, finish the step over ~12 frames (phase to the next half-step + one more), so the
    // trailing foot comes forward and both feet land under the body instead of being left behind and dragged.
    // V5.5 fix (diagnosed): M4 / V5.4 eased this finishing step over 12 frames but the next frame snapped it to the end
    // (a full cycle in one frame: both feet jumped ~0.13 m at every stop). Each finishing step now keeps its own easing
    // and lasts 12 frames per half step.
    const ph = raw.slice(), steps: {f: number; need: number; dur: number}[] = [];
    for (let f = 1; f <= scene.frames; f++) {
      if (s[f] <= .02 && s[f - 1] > .02) {
        const at = raw[f] + steps.reduce((x, st) => x + st.need, 0), need = Math.ceil(at * 2) / 2 + .5 - at;
        steps.push({f, need, dur: Math.round(12 * need / .5)});
      } else if (s[f] > .02 && s[f - 1] <= .02 && steps.length) {
        // restart after a stop: a finishing step ends at a heel strike, so without this the first stance would run the
        // whole duty cycle and leave that foot ~0.45 m behind (hips dropping into a crouch). Ease in a quarter cycle
        // (the same mid-stance start as the first walk).
        steps.push({f, need: .25, dur: 10});
      }
      ph[f] = raw[f] + steps.reduce((x, st) => x + st.need * smooth((f - st.f) / st.dur), 0);
    }
    roots[a.id] = r; speed[a.id] = s; vx[a.id] = v; traveled[a.id] = d; phase[a.id] = ph; style[a.id] = sty;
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
  for (const a of scene.actors) {const h = headingOf(scene, a, roots[a.id], speed[a.id], events, props); heading[a.id] = h.heading; view[a.id] = h.view; dir[a.id] = h.dir; runW[a.id] = h.runW;}
  return {startHands: new Map(), scene, roots, speed, vx, traveled, phase, events, cues, actors, props, diagnostics, heading, view, dir, style, runW};
}

/** V5.5 facing. Travel heading = direction of motion over a short look-ahead (so the body turns while it starts off,
 *  not after); held through stops. The DRAWN heading (view) turns at most TURN_RATE per frame:
 *   moving            -> the travel heading (front-only artwork: front with a 0.65 face turn, as V5.4)
 *   standing          -> explicit yaw keys (attention: look at the person addressed) or, after 12 still frames,
 *                        a three-quarter front on the side it last faced (a back view turns round through the side)
 *   acting / holding  -> at most 0.9 rad (three-quarter), so both hands stay readable beside the body
 *   seated            -> at most 0.5 rad */
const TURN_RATE = .16;
function headingOf(scene: Scene, a: ActorDef, r: V3[], s: number[], events: Ev[], props: Record<string, PropDef>) {
  const N = scene.frames, heading: number[] = [], view: number[] = [], dir: [number, number][] = [], runW: number[] = [];
  const disp = (f: number, g: number) => {const p0 = r[Math.max(0, Math.min(N, f))], p1 = r[Math.max(0, Math.min(N, g))]; return [p1[0] - p0[0], p1[2] - p0[2]];};
  // busy frames: arm actions (with their blends) and holding a prop with a carry pose
  const busy = new Uint8Array(N + 1);
  for (const act of a.actions) if (CAPTURES.has(act.type) || act.type === 'count' || act.type === 'holdHigh') for (let f = Math.max(0, act.start - 8); f <= Math.min(N, act.end + 10); f++) busy[f] = 1;
  const holdSpans: [number, number][] = [];
  {let since = -1; const start = Object.values(props).filter(p => p.heldBy?.actor === a.id && (p.carry ?? 'chest') !== 'none'); const held = new Set<string>(start.map(p => p.id)); if (held.size) since = Math.max(0, Math.min(...start.map(p => p.from ?? 0)));
    for (const e of events) {const mine = (e.kind === 'attach' || e.kind === 'transfer') && e.actor === a.id;
      if (mine && (props[e.prop]?.carry ?? 'chest') !== 'none') {if (!held.size) since = e.f; held.add(e.prop);}
      else if (held.has(e.prop)) {held.delete(e.prop); if (!held.size) {holdSpans.push([since, e.f]); since = -1;}}}
    if (held.size && since >= 0) holdSpans.push([since, N]);}
  for (const [x, y] of holdSpans) for (let f = Math.max(0, x); f <= Math.min(N, y); f++) busy[f] = 1;
  const explicit = (f: number) => {const k = a.yaw; if (!k?.length) return null; if (f <= k[0].f) return k[0].v;
    for (let i = 0; i + 1 < k.length; i++) if (f <= k[i + 1].f) return k[i].v + (k[i + 1].v - k[i].v) * smooth((f - k[i].f) / Math.max(1, k[i + 1].f - k[i].f));
    return k[k.length - 1].v;};
  let hd = 0, vw = 0, still = 0, last = 0;
  for (let f = 0; f <= N; f++) {
    const [dx, dz] = disp(f, f + 4), m = Math.hypot(dx, dz);
    const [ax, az] = disp(f, f + 10), am = Math.hypot(ax, az);
    const moving = s[f] > .15 || m > .03;
    if (m > .03) hd = Math.atan2(dx, dz); else if (am > .08) hd = Math.atan2(ax, az);   // look-ahead: turn before starting
    dir.push(m > 1e-4 ? [dx / m, dz / m] : f ? dir[f - 1] : [0, 1]);
    heading.push(hd);
    still = moving || am > .08 ? 0 : still + 1;
    const ex = explicit(f), sit = sitAmount(a, f);
    let target: number;
    if (!a.turn) target = still === 0 ? .65 * Math.sin(hd) : (ex ?? 0);                      // front-only artwork (V5.4 range)
    else if (still === 0) target = hd;
    else if (ex !== null) target = ex * 1.2;
    else if (still > 12) target = Math.max(-.6, Math.min(.6, Math.abs(last) > Math.PI / 2 ? Math.sign(last) * .6 : last));
    else target = vw;
    if (a.turn && busy[f]) target = Math.max(-.9, Math.min(.9, Math.abs(wrapAngle(target)) > Math.PI / 2 ? Math.sign(wrapAngle(target)) * .9 : target));
    if (sit > .01) target = Math.max(-.5, Math.min(.5, a.turn ? target : target));
    const delta = wrapAngle(target - vw);
    vw = f === 0 ? target : wrapAngle(vw + Math.sign(delta) * Math.min(Math.abs(delta), Math.max(.015, Math.abs(delta) * .3), TURN_RATE));
    if (!a.turn) vw = Math.max(-1, Math.min(1, vw));
    if (still === 0) last = vw;
    view.push(vw);
    // run weight from speed averaged over +-5 frames (as V5.4), zero for a tired walk
    let s2 = 0; for (let g = f - 5; g <= f + 5; g++) s2 += s[Math.max(0, Math.min(N, g))] ?? 0;
    runW.push(styleAt(a, f) === 'tired' ? 0 : smooth((s2 / 11 - 1.4) / .5));
  }
  return {heading, view, dir, runW};
}

// ------------------------------------------------------------------ prop state
export type PropState = {holder?: {actor: string; hand: Hand}; at?: V3};
export function propState(b: Baked, id: string, f: number): PropState {
  const def = b.props[id];
  let st: PropState = def.heldBy && f >= (def.from ?? -Infinity) ? {holder: def.heldBy} : {at: def.rest};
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
  for (const pr of Object.values(b.props)) if (pr.heldBy && pr.heldBy.actor === actor && pr.heldBy.hand === hand && f >= (pr.from ?? -Infinity)) out = {prop: pr.id, since: pr.from ?? -Infinity};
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
export type ViewKind = 'front' | 'three-quarter' | 'profile' | 'back';
/** V5.5 view data: drawn heading theta, travel heading, artwork kind, which hands are on the camera side, gait weights. */
export type View55 = {theta: number; heading: number; turn: boolean; kind: ViewKind; near: Record<Hand, boolean>; run: number; tired: boolean};
export type Pose = {
  xf: Xf; yaw: number; headTilt: number; arms: Record<Hand, Limb>; legs: Record<Hand, LegDraw>;
  face: Face; blink: number; gaze: P; mouth: {speaking: boolean; width: number; open: number};
  handFront: Record<Hand, boolean>; handWorld: Record<Hand, V3>; root: V3; diagnostics: string[];
  view: View55; feet: Record<Hand, {planted: boolean; lift: number; world: [number, number]}>;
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
  const fi = Math.max(0, Math.min(b.scene.frames, f));
  const gw = ref ? 0 : smooth(spdAvg / .4), run = ref ? 0 : b.runW[id][fi], tired = !ref && b.style[id][fi] === 'tired';
  const cyc = b.phase[id][fi] % 1;
  const sit = ref ? 0 : sitAmount(a, f);
  // V5.5 view: turn-capable artwork narrows the body by cos(heading) (a back view swaps the screen sides of L / R);
  // front-only artwork keeps the V5.4 face turn + torso squash.
  const turn = !!a.turn, th = ref ? 0 : b.view[id][fi], cw = turn ? Math.cos(th) : 1;
  const yaw = ref ? 0 : turn ? (Math.abs(th) > Math.PI / 2 ? 0 : Math.max(-.35, Math.min(.35, th))) : th;
  const bs = 1 - Math.abs(yaw) * .18;
  const VW = (q: P): P => turn ? p(200 + (q.x - 200) * cw, q.y) : q;
  const shoulder = (s: Hand) => VW(shoulderF(s)), restHand = (s: Hand) => VW(restHandF(s)), hip = (s: Hand) => VW(hipF(s));
  const HV = {chest: {L: VW(HOLD.chest.L), R: VW(HOLD.chest.R)}, side: {L: VW(HOLD.side.L), R: VW(HOLD.side.R)}, up: {L: VW(HOLD.up.L), R: VW(HOLD.up.R)}} as typeof HOLD;
  // knees / elbows bend toward the travel direction (turn artwork: toward where the body faces)
  const hg = ref ? 0 : b.heading[id][fi], fwdA = turn ? th : hg;
  const fwd3 = {x: Math.sin(fwdA), z: Math.cos(fwdA)};
  const k = 400 / (PLANE_W * a.scale);            // svg units per world metre

  // --- body offset (bob / breathing / sit drop / sway) and lean
  const breathe = ref ? 0 : Math.sin(t * 1.8 + seed) * .8 * (1 - gw);
  const bob = gw * Math.abs(Math.sin(cyc * Math.PI * 2)) * (4 + 4 * run + (tired ? 3 : 0));
  const hipSvgY = (TOP - seatYOf(a) / a.scale) * 250;
  const drop = sit * Math.max(0, hipSvgY - 365);
  let dy = -bob + breathe + drop + (tired ? 4 * gw : 0);

  // --- V5.5 feet: planted in WORLD x and z from heel strike to toe-off (stance = duty of the cycle), then swung to
  // the next plant with a lift; a run has a flight phase. Depth is drawn with the ground-slope projection DEPTH_Y.
  const duty = DUTY_WALK + (DUTY_RUN - DUTY_WALK) * run;
  const feetPlan = {} as Record<Hand, {w: [number, number]; lift: number; fwd: number}>;
  for (const s of ['L', 'R'] as Hand[]) {
    const off = s === 'R' ? .5 : 0;
    const pf = b.phase[id][fi] + off, n = Math.floor(pf), c = pf - n;
    const plant = (m: number) => plantWorld(b, id, m - off, s);
    let w: [number, number], lift = 0;
    if (ref) w = plantWorld(b, id, -1, s);
    else if (c < duty) w = plant(n);
    else {const q = (c - duty) / (1 - duty), p0 = plant(n), p1 = plant(n + 1), e = smooth(q); w = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e]; lift = Math.sin(Math.PI * q) * (22 + 18 * run - (tired ? 8 : 0));}
    // how far this foot is ahead of the body along the travel direction (-1 behind .. +1 ahead), drives the arms
    const d = b.dir[id][fi], strideNow = strideOf(spd, a.scale, b.style[id][fi]);
    const ahead = ((w[0] - root[0]) * d[0] + (w[1] - root[2]) * d[1]) / Math.max(.05, strideNow / 2);
    feetPlan[s] = {w, lift, fwd: Math.max(-1, Math.min(1, ahead))};
  }
  // 3D hip / foot (body-local svg units, z toward the camera) for the hip drop and the leg IK
  const lateral3 = (s: Hand, half: number) => {const side = s === 'L' ? 1 : -1, ang = turn ? th : (ref ? 0 : Math.max(-.65, Math.min(.65, th))); return {x: -Math.cos(ang) * half * side, z: Math.sin(ang) * half * side};};
  if (!ref) {
    let need = 0;
    for (const s of ['L', 'R'] as Hand[]) {
      const fx = 200 + (feetPlan[s].w[0] - root[0]) * k / a.height, fz = (feetPlan[s].w[1] - root[2]) * k / a.height;
      const hz = lateral3(s, 200 - REST.hipL.x).z;
      const hx = (fx - 200) / bs - (hip(s).x - 200), dz = fz - hz;
      const reachV = Math.sqrt(Math.max(0, (BONES.thigh + BONES.shin - .5) ** 2 - hx * hx - dz * dz));
      need = Math.max(need, (restFoot(s).y - feetPlan[s].lift * gw - hip(s).y) - reachV);
    }
    dy = Math.max(dy, need + .5); // a floor, not an addition: the walk bob must not lift the hips out of reach
  }
  // weight shift: the pelvis sways over the stance foot (visible in the front / three-quarter view only)
  let dx = ref ? 0 : noise2(seed + 3, t * .35) * 2.5 * (1 - gw) - gw * (1 - run) * 4 * Math.sin(cyc * Math.PI * 2) * (turn ? cw : 1);
  const leanDir = Math.sin(turn ? th : hg);
  let lean = gw * (run * 7 + (tired ? 5 : 0)) * (Math.abs(leanDir) > .2 ? Math.sign(leanDir) : 0) + (ref ? 0 : noise(seed + 9, t * .4) * .8);
  let headTilt = ref ? 0 : noise2(seed + 5, t * .5) * 1.6 + (tired ? 7 * gw : 0);
  let headYaw = 0;
  const gaze = ref ? p(0, 0) : p(Math.round(noise(seed + 11, t * .6) * 2) / 2 * .5, tired ? .5 * gw : 0);

  // --- base hands: rest + idle drift, or walk/run swing. V5.5: each arm swings OPPOSITE its own leg along the
  // travel direction (driven by where that foot actually is), drawn through the same depth projection as the legs.
  const hands: Record<Hand, P> = {L: restHand('L'), R: restHand('R')};
  const ampK = tired ? .45 : 1;
  for (const s of ['L', 'R'] as Hand[]) {
    const sh = shoulder(s);
    const idle = ref ? p(0, 0) : p(noise(seed + (s === 'L' ? 21 : 37), t * .45) * 3.5, noise(seed + (s === 'L' ? 23 : 39), t * .4) * 3);
    const legFwd = feetPlan[s].fwd;                         // own leg ahead (+) / behind (-)
    const amp = rad((26 + 6 * (hash(seed * 13 + (s === 'L' ? 1 : 2)) - .5)) * ampK);
    const alpha = -legFwd * amp;                             // arm forward when its own leg is behind
    const lat = lateral3(s, 200 - REST.handL.x);             // the arm hangs a little outward (rest hand x 99)
    const dirX = turn ? fwd3.x : Math.sin(hg), dirZ = turn ? fwd3.z : Math.cos(hg);
    const L = 115;                                           // rest hand drop below the shoulder
    const walk3 = {x: lat.x + Math.sin(alpha) * L * dirX, y: Math.cos(alpha) * L, z: lat.z + Math.sin(alpha) * L * dirZ};
    const runF = -legFwd * 26;                               // bent arms: forearm swings fore / aft
    const latR = lateral3(s, 63);                            // run: hands closer to the body (V5.4 run hand x 137)
    const run3 = {x: latR.x + runF * dirX, y: 62 - 12 * Math.abs(legFwd), z: latR.z + runF * dirZ};
    const v3 = {x: walk3.x + (run3.x - walk3.x) * run, y: walk3.y + (run3.y - walk3.y) * run, z: walk3.z + (run3.z - walk3.z) * run};
    const shZ = lateral3(s, 200 - REST.shoulderL.x).z;
    const loco = p(200 + v3.x, sh.y + v3.y + (v3.z - shZ) * DEPTH_Y);
    hands[s] = add(lerpP(restHand(s), loco, gw), idle);
    if (sit > 0) hands[s] = lerpP(hands[s], VW(s === 'L' ? p(150, 352) : p(250, 352)), sit * .8);
  }

  // --- carrying: a hand that holds a prop keeps a carry pose between actions (no drooping back to rest),
  // eased in over 8 frames from the moment it took hold so attaching never pops.
  if (!ref) for (const s of ['L', 'R'] as Hand[]) {
    const held = heldIn(b, id, s, f);
    if (!held) continue;
    const mode = b.props[held.prop].carry ?? 'chest';
    if (mode === 'none') continue;
    const k = smooth((f - held.since) / 8);
    const carryPose = mode === 'side' ? add(restHand(s), p(s === 'L' ? 6 : -6, -18)) : HV.chest[s];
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
        const tgt = toLocal(pw), hold = HV[act.hold ?? 'chest'][hand];
        const antic = add(from, p(-side * 8, -6));
        const q = u < .15 ? hl(from, antic, smooth(u / .15)) : u < .55 ? hl(antic, tgt, easeOutBack(seg(u, .15, .55))) : u < .7 ? add(tgt, p(0, -4 * smooth(seg(u, .55, .7)))) : hl(add(tgt, p(0, -4)), hold, smooth(seg(u, .7, 1)));
        blendHand(hand, q);
        lean += w * side * 3 * Math.sin(Math.PI * Math.min(1, u / .7));
        headTilt += w * 6 * Math.sin(Math.PI * Math.min(1, u / .8));
        break;
      }
      case 'place': {
        const tgt = toLocal(act.at), hold = HV.chest[hand];
        const q = u < .6 ? hl(from, tgt, smooth(u / .6)) : hl(tgt, restHand(hand), smooth(seg(u, .6, 1)));
        blendHand(hand, q); headTilt += w * 5;
        break;
      }
      case 'give': {
        const meet = toLocal(meetWorld(id, act.to, contactFrame(act)));
        const hold = HV.chest[hand];
        const q = u < .5 ? hl(from, meet, easeOutBack(u / .5)) : hl(meet, restHand(hand), smooth(seg(u, .55, 1)));
        blendHand(hand, q); lean += w * side * 4 * Math.sin(Math.PI * u);
        break;
      }
      case 'receive': {
        const giveAct = b.actors[act.from]?.actions.find(x => x.type === 'give' && x.to === id);
        const fc = giveAct ? contactFrame(giveAct) : act.start + (act.end - act.start) / 2;
        const meet = toLocal(meetWorld(act.from, id, fc)), hold = HV.chest[hand];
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
        const q = u < .45 ? hl(from, part, smooth(u / .45)) : u < .6 ? add(part, p(noise(seed + 51, t * 6) * 3, 0)) : hl(part, HV.chest[hand], smooth(seg(u, .6, 1)));
        blendHand(hand, q); setEmo('fear', w * .9); headTilt -= w * 4;
        break;
      }
      case 'count': {
        const n = act.count, k = u * n, i = Math.min(n - 1, Math.floor(k)), sub01 = k - i;
        if (act.item === 'bill') {
          blendHand(other, HV.chest[other]);
          const pinch = add(HV.chest[other], p(side * 10, -6)), out = add(HV.chest[hand], p(side * 24, 8));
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
        const q = u < .3 ? hl(from, meet, easeOutBack(u / .3)) : u < .8 ? add(meet, p(noise(seed + 61, t * 2.5) * 3, noise(seed + 63, t * 2.5) * 2)) : hl(meet, HV.chest[hand], smooth(seg(u, .8, 1)));
        blendHand(hand, q); lean += w * side * 3;
        break;
      }
      case 'move': {
        // Chained with the same hand's next action? Then stay at the target and let the next action start from
        // here (pot -> plate in one motion) instead of rushing back to the carry pose in between.
        const tgt = toLocal(act.at), hold = HV.chest[hand];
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
  // V5.5 arms: two-bone IK from the (view-aware) shoulder; the elbow bends outward in the front view (V4 look) and
  // behind the travel / facing direction in the side view, blended through straight (no flip pop).
  const sideDir = Math.sign(Math.sin(turn ? th : hg)) || 1;
  const wsArm = ref ? 0 : turn ? smooth((Math.abs(Math.sin(th)) - .3) / .4) : gw * Math.abs(Math.sin(hg)) * .8;
  const armIK = (s: Hand, target: P): Limb => {
    const sf = (s === 'L' ? ELBOW_L : -ELBOW_L) * (cw < 0 ? -1 : 1), ss = sideDir;   // ss: +1 = joint behind a rightward walker
    return bentIK(shoulder(s), target, BONES.upperArm, BONES.foreArm, sf * (1 - wsArm) + ss * wsArm);
  };
  const arms = {L: armIK('L', hands.L), R: armIK('R', hands.R)};

  // --- V5.5 legs: 3D two-bone IK (body-local svg units, z toward the camera) from the hip to the planted / swinging
  // foot; the knee bends toward the travel direction (front view: the V4 rest bend at rest, toward the camera - i.e.
  // along the leg in the drawing - while walking). Drawn through the ground-slope projection. Sitting: as V5.4.
  const legs = {} as Record<Hand, LegDraw>;
  const feet = {} as Record<Hand, {planted: boolean; lift: number; world: [number, number]}>;
  for (const s of ['L', 'R'] as Hand[]) {
    const {w, lift} = feetPlan[s];
    feet[s] = {planted: lift <= 1e-6, lift, world: w};
    const groundSvg = p(200 + (w[0] - root[0]) * k, 556 + (restFoot(s).y - 556) * xf.h - lift * gw * xf.h);
    const footLocal = svgToLocal(xf, groundSvg), fz = (w[1] - root[2]) * k / xf.h;
    const h = hip(s), hz = lateral3(s, 200 - REST.hipL.x).z;
    if (sit > .01) {
      const crouch = seatYOf(a) < .4;   // V5.5: no chair - a squat: knees further apart
      const knee = add(h, crouch ? p((s === 'L' ? -1 : 1) * 34, 30) : p((s === 'L' ? -1 : 1) * 18, 22));
      const ik = solveTwoBone(h, footLocal, BONES.thigh, BONES.shin, s === 'L' ? 1 : -1);
      const j = lerpP(ik.joint, knee, sit), e = footLocal;
      legs[s] = {root: h, joint: j, end: e, ctrl: sub(scale(j, 2), lerpP(h, e, .5)), foreshortened: true};
      continue;
    }
    const H = {x: h.x, y: h.y, z: hz}, F = {x: footLocal.x, y: footLocal.y, z: fz};
    const d3 = {x: F.x - H.x, y: F.y - H.y, z: F.z - H.z}, D = Math.hypot(d3.x, d3.y, d3.z) || 1e-6;
    const l1 = BONES.thigh, l2 = BONES.shin, r = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 1e-3, D));
    const u = {x: d3.x / D, y: d3.y / D, z: d3.z / D};
    const ca = (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), al = Math.acos(Math.max(-1, Math.min(1, ca)));
    // bend direction: front rest bend (in the picture plane) blended with knee-forward (3D), made perpendicular to the leg
    const len2 = Math.hypot(u.x, u.y) || 1e-6, perp2 = {x: -u.y / len2, y: u.x / len2};
    const sf = solveSign(s) * (turn && cw < 0 ? -1 : 1);
    const wsLeg = ref ? 0 : turn ? Math.max(gw, smooth((Math.abs(Math.sin(th)) - .3) / .4)) : gw;
    const fr = {x: perp2.x * sf, y: perp2.y * sf, z: 0}, kf = {x: fwd3.x, y: 0, z: fwd3.z};
    let n = {x: fr.x * (1 - wsLeg) + kf.x * wsLeg, y: fr.y * (1 - wsLeg), z: kf.z * wsLeg};
    const dn = n.x * u.x + n.y * u.y + n.z * u.z; n = {x: n.x - u.x * dn, y: n.y - u.y * dn, z: n.z - u.z * dn};
    const nl = Math.hypot(n.x, n.y, n.z); n = nl > 1e-4 ? {x: n.x / nl, y: n.y / nl, z: n.z / nl} : fr;
    const J = {x: H.x + u.x * l1 * Math.cos(al) + n.x * l1 * Math.sin(al), y: H.y + u.y * l1 * Math.cos(al) + n.y * l1 * Math.sin(al), z: H.z + u.z * l1 * Math.cos(al) + n.z * l1 * Math.sin(al)};
    const E = {x: H.x + u.x * r, y: H.y + u.y * r, z: H.z + u.z * r};
    const proj = (q: {x: number; y: number; z: number}) => p(q.x, q.y + q.z * DEPTH_Y);
    const joint = proj(J), end = proj(E);
    legs[s] = {root: h, joint, end, ctrl: sub(scale(joint, 2), lerpP(h, end, .5)), foreshortened: false};
  }

  const face = faceAt(a.emotions, f, emoOverride);
  const lip = a.words ? lipAt(a.words, f, fps) : {speaking: false, width: 1, open: 0};
  const torso = (q: P) => q.x > 140 && q.x < 260 && q.y > 215 && q.y < 387;
  // V5.5: which hands are on the camera side of the body (a far-side hand's prop sits just behind the billboard, so
  // the body hides it where they overlap, exactly like the drawn hand)
  const near = {L: !turn || Math.cos(th) + Math.sin(th) * .9 >= -.05, R: !turn || Math.cos(th) - Math.sin(th) * .9 >= -.05};
  const handWorld = {L: svgToWorld(xf, localToSvg(xf, arms.L.end), near.L ? .03 : -.03), R: svgToWorld(xf, localToSvg(xf, arms.R.end), near.R ? .03 : -.03)};
  const kind: ViewKind = !turn ? 'front' : Math.abs(th) < .35 ? 'front' : Math.abs(th) < 1.15 ? 'three-quarter' : Math.abs(th) <= 2.0 ? 'profile' : 'back';
  return {
    xf, yaw, headTilt: headTilt + (ref ? 0 : face.tilt), arms, legs, face, blink: ref ? 1 : blinkAt(seed, f, fps), gaze,
    mouth: {speaking: lip.speaking, width: lip.width, open: lip.open}, handFront: {L: near.L && torso(arms.L.end), R: near.R && torso(arms.R.end)},
    handWorld, root, diagnostics: diag, view: {theta: th, heading: hg, turn, kind, near, run, tired}, feet,
    ...(headYaw ? {yaw: Math.max(-1, Math.min(1, yaw + headYaw))} : {}),
  } as Pose;
}

/** Two-bone IK with a continuous bend factor (+1 / -1 = the two mirror solutions of solveTwoBone, 0 = straight in
 *  the drawing, i.e. the joint bends toward / away from the camera). Bone lengths are exact in 3D. */
export function bentIK(root: P, target: P, l1: number, l2: number, bend: number): Limb {
  const d = sub(target, root), D = len(d) || 1e-6;
  const r = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(l1 + l2 - 1e-3, D)), dir = scale(d, 1 / D);
  const al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r))));
  const perp = p(-dir.y, dir.x), b = Math.max(-1, Math.min(1, bend));
  const joint = add(root, add(scale(dir, l1 * Math.cos(al)), scale(perp, l1 * Math.sin(al) * b)));
  const end = add(root, scale(dir, r));
  return {root, joint, end, reached: Math.abs(D - r) < .5, ctrl: sub(scale(joint, 2), lerpP(root, end, .5))};
}

/** V5.5: world (x, z) where a foot is planted when the actor's gait phase reaches ph (heel strike): a quarter stride
 *  ahead along the travel direction, beside the body line by the hip spacing (turned with the drawn body for turn
 *  artwork; front-only artwork keeps the V4 front spacing). Before any walking: under the body at the start; strikes
 *  beyond the baked path: under the final position. */
function plantWorld(b: Baked, id: string, ph: number, s: Hand): [number, number] {
  const phs = b.phase[id], r = b.roots[id], a = b.actors[id], N = r.length - 1;
  let lo = 0;
  if (ph > 0 && phs[N] < ph) lo = N;
  else if (ph > 0) {let hi = N; while (lo < hi) {const m = (lo + hi) >> 1; if (phs[m] >= ph) hi = m; else lo = m + 1;}}
  const moving = ph > 0 && lo < N && b.speed[id][lo] > 1e-4;
  const d = b.dir[id][lo], ahead = moving ? strideOf(b.speed[id][lo], a.scale, b.style[id][lo]) / 4 : 0;
  const k = 400 / (PLANE_W * a.scale), half = (200 - REST.footL.x) * a.height / k, side = s === 'L' ? 1 : -1;
  const ang = a.turn ? b.view[id][lo] : 0;
  return [r[lo][0] + d[0] * ahead - Math.cos(ang) * half * side, r[lo][2] + d[1] * ahead + Math.sin(ang) * half * side];
}

// Knee / elbow bend directions consistent with the V4 rest pose.
const KNEE_L = (() => {const r = solveTwoBone(REST.hipL, REST.footL, BONES.thigh, BONES.shin, 1); return Math.abs(r.ctrl.x - 169) < 1 ? 1 : -1;})();
const ELBOW_L = (() => {const e = lerpP(REST.armCtrlL, lerpP(REST.shoulderL, REST.handL, .5), .5), d = sub(REST.handL, REST.shoulderL), q = sub(e, REST.shoulderL); return Math.sign(d.x * q.y - d.y * q.x) || 1;})();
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
