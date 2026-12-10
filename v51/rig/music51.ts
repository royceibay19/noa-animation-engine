// V5.1 music start shift (pure). The music bed is played as explicit back-to-back segments that start `start` frames
// INTO the track and then repeat the whole track, so the bed position at video frame f (>= offset) is
//   (start + f - offset) mod trackFrames
// and the M6 volume curve (musicVolume6) is evaluated on the ABSOLUTE video frame. (M6/M7 use <Audio loop>, whose
// volume frame restarts with every loop iteration - see the V5.1 report.) The start is chosen from the measured
// 10 ms RMS envelope of the bed so that no quiet passage of the bed lands where nothing else covers it: outside the
// spoken words and outside the story's continuous ambience beds (rain / room tone), until the final fade.
// RMS above the threshold guarantees samples above it (not silent); RMS is a conservative proxy for the -40 dB check. Start 0 (= the M7 bed position) is kept whenever it is already safe.
import {musicVolume6} from '../../m6/rig/hook6.ts';

export const FPS = 30;
export const MUSIC_SILENCE = {thresholdDb: -39, maxRunS: .25, stepFrames: 15, fadeFrames: 20};   // post-render QC: -40 dB / 0.3 s
export type MusicSegment = {from: number; len: number; startFrom: number};
export type MusicPlan = {start: number; trackFrames: number; longestQuietS: number; quietAt: number | null; tried: {start: number; longestQuietS: number}[]; why: string};

/** Ambience beds of a staged story as story-frame intervals (same rule as the renderer's storyAudio). */
export const ambienceBeds = (story: {durationInFrames: number; runs: {from: number; to: number; ambience: {id: string}[]}[]}): [number, number][] =>
  story.runs.filter(r => r.ambience.length).map(r => [r.from, Math.min(r.to, story.durationInFrames)] as [number, number]);

/** Back-to-back segments covering [offset, total): first from `start` to the track end, then whole tracks. */
export function musicSegments(offset: number, total: number, trackFrames: number, start: number): MusicSegment[] {
  const out: MusicSegment[] = [];
  let f = offset, pos = ((start % trackFrames) + trackFrames) % trackFrames;
  while (f < total) {const len = Math.min(trackFrames - pos, total - f); out.push({from: f, len, startFrom: pos}); f += len; pos = 0;}
  return out;
}

type Words = {start: number; end: number}[];
/** Longest run (seconds) where the bed alone is below the threshold in uncovered time, for one start. env = 10 ms RMS
 *  of the bed as 16-bit amplitude. */
export type MusicWindow = {offset: number; total: number; outroFrom: number; words: Words; narrationEnd: number; beds?: [number, number][]};
export function quietRun(env: number[], trackFrames: number, start: number, w: MusicWindow): {run: number; at: number | null} {
  const spoken = (t: number) => w.words.some(x => t >= x.start && t <= x.end);
  const narrEnd = w.narrationEnd / FPS;
  let run = 0, best = 0, bestAt: number | null = null, runStart = 0;
  for (let f10 = w.offset * 10 / 3; f10 < (w.total - MUSIC_SILENCE.fadeFrames) * 10 / 3; f10++) {   // 10 ms steps
    const f = f10 * 3 / 10, tStory = (f - w.offset) / FPS;
    const sf = f - w.offset, bed = (w.beds ?? []).some(([a, z]) => sf >= a && sf < z);   // story-frame ambience beds
    const covered = bed || (tStory < narrEnd && spoken(tStory));
    const pos = (start + f - w.offset) % trackFrames, k = Math.floor(pos * 10 / 3) % env.length;
    const vol = musicVolume6(Math.floor(f), w.words, w.offset, w.total, w.outroFrom);
    const db = 20 * Math.log10(Math.max(1e-9, env[k] * vol / 32768));
    if (!covered && db < MUSIC_SILENCE.thresholdDb) {if (!run) runStart = f; run += .01; if (run > best) {best = run; bestAt = runStart / FPS;}} else run = 0;
  }
  return {run: +best.toFixed(2), at: bestAt === null ? null : +bestAt.toFixed(2)};
}

/** Smallest start (0 first, then 0.5 s steps) whose longest uncovered quiet run is under the limit. */
export function pickMusicStart(env: number[], trackFrames: number, w: MusicWindow): MusicPlan {
  const tried: MusicPlan['tried'] = [];
  let best = {start: 0, run: Infinity, at: null as number | null};
  for (let s = 0; s < trackFrames; s += MUSIC_SILENCE.stepFrames) {
    const q = quietRun(env, trackFrames, s, w);
    tried.push({start: s, longestQuietS: q.run});
    if (q.run < best.run) best = {start: s, run: q.run, at: q.at};
    if (q.run < MUSIC_SILENCE.maxRunS) return {start: s, trackFrames, longestQuietS: q.run, quietAt: q.at, tried,
      why: s === 0 ? 'bed position 0 is already safe' : `start 0 leaves ${tried[0].longestQuietS} s of uncovered quiet bed at ${quietRun(env, trackFrames, 0, w).at} s -> bed starts ${(s / FPS).toFixed(1)} s in`};
  }
  return {start: best.start, trackFrames, longestQuietS: best.run, quietAt: best.at, tried, why: `no start keeps the bed above ${MUSIC_SILENCE.thresholdDb} dB everywhere; least quiet: ${(best.start / FPS).toFixed(1)} s (${best.run} s at ${best.at} s)`};
}
