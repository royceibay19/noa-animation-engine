// Judges the first seconds of a video from small pictures of it (raw RGB). See hookcheck.mjs.
export type Sample = {t: number; face: number; change: number};

export const FACE = .02;        // the head covers at least this share of the picture
export const CUT = 18;          // a new shot changes the average pixel at least this much (0 to 255)
export const FACE_BY = .5, CUT_BY = 1.5;

/** `a` and `b` are the same moment with the heads painted two different colours: what differs is head. */
export function faceShare(a: Uint8Array, b: Uint8Array) {
  let n = 0;
  for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++;
  return n / (a.length / 3);
}
export function changeBetween(a: Uint8Array, b: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}
/** The warnings for an opening; an empty list means it passes. */
export function judge(samples: Sample[]) {
  const found: string[] = [];
  if (!samples.some(s => s.t <= FACE_BY && s.face >= FACE)) found.push(`no face in the first ${FACE_BY} s`);
  if (!samples.some(s => s.t > 0 && s.t <= CUT_BY && s.change >= CUT)) found.push(`no cut by ${CUT_BY} s: the picture hardly changes`);
  return found;
}
