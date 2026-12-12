// Fixed "random" patterns used to paint textures and clouds. The same input always gives the same value.
export function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Smooth noise that repeats every `period` cells across x, so pictures wrap round with no seam. */
export function noise(x: number, y: number, period: number) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  const wrap = (i: number) => ((i % period) + period) % period;
  const a = hash(wrap(xi), yi), b = hash(wrap(xi + 1), yi), c = hash(wrap(xi), yi + 1), d = hash(wrap(xi + 1), yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Several layers of noise. x and y go 0 to 1 across the picture; `cells` is how many big lumps fit across. */
export function fbm(x: number, y: number, cells: number, layers = 5) {
  let sum = 0, weight = .5, n = cells;
  for (let i = 0; i < layers; i++) {sum += noise(x * n, y * n, n) * weight; weight *= .5; n *= 2;}
  return sum / (1 - Math.pow(.5, layers));
}
/** A repeatable stream of numbers between 0 and 1. */
export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};
}
