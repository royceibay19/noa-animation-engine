// The story told by Noa's recording. Each "beat" starts when she says its words: it can move the camera, show a
// money card, and change what people do. Everything on screen at time t comes from storyAt().
// Positions are measured from the middle of the scene's place in the barangay.
import {gaitPose, CYCLE} from './gait.ts';
import {NOA_SCALE} from './motion.ts';
import {poseFor} from './acting.ts';
import type {Gesture, Player} from './acting.ts';
import {captionChunks, captionAt} from './captions.ts';
import type {Caption, Chunk} from './captions.ts';
import {PEOPLE} from './noa.ts';
import type {Who, Face, View} from './noa.ts';
import {SPOTS} from './barangay.ts';

type V = [number, number, number];
type XZ = [number, number];
/** `wider`: keep some room around them, so whoever they are with stays partly in view. */
export type Shot = 'wide' | {on: Who; wider?: boolean} | {two: [Who, Who]};
export type Card =
  | {type: 'amount'; title: string; value: string; note: string; tone: 'gold' | 'green' | 'red' | 'blue'}
  | {type: 'stamp'; words: string[]}
  | {type: 'list'; title: string; rows: {label: string; value: string; done: boolean}[]; total?: string}
  | {type: 'cycle'; words: string[]};
/** What changes for one person. `enter`: walks into the scene now. `to`: who they turn to. */
type Change = {do?: Gesture; face?: Face; prop?: string | null; to?: Who; enter?: {from: XZ; at: XZ}};
type Cast = {who: Who; at: XZ; from?: XZ; face: Face; to?: Who; prop?: string};
/** `voice`: the character she is quoting, whose mouth moves. */
type Beat = {at: string; cam?: Shot; card?: Card | null; voice?: Who; set?: Partial<Record<Who, Change>>};
export type Script = {title: string; scenes: {place: string; time: 'sunny' | 'evening' | 'night'; actors: Cast[]; beats: Beat[]}[]};
export type Speech = {duration: number; words: {text: string; start: number; end: number}[]};

export type TimedBeat = Beat & {start: number};
export type Scene = {place: string; time: 'sunny' | 'evening' | 'night'; from: number; to: number; actors: Cast[]; beats: TimedBeat[]};
export type Story = {scenes: Scene[]; seconds: number; words: Speech['words']; chunks: Chunk[]};

const LEAD = .15;      // the picture changes a moment before the word
const TAIL = .9;       // holds after her last word
const SPEED = 1.5;     // walking, metres per second
const CUT = .5;        // how long the camera takes to slide to the next shot
const SWING = .75;     // a little longer when it also travels round someone
const ORBIT = 40 * Math.PI / 180;   // how far round it goes, from straight on towards the side they are facing
const NAMES: Record<string, Who> = {jun: 'jun', liza: 'liza', bea: 'bea', nena: 'nena', rico: 'rico'};
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9ñ]+/g, '');

export function buildStory(script: Script, speech: Speech): Story {
  let next = 0;   // phrases are found in the order they are spoken
  const find = (phrase: string) => {
    const want = phrase.split(' ').map(plain);
    for (let i = next; i < speech.words.length; i++) if (want.every((w, k) => speech.words[i + k] && plain(speech.words[i + k].text) === w)) {next = i + 1; return speech.words[i].start;}
    throw Error(`the recording never says "${phrase}" (after word ${next})`);
  };
  const scenes: Scene[] = script.scenes.map(s => {
    const beats = s.beats.map(b => ({...b, start: Math.max(0, find(b.at) - LEAD)}));
    return {...s, from: beats[0].start, to: 0, beats};
  });
  scenes[0].from = scenes[0].beats[0].start = 0;
  const seconds = speech.duration + TAIL;
  scenes.forEach((s, i) => {s.to = scenes[i + 1]?.from ?? seconds;});
  for (const s of scenes) followNames(s, speech.words);
  return {scenes, seconds, words: speech.words, chunks: captionChunks(speech.words)};
}

/** Every time she says someone's name, the camera goes to that person. */
function followNames(s: Scene, words: Speech['words']) {
  for (const w of words) {
    const who = NAMES[plain(w.text)], start = w.start - LEAD;
    if (!who || w.start < s.from || w.start >= s.to) continue;
    let i = 0;
    while (i + 1 < s.beats.length && start >= s.beats[i + 1].start) i++;
    const now = s.beats.slice(0, i + 1).reverse().find(b => b.cam)?.cam ?? 'wide';
    if (typeof now === 'object' && 'on' in now && now.on === who) continue;
    const beat: TimedBeat = {at: w.text, start: Math.max(start, s.beats[i].start + .01), voice: s.beats[i].voice,
      cam: {on: who, wider: now === 'wide' || 'two' in now}};
    s.beats.splice(i + 1, 0, beat);
  }
}

const clamp = (u: number) => Math.max(0, Math.min(1, u));
const sizeOf = (who: Who) => who === 'noa' ? 1 : PEOPLE[who].size;

type Standing = {who: Who; at: XZ; from?: XZ; since: number; arrive: number; face: Face; to?: Who; prop: string | null; do: Gesture};
/** Everyone in the scene as they are at time t, after all the beats so far. */
function peopleAt(s: Scene, t: number): Standing[] {
  const walk = (from: XZ, at: XZ) => Math.hypot(at[0] - from[0], at[1] - from[1]) / SPEED;
  const people: Standing[] = s.actors.map(a => ({who: a.who, at: a.at, from: a.from, since: s.from, arrive: s.from + (a.from ? walk(a.from, a.at) : 0), face: a.face, to: a.to, prop: a.prop ?? null, do: 'idle'}));
  for (const b of s.beats) {
    if (b.start > t) break;
    for (const [who, c] of Object.entries(b.set ?? {}) as [Who, Change][]) {
      let p = people.find(p => p.who === who);
      if (!p && c.enter) {p = {who, at: c.enter.at, from: c.enter.from, since: b.start, arrive: b.start + walk(c.enter.from, c.enter.at), face: 'neutral', prop: null, do: 'idle'}; people.push(p);}
      if (!p) throw Error(`${who} is not in the scene at "${b.at}"`);
      if (c.do !== undefined) p.do = c.do;
      if (c.face !== undefined) p.face = c.face;
      if (c.prop !== undefined) p.prop = c.prop;
      if (c.to !== undefined) p.to = c.to;
    }
  }
  return people;
}

/** Where someone is at time t: on the way in, or where they stand. */
function whereAt(p: Standing, t: number): XZ {
  if (!p.from || t >= p.arrive) return p.at;
  const u = clamp((t - p.since) / (p.arrive - p.since));
  return [p.from[0] + (p.at[0] - p.from[0]) * u, p.from[1] + (p.at[1] - p.from[1]) * u];
}

// ---------------------------------------------------------------- the camera
/** `yaw`: how far the camera has gone round to the right of straight on. `sweep`: how far counts as "all the way". */
type Cam = {pos: V; look: V; yaw: number; sweep: number};
const FOV_TAN = Math.tan(19 * Math.PI / 180) * 9 / 16;   // half the picture's width, per metre of distance
const cardAt = (s: Scene, i: number) => {for (let k = i; k >= 0; k--) if (s.beats[k].card !== undefined) return {card: s.beats[k].card!, since: s.beats[k].start}; return null;};
/** The furthest round the camera can go without someone else ending up in front of the person it is looking at. */
function clearSwing(me: XZ, side: number, far: number, others: XZ[]): number {
  const blocked = (yaw: number) => others.some(o => {
    const dx = o[0] - me[0], dz = o[1] - me[1], closer = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    return closer >= .2 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) / ((far - closer) * FOV_TAN) < .92;
  });
  let swing = ORBIT;
  while (swing > ORBIT * .35 && blocked(side * swing)) swing -= ORBIT / 20;
  return swing;
}
function shotFor(s: Scene, i: number, t: number): Cam {
  let shot: Shot = 'wide';
  for (let k = i; k >= 0; k--) if (s.beats[k].cam) {shot = s.beats[k].cam!; break;}
  const room = !!cardAt(s, i)?.card;   // with a card on top, aim higher so the people sit lower in the picture
  if (shot === 'wide') return room ? {pos: [0, 2.5, 6.4], look: [0, 1.7, -1.2], yaw: 0, sweep: ORBIT} : {pos: [0, 2.35, 6.3], look: [0, 1.25, -1.2], yaw: 0, sweep: ORBIT};
  const people = peopleAt(s, s.beats[i].start), get = (w: Who) => {
    const p = people.find(p => p.who === w);
    if (!p) throw Error(`the camera looks for ${w}, who is not there at "${s.beats[i].at}"`);
    return {...p, at: whereAt(p, t)};   // where they are right now, so the camera follows them as they walk
  };
  if ('on' in shot) {
    const p = get(shot.on), y = 1.36 * sizeOf(shot.on), d = (room ? 4.1 : 3.3) + (shot.wider ? 1.6 : 0);
    // Someone standing side-on: go round to the side they face, so we see their front. (Not while they are walking.)
    const me = people.find(o => o.who === shot.on)!, partner = me.who === 'noa' ? undefined : people.find(o => o.who === me.to);
    const settled = me.from ? clamp((t - me.arrive) / .6) : 1;
    const side = partner ? (partner.at[0] < me.at[0] ? -1 : 1) : 0;
    const sweep = side ? clearSwing(p.at, side, d, people.filter(o => o.who !== me.who).map(o => whereAt(o, t))) : ORBIT;
    const yaw = side * sweep * settled;
    return {pos: [p.at[0] + d * Math.sin(yaw), y + .15, p.at[1] + d * Math.cos(yaw)], look: [p.at[0], room ? y + .22 : y - .32, p.at[1]], yaw, sweep};
  }
  const [a, b] = shot.two.map(get), x = (a.at[0] + b.at[0]) / 2, z = Math.max(a.at[1], b.at[1]);
  const d = Math.max(room ? 4.4 : 3.8, (Math.abs(a.at[0] - b.at[0]) / 2 + .5) / FOV_TAN);
  return {pos: [x, room ? 1.75 : 1.55, z + d], look: [x, room ? 1.5 : .88, z], yaw: 0, sweep: ORBIT};
}
/** Starts gently, speeds up, settles gently. */
const slide = (u: number) => {const v = clamp(u); return v * v * (3 - 2 * v);};
/** How far the camera is from what it looks at, along the ground. */
const reach = (c: Cam) => Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2]);
const around = (look: V, yaw: number, sweep: number, r: number, height: number): Cam => ({pos: [look[0] + r * Math.sin(yaw), height, look[2] + r * Math.cos(yaw)], look, yaw, sweep});
function cameraFor(s: Scene, i: number, t: number): Cam {
  // every shot creeps closer while it is held, so the picture is never frozen
  const held = (k: number, at: number): Cam => {const c = shotFor(s, k, at); return around(c.look, c.yaw, c.sweep, reach(c) - Math.min(.35, Math.max(0, at - s.beats[k].start) * .06), c.pos[1]);};
  const now = held(i, t), since = t - s.beats[i].start;
  if (i === 0 || since >= SWING) return now;
  const before = cameraFor(s, i - 1, s.beats[i].start);   // from wherever the camera had got to
  const k = slide(since / (Math.abs(now.yaw - before.yaw) > .1 ? SWING : CUT));
  const mix = (a: number, b: number) => a + (b - a) * k;
  // distance and angle are blended separately, so the camera travels in an arc round the person
  return around(before.look.map((v, j) => mix(v, now.look[j])) as V, mix(before.yaw, now.yaw), mix(before.sweep, now.sweep), mix(reach(before), reach(now)), mix(before.pos[1], now.pos[1]));
}

// ---------------------------------------------------------------- one moment
export type Moment = {place: string; placeX: number; time: Scene['time']; actors: Player[]; caption: Caption | null; card: Card | null; cardAge: number; camera: Cam; blur: number};

export function storyAt(story: Story, t: number): Moment {
  const n = story.scenes.findIndex(s => t < s.to), s = story.scenes[n < 0 ? story.scenes.length - 1 : n];
  let i = 0;
  while (i + 1 < s.beats.length && t >= s.beats[i + 1].start) i++;
  const speaking = story.words.some(w => t >= w.start && t < w.end);
  const people = peopleAt(s, t), voice = s.beats[i].voice ?? (people.some(p => p.who === 'noa') ? 'noa' : null);
  const camera = cameraFor(s, i, t);
  const actors = people.map((p): Player => {
    const mouthOpen = speaking && voice === p.who ? .2 + .65 * Math.abs(Math.sin(t * 17)) : 0;
    if (p.from && t < p.arrive) {
      const [x, z] = whereAt(p, t);
      const facing = p.at[0] > p.from[0] ? 1 : -1;
      return {who: p.who, x, z, view: 'side', facing, face: p.face, prop: p.prop, mouthOpen, pose: gaitPose(facing * x / (CYCLE * .004 * NOA_SCALE * sizeOf(p.who)), facing, 1)};
    }
    const other = p.who === 'noa' ? undefined : people.find(o => o.who === p.to);
    const facing: 1 | -1 = other && other.at[0] < p.at[0] ? -1 : 1;
    // nobody moves: how we see them depends on how far round the camera has gone to the side they face
    const round = other ? clamp(camera.yaw * facing / camera.sweep) : 0;
    const view: View = other && round < .3 ? 'side' : 'front', turn = other && view === 'front' ? facing * (1 - round) / .7 : 0;
    // Noa's hands move while she talks; others hold up whatever they have
    const gesture: Gesture = p.do !== 'idle' ? p.do : p.prop ? 'show' : p.who === 'noa' && speaking ? 'talk' : 'idle';
    return {who: p.who, x: p.at[0], z: p.at[1], view, turn, facing, face: p.face, prop: p.prop, mouthOpen, pose: poseFor(gesture, view, facing, t + p.who.length)};
  });
  const card = cardAt(s, i);
  const into = t - s.from, last = s === story.scenes[story.scenes.length - 1];
  return {
    place: s.place, placeX: SPOTS[s.place].x, time: s.time, actors,
    caption: captionAt(story.chunks, Math.round(t * 30)), card: card?.card ?? null, cardAge: card ? t - card.since : 0,
    camera, blur: s !== story.scenes[0] && into < .2 ? 1 - into / .2 : !last && s.to - t < .14 ? 1 - (s.to - t) / .14 : 0,
  };
}

/** When to play a sound effect: a whoosh into each new place, a pop for each new card. */
export function cues(story: Story): {at: number; kind: 'whoosh' | 'pop'}[] {
  const out: {at: number; kind: 'whoosh' | 'pop'}[] = [];
  story.scenes.forEach((s, i) => {
    if (i) out.push({at: Math.max(0, s.from - .12), kind: 'whoosh'});
    let last = '';
    for (const b of s.beats) if (b.card !== undefined) {const now = JSON.stringify(b.card); if (b.card && now !== last) out.push({at: b.start, kind: 'pop'}); last = now;}
  });
  return out.sort((a, b) => a.at - b.at);
}
