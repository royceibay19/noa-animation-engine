// V5.5 ground height: some V5.4 families stand the story on a raised slab (e.g. the barangay sidewalk, top 0.12 m)
// while actors were placed at y = 0, i.e. sunk into it. Every actor / animal gets the height of the floor slab under
// its starting point. Only wide, thin floor slabs count (never furniture, kerb lips or props).
import {layoutFor} from '../../v54/env/layoutCache.ts';
import {FAMILY} from '../../v54/env/families.ts';
import type {Layout} from '../../v54/env/builder.ts';

export function groundAt(L: Layout, x: number, z: number): number {
  let top = 0;
  for (const p of (L as unknown as {prims: {p?: number[]; s?: number[]}[]}).prims) {
    if (!p.p || !p.s || p.s[0] < 1.5 || p.s[2] < 1 || p.s[1] > .2) continue;
    const t = p.p[1] + p.s[1] / 2;
    if (t > top && t <= .2 && Math.abs(x - p.p[0]) <= p.s[0] / 2 && Math.abs(z - p.p[2]) <= p.s[2] / 2) top = t;
  }
  return +top.toFixed(3);
}

type Story = {runs: {key: string; scene: {actors: {id: string; groundY?: number; path: {x: number; z: number}[]}[]; props?: {id: string; rest: number[]}[]}}[]; env54?: {mode: string; runs: Record<string, {key: string; seed: number; timeOfDay: string; weather: string}>}};
export function runLayout(story: Story, runKey: string): Layout | null {
  const e = story.env54?.runs?.[runKey];
  if (!e || story.env54!.mode !== 'v54' || !FAMILY[e.key]) return null;
  return layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
}
export function applyGround(story: Story): string[] {
  const log: string[] = [];
  for (const run of story.runs) {
    const L = runLayout(story, run.key); if (!L) continue;
    const lifted: string[] = [];
    for (const a of run.scene.actors) {const g = groundAt(L, a.path[0].x, a.path[0].z); if (g > .01) {a.groundY = g; lifted.push(`${a.id} +${g}`);}}
    // props lying at floor level are lifted with the floor (table / counter props keep their heights)
    for (const p of run.scene.props ?? []) {const g = groundAt(L, p.rest[0], p.rest[2]); if (g > .01 && p.rest[1] < g + .02) {p.rest = [p.rest[0], p.rest[1] + g, p.rest[2]]; lifted.push(`${p.id} +${g}`);}}
    if (lifted.length) log.push(`${run.key}: raised floor - ${lifted.join(', ')} m`);
  }
  return log;
}
