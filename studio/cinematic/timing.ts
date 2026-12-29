// The timeline: when scenes, faces, poses, walks and camera shots begin. Only calculations: the page draws and listens.
// The narration is the clock. When a cut moves, what people do stays on the words it was on; only the opening of the scene goes with the cut.
import {placeOf} from './v4import.ts';
import type {Act, Actor, Doc, Scene, Shot} from './format.ts';
import type {Eye} from './view.ts';

/** Frames. A scene is at least a third of a second, a video at most ten minutes. */
export const LEAST = 10, LONGEST = 18000;
/** A camera shot this soon after the cut belongs to the cut: it is the scene's opening move. */
const OPENING = 30;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
export const lengthOf = (s: Scene) => s.endFrame - s.startFrame;

/** Face and body are changed apart from each other, though the file may write both in one line. */
export type Channel = 'face' | 'arms';
export type Beat = {frame: number; to: number; name: string};
const START = {face: 'happy', arms: 'rest'} as const;
/** One stretch for every time the face (or body) changes, up to the next change. */
export function beats(a: Actor, channel: Channel, length: number): Beat[] {
  const own = (a.keys ?? []).filter(k => k[channel] !== undefined).map(k => ({frame: k.frame, name: k[channel] as string}));
  if (!own.length || own[0].frame > 0) own.unshift({frame: 0, name: START[channel]});
  // the same one written twice in a row is one stretch
  return own.filter((b, i) => b.frame < length && b.name !== own[i - 1]?.name).map((b, i, all) => ({...b, to: all[i + 1]?.frame ?? length}));
}
const tidyKeys = (keys: Act[]) => {
  const out: Act[] = [];
  for (const k of [...keys].sort((a, b) => a.frame - b.frame)) {
    const last = out[out.length - 1], {frame, ...what} = k;
    if (!Object.values(what).some(v => v !== undefined) && frame) continue;
    if (last?.frame === frame) Object.assign(last, what); else out.push({...k});
  }
  return out;
};
const actor = (s: Scene, id: string, make: (a: Actor) => Actor): Scene => ({...s, actors: s.actors.map(a => a.id === id ? make(a) : a)});
/** The changes without the one at `frame`, and without what only repeats the one before. */
const without = (keys: Act[], channel: Channel, frame: number) => {
  let last: string | undefined;
  return keys.map(k => {
    const {[channel]: name, ...rest} = k;
    if (name === undefined) return k;
    const again = name === last;
    last = name;
    return k.frame === frame || again ? rest as Act : k;
  });
};
/** From this frame on, this face or pose. A change that already begins there is replaced. */
export const setBeat = (s: Scene, id: string, channel: Channel, frame: number, name: string): Scene =>
  actor(s, id, a => ({...a, keys: tidyKeys([...without(a.keys ?? [], channel, frame), {frame: clamp(frame, 0, lengthOf(s) - 1), [channel]: name} as Act])}));
/** The first one of a scene stays: there is always some face and some pose. */
export const removeBeat = (s: Scene, id: string, channel: Channel, frame: number): Scene => frame ? actor(s, id, a => ({...a, keys: tidyKeys(without(a.keys ?? [], channel, frame))})) : s;
/** Moves the start of a change, between the ones around it. */
export function moveBeat(s: Scene, id: string, channel: Channel, frame: number, to: number): {scene: Scene; frame: number} {
  const a = s.actors.find(x => x.id === id), all = a ? beats(a, channel, lengthOf(s)) : [], i = all.findIndex(b => b.frame === frame);
  if (i < 1) return {scene: s, frame};
  const at = clamp(to, all[i - 1].frame + 1, all[i].to - 1);
  return {frame: at, scene: actor(s, id, x => ({...x, keys: tidyKeys([...without(x.keys!, channel, frame), {frame: at, [channel]: all[i].name} as Act])}))};
}

/** The same walk, face and pose changes on a clock that starts `by` frames later. What was before the start is what the scene starts with. */
function shiftActor(a: Actor, by: number, was: number, length: number): Actor {
  const out = {...a};
  if (a.keys) {
    const first: Act = {frame: 0}, rest: Act[] = [];
    for (const k of a.keys) {const at = k.frame ? k.frame - by : 0; if (at <= 0) Object.assign(first, k, {frame: 0}); else rest.push({...k, frame: at});}
    out.keys = [first, ...rest];
  }
  if (a.to) {
    // someone who walks through the whole scene goes on doing so
    if (!a.leave && a.arrive === was - 1) out.arrive = Math.max(1, length - 1);
    else if (a.arrive! - by <= 0) {out.at = a.to; delete out.to; delete out.arrive; delete out.leave;}
    else {out.arrive = a.arrive! - by; out.leave = (a.leave ?? 0) - by; if (!out.leave) delete out.leave;}
  }
  return out;
}
function shiftShots(shots: Shot[], by: number): Shot[] {
  const out: Shot[] = [];
  shots.forEach((h, i) => {const at = !i || h.frame <= OPENING ? h.frame : h.frame - by; out.push({...h, frame: i ? Math.max(at, out[i - 1].frame + 1) : at});});
  return out;
}
/** A scene with other bounds. */
function fit(s: Scene, startFrame: number, endFrame: number): Scene {
  const by = startFrame - s.startFrame, was = lengthOf(s), length = endFrame - startFrame, out = {...s, startFrame, endFrame};
  if (s.part) {
    const from = Math.max(0, s.part.from + by), of = Math.max(s.part.of, from + length);
    // the halves are one again
    if (!from && of === length) delete out.part; else out.part = {from, of};
  }
  if (!by) return {...out, actors: s.actors.map(a => a.to && !a.leave && a.arrive === was - 1 ? {...a, arrive: Math.max(1, length - 1)} : a)};
  return {...out, actors: s.actors.map(a => shiftActor(a, by, was, length)), ...(s.camera.type === 'shots' && {camera: {...s.camera, shots: shiftShots(s.camera.shots, by)}})};
}
/** Moves the cut at the start of scene `i`. The scene before gets longer or shorter by as much. */
export function moveCut(d: Doc, i: number, to: number): Doc {
  const a = d.scenes[i - 1], b = d.scenes[i];
  if (!a || !b) return d;
  const at = clamp(to, a.startFrame + LEAST, b.endFrame - LEAST);
  return at === b.startFrame ? d : {...d, scenes: d.scenes.map((s, n) => n === i - 1 ? fit(s, s.startFrame, at) : n === i ? fit(s, at, s.endFrame) : s)};
}
/** Makes the video longer or shorter, at the end of its last scene. */
export function moveEnd(d: Doc, to: number): Doc {
  const last = d.scenes[d.scenes.length - 1], at = clamp(to, last.startFrame + LEAST, LONGEST);
  return at === d.durationInFrames ? d : {...d, durationInFrames: at, scenes: d.scenes.map(s => s === last ? fit(s, s.startFrame, at) : s)};
}
/** Takes a scene out. The one before it (or after, for the first) fills its time, so nothing slips against the narration. */
export function removeScene(d: Doc, i: number): Doc {
  const gone = d.scenes[i];
  if (d.scenes.length < 2 || !gone) return d;
  const scenes = d.scenes.map((s, n) => i && n === i - 1 ? {...fit(s, s.startFrame, gone.endFrame), ...(gone.ending && {ending: true})} : !i && n === 1 ? fit(s, 0, s.endFrame) : s).filter((_, n) => n !== i);
  return {...d, scenes};
}
export const canSplit = (s: Scene, local: number) => local >= LEAST && lengthOf(s) - local >= LEAST;
/** Cuts a scene in two at a frame. Both halves have everything in it; the second goes on from where the first stops. `sight` is the scene's own camera at that frame. */
export function split(d: Doc, i: number, local: number, sight: Eye): Doc {
  const s = d.scenes[i];
  if (!s || !canSplit(s, local)) return d;
  let n = 2; while (d.scenes.some(x => x.id === `${s.id}-${n}`)) n++;
  const at = s.startFrame + local, was = lengthOf(s), length = was - local, copy = structuredClone(s);
  const second: Scene = {...copy, id: `${s.id}-${n}`, startFrame: at, actors: copy.actors.map(a => {
    // exactly halfway along the walk, also when it lasts the whole scene
    const b = shiftActor(a.to ? {...a, leave: a.leave ?? 0} : a, local, -1, length);
    if (b.leave === 0) delete b.leave;
    return b;
  })};
  if (copy.camera.type === 'shots') {
    const shots = copy.camera.shots, k = Math.max(0, shots.filter(h => h.frame <= local).length - 1), now = shots[k], left = k ? now.frame + (now.glide ?? 0) - local : 0, after = shots.slice(k + 1).map(h => ({...h, frame: h.frame - local}));
    const here: Shot = {frame: 0, pos: left > 0 ? sight.pos : now.pos, look: left > 0 ? sight.look : now.look, ...(now.fov !== undefined && {fov: left > 0 ? sight.fov : now.fov})};
    // cut while the camera travels: it travels on
    second.camera = {...copy.camera, shots: [here, ...(left > 1 && after[0]?.frame !== 1 ? [{...now, frame: 1, glide: left - 1}] : []), ...after]};
  }
  second.transition = 'cut';
  second.part = {from: (s.part?.from ?? 0) + local, of: s.part?.of ?? was};
  const {ending: _, ...first} = s;
  const walker = (a: Actor) => a.to && !a.leave && a.arrive === was - 1;
  return {...d, scenes: d.scenes.flatMap(x => x === s ? [{...first, part: {from: s.part?.from ?? 0, of: s.part?.of ?? was}, endFrame: at, actors: s.actors.map(a => walker(a) ? {...a} : a)}, second] : [x])};
}

const shotsOf = (s: Scene, make: (shots: Shot[]) => Shot[]): Scene => s.camera.type === 'shots' ? {...s, camera: {...s.camera, shots: make(s.camera.shots)}} : s;
/** Looks from here, from this frame on. `sight` is what the picture shows now, `before` the scene's own camera at its start (for a V4 scene, whose camera is not made of shots).
 *  The camera controls have done their work then: they are in the new shot, and everything before it stays as written. */
export function addShot(s: Scene, frame: number, sight: Eye, before: Eye): Scene {
  const {view: _, ...rest} = s, round = (v: number[]) => v.map(n => Math.round(n * 1e4) / 1e4) as Shot['pos'];
  const own = s.camera.type === 'shots' ? s.camera : {type: 'shots' as const, fov: before.fov, shots: [{frame: 0, pos: round(before.pos), look: round(before.look)}] as Shot[]};
  const fov = Math.round(sight.fov * 100) / 100, shot: Shot = {frame, pos: round(sight.pos), look: round(sight.look), ...(fov !== own.fov && {fov})};
  const others = own.shots.filter((h, i) => frame ? h.frame !== frame || !i : i);
  // the lens of a shot also counts for the ones after it, so each says its own from here on
  const lens = own.shots.some(h => h.fov !== undefined) || shot.fov !== undefined;
  const shots = [...others, shot].sort((a, b) => a.frame - b.frame);
  return {...rest, camera: {...own, shots: lens ? shots.map(h => ({...h, fov: h.fov ?? own.fov})) : shots}};
}
export const removeShot = (s: Scene, i: number): Scene => i ? shotsOf(s, all => all.filter((_, n) => n !== i)) : s;
export const moveShot = (s: Scene, i: number, to: number): Scene => i ? shotsOf(s, all => all.map((h, n) => n === i ? {...h, frame: clamp(to, all[i - 1].frame + 1, (all[i + 1]?.frame ?? lengthOf(s)) - 1)} : h)) : s;
/** 0 is a clean cut. */
export const setGlide = (s: Scene, i: number, frames: number): Scene => i ? shotsOf(s, all => all.map((h, n) => {if (n !== i) return h; const {glide: _, ...rest} = h; return frames > 0 ? {...rest, glide: Math.round(frames)} : rest;})) : s;

export type Walk = {to?: Actor['to']; leave?: number; arrive?: number};
/** Walking: where to, and when they leave and arrive. Nothing: they stay where they are. */
export const setWalk = (s: Scene, id: string, walk: Walk | null): Scene => actor(s, id, a => {
  const {to, arrive, leave, ...rest} = a;
  if (!walk) return rest;
  const go = {to, arrive, leave, ...walk}, end = lengthOf(s) - 1, from = clamp(go.leave ?? 0, -LONGEST, end - 1), there = clamp(go.arrive ?? end, Math.max(1, from + 1), LONGEST);
  return {...rest, to: go.to ?? a.at, arrive: there, ...(from && {leave: from})};
});
export {placeOf};

/** The nearest of some frames, when it is close enough. */
export function snap(frame: number, spots: Iterable<number>, reach: number): number {
  let best = Math.round(frame), far = reach;
  for (const s of spots) {const by = Math.abs(s - frame); if (by <= far) {best = Math.round(s); far = by;}}
  return best;
}
