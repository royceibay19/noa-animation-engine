// The characters act out a script. A script is a list of scenes: who is there, where they walk to, and their lines.
// Everything on screen at time t comes from actAt(), so renders are repeatable and tests can check the acting.
// All positions are measured from the middle of the scene's place in the barangay.
import {REST, mirror} from '../../m3/rig/skeleton.ts';
import type {Pose} from '../../v55/rig/performer55.ts';
import {gaitPose, CYCLE} from './gait.ts';
import {NOA_SCALE} from './motion.ts';
import {captionChunks, captionAt} from './captions.ts';
import type {Caption, Chunk} from './captions.ts';
import {PEOPLE} from './noa.ts';
import type {Who, Face, View} from './noa.ts';
import {SPOTS} from './barangay.ts';

type V = [number, number, number];
type XZ = [number, number];
export type Gesture = 'idle' | 'talk' | 'show' | 'give' | 'point' | 'think' | 'shrug' | 'jump' | 'tap';
/** `to`: who is being talked to, or 'camera'. `shot`: on the speaker, on both, or [x, y, z, distance] for a thing. */
export type Line = {who: Who; to: string; text: string; do: Gesture; face: Face; prop?: string; shot: 'speaker' | 'two' | [number, number, number, number]; then?: Record<string, {prop: string | null}>};
/** `from`: walks in from there. `enter`: only comes in just before that line. `toward`: who they face while listening. */
type ActorDef = {who: Who; at: XZ; from?: XZ; face: Face; toward?: Who; enter?: number; prop?: string};
export type Script = {title: string; scenes: {scene: number; place: string; actors: ActorDef[]; lines: Line[]}[]};

type Word = {text: string; start: number; end: number};
export type TimedLine = Line & {start: number; end: number; words: Word[]; chunks: Chunk[]};
type TimedActor = ActorDef & {leave: number; arrive: number};
export type Scene = {place: string; from: number; to: number; actors: TimedActor[]; lines: TimedLine[]};
export type Show = {scenes: Scene[]; seconds: number};

const SPEED = 1.15;          // metres per second
const GAP = .28, TAIL = .5;  // pause between lines, and after a scene's last line
const CUT = .28;             // how long the camera takes to move to the next shot
const dist = (a: XZ, b: XZ) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Without a recording, a line lasts as long as it takes to say it calmly. */
function words(text: string, start: number, end: number): Word[] {
  const parts = text.split(' '), letters = parts.reduce((n, w) => n + w.length + 1, 0);
  let at = start;
  return parts.map(w => {const long = (end - start) * (w.length + 1) / letters, word = {text: w, start: at, end: at + long * .85}; at += long; return word;});
}

export function buildShow(script: Script): Show {
  let clock = 0;
  const scenes = script.scenes.map((s): Scene => {
    const from = clock;
    const actors = s.actors.map((a): TimedActor => {
      const walk = a.from ? dist(a.from, a.at) / SPEED : 0;
      return {...a, leave: from, arrive: from + walk};
    });
    clock = from + Math.max(.6, ...actors.filter(a => a.enter === undefined).map(a => a.arrive - from));
    const lines = s.lines.map((l, i): TimedLine => {
      for (const a of actors) if (a.enter === i) {
        const walk = a.from ? dist(a.from, a.at) / SPEED : 0;
        a.leave = clock; a.arrive = clock + walk; clock = a.arrive + .1;
      }
      const start = clock, end = start + Math.max(1.4, l.text.length * .062 + .45);
      clock = end + GAP;
      const spoken = words(l.text, start + .05, end - .25);
      return {...l, start, end, words: spoken, chunks: captionChunks(spoken)};
    });
    clock += TAIL;
    return {place: s.place, from, to: clock, actors, lines};
  });
  return {scenes, seconds: clock};
}

// ---------------------------------------------------------------- arms and legs
type Pt = {x: number; y: number};
const limb = (root: Pt, joint: Pt, end: Pt) => ({root, joint, end, ctrl: {x: 2 * joint.x - (root.x + end.x) / 2, y: 2 * joint.y - (root.y + end.y) / 2}});
const curved = (root: Pt, ctrl: Pt, end: Pt) => ({root, ctrl, end, joint: {x: (ctrl.x + (root.x + end.x) / 2) / 2, y: (ctrl.y + (root.y + end.y) / 2) / 2}});
const STANDING = {L: curved(REST.hipL, REST.legCtrlL, REST.footL), R: curved(mirror(REST.hipL), mirror(REST.legCtrlL), mirror(REST.footL))};
/** Elbow and hand, measured from the shoulder; x points away from the body. `front`: the hand is over the shirt. */
type Arm = {j: [number, number]; e: [number, number]; front?: boolean};
const DOWN: Arm = {j: [27, 58], e: [52, 115]};
function armsFor(g: Gesture, t: number): [Arm, Arm] {   // [the arm on the side of the listener, the other one]
  const wave = Math.sin(t * 7);
  switch (g) {
    case 'talk': return [{j: [46, 48], e: [74, 28 + wave * 14]}, DOWN];
    case 'show': return [{j: [48, 40], e: [92, -14 + wave * 4]}, DOWN];
    case 'give': return [{j: [52, 36], e: [108, 40 + wave * 3]}, DOWN];
    case 'point': return [{j: [55, 2], e: [112, -22 + wave * 3]}, DOWN];
    case 'think': return [{j: [38, 60], e: [-22, -8], front: true}, DOWN];
    case 'shrug': return [{j: [52, 34], e: [92, -4 + wave * 5]}, {j: [52, 34], e: [92, -4 + wave * 5]}];
    case 'jump': return [{j: [50, -36], e: [74, -100]}, {j: [50, -36], e: [74, -100]}];
    case 'tap': return [{j: [36, 62], e: [-6, 46 + Math.abs(wave) * 9], front: true}, {j: [30, 66], e: [-14, 70], front: true}];
    default: return [DOWN, DOWN];
  }
}
/** The pose for a gesture while standing. `facing`: the side the listener is on. */
export function poseFor(g: Gesture, view: View, facing: 1 | -1, t: number): Pose {
  const side = view === 'side', lead = facing > 0 ? 'R' : 'L', [near, far] = armsFor(g, t);
  const arm = (s: 'L' | 'R') => {
    const a = s === lead ? near : far, out = s === 'R' ? 1 : -1;
    const root = side ? {x: s === 'R' ? 224 : 176, y: 252} : {x: s === 'R' ? 249 : 151, y: 250};
    // in profile an arm that hangs down stays close to the body
    const k = side && a === DOWN ? .3 : 1;
    return limb(root, {x: root.x + out * a.j[0] * k, y: root.y + a.j[1]}, {x: root.x + out * a.e[0] * k, y: root.y + a.e[1]});
  };
  const walk = side ? gaitPose(0, facing, 0) : null;
  const hop = g === 'jump' ? -Math.abs(Math.sin(t * 8)) * 34 : 0;
  return {
    xf: {dx: 0, dy: (walk?.xf.dy ?? 0) + hop, lean: 0, bs: 1}, yaw: 0, headTilt: g === 'think' ? -7 * facing : g === 'shrug' ? 5 * facing : 0,
    blink: (t * .31 + .2) % 1 > .965 ? .1 : 1, exact: side, legs: walk?.legs ?? STANDING,
    arms: {L: arm('L'), R: arm('R')},
    handFront: {L: !!(lead === 'L' ? near : far).front, R: !!(lead === 'R' ? near : far).front},
  } as unknown as Pose;
}

// ---------------------------------------------------------------- the camera
type Cam = {pos: V; look: V};
const FOV_TAN = Math.tan(19 * Math.PI / 180) * 9 / 16;   // half the picture's width, per metre of distance
const WIDE: Cam = {pos: [0, 2.35, 6.3], look: [0, 1.25, -1.2]};
const sizeOf = (who: Who) => who === 'noa' ? 1 : PEOPLE[who].size;
const headY = (who: Who) => 1.36 * sizeOf(who);
function shotFor(s: Scene, l: TimedLine): Cam {
  if (Array.isArray(l.shot)) {const [x, y, z, d] = l.shot; return {pos: [x, y + .25, z + d], look: [x, y, z]};}
  const me = s.actors.find(a => a.who === l.who)!, other = s.actors.find(a => a.who === l.to);
  if (l.shot === 'two' && other) {
    const x = (me.at[0] + other.at[0]) / 2, z = Math.max(me.at[1], other.at[1]);
    const d = Math.max(3.8, (Math.abs(me.at[0] - other.at[0]) / 2 + .5) / FOV_TAN);
    return {pos: [x, 1.55, z + d], look: [x, .88, z]};
  }
  const y = headY(l.who);
  return {pos: [me.at[0], y + .1, me.at[1] + 3.3], look: [me.at[0], y - .32, me.at[1]]};
}
const clamp = (u: number) => Math.max(0, Math.min(1, u));
/** Shoots past a little and settles: the "punch". */
const snap = (u: number) => {const v = clamp(u) - 1; return 1 + 2.1 * v * v * v + 1.1 * v * v;};
const mix = (a: Cam, b: Cam, u: number): Cam => ({pos: a.pos.map((v, i) => v + (b.pos[i] - v) * u) as V, look: a.look.map((v, i) => v + (b.look[i] - v) * u) as V});
function cameraFor(s: Scene, t: number): Cam {
  // every shot creeps closer while it is held, so the picture is never frozen
  const held = (cam: Cam, since: number): Cam => ({pos: [cam.pos[0], cam.pos[1], cam.pos[2] - Math.min(.3, Math.max(0, t - since) * .07)], look: cam.look});
  const shots = [{at: s.from, cam: WIDE}, ...s.lines.map(l => ({at: l.start - .12, cam: shotFor(s, l)}))];
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].at) i++;
  const now = held(shots[i].cam, shots[i].at);
  if (i === 0) return now;
  const before = shots[i - 1], leftAt: Cam = {pos: [before.cam.pos[0], before.cam.pos[1], before.cam.pos[2] - Math.min(.3, (shots[i].at - before.at) * .07)], look: before.cam.look};
  const u = (t - shots[i].at) / CUT;
  return u >= 1 ? now : mix(leftAt, now, snap(u));
}

// ---------------------------------------------------------------- one moment
export type Player = {turn?: number; who: Who; x: number; z: number; view: View; facing: 1 | -1; face: Face; pose: Pose; mouthOpen: number; prop: string | null};
export type Moment = {place: string; placeX: number; actors: Player[]; speaker: Who | null; name: string | null; caption: Caption | null; camera: Cam; blur: number};
const NAME: Partial<Record<Who, string>> = {noa: 'NOA', jun: 'JUN', liza: 'LIZA', bea: 'BEA', nena: 'ALING NENA', rico: 'RICO'};

export function actAt(show: Show, t: number): Moment {
  const s = show.scenes.find(s => t < s.to) ?? show.scenes[show.scenes.length - 1];
  const current = s.lines.find(l => t >= l.start && t < l.end) ?? null;
  const past = s.lines.filter(l => t >= l.start);
  const speaking = current?.words.some(w => t >= w.start && t < w.end) ?? false;
  const actors = s.actors.filter(a => a.enter === undefined || t >= a.leave).map((a): Player => {
    let prop = a.prop ?? null;
    for (const l of s.lines) if (t >= l.end && l.then?.[a.who] !== undefined) prop = l.then[a.who].prop;
    const mine = current?.who === a.who ? current : null;
    if (mine?.prop) prop = mine.prop;
    else {const showed = past.filter(l => l.who === a.who && l.prop).pop(); if (showed?.prop && !s.lines.some(l => l.start >= showed.start && t >= l.end && l.then?.[a.who] !== undefined)) prop = showed.prop;}
    const face = (past.filter(l => l.who === a.who).pop()?.face ?? a.face) as Face;
    if (a.from && t < a.arrive) {
      const u = clamp((t - a.leave) / (a.arrive - a.leave)), x = a.from[0] + (a.at[0] - a.from[0]) * u, z = a.from[1] + (a.at[1] - a.from[1]) * u;
      const facing = a.at[0] > a.from[0] ? 1 : -1, stride = CYCLE * .004 * NOA_SCALE * sizeOf(a.who);
      return {who: a.who, x, z, view: 'side', facing, face, prop, mouthOpen: 0, pose: gaitPose(facing * x / stride, facing, 1)};
    }
    // who they look at: the one they are talking to, else the one talking to them, else their usual partner
    const partner = mine?.to ?? (current?.to === a.who ? current.who : a.toward ?? 'camera');
    const other = s.actors.find(o => o.who === partner && o.who !== 'noa');
    const facing: 1 | -1 = other && other.at[0] < a.at[0] ? -1 : 1;
    const view: View = a.who === 'noa' || !other ? 'front' : 'side';
    const gesture: Gesture = mine ? mine.do : prop ? 'show' : 'idle';
    return {who: a.who, x: a.at[0], z: a.at[1], view, facing, face, prop, mouthOpen: mine && speaking ? .2 + .65 * Math.abs(Math.sin(t * 17)) : 0,
      pose: poseFor(gesture, view, facing, t + a.who.length)};
  });
  // between lines the last caption lingers briefly
  const said = past[past.length - 1];
  const caption = said ? captionAt(said.chunks, Math.round(t * 30)) : null;
  const into = t - s.from, first = s === show.scenes[0];
  return {
    place: s.place, placeX: SPOTS[s.place].x, actors, speaker: current?.who ?? null, name: caption && said ? NAME[said.who] ?? null : null, caption,
    camera: cameraFor(s, t), blur: !first && into < .22 ? 1 - into / .22 : s !== show.scenes[show.scenes.length - 1] && s.to - t < .18 ? 1 - (s.to - t) / .18 : 0,
  };
}
