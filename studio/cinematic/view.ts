// The camera controls: which side we look from, at whom, how far, and how the camera moves.
// They are laid over the camera written in the scene, which is never changed: view 'video' without other settings is exactly that camera.
import {placeOf} from './v4import.ts';
import {CAST_3D} from './names.ts';
import {BOXES} from './boxes.ts';
import type {Actor, Scene, V3} from './format.ts';

export const VIEWS = ['video', 'front', 'left', 'right', 'top', 'wide'] as const;
export const MOVES = ['still', 'orbit', 'push', 'pull', 'slide-left', 'slide-right', 'rise'] as const;
export type View = {
  view: typeof VIEWS[number];
  /** The id of a character or prop to centre on. Without it: what the scene's camera looks at, or everyone. */
  focus?: string;
  /** Moves the camera and what it looks at together. */
  shift?: V3;
  /** 2 is twice as far. */
  distance?: number;
  /** Degrees around, and up or down. */
  turn?: number; tilt?: number;
  fov?: number;
  move?: typeof MOVES[number];
  /** 0 to 100. */
  strength?: number;
};
/** What each setting is allowed to be. The sliders use the same limits. */
export const LIMITS = {distance: [.3, 3], turn: [-180, 180], tilt: [-90, 90], fov: [15, 90], strength: [0, 100]} as const;
export type Eye = {pos: V3; look: V3; fov: number; /** Width of the picture for each height. Left out: upright, 9:16. */ shape?: number};

export const UPRIGHT = 9 / 16;
const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (u: number) => u * u * (3 - 2 * u);
type Box = {lo: V3; hi: V3};
const around = (at: V3, size: number): Box => ({lo: [at[0] - .4 * size, at[1], at[2] - .3 * size], hi: [at[0] + .4 * size, at[1] + 1.75 * size, at[2] + .3 * size]});
const join = (all: Box[]): Box => ({lo: [0, 1, 2].map(i => Math.min(...all.map(b => b.lo[i]))) as V3, hi: [0, 1, 2].map(i => Math.max(...all.map(b => b.hi[i]))) as V3});
const middle = (b: Box) => b.lo.map((v, i) => (v + b.hi[i]) / 2) as V3;

/** The space taken by one character (where they are now) or prop, or by everyone over the whole scene. */
function subject(s: Scene, frame: number, focus?: string): Box {
  const who = s.actors.find(a => a.id === focus), what = s.props.find(p => p.id === focus);
  if (who) return around(placeOf(who, frame).at, who.size ?? 1);
  if (what) {
    // a small thing is shown with some room around it, a large one whole
    const near: Box = {lo: [-.3, 0, -.3], hi: [.3, .5, .3]}, own = BOXES[what.asset], k = what.size ?? 1, c = Math.cos(what.turn ?? 0), i = Math.sin(what.turn ?? 0);
    const corners = own ? [own.lo[0], own.hi[0]].flatMap(x => [own.lo[2], own.hi[2]].map(z => [(x * c + z * i) * k, (z * c - x * i) * k])) : [];
    const box = own ? join([near, {lo: [Math.min(...corners.map(p => p[0])), own.lo[1] * k, Math.min(...corners.map(p => p[1]))], hi: [Math.max(...corners.map(p => p[0])), own.hi[1] * k, Math.max(...corners.map(p => p[1]))]}]) : near;
    return {lo: box.lo.map((n, j) => n + what.at[j]) as V3, hi: box.hi.map((n, j) => n + what.at[j]) as V3};
  }
  const all = s.actors.flatMap((a: Actor) => [a.at, ...(a.to ? [a.to] : [])].map(at => around(at, a.size ?? 1)));
  return all.length ? join(all) : around([0, 0, 0], 1);
}

/** Direction of each view, in degrees around and up. */
const FROM: Record<Exclude<View['view'], 'video'>, [number, number]> = {front: [0, 5], left: [-60, 5], right: [60, 5], top: [0, 84], wide: [0, 14]};
/** Rooms with side walls: how far the walls are from the middle, and where the open front is. Past that angle the camera would be behind a wall. */
const ROOMS: Record<string, {wall: number; front: number}> = {'places/kitchen#Kitchen': {wall: 2.1, front: 2.3}, 'places/dining#DiningRoom': {wall: 1.9, front: 3.2}, 'places/dining#DoorOpens': {wall: 1.9, front: 3.2}, 'places/kitchen#LolaKitchen': {wall: 2.1, front: 2.3}};
/** How far to stand to fit something this large, seen from `turn` degrees around. */
function fit(size: V3, turn: number, half: number, shape: number) {
  const c = Math.abs(Math.cos(turn * DEG)), i = Math.abs(Math.sin(turn * DEG));
  return Math.max(size[1] / 2 / half, (c * size[0] + i * size[2]) / 2 / (half * shape)) * 1.25 + (i * size[0] + c * size[2]) / 2;
}
/** How far round Left and Right go: as far as they can while no wall hides a character and nobody stands behind somebody else.
 *  A flat drawing seen from its edge disappears, so it is only seen at a slant. The angle is the same for the whole scene, so it never jumps. */
function sideways(most: number, s: Scene, focus: string | undefined, half: number, shape: number): number {
  const box = subject(s, 0, focus), look = middle(box), size = box.hi.map((h, i) => h - box.lo[i]) as V3, room = ROOMS[s.place], way = Math.sign(most);
  const flat = s.actors.some(a => !(CAST_3D as readonly string[]).includes(a.who)), shown = s.actors.filter(a => !focus || a.id === focus);
  const spots = shown.flatMap(a => [a.at, ...(a.to ? [a.to] : [])].flatMap(p => [-.4, .4].map(e => [p[0] + e * (a.size ?? 1), p[2]])));
  const clear = (turn: number) => {
    if (!room) return true;
    const [x, , z] = place(look, turn * DEG, 5 * DEG, fit(size, turn, half, shape));
    // inside the room the camera needs space of its own; outside, it must see everyone through the open front
    if (z <= room.front + .1) return Math.abs(x) < room.wall - .3;
    return spots.every(p => Math.abs(p[0] + (x - p[0]) * (room.front - p[1]) / (z - p[1])) < room.wall);
  };
  const apart = (turn: number) => Math.min(9, ...s.actors.flatMap((a, i) => s.actors.slice(i + 1).map(b =>
    Math.abs((a.at[0] - b.at[0]) * Math.cos(turn * DEG) - (a.at[2] - b.at[2]) * Math.sin(turn * DEG)) / ((a.size ?? 1) + (b.size ?? 1)))));
  const angles: number[] = [];
  for (let a = Math.min(Math.abs(most), flat ? 35 : 90); a >= 16; a--) if (clear(way * a)) angles.push(way * a);
  // side by side if possible, otherwise as far apart as this place allows
  return angles.find(a => apart(a) >= .3) ?? angles.sort((a, b) => apart(b) - apart(a))[0] ?? way * 16;
}
function chosen(v: View, s: Scene, frame: number, fov: number, shape: number): Eye {
  const box = subject(s, frame, v.focus), look = middle(box), half = Math.tan(fov * DEG / 2), size = box.hi.map((h, i) => h - box.lo[i]) as V3;
  const [side, up] = FROM[v.view as keyof typeof FROM], turn = side ? sideways(side, s, v.focus, half, shape) : 0;
  // from above, what was depth becomes height
  const d = fit(v.view === 'top' ? [size[0], size[2], size[1]] : size, turn, half, shape) * (v.view === 'wide' ? 2 : 1);
  return {pos: place(look, turn * DEG, up * DEG, d), look, fov};
}
const place = (look: V3, turn: number, up: number, d: number): V3 => [look[0] + Math.sin(turn) * Math.cos(up) * d, look[1] + Math.sin(up) * d, look[2] + Math.cos(turn) * Math.cos(up) * d];

/** The camera at `frame` of a scene, `since` frames into its movement, from the scene's own camera and the controls. */
export function applyView(own: Eye, s: Scene, frame: number, fps: number, length: number, since = frame): Eye {
  const v = s.view;
  if (!v) return own;
  // a preset is framed with the usual lens, so that changing the lens is seen as zooming
  const start = v.view === 'video' ? own : chosen(v, s, frame, 38, own.shape ?? UPRIGHT), move = v.move ?? 'still', power = (v.strength ?? 30) / 100;
  let {look} = start, shift = v.shift ?? [0, 0, 0];
  if (v.view === 'video' && v.focus) {const to = middle(subject(s, frame, v.focus)); shift = shift.map((n, i) => n + to[i] - look[i]) as V3;}
  const u = ease(clamp(since / Math.max(1, length - 1), 0, 1));
  let turn = v.turn ?? 0, tilt = v.tilt ?? 0, distance = v.distance ?? 1, side = 0;
  if (move === 'orbit') turn += since / fps * power * 30;
  if (move === 'push') distance *= 1 - .6 * power * u;
  if (move === 'pull') distance *= 1 + power * u;
  if (move === 'slide-left') side = -power * u;
  if (move === 'slide-right') side = power * u;
  if (move === 'rise') tilt += 45 * power * u;
  let pos = start.pos;
  if (turn || tilt || distance !== 1 || side) {
    const [x, y, z] = pos.map((n, i) => n - look[i]), d = Math.hypot(x, y, z), up0 = Math.asin(y / d);
    const way = Math.atan2(x, z) + turn * DEG, up = tilt ? clamp(up0 + tilt * DEG, -80 * DEG, 86 * DEG) : up0;
    pos = place(look, way, up, d * distance);
    if (side) shift = [shift[0] + Math.cos(way) * d * side, shift[1], shift[2] - Math.sin(way) * d * side];
  }
  if (shift.some(Boolean)) {pos = pos.map((n, i) => n + shift[i]) as V3; look = look.map((n, i) => n + shift[i]) as V3;}
  if (pos[1] < .08) pos = [pos[0], .08, pos[2]];
  return {pos, look, fov: v.fov ?? (v.view === 'video' ? own.fov : 38), ...(own.shape && {shape: own.shape})};
}
