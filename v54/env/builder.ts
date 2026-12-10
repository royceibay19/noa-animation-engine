// V5.4 environment builder (pure, no React): a location layout is a flat list of primitives (drawn by the renderer
// as a few instanced meshes), sign panels, lights, animated parts, and collider boxes (used by camera / line-of-sight
// QC and by the living-world path planner). The same data drives rendering, staging and QC.
export type V3 = [number, number, number];
export type Prim = {t: 'box' | 'cyl' | 'sph'; p: V3; s: V3; c: string; r?: V3; glow?: boolean; shadow?: boolean};
export type Sign = {p: V3; w: number; h: number; r?: V3; bg: string; fg: string; lines: string[]; font?: number};
export type Light = {p: V3; c: string; i: number; d: number};
export type Collider = {min: V3; max: V3; name: string; kind: 'building' | 'wall' | 'furniture' | 'tree' | 'pole' | 'sign' | 'vehicle' | 'structure' | 'prop'};
/** Animated parts: sway (trees, laundry, tarps) and spin (fans) are drawn from their own primitive lists. */
export type Anim = {kind: 'sway' | 'spin'; pivot: V3; axis: 'x' | 'z' | 'y'; amp: number; freq: number; phase: number; prims: Prim[]};
export type Path = {name: string; pts: V3[]; width: number};

export class Rand {
  private s: number;
  constructor(seed: number) {   // murmur3 finalizer: neighbouring seeds give unrelated sequences
    let h = seed >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    this.s = (h >>> 0) || 1;
  }
  next() {this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296;}
  range(a: number, b: number) {return a + (b - a) * this.next();}
  int(a: number, b: number) {return Math.floor(this.range(a, b + 1));}
  pick<T>(xs: readonly T[]): T {return xs[Math.floor(this.next() * xs.length) % xs.length];}
  chance(p: number) {return this.next() < p;}
}
export const seedOf = (text: string) => {let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0;};

export class Layout {
  prims: Prim[] = []; signs: Sign[] = []; lights: Light[] = []; colliders: Collider[] = []; anims: Anim[] = []; paths: Path[] = []; lanes: Path[] = [];
  counts: Record<string, number> = {};
  family: string; seed: number;
  constructor(family: string, seed: number) {this.family = family; this.seed = seed;}
  private n(k: string) {this.counts[k] = (this.counts[k] ?? 0) + 1;}
  box(p: V3, s: V3, c: string, o: Partial<Prim> = {}) {this.prims.push({t: 'box', p, s, c, ...o}); return this;}
  cyl(p: V3, r: number, h: number, c: string, o: Partial<Prim> = {}) {this.prims.push({t: 'cyl', p, s: [r, h, r], c, ...o}); return this;}
  sph(p: V3, r: number, c: string, o: Partial<Prim> = {}) {this.prims.push({t: 'sph', p, s: [r, r, r], c, ...o}); return this;}
  glow(p: V3, s: V3, c: string) {this.prims.push({t: 'box', p, s, c, glow: true, shadow: false}); return this;}
  sign(p: V3, w: number, h: number, bg: string, fg: string, lines: string[], r?: V3, font?: number) {this.signs.push({p, w, h, bg, fg, lines, r, font}); this.n('sign'); return this;}
  light(p: V3, c: string, i: number, d: number) {this.lights.push({p, c, i, d}); return this;}
  collide(name: string, kind: Collider['kind'], min: V3, max: V3) {this.colliders.push({name, kind, min, max}); this.n(kind); return this;}
  /** collider from a centred box */
  collideBox(name: string, kind: Collider['kind'], p: V3, s: V3) {return this.collide(name, kind, [p[0] - s[0] / 2, p[1] - s[1] / 2, p[2] - s[2] / 2], [p[0] + s[0] / 2, p[1] + s[1] / 2, p[2] + s[2] / 2]);}
  anim(a: Anim) {this.anims.push(a); return this;}
  module(name: string) {this.n(name); return this;}
  mark() {return {p: this.prims.length, c: this.colliders.length, s: this.signs.length, a: this.anims.length};}
  /** Rotate everything added since mark m about the origin by yaw (Y) and move it to (x, z). Prims use Euler order YXZ. */
  place(m: {p: number; c: number; s: number; a: number}, x: number, z: number, yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rot = (p: V3): V3 => [x + p[0] * c + p[2] * s, p[1], z - p[0] * s + p[2] * c];
    for (const q of this.prims.slice(m.p)) {q.p = rot(q.p); q.r = [q.r?.[0] ?? 0, (q.r?.[1] ?? 0) + yaw, q.r?.[2] ?? 0];}
    for (const q of this.signs.slice(m.s)) {q.p = rot(q.p); q.r = [q.r?.[0] ?? 0, (q.r?.[1] ?? 0) + yaw, q.r?.[2] ?? 0];}
    for (const q of this.anims.slice(m.a)) q.pivot = rot(q.pivot);
    for (const q of this.colliders.slice(m.c)) {
      const cs = [[q.min[0], q.min[2]], [q.max[0], q.min[2]], [q.min[0], q.max[2]], [q.max[0], q.max[2]]].map(([a, b]) => rot([a, 0, b]));
      q.min = [Math.min(...cs.map(v => v[0])), q.min[1], Math.min(...cs.map(v => v[2]))]; q.max = [Math.max(...cs.map(v => v[0])), q.max[1], Math.max(...cs.map(v => v[2]))];
    }
    return this;
  }
}

/** World-space axis-aligned box of a primitive (rotation ignored: used for coarse checks only). */
export const primBounds = (q: Prim): {min: V3; max: V3} => {
  const h: V3 = q.t === 'box' ? [q.s[0] / 2, q.s[1] / 2, q.s[2] / 2] : q.t === 'cyl' ? [q.s[0], q.s[1] / 2, q.s[0]] : [q.s[0], q.s[0], q.s[0]];
  return {min: [q.p[0] - h[0], q.p[1] - h[1], q.p[2] - h[2]], max: [q.p[0] + h[0], q.p[1] + h[1], q.p[2] + h[2]]};
};
