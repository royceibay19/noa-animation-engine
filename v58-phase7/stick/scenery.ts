// What fills the barangay besides the places: trees, traffic and the sky. Fixed lists, so every render matches.
import {SPOTS, ORDER, shotAt, TOUR_SECONDS, EACH, TRAVEL, CLOSE} from './barangay.ts';

export type Tree = {kind: 'bamboo' | 'coconut' | 'mango'; x: number; z: number; size: number};
const KINDS = ['coconut', 'mango', 'bamboo'] as const;
/** One tree in every gap between places, and taller ones behind the houses that show above the roofs. */
export const TREES: Tree[] = [
  {kind: 'bamboo', x: SPOTS[ORDER[0]].x - 2.15, z: -2.2, size: 1},
  ...ORDER.map((k, i): Tree => ({kind: KINDS[i % 3], x: SPOTS[k].x + 2.25, z: -2.35, size: .92 + (i % 3) * .08}))
    .filter((_, i) => ORDER[i] !== 'house' && ORDER[i] !== 'street'),   // beside the busy street they would cover its shop signs
  ...ORDER.map((k, i): Tree => ({kind: KINDS[(i + 2) % 3], x: SPOTS[k].x + (i % 2 ? -1.15 : 1.05), z: -6.4, size: 1.45 + (i % 2) * .2})),
];

export const VEHICLE_KINDS = ['jeepney', 'sports', 'car', 'motorcycle', 'bicycle'] as const;
export type VehicleKind = typeof VEHICLE_KINDS[number];
/** `x` is measured from the middle of the picture. `front`: on the road nearest the camera, otherwise behind the places. */
export type Vehicle = {id: string; kind: VehicleKind; color: string; x: number; dir: 1 | -1; front: boolean};
const PAINT = ['#d62828', '#ffb703', '#1d70d6', '#2a9d4b', '#8e44ad', '#f4f4ee', '#ff6b1a', '#14a5b8', '#e83e8c', '#33415c', '#9ccc3c'];
const PAINT_BACK = ['#7a1f2b', '#0f5e5a', '#c9a227', '#5b6b2f', '#3d2c8d', '#b45f93', '#8c5a2b', '#9aa5ad'];

/** One vehicle crosses the front road while each wide shot is on screen, plus slower ones on the back road. */
export function trafficAt(t: number): Vehicle[] {
  const out: Vehicle[] = [];
  ORDER.forEach((_, i) => {
    const wideFrom = i * EACH + CLOSE, dir = i % 2 ? -1 : 1, kind = VEHICLE_KINDS[i % 5];
    const u = (t - wideFrom) / (EACH - CLOSE - TRAVEL + .1);   // from pull-back until the next whip
    if (u > 0 && u < 1 && shotAt(t).phase !== 'close') out.push({id: `front${i}`, kind, color: PAINT[i % PAINT.length], x: dir * (-3 + 6 * u), dir, front: true});
  });
  for (let i = 0; i < Math.ceil(TOUR_SECONDS / 3.5); i++) {
    const dir = i % 2 ? 1 : -1, u = (t - i * 3.5 + 1) / 4.5;
    if (u > 0 && u < 1) out.push({id: `back${i}`, kind: VEHICLE_KINDS[(i + 2) % 5], color: PAINT_BACK[i % PAINT_BACK.length], x: dir * (-4.5 + 9 * u), dir, front: false});
  }
  return out;
}

export type Sky = {clouds: {x: number; y: number; size: number}[]; birds: {x: number; y: number; flap: number}[]; planes: {id: string; x: number; y: number; dir: 1 | -1}[]};
const wrap = (v: number, span: number) => (((v % span) + span) % span) - span / 2;
export function skyAt(t: number): Sky {
  const clouds = Array.from({length: 8}, (_, i) => ({x: wrap(i * 1.9 + t * (.12 + (i % 3) * .05), 15.2), y: 5.7 + ((i * 5) % 7) * .36, size: .75 + (i % 3) * .3}));
  const birds = [];
  for (const [start, height] of [[1, 6.7], [11, 6.25], [20, 7.0]]) {
    const x = -4.5 + (t - start) * 1.15;
    if (t >= start && x < 4.5) for (let i = 0; i < 5; i++) birds.push({x: x - Math.abs(i - 2) * .38, y: height + (i - 2) * .2, flap: Math.sin(t * 11 + i * 1.7)});
  }
  const planes = [];
  for (const [start, height, dir] of [[3, 7.3, 1], [16, 6.9, -1]] as const) {
    const u = (t - start) / 7;
    if (u >= 0 && u <= 1) planes.push({id: `plane${start}`, x: dir * (-5 + 10 * u), y: height + u * .5, dir});
  }
  return {clouds, birds, planes};
}
