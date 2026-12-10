// V5.5 runtime state of the animals in a staged run (shared by renderer, camera subjects, QC and audio).
import {bakeAnimal, poseAnimal} from './rig.ts';
import type {AnimalTrack, AnimalBaked, AnimalPose, V3} from './rig.ts';
import {propWorld} from '../rig/performer55.ts';
import type {Pose, Scene} from '../rig/performer55.ts';
import {bakeRun} from '../rig/sceneState6_55.ts';

type Run = {key: string; from: number; to: number; scene: Scene; animals?: AnimalTrack[]};
type Story = {id: string; durationInFrames: number; runs: Run[]; words?: {start: number; end: number}[]; animalsAmbience?: {run: string; gain: number}[]};
const cache = new WeakMap<AnimalTrack, AnimalBaked>();
export const bakedAnimal = (t: AnimalTrack, frames: number) => {let b = cache.get(t); if (!b) {b = bakeAnimal(t, frames); cache.set(t, b);} return b;};
export const animalPresent = (t: AnimalTrack, f: number) => !t.present || (f >= t.present[0] && f < t.present[1]);

/** Pose of one animal at a story frame; carried animals ride the carrier's hand socket. */
export function animalAt(story: {id: string} | null, run: Run, t: AnimalTrack, f: number, poseOf: (id: string) => Pose): {b: AnimalBaked; p: AnimalPose} {
  const b = bakedAnimal(t, run.scene.frames);
  const span = t.carried?.find(c => f >= c.from && f <= c.to);
  let carrier: V3 | null = null;
  if (span) {const rb = bakeRun({id: (run as {storyId?: string}).storyId ?? story?.id ?? 'anon'} as never, run as never); carrier = propWorld(rb, `animal:${t.id}`, f, poseOf).pos as V3;}
  return {b, p: poseAnimal(b, f, carrier)};
}
/** World point used by the camera subject "animal:<id>" and by QC: the middle of the body / head area. */
export function animalPoint(run: unknown, id: string, f: number, poseOf: (actor: string) => Pose): V3 {
  const r = run as Run, t = r.animals?.find(x => x.id === id);
  if (!t) return [0, .4, 0];
  const {b, p} = animalAt(null, r, t, f, poseOf), h = b.sp.headH * b.size;
  return [p.root[0], p.root[1] + h * .65, p.root[2]];
}

/** Frames of an animal sound (wav lengths in v55/public/sfx/animals/manifest.json, rounded up). */
export const SOUND_FRAMES: Record<string, number> = {dog_bark: 11, puppy_yip: 8, dog_whimper: 27, cat_meow: 25, cat_purr: 50, hen_cluck: 7, rooster_crow: 49,
  bird_chirp: 6, wing_flap: 12, cow_moo: 49, carabao_low: 40, pig_oink: 14, goat_bleat: 28};
export const DUCK = {open: .5, underSpeech: .16};
/** Animal sounds never mask the narration: a cue that overlaps any spoken word plays at the ducked gain. */
export function animalGain(f: number, dur: number, words: {start: number; end: number}[], gain: number) {
  const a = f / 30, z = (f + dur) / 30, overlap = words.some(w => w.end > a - .05 && w.start < z + .05);
  return +(gain / .55 * (overlap ? DUCK.underSpeech : DUCK.open)).toFixed(3);
}
export function animalAudio(story: Story) {
  const cues: {f: number; gain: number; file: string; dur: number}[] = [], beds: {from: number; to: number; gain: number; file: string}[] = [];
  for (const run of story.runs) for (const t of run.animals ?? []) {
    if (t.role === 'background') continue;
    const b = bakedAnimal(t, run.scene.frames);
    for (const c of b.cues) {
      if (c.f < run.from || c.f >= Math.min(run.to, story.durationInFrames) || !animalPresent(t, c.f)) continue;
      const dur = SOUND_FRAMES[c.id] ?? 30;
      cues.push({f: c.f, dur: dur + 2, gain: animalGain(c.f, dur, story.words ?? [], c.gain), file: `sfx/animals/${c.id}.wav`});
    }
  }
  for (const x of story.animalsAmbience ?? []) {
    const run = story.runs.find(r => r.key === x.run); if (run) beds.push({from: run.from, to: Math.min(run.to, story.durationInFrames), gain: x.gain, file: 'sfx/animals/birds_ambience.wav'});
  }
  return {cues, beds};
}
