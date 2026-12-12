// Where a car is on its road, and what a traffic light shows.
export type Lamp = 'red' | 'yellow' | 'green' | 'off';
/** The last colour set at or before `t`; before the first change, that first colour. */
export function lightAt(t: number, changes: [number, Lamp][]): Lamp {
  let lamp: Lamp = changes[0]?.[1] ?? 'off';
  for (const [at, next] of changes) if (t >= at) lamp = next;
  return lamp;
}
/** `d` units along a road given as [x, z] corners. `heading` is the turn about y that points a +x car along it. */
export function along(points: [number, number][], d: number) {
  let left = Math.max(0, d), x = points[0][0], z = points[0][1], heading = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], long = Math.hypot(bx - ax, bz - az);
    if (!long) continue;
    const k = Math.min(1, left / long);
    x = ax + (bx - ax) * k; z = az + (bz - az) * k; heading = Math.atan2(-(bz - az), bx - ax) || 0;
    if (left <= long) break;
    left -= long;
  }
  return {x, z, heading};
}
