// Undo and redo. Every change to the scene file is a step; what is done in one go (one drag, one slider pull) is one step.
import {titleOf} from './library.ts';
import {nameOf, ROWS} from './sound.ts';
import type {Hit, Sound, Stretch} from './sound.ts';
import type {Doc, Scene} from './format.ts';

export type History = {past: Doc[]; now: Doc; future: Doc[]; /** The gesture the last step was made with. */ by: number | null};
const MOST = 200;
export const begin = (now: Doc): History => ({past: [], now, future: [], by: null});
/** `gesture` is the same number for everything done with one press of the mouse. */
export function record(h: History, now: Doc, gesture: number): History {
  if (now === h.now) return h;
  if (h.by === gesture && h.past.length) return {...h, now, future: []};
  return {past: [...h.past, h.now].slice(-MOST), now, future: [], by: gesture};
}
export const undo = (h: History): History => h.past.length ? {past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future], by: null} : h;
export const redo = (h: History): History => h.future.length ? {past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1), by: null} : h;

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Which scene a step changed: that one is shown when it is undone. */
export const changedScene = (a: Doc, b: Doc): number => {const i = b.scenes.findIndex((s, i) => !same(s, a.scenes[i])); return i < 0 && a.scenes.length > b.scenes.length ? b.scenes.length - 1 : i;};
function describeSound(a: Sound, b: Sound): string {
  const list = (s: Sound) => ROWS.flatMap((r): (Stretch | Hit)[] => s[r] ?? []), was = list(a), now = list(b), added = now.filter(x => !was.some(y => y.id === x.id)), gone = was.filter(x => !now.some(y => y.id === x.id)), other = now.find(x => !same(x, was.find(y => y.id === x.id)));
  if (added.length + gone.length > 1) return 'change the sounds';
  if (added.length) return `add ${nameOf(added[0].sound)}`;
  if (gone.length) return `remove ${nameOf(gone[0].sound)}`;
  return other ? `change ${nameOf(other.sound)}` : 'change the sound levels';
}
/** A step in a few words, for example "move jar". */
export function describe(a: Doc, b: Doc): string {
  const more = b.scenes.find(s => !a.scenes.some(x => x.id === s.id)), less = a.scenes.find(s => !b.scenes.some(x => x.id === s.id));
  if (more) return `split ${b.scenes[Math.max(0, b.scenes.indexOf(more) - 1)].id}`;
  if (less) return `remove the scene ${less.id}`;
  if (a.durationInFrames !== b.durationInFrames) return 'change the length of the video';
  const cut = b.scenes.find((s, i) => s.startFrame !== a.scenes[i].startFrame);
  if (cut) return `move the start of ${cut.id}`;
  if (!same(a.sound, b.sound)) return describeSound(a.sound ?? {}, b.sound ?? {});
  if (a.frame !== b.frame) return `change the format to ${b.frame}`;
  if (a.resolution !== b.resolution) return 'change the resolution';
  const i = changedScene(a, b);
  if (i < 0) return a.quality !== b.quality ? 'change the quality' : 'change';
  const was = a.scenes[i], now = b.scenes[i], all = (s: Scene) => [...s.actors, ...s.props];
  if (!was) return 'change';
  const added = all(now).find(x => !all(was).some(y => y.id === x.id)), gone = all(was).find(x => !all(now).some(y => y.id === x.id));
  if (added) return `add ${added.id}`;
  if (gone) return `remove ${gone.id}`;
  if (was.place !== now.place) return `change the place to ${titleOf(now.place)}`;
  // things on a table move with it: whatever carries the others is the lowest of them
  const other = all(now).filter(x => !same(x, all(was).find(y => y.id === x.id)));
  if (other.length) {
    const x = [...other].sort((p, q) => p.at[1] - q.at[1])[0], y = all(was).find(o => o.id === x.id)!, name = other.length > 1 ? `${x.id} and what is on it` : x.id;
    const acts = (o: typeof x) => 'who' in o ? [o.keys, o.speaks, o.sit, o.emotion, o.motion] : [];
    if (!same(acts(x), acts(y))) return `change the acting of ${x.id}`;
    if ('who' in x && 'who' in y && !same([x.to, x.arrive, x.leave], [y.to, y.arrive, y.leave]) && same(x.at, y.at)) return `change the walk of ${x.id}`;
    return !same(x.at, y.at) ? `move ${name}` : x.turn !== y.turn ? `turn ${name}` : x.size !== y.size ? `resize ${name}` : `change ${name}`;
  }
  for (const [key, word] of [['view', 'camera'], ['camera', 'camera shots'], ['light', 'light'], ['look', 'look'], ['render', 'render settings']] as const) if (!same(was[key], now[key])) return `change the ${word}`;
  return 'change';
}
