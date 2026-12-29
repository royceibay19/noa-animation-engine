// Moving, turning and sizing what is in a scene. Only calculations: the page draws and listens.
import {BOXES} from './boxes.ts';
import {freeId, onScreen, TOPS} from './library.ts';
import {placeOf} from './v4import.ts';
import {CAST_3D} from './names.ts';
import type {Box} from './library.ts';
import {UPRIGHT} from './view.ts';
import type {Eye} from './view.ts';
import type {Actor, Prop, Scene, V3} from './format.ts';

/** How far things can go, in metres and degrees. The sliders and dragging use the same limits. */
export const REACH = {across: [-8, 8], up: [-1, 5], turn: [-180, 180], size: [.06, 6]} as const;
const DEG = Math.PI / 180, SOME: Box = {lo: [-.3, 0, -.3], hi: [.3, .5, .3]};
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.max(lo, Math.min(hi, v)), round = (v: number, n = 100) => Math.round(v * n) / n + 0;

/** People with their hair; V4's have larger heads. */
const body = (who: string): Box => ({lo: [-.44, 0, -.3], hi: [.44, who.startsWith('v4:') ? 2.12 : 1.95, .3]});
export type Item = {id: string; name: string; kind: 'character' | 'prop'; /** Where it is written in the file. */ at: V3; turn: number; size: number; box: Box; walks: boolean; flat: boolean};
const item = (x: Actor | Prop): Item => 'who' in x
  ? {id: x.id, name: x.who, kind: 'character', at: x.at, turn: x.turn ?? 0, size: x.size ?? 1, box: body(x.who), walks: !!x.to, flat: !(CAST_3D as readonly string[]).includes(x.who)}
  : {id: x.id, name: x.asset, kind: 'prop', at: x.at, turn: x.turn ?? 0, size: x.size ?? 1, box: BOXES[x.asset] ?? SOME, walks: false, flat: false};
export const items = (s: Scene): Item[] => [...s.actors.map(item), ...s.props.map(item)];
export const itemOf = (s: Scene, id?: string | null): Item | undefined => items(s).find(x => x.id === id);
/** Where it is at a frame: someone who walks is on the way. */
export const spotOf = (s: Scene, id: string, frame: number): V3 => {const a = s.actors.find(x => x.id === id); return a ? placeOf(a, frame).at : itemOf(s, id)!.at;};

/** The eight corners of the space it takes, turned and sized. The first four are the bottom. */
export const corners = ({box, turn, size}: Item, at: V3): V3[] => [0, 1].flatMap(up => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => {
  const x = (i ? box.hi : box.lo)[0] * size, z = (j ? box.hi : box.lo)[2] * size, c = Math.cos(turn), n = Math.sin(turn);
  return [at[0] + x * c + z * n, at[1] + (up ? box.hi : box.lo)[1] * size, at[2] + z * c - x * n] as V3;
}));

/** How high the top of a prop is at a point, or undefined when the point is beside it. */
function topAt(p: Item, x: number, z: number): number | undefined {
  const c = Math.cos(p.turn), n = Math.sin(p.turn), dx = (x - p.at[0]) / p.size, dz = (z - p.at[2]) / p.size, u = dx * c - dz * n, v = dz * c + dx * n;
  if (u < p.box.lo[0] || u > p.box.hi[0] || v < p.box.lo[2] || v > p.box.hi[2]) return undefined;
  // a table is measured with the jug on it, but things stand on the table top
  return p.at[1] + (TOPS[p.name]?.[0] ?? p.box.hi[1]) * p.size;
}
const bottom = (x: Item) => x.at[1] + x.box.lo[1] * x.size;
/** The prop that something stands on, if any. */
const under = (s: Scene, x: Item) => items(s).find(p => p.kind === 'prop' && p.id !== x.id && bottom(p) < bottom(x) - .02 && Math.abs((topAt(p, x.at[0], x.at[2]) ?? Infinity) - bottom(x)) < .06);
/** Everything that stands on it, and on that. It comes along when the thing below is moved. */
export function carried(s: Scene, id: string): string[] {
  const out: string[] = [];
  const add = (below: string) => {for (const x of items(s)) if (x.kind === 'prop' && x.id !== id && !out.includes(x.id) && under(s, x)?.id === below) {out.push(x.id); add(x.id);}};
  add(id);
  return out;
}

export type Change = {at?: V3; turn?: number; size?: number};
const settle = <T extends Actor | Prop>(x: T, {at, turn, size}: Change): T => {
  const out = {...x};
  if (at) {
    out.at = [round(clamp(at[0], REACH.across)), round(clamp(at[1], REACH.up)), round(clamp(at[2], REACH.across))];
    // someone who walks takes the whole path along
    const a = out as Actor; if (a.to) a.to = a.to.map((v, i) => round(v + out.at[i] - x.at[i], 1e4)) as V3;
  }
  if (turn !== undefined) {const d = ((turn / DEG + 180) % 360 + 360) % 360 - 180; out.turn = round(d * DEG, 1e4); if (!out.turn) delete out.turn;}
  if (size !== undefined) {out.size = round(clamp(size, REACH.size)); if (out.size === 1) delete out.size;}
  return out;
};
/** The scene with one thing changed. Moving it brings along what stands on it. */
export function put(s: Scene, id: string, to: Change): Scene {
  const was = itemOf(s, id);
  if (!was) return s;
  const riders = to.at ? carried(s, id) : [], now = settle([...s.actors, ...s.props].find(x => x.id === id)!, to), by = now.at.map((v, i) => v - was.at[i]);
  const each = <T extends Actor | Prop>(x: T): T => x.id === id ? now as T : riders.includes(x.id) ? {...x, at: x.at.map((v, i) => round(v + by[i], 1e4)) as V3} : x;
  return {...s, actors: s.actors.map(each), props: s.props.map(each)};
}
/** Puts it on whatever is right below it: a table, a crate, or the floor. */
export function setDown(s: Scene, id: string): Scene {
  const x = itemOf(s, id);
  if (!x) return s;
  const own = [id, ...carried(s, id)], tops = items(s).filter(p => p.kind === 'prop' && !own.includes(p.id)).map(p => topAt(p, x.at[0], x.at[2]) ?? 0).filter(y => y <= bottom(x) + .1);
  return put(s, id, {at: [x.at[0], Math.max(0, ...tops) - x.box.lo[1] * x.size, x.at[2]]});
}
/** A second one beside it, on the side where the picture has more room. */
export function copy(s: Scene, id: string, eye: Eye): {scene: Scene; id: string} {
  const from = [...s.actors, ...s.props].find(x => x.id === id)!, x = itemOf(s, id)!, free = freeId(x.name, s), wide = (x.box.hi[0] - x.box.lo[0]) * x.size + .08;
  const step = (onScreen(eye, x.at)[0] > 0 ? -1 : 1) * wide, right = Math.atan2(eye.pos[0] - eye.look[0], eye.pos[2] - eye.look[2]), twin = {...structuredClone(from), id: free};
  // the mouth of only one of them follows the narration
  if ('who' in twin) delete twin.speaks;
  const scene = 'who' in twin ? {...s, actors: [...s.actors, twin]} : {...s, props: [...s.props, twin]};
  return {id: free, scene: put(scene, free, {at: [x.at[0] + Math.cos(right) * step, x.at[1], x.at[2] - Math.sin(right) * step]})};
}

type Ray = {from: V3; way: V3};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a: V3, b: V3) => a.map((n, i) => n - b[i]) as V3, unit = (a: V3) => {const d = Math.hypot(...a) || 1; return a.map(n => n / d) as V3;};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function axes({pos, look}: Eye) {const ahead = unit(less(look, pos)), right = unit(cross(ahead, [0, 1, 0])); return {ahead, right, up: cross(right, ahead)};}
/** The line of sight through a point of the picture. */
export function rayAt(eye: Eye, x: number, y: number): Ray {
  const {ahead, right, up} = axes(eye), k = Math.tan(eye.fov * DEG / 2);
  return {from: eye.pos, way: unit(ahead.map((n, i) => n + right[i] * x * k * (eye.shape ?? UPRIGHT) + up[i] * y * k) as V3)};
}
/** Where a thing at `at` goes when it is dragged by [dx, dy] of the picture: over the floor, or only sideways when the floor is seen from its edge. */
export function slide(eye: Eye, at: V3, dx: number, dy: number): V3 {
  const [x, y, far] = onScreen(eye, at), {right} = axes(eye), high = eye.pos[1] - at[1];
  const {from, way} = rayAt(eye, x + dx, y + dy), t = way[1] ? (at[1] - from[1]) / way[1] : -1;
  // near the horizon a hair's breadth would be metres: there it stops at three times as far away
  if (Math.abs(high) / far > .06) {const u = t > 0 ? Math.min(t, far * 3) : far * 3; return [from[0] + way[0] * u, at[1], from[2] + way[2] * u];}
  const side = dx * far * Math.tan(eye.fov * DEG / 2) * (eye.shape ?? UPRIGHT);
  return [at[0] + right[0] * side, at[1], at[2] + right[2] * side];
}
/** Metres in the scene for the whole height of the picture, at the distance of a point. */
export const tallAt = (eye: Eye, at: V3) => onScreen(eye, at)[2] * Math.tan(eye.fov * DEG / 2) * 2;
