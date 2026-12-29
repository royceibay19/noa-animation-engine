// The cinematic look and the render settings of a scene: their limits, colour grades, floors and tone curve. look.tsx draws them.
// A scene without `look` and `render` is drawn exactly as it was designed.
import type {PatternName} from './names.ts';

export type GradeName = keyof typeof GRADES;
export type FloorName = keyof typeof FLOORS;
export type Curve = [number, number, number];
export type Look = {
  /** In stops: 1 is twice as bright. */
  exposure?: number;
  /** 1 is as designed. */
  contrast?: number; saturation?: number;
  /** -1 is cold, 1 is warm. */
  warmth?: number;
  /** How far the shadows, middle and highlights are moved, each from -1 to 1. */
  curve?: Curve;
  grade?: GradeName; gradeStrength?: number;
  /** Light in the air: it starts `distance` metres from the camera. */
  haze?: {distance: number; intensity: number};
};
export type Render = {
  /** Ink lines round every shape: their width at 540 x 960. */
  ink?: number;
  /** Mist that lies on the ground. */
  fog?: number;
  /** How much what is behind the characters fades into the air. */
  depth?: number;
  /** A smooth floor over the floor of the place. */
  floor?: FloorName;
  /** A painted surface on that floor, tinted with its colour. */
  pattern?: PatternName;
};
export type Quality = 'draft' | 'high';

type Range = readonly [number, number];
export const LOOK = {exposure: [-2, 2], contrast: [.5, 1.6], saturation: [0, 2], warmth: [-1, 1], gradeStrength: [0, 1], distance: [0, 30], intensity: [0, 1]} as const satisfies Record<string, Range>;
export const RENDER = {ink: [.5, 4], fog: [0, 1], depth: [0, 1]} as const satisfies Record<string, Range>;

type RGB = [number, number, number];
/** Each grade multiplies the dark parts by one colour and the light parts by another. */
export const GRADES = {
  film: {name: 'Warm film', dark: [1.02, .96, .92], light: [1.05, 1, .88], fade: .05, saturation: .92},
  teal: {name: 'Teal and orange', dark: [.72, 1.02, 1.12], light: [1.12, 1, .82], fade: 0, saturation: 1.1},
  storm: {name: 'Cold storm', dark: [.82, .95, 1.12], light: [.9, .98, 1.06], fade: .02, saturation: .62},
  memory: {name: 'Old memory', dark: [1.12, .98, .8], light: [1.06, .98, .8], fade: .1, saturation: .45},
  dream: {name: 'Soft dream', dark: [1.06, .94, 1.14], light: [1.05, .98, 1.02], fade: .08, saturation: .95},
  silver: {name: 'Black and white', dark: [1, 1, 1], light: [1, 1, 1], fade: 0, saturation: 0},
} as const satisfies Record<string, {name: string; dark: Readonly<RGB>; light: Readonly<RGB>; fade: number; saturation: number}>;
export const FLOORS = {
  sand: {name: 'Sand', color: '#D9B98C'}, clay: {name: 'Clay', color: '#B5673F'}, wood: {name: 'Dark wood', color: '#5A3B28'},
  stone: {name: 'Stone', color: '#8C8F92'}, night: {name: 'Night blue', color: '#27324A'}, white: {name: 'White', color: '#ECE9E2'},
} as const satisfies Record<string, {name: string; color: string}>;

/** How much of its colour a picture keeps: 1 is all, 0 is black and white. The tint that belongs to a light is weakened by the same amount. */
export const colourLeft = (l: Look = {}) => Math.min(1, l.saturation ?? 1) * (l.grade ? 1 + (Math.min(1, GRADES[l.grade].saturation) - 1) * (l.gradeStrength ?? 1) : 1);
/** The five points of the curve. A point never goes below the one before it, or light would turn into dark. */
export function knots(c: Curve): number[] {
  const y = [0, .25 + .2 * c[0], .5 + .22 * c[1], .75 + .2 * c[2], 1];
  for (let i = 1; i < 4; i++) y[i] = Math.max(y[i], y[i - 1]);
  return y;
}
/** The brightness that comes out for brightness `x` going in: a smooth line through the points that never turns back (Fritsch-Carlson). */
export function curveAt(c: Curve, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const y = knots(c), h = .25, d = [0, 1, 2, 3].map(i => (y[i + 1] - y[i]) / h);
  const slope = [d[0], ...[1, 2, 3].map(i => d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])), d[3]];
  const i = Math.min(3, Math.floor(x / h)), u = x / h - i;
  const v = y[i] * (1 + 2 * u) * (1 - u) ** 2 + slope[i] * h * u * (1 - u) ** 2 + y[i + 1] * u * u * (3 - 2 * u) + slope[i + 1] * h * u * u * (u - 1);
  return Math.max(0, Math.min(1, v));
}
