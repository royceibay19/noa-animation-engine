// The "from above" camera move: it shows the whole place from high up for a moment, then dives to whoever or whatever the narrator names.
type V3 = [number, number, number];
export type SwoopStop = [number, V3, V3];
/** Three camera stops for Fly. `at` is when the name is said, `target` the face or thing to land on; `from` the [position, look] of the
 *  whole-place view (each place has its own), `close` how far away to stop, `side` which way to come in from (-1 left, 1 right). */
export function swoop(at: number, target: V3, {close = 3, side = 1, hold = .45, takes = 1, from}: {close?: number; side?: number; hold?: number; takes?: number; from?: [V3, V3]} = {}): SwoopStop[] {
  const start = Math.max(0, at - hold - takes * .35), [x, y, z] = target;
  const [top, look] = from ?? [[x + side * 3, y + 9.5, z + 8] as V3, [x, 0, z - 1.5] as V3];
  return [
    [start, top, look],
    [start + hold, [top[0] * .97, top[1] * .96, top[2] * .96], look],
    [start + hold + takes, [x + side * close * .14, y + close * .13, z + close], [x, y, z]],
  ];
}

export type Subject = {at: number; target: V3; close?: number};
/** One name after another in the same place: dive to the first, then for each next one zoom out, slide across and zoom in, coming in
 *  from that subject's own side. `out` is when to pull back to the whole place again. */
export function tour(subjects: Subject[], {from, close = 3, out}: {from?: [V3, V3]; close?: number; out?: number} = {}): SwoopStop[] {
  const mid = subjects.reduce((sum, s) => sum + s.target[0] / subjects.length, 0);
  const near = (s: Subject, side: number): [V3, V3] => {
    const d = s.close ?? close, [x, y, z] = s.target;
    return [[x + side * d * .28, y + d * .16, z + d], s.target];
  };
  const sideOf = (s: Subject) => s.target[0] >= mid ? 1 : -1;
  const [first, ...rest] = subjects;
  const stops = swoop(first.at, first.target, {close: first.close ?? close, side: sideOf(first), from});
  stops[stops.length - 1] = [stops[stops.length - 1][0], ...near(first, sideOf(first))];
  const push = (time: number, view: [V3, V3]) => stops.push([Math.max(time, stops[stops.length - 1][0] + .25), ...view]);
  let before = first;
  for (const next of rest) {
    const look = before.target.map((v, i) => (v + next.target[i]) / 2) as V3, d = (next.close ?? close) * 2.3;
    push(next.at - .75, near(before, sideOf(before)));                    // stay on them until the next name is near
    push(next.at - .15, [[look[0], look[1] + d * .42, look[2] + d], look]); // zoom out, halfway across
    push(next.at + .45, near(next, sideOf(next)));                        // zoom in
    before = next;
  }
  if (out !== undefined) {
    const last = swoop(out, before.target, {side: sideOf(before), from})[0];
    push(out, near(before, sideOf(before)));
    push(out + .9, [last[1], last[2]]);
  }
  return stops;
}

/** A close view of a face or thing: [camera position, look-at]. `side` is which way to come in from. */
export const near = (target: V3, close = 3, side = 0): [V3, V3] => [[target[0] + side * close * .14, target[1] + close * .14, target[2] + close], target];
/** The quiet camera: it holds perfectly still on each view and changes with a clean cut. Only a view with `move` (seconds) is
 *  reached by gliding, so keep that for the few moments that matter, such as arriving somewhere new. */
export function calm(shots: {at: number; view: [V3, V3]; move?: number}[]): SwoopStop[] {
  const stops: SwoopStop[] = [[0, ...shots[0].view]];
  for (let i = 1; i < shots.length; i++) {
    const {at, view, move} = shots[i];
    stops.push([Math.max(move ? at : at - .001, stops[stops.length - 1][0]), ...shots[i - 1].view], [at + (move ?? 0), ...view]);
  }
  return stops;
}

