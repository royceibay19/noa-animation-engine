// A camera path: one curve through [time, position, look-at] stops that does not halt at each one.
type P3 = [number, number, number];
export type PathStop = [number, P3, P3];

function curve(t: number, stops: PathStop[], which: 1 | 2): P3 {
  const n = stops.length;
  if (t <= stops[0][0] || n < 2) return stops[0][which];
  if (t >= stops[n - 1][0]) return stops[n - 1][which];
  let i = 0;
  while (i + 2 < n && t >= stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1], h = Math.max(.001, b[0] - a[0]), u = (t - a[0]) / h;
  // speed at a stop = the average speed from its neighbour to its neighbour; the two ends start and finish at rest
  const speed = (k: number, j: number) => k <= 0 || k >= n - 1 ? 0 : (stops[k + 1][which][j] - stops[k - 1][which][j]) / Math.max(.001, stops[k + 1][0] - stops[k - 1][0]);
  const u2 = u * u, u3 = u2 * u;
  return [0, 1, 2].map(j => (2 * u3 - 3 * u2 + 1) * a[which][j] + (u3 - 2 * u2 + u) * h * speed(i, j)
    + (-2 * u3 + 3 * u2) * b[which][j] + (u3 - u2) * h * speed(i + 1, j)) as P3;
}
export const smoothAt = (t: number, stops: PathStop[]) => ({pos: curve(t, stops, 1), look: curve(t, stops, 2)});
/** How far the picture is knocked off at `t` by a hit at `hit` seconds (0 = no hit). Gone after half a second. */
export function shakeAt(t: number, hit: number): [number, number] {
  const u = t - hit;
  if (!hit || u < 0 || u > .5) return [0, 0];
  const size = .09 * (1 - u / .5) ** 2;
  return [Math.sin(u * 83) * size, Math.cos(u * 67) * size];
}
