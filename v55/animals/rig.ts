// V5.5 animal rig (pure, deterministic, frame-based). One rig for every species of v55/animals/species.ts:
//   quadrupeds: 4 articulated two-bone legs with species gaits (walk = lateral sequence, trot = diagonal pairs,
//               gallop = rotary), feet PLANTED in world x/z during stance (same ground-slope projection as the humans)
//   birds:      2 legs (walk or hop), folding / flapping wings, flight altitude keys, landing
// The gait of a move is chosen once per path segment from its speed (no mid-stride gait switches). Facing follows the
// travel direction with a turn-rate limit and is held at stops. Actions are weighted layers (ease in / out).
// Output pose is in DRAWING units (cm) of a canonical FACING-RIGHT profile with ground at y = 0 (svg: up = -y);
// flipX mirrors it for facing left (animals carry no text or one-sided markings, so a mirrored profile is correct).
import {SPECIES, designOf} from './species.ts';
import type {AnimalAction, Species, Gait} from './species.ts';
import {bentIK, DEPTH_Y, wrapAngle, trapezoid} from '../rig/performer55.ts';
import {hash, noise} from '../../m3/rig/face.ts';

export type V3 = [number, number, number];
export type AnimalActionDef = {type: AnimalAction; start: number; end: number; target?: V3 | string; count?: number};
export type AnimalTrack = {id: string; design: string; role: 'story' | 'background'; path: {f: number; x: number; z: number}[]; actions: AnimalActionDef[];
  carried?: {actor: string; hand: 'L' | 'R'; from: number; to: number}[]; flight?: {f: number; y: number}[]; present?: [number, number]; seed?: number; why?: string; groundY?: number};
type Pt = {x: number; y: number};
export type AnimalPose = {
  root: V3; alt: number; theta: number; flip: boolean; fs: number; toward: number; scale: number;
  body: {cx: number; cy: number; rx: number; ry: number; pitch: number; breathe: number};
  legs: {id: string; hip: Pt; knee: Pt; foot: Pt; near: boolean; front: boolean; planted: boolean; world: [number, number]}[];
  head: {x: number; y: number; pitch: number; turn: number}; neck: Pt;
  mouth: number; blink: number; ear: number; eyeHalf: number;
  tail: {x: number; y: number; angle: number};
  wing: {angle: number; spread: number}; sit: number; rest: number; carried: boolean; flying: boolean;
};
export type AnimalCue = {f: number; id: string; gain: number; animal: string; vocal: boolean};
export type AnimalBaked = {track: AnimalTrack; sp: Species; size: number; frames: number; roots: V3[]; speed: number[]; dir: [number, number][]; view: number[]; phase: number[]; gait: Gait[]; cues: AnimalCue[]; diagnostics: string[]};

const LEGS_Q = ['FL', 'FR', 'HL', 'HR'], LEGS_B = ['L', 'R'];
const OFFSETS: Record<Gait, Record<string, number>> = {
  walk: {FL: .25, FR: .75, HL: 0, HR: .5, L: 0, R: .5}, trot: {FL: 0, FR: .5, HL: .5, HR: 0, L: 0, R: .5},
  gallop: {FL: .55, FR: .65, HL: 0, HR: .1, L: 0, R: .5}, hop: {FL: 0, FR: 0, HL: 0, HR: 0, L: 0, R: 0},
};
const DUTY: Record<Gait, number> = {walk: .62, trot: .45, gallop: .3, hop: .4};
const STRIDE: Record<Gait, number> = {walk: 1.5, trot: 2.2, gallop: 3.6, hop: 2.4};   // x LEG length per gait cycle
/** Body proportions per species (x height): body-centre height, body half-height, body half-length (x length). */
const BODY: Record<string, {bc: number; ry: number; rx: number}> = {
  dog: {bc: .7, ry: .24, rx: .36}, puppy: {bc: .66, ry: .3, rx: .36}, cat: {bc: .66, ry: .27, rx: .36}, pig: {bc: .62, ry: .34, rx: .4},
  cow: {bc: .68, ry: .28, rx: .38}, carabao: {bc: .66, ry: .3, rx: .38}, goat: {bc: .7, ry: .23, rx: .36},
  chicken: {bc: .55, ry: .36, rx: .36}, rooster: {bc: .56, ry: .32, rx: .34}, bird: {bc: .5, ry: .36, rx: .36},
};
/** Leg length (m): from the hip (body centre - half body height) to the ground, slightly bent. */
export const legOf = (sp: Species, size: number) => sp.height * size * (BODY[sp.id].bc - BODY[sp.id].ry * .5) / .97;
const smooth = (x: number) => {const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u);};

function rootAt(path: AnimalTrack['path'], f: number): V3 {
  if (f <= path[0].f) return [path[0].x, 0, path[0].z];
  for (let i = 0; i + 1 < path.length; i++) if (f <= path[i + 1].f) {
    const u = trapezoid((f - path[i].f) / Math.max(1, path[i + 1].f - path[i].f));
    return [path[i].x + (path[i + 1].x - path[i].x) * u, 0, path[i].z + (path[i + 1].z - path[i].z) * u];
  }
  const l = path[path.length - 1]; return [l.x, 0, l.z];
}
const gaitFor = (sp: Species, v: number): Gait => {
  if (sp.kind === 'bird') return sp.gaits.includes('hop') ? 'hop' : 'walk';
  if (v > sp.run * .6 && sp.gaits.includes('gallop')) return 'gallop';
  if (v > sp.walk * 1.3 && sp.gaits.includes('trot')) return 'trot';
  return 'walk';
};

export function bakeAnimal(track: AnimalTrack, frames: number): AnimalBaked {
  const design = designOf(track.design), sp = SPECIES[design.species], size = design.size, L = sp.length * size;
  const diagnostics: string[] = [];
  for (const a of track.actions) if (!sp.actions.includes(a.type)) diagnostics.push(`${track.id} (${sp.id}): action "${a.type}" is not supported by this species - not performed`);
  const roots: V3[] = [], speed: number[] = [], dir: [number, number][] = [], view: number[] = [], gait: Gait[] = [], dist: number[] = [];
  let acc = 0;
  for (let f = 0; f <= frames; f++) {
    roots.push(rootAt(track.path, f));
    const p = f ? roots[f - 1] : roots[0], dx = roots[f][0] - p[0], dz = roots[f][2] - p[2], st = Math.hypot(dx, dz);
    acc += st; dist.push(acc); speed.push(st * 30);
    dir.push(st > 1e-6 ? [dx / st, dz / st] : f ? dir[f - 1] : [1, 0]);
  }
  // gait per path segment (from its average speed), held through the stop that ends it
  const segGait = track.path.slice(0, -1).map((k, i) => {const n = track.path[i + 1], d = Math.hypot(n.x - k.x, n.z - k.z), v = d / Math.max(1 / 30, (n.f - k.f) / 30); return d > .02 ? gaitFor(sp, v) : null;});
  let cur: Gait = sp.kind === 'bird' ? gaitFor(sp, 0) : 'walk';
  for (let f = 0; f <= frames; f++) {let i = track.path.findIndex((k, j) => j + 1 < track.path.length && f >= k.f && f < track.path[j + 1].f); const g = i >= 0 ? segGait[i] : null; if (g) cur = g; gait.push(cur);}
  // integrated gait phase + finishing steps after each stop (every leg lands once more, under the body)
  const raw = [0]; for (let f = 1; f <= frames; f++) raw.push(raw[f - 1] + (dist[f] - dist[f - 1]) / (STRIDE[gait[f]] * legOf(sp, design.size)));
  const phase = raw.slice(), steps: {f: number; need: number}[] = [];
  for (let f = 1; f <= frames; f++) {
    if (speed[f] <= .02 && speed[f - 1] > .02) {const at = raw[f] + steps.reduce((x, s) => x + s.need, 0); steps.push({f, need: Math.ceil(at) + 1 - at});}
    phase[f] = raw[f] + steps.reduce((x, s) => x + s.need * smooth((f - s.f) / 16), 0);
  }
  // facing: travel direction (look-ahead), rate limited, held at stops
  let vw = Math.PI / 2, hd = Math.PI / 2;
  for (let f = 0; f <= frames; f++) {
    const a = roots[Math.min(frames, f + 4)], b = roots[f], m = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const a2 = roots[Math.min(frames, f + 10)], m2 = Math.hypot(a2[0] - b[0], a2[2] - b[2]);
    if (m > .02) hd = Math.atan2(a[0] - b[0], a[2] - b[2]); else if (m2 > .06) hd = Math.atan2(a2[0] - b[0], a2[2] - b[2]);
    else {   // standing: face the target of an action that is running or about to start (eat at the bowl, look at a person)
      const act = track.actions.find(x => Array.isArray(x.target) && f >= x.start - 10 && f <= x.end && ['look', 'eat', 'drink', 'sniff', 'graze', 'peck'].includes(x.type));
      if (act) {const tg = act.target as V3, dx = tg[0] - b[0]; if (Math.abs(dx) > .05) hd = Math.sign(dx) * Math.PI / 2;}
    }
    if (f === 0) {const k = track.path.find(q => Math.hypot(q.x - track.path[0].x, q.z - track.path[0].z) > .05); vw = hd = k ? Math.atan2(k.x - track.path[0].x, k.z - track.path[0].z) : Math.PI / 2;}
    const d = wrapAngle(hd - vw); vw = wrapAngle(vw + Math.sign(d) * Math.min(Math.abs(d), .22));
    view.push(vw);
  }
  // sound cues (vocal actions on their beats; wing flaps)
  const cues: AnimalCue[] = [];
  for (const a of track.actions) {
    if (!sp.actions.includes(a.type)) continue;
    const snd = sp.sounds[a.type]; if (!snd) continue;
    const n = a.count ?? (a.type === 'bark' ? 2 : a.type === 'chirp' ? 3 : a.type === 'cluck' ? 2 : a.type === 'flap' || a.type === 'fly' ? Math.max(1, Math.round((a.end - a.start) / 12)) : 1);
    for (let i = 0; i < n; i++) cues.push({f: Math.round(a.start + (a.end - a.start) * (i + .3) / n), id: snd, gain: a.type === 'purr' ? .35 : .55, animal: track.id, vocal: !['flap', 'fly'].includes(a.type)});
  }
  cues.sort((x, y) => x.f - y.f);
  return {track, sp, size, frames, roots, speed, dir, view, phase, gait, cues, diagnostics};
}

/** Weight of an action at frame f (ease in / out over up to 6 frames). */
const weightOf = (b: AnimalBaked, type: AnimalAction, f: number) => {
  let w = 0;
  for (const a of b.track.actions) if (a.type === type && b.sp.actions.includes(type) && f >= a.start - 6 && f <= a.end + 6) {
    const k = Math.min(6, (a.end - a.start) / 3); w = Math.max(w, smooth((f - a.start + k) / (2 * k)) * smooth((a.end - f + k) / (2 * k)));
  }
  return w;
};
const activeU = (b: AnimalBaked, type: AnimalAction, f: number) => {const a = b.track.actions.find(x => x.type === type && f >= x.start && f <= x.end); return a ? (f - a.start) / Math.max(1, a.end - a.start) : -1;};

/** World plant point (x, z) of one leg for the strike at leg phase lp. */
function plant(b: AnimalBaked, legId: string, lp: number, L: number): [number, number] {
  const N = b.frames; let lo = 0;
  if (lp > 0 && b.phase[N] < lp) lo = N;
  else if (lp > 0) {let hi = N; while (lo < hi) {const m = (lo + hi) >> 1; if (b.phase[m] >= lp) hi = m; else lo = m + 1;}}
  const moving = lp > 0 && lo < N && b.speed[lo] > 1e-4, th = b.view[lo], fx = Math.sin(th), fz = Math.cos(th);
  const g = b.gait[lo], ahead = moving ? STRIDE[g] * legOf(b.sp, b.size) / 4 : 0;
  const along = b.sp.kind === 'bird' ? 0 : legId[0] === 'F' ? .32 * L : -.3 * L;
  const side = (legId.endsWith('R') ? 1 : -1) * (b.sp.kind === 'bird' ? .035 : .09) * L / .8;   // animal's right side
  const r = b.roots[lo], rx = -fz, rz = fx;   // right vector (x, z)
  return [r[0] + b.dir[lo][0] * ahead + fx * along + rx * side, r[2] + b.dir[lo][1] * ahead + fz * along + rz * side];
}

export function poseAnimal(b: AnimalBaked, f: number, carrier?: V3 | null): AnimalPose {
  const sp = b.sp, L = sp.length * b.size, H = sp.height * b.size, HH = sp.headH * b.size, fi = Math.max(0, Math.min(b.frames, f)), t = f / 30;
  const seed = b.track.seed ?? (hash(b.track.id.length * 977 + b.track.id.charCodeAt(0)) * 1e6 | 0);
  const carried = !!carrier;
  // carried: the belly rests on the carrying hand (body centre ~0.7 x height above the drawing ground)
  const root: V3 = carried ? [carrier![0], carrier![1] - H * .62, carrier![2] + .06] : [...b.roots[fi]] as V3;
  let alt = 0;
  if (!carried && b.track.flight?.length) {const k = b.track.flight; alt = k[0].y; for (let i = 0; i + 1 < k.length; i++) if (fi >= k[i].f && fi <= k[i + 1].f) alt = k[i].y + (k[i + 1].y - k[i].y) * smooth((fi - k[i].f) / Math.max(1, k[i + 1].f - k[i].f)); if (fi > k[k.length - 1].f) alt = k[k.length - 1].y;}
  const flying = alt > .03;
  const th = b.view[fi], sn = Math.sin(th), cs = Math.cos(th), flip = sn < 0, fs = Math.max(.38, Math.abs(sn)), toward = cs;
  const cm = 100;   // drawing units per metre
  const spd = b.speed[fi], gw = carried || flying ? 0 : smooth(spd / .25);
  const sit = carried ? 0 : weightOf(b, 'sit', f), rest = carried ? 0 : weightOf(b, 'rest', f);
  const breathe = Math.sin(t * (sp.kind === 'bird' ? 5 : 2.4) + seed) * (1 - gw) * .012;
  // body
  const BP = BODY[sp.id], bodyH = H * BP.bc * (1 - .55 * rest);
  const bob = gw * Math.abs(Math.sin(b.phase[fi] * Math.PI * 2)) * H * (b.gait[fi] === 'gallop' ? .06 : .025);
  const pitch = sit * -.35 + (b.gait[fi] === 'gallop' ? Math.sin(b.phase[fi] * Math.PI * 2) * .08 * gw : 0) + (flying ? .15 : 0);
  const body = {cx: 0, cy: -(bodyH + bob) * cm, rx: L * BP.rx * fs * cm, ry: H * BP.ry * cm, pitch, breathe};
  // axis helper: a point `along` metres forward of the body centre (+ height) drawn with foreshortening + depth slope
  const axis = (along: number, h: number) => ({x: along * fs * cm, y: -h * cm + along * toward * DEPTH_Y * cm});
  // legs
  const legs: AnimalPose['legs'] = [];
  const ids = sp.kind === 'bird' ? LEGS_B : LEGS_Q, g = b.gait[fi], duty = DUTY[g];
  const legLen = legOf(sp, b.size);
  for (const id of ids) {
    const front = id[0] === 'F', isRight = id.endsWith('R');
    const near = (isRight ? 1 : -1) * Math.sign(sn || 1) > 0;   // the animal's right side faces the camera when it faces screen right
    const along = sp.kind === 'bird' ? .02 * L : front ? .3 * L : -.3 * L;
    const hipM = axis(along, bodyH + bob - body.ry / cm * .5);
    const hip = {x: hipM.x, y: hipM.y + (near ? 1 : -1) * Math.abs(cs) * 2 + (!front && sp.kind !== 'bird' ? sit * bodyH * .42 * cm : 0)};
    let foot: Pt;
    let planted = false, worldAt: [number, number] = [root[0], root[2]];
    if (carried) foot = {x: hip.x + (front ? 3 : -3), y: hip.y + legLen * cm * .85};
    else if (flying) foot = {x: hip.x - 6, y: hip.y + legLen * cm * .35};
    else {
      const lp = b.phase[fi] + OFFSETS[g][id], n = Math.floor(lp), c = lp - n;
      let w: [number, number], lift = 0;
      planted = c < duty && sit < .01 && rest < .01;
      if (c < duty) w = plant(b, id, n, L); else {const q = (c - duty) / (1 - duty), p0 = plant(b, id, n, L), p1 = plant(b, id, n + 1, L), e = smooth(q); w = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e]; lift = Math.sin(Math.PI * q) * H * (g === 'gallop' ? .28 : .16);}
      // world -> drawing: screen x is world x (mirrored when facing left), depth drawn with the ground slope
      const dx = (w[0] - root[0]) * cm * (flip ? -1 : 1), dz = (w[1] - root[2]) * cm;
      foot = {x: dx, y: -lift * cm + dz * DEPTH_Y};
      worldAt = w;
      // sitting: hind feet tuck under the lowered hips; resting (lying): every foot folds under the body
      if (sit > .01 && !front && sp.kind !== 'bird') foot = {x: foot.x + (hip.x + 5 - foot.x) * sit, y: foot.y + (-1 - foot.y) * sit};
      if (rest > .01) {const fold = {x: hip.x + (front ? 12 : -8) * L / .8, y: -2}; foot = {x: foot.x + (fold.x - foot.x) * rest, y: foot.y + (fold.y - foot.y) * rest};}
    }
    const l1 = legLen * cm * .5, l2 = legLen * cm * .52;
    const bend = (sp.kind === 'bird' ? -1 : front ? 1 : -1) * Math.max(.25, Math.abs(sn));   // front: wrist forward; hind / bird: hock back
    const ik = bentIK({x: hip.x, y: hip.y}, foot, l1, l2, -bend);
    legs.push({id, hip, knee: ik.joint, foot: ik.end, near, front, planted, world: worldAt});
  }
  // head / neck
  const headAlong = sp.kind === 'bird' ? .34 * L : .5 * L;
  let headH = (sp.kind === 'bird' ? H * (BP.bc + BP.ry * .95) + L * (sp.id === 'bird' ? .1 : .09) : HH) * (1 - .45 * rest) - sit * 0 + Math.sin(t * 1.3 + seed) * .006;
  let headPitch = 0, mouth = 0, turn = 0, ear = .5 + .5 * noise(seed + 3, t * .4);
  const sniff = weightOf(b, 'sniff', f), eat = Math.max(weightOf(b, 'eat', f), weightOf(b, 'drink', f), weightOf(b, 'graze', f));
  const peck = weightOf(b, 'peck', f), crow = weightOf(b, 'crow', f);
  const groundHead = .06 * H + .02;
  headH = headH + (groundHead - headH) * Math.max(sniff * .9, eat, peck * (.6 + .4 * Math.abs(Math.sin(t * Math.PI * 3))));
  headPitch += .5 * Math.max(sniff, eat, peck) - .45 * crow;
  if (crow) headH += crow * H * .2;
  for (const [type, open] of [['bark', 1], ['meow', .8], ['moo', .9], ['oink', .6], ['bleat', .8], ['crow', 1], ['cluck', .5], ['chirp', .6], ['whimper', .3]] as [AnimalAction, number][]) {
    const u = activeU(b, type, f); if (u < 0) continue;
    const a = b.track.actions.find(x => x.type === type && f >= x.start && f <= x.end)!;
    const n = a.count ?? (type === 'bark' ? 2 : type === 'chirp' || type === 'cluck' ? 3 : 1), k = (u * n) % 1;
    mouth = Math.max(mouth, open * Math.sin(Math.PI * Math.min(1, k / .7)) * weightOf(b, type, f));
    if (type === 'bark') headPitch -= .12 * Math.sin(Math.PI * Math.min(1, k / .7));
  }
  if (eat > .3) mouth = Math.max(mouth, .3 * Math.abs(Math.sin(t * 9)) * eat);
  const lookA = b.track.actions.find(x => x.type === 'look' && f >= x.start - 6 && f <= x.end + 6);
  if (lookA && Array.isArray(lookA.target)) turn = weightOf(b, 'look', f) * Math.max(-1, Math.min(1, (lookA.target[0] - root[0]) * (flip ? -1 : 1)));
  if (carried) {headH = H * .55; headPitch = -.1;}
  const hp = axis(headAlong, headH);
  const neck = axis(headAlong * .7, (bodyH + headH) / 2);
  // tail
  const wag = weightOf(b, 'wag', f), swish = weightOf(b, 'tail-swish', f);
  const tailBase = axis(sp.kind === 'bird' ? -.42 * L : -.47 * L, bodyH + (sp.kind === 'bird' ? .04 : .05) * H);
  const tailAngle = (sp.id === 'cat' ? .6 : sp.kind === 'bird' ? .5 : .35) + wag * Math.sin(t * Math.PI * 2 * 5.5) * .6 + swish * Math.sin(t * Math.PI * 2 * 1.2) * .5 + noise(seed + 7, t * .5) * .15 - (carried ? .8 : 0) - weightOf(b, 'whimper', f) * .7;
  // wings (birds): folded, flapping in place, flight
  const flap = Math.max(weightOf(b, 'flap', f), flying ? 1 : 0), land = weightOf(b, 'land', f);
  const freq = sp.id === 'bird' ? 9 : 5;
  const wing = {angle: flap * Math.sin(t * Math.PI * 2 * freq) * 1.1 + land * .9, spread: Math.max(flap, land)};
  // blink (deterministic: every ~2.5-5 s for ~4 frames)
  const period = 75 + Math.floor(hash(seed + 5) * 70), ph = (fi + Math.floor(hash(seed) * period)) % period;
  const blink = sit + rest > 1.5 ? .2 : ph < 4 ? Math.abs(ph - 2) / 2 : 1;
  const eyeHalf = weightOf(b, 'purr', f) * .6 + rest * .4;
  return {root: [root[0], root[1] + (carried ? 0 : b.track.groundY ?? 0) + alt, root[2]], alt, theta: th, flip, fs, toward, scale: b.size, body, legs,
    head: {x: hp.x, y: hp.y, pitch: headPitch, turn}, neck, mouth, blink, ear, eyeHalf, tail: {x: tailBase.x, y: tailBase.y, angle: tailAngle}, wing, sit, rest, carried, flying};
}

/** Lowest drawn point of the feet (cm, ground = 0) and the world position of the head (for contact checks). */
export function headWorld(b: AnimalBaked, p: AnimalPose): V3 {
  const s = p.flip ? -1 : 1;
  return [p.root[0] + p.head.x / 100 * s, p.root[1] - p.head.y / 100, p.root[2]];
}
