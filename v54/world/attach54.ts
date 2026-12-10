// V5.4: attach environments + living world to a staged story (called by produce54 after staging).
// Seed: one story seed (story text hash or --seed); each LOCATION gets its own seed from it, so the same place looks
// the same in every run of the story (continuity across cuts and when a location returns). Writes story.env54 and
// returns the environment manifest. Legacy mode (--env=legacy) records the V5.3 sets and adds nothing.
import {FAMILY} from '../env/families.ts';
import {seedOf} from '../env/builder.ts';
import {layoutFor} from '../env/layoutCache.ts';
import {planWorld, PRESETS} from './world.ts';
import type {Preset} from './world.ts';
import type {Env54} from '../qc/envqc.ts';

type Run = {key: string; location: string; from: number; to: number; scene: {actors: any[]}};
type StoryLike = {id: string; shots: {startFrame: number; location: {timeOfDay: string; weather: string}}[]; runs: Run[]; castProfiles?: Record<string, unknown>; env54?: Env54};
export type AttachOpts = {mode: 'v54' | 'legacy'; preset: Preset['name']; seed: number; resolveCharacter: (id: string) => {version: number; sha256: string; profile: unknown}; log: (s: string) => void};

export function attachEnvironment(story: StoryLike, o: AttachOpts) {
  const preset = PRESETS[o.preset];
  const env: Env54 = {mode: o.mode, seed: o.seed, preset: preset.name, runs: {}};
  const used = new Set(story.runs.flatMap(r => r.scene.actors.map(a => a.character)));
  const manifest: any = {version: 'v5.4', mode: o.mode, seed: o.seed, preset, runs: []};
  for (const run of story.runs) {
    const shot = story.shots.find(s => s.startFrame >= run.from && s.startFrame < run.to) ?? story.shots[0];
    const ctx = {timeOfDay: shot.location.timeOfDay, weather: shot.location.weather};
    const fam = FAMILY[run.location];
    if (o.mode === 'legacy' || !fam) {
      env.runs[run.key] = {key: run.location, seed: 0, ...ctx, vehicles: [], extras: []};
      manifest.runs.push({run: run.key, location: run.location, renderer: o.mode === 'legacy' ? 'legacy V5.3 set (--env=legacy)' : 'legacy set (no V5.4 family for this location)', ...ctx});
      continue;
    }
    const seed = seedOf(`${o.seed}|${run.location}`);
    const L = layoutFor(run.location, seed, ctx);
    const story0 = run.scene.actors.map(a => ({id: a.id, character: a.character, path: a.path}));
    const marksZ = Math.min(...story0.map(a => a.path[0].z), ...Object.values(fam.def.marks).filter((_, i) => i < 3).map(m => (m as {pos: number[]}).pos[2]));
    const marksX = story0.map(a => a.path[0].x);
    const w = planWorld({family: fam.id, layout: L, seed: seed ^ seedOf(run.key), from: run.from, to: run.to, preset, storyActors: story0, usedDesigns: [...used], marksZ, marksX});
    const surface = run.scene.actors[0]?.surface ?? 'ground';
    for (const e of w.extras) {
      run.scene.actors.push({...e, surface});
      if (story.castProfiles && !story.castProfiles[e.character]) {const r = o.resolveCharacter(e.character); story.castProfiles[e.character] = {version: r.version, sha256: r.sha256, profile: r.profile};}
    }
    env.runs[run.key] = {key: run.location, seed, ...ctx, vehicles: w.vehicles, extras: w.extras.map(e => e.id)};
    for (const line of w.log) o.log(`  world ${run.key} (${run.location}): ${line}`);
    manifest.runs.push({run: run.key, frames: [run.from, run.to], location: run.location, family: fam.id, describe: fam.describe, seed, ...ctx,
      modules: L.counts, primitives: L.prims.length, signs: L.signs.map(s => s.lines.join(' / ')), colliders: L.colliders.length,
      extras: w.extras.map(e => ({id: e.id, design: e.character, seated: !!(e as {sitting?: unknown}).sitting, path: e.path.length > 1 ? 'walks' : 'stays'})), vehicles: w.vehicles, worldLog: w.log});
  }
  story.env54 = env;
  return manifest;
}
