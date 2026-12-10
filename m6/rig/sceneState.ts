// What is on screen at a story frame (pure): shot, run, actors, poses, camera subject and camera.
// Shared by the M6 renderer and QC.
import {bake, poseAt, propWorld} from '../../m4/rig/performer.ts';
import type {Baked, Pose} from '../../m4/rig/performer.ts';
import type {StagedRun, Subject} from '../../m4/rig/stage.ts';
import {directCamera} from './camera.ts';
import type {Cam, Correction, V3} from './camera.ts';

export type Shot6 = {id: string; startFrame: number; endFrame: number; transitionIn: string; lighting: string; location: {id: string; weather: string; timeOfDay: string}; camera: {size: string; angle: string; move: string; subject: string; screenPos: string}; beat: {emotion: string}; overlay?: {text: string; style: string}; props: {id: string; holder: string | null; state?: string}[]; cast: {role: string; position: string}[]; continuity?: {timeJump?: boolean}};
export type Story6 = {id: string; fps: number; durationInFrames: number; narration: {file: string; endFrame: number; sha256: string; source: string}; words: {text: string; start: number; end: number; s: number; i: number}[]; shots: Shot6[]; runs: StagedRun[]; cast: {role: string; character: string}[]};

const cache = new Map<string, Baked>();
export const bakeRun = (story: Story6, run: StagedRun) => {const k = story.id + '|' + run.key; if (!cache.has(k)) cache.set(k, bake(run.scene)); return cache.get(k)!;};
export const present = (b: Baked, id: string, f: number) => {const p = b.actors[id].present; return !p || (f >= p[0] && f < p[1]);};
export const runAt = (story: Story6, f: number) => story.runs.find(r => f >= r.from && f < r.to) ?? story.runs[story.runs.length - 1];
export const shotAt = (story: Story6, f: number) => [...story.shots].reverse().find(s => f >= s.startFrame) ?? story.shots[0];

export type FrameState = {shot: Shot6; run: StagedRun; b: Baked; ids: string[]; poses: Record<string, Pose>; heads: Record<string, V3>; subject: V3; cam: Cam; local: number};

export function frameState(story: Story6, frame: number, corr: Correction = {}): FrameState {
  const shot = shotAt(story, frame), run = runAt(story, frame), b = bakeRun(story, run);
  const local = frame - shot.startFrame, u = local / Math.max(1, shot.endFrame - shot.startFrame - 1);
  const ids = Object.keys(b.actors).filter(id => present(b, id, frame));
  const poses: Record<string, Pose> = Object.fromEntries(ids.map(id => [id, poseAt(b, id, frame)]));
  const heads: Record<string, V3> = Object.fromEntries(ids.map(id => {const a = b.actors[id], r = poses[id].root; return [id, [r[0], r[1] + 1.55 * a.scale * a.height, r[2]] as V3];}));
  const resolve = (spec: Subject | undefined): V3 => {
    if (!spec) return [0, 1, 0];
    if (Array.isArray(spec)) return spec as V3;
    if (typeof spec === 'object' && 'mix' in spec) {const [x, y, k] = spec.mix; const A = resolve(x), B = resolve(y); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];}
    if (spec.startsWith('head:')) {const id = spec.slice(5); if (heads[id]) return heads[id]; const p = poseAt(b, id, frame), a = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * a.scale * a.height, p.root[2]];}
    if (spec.startsWith('prop:')) return propWorld(b, spec.slice(5), frame, id => poses[id] ?? poseAt(b, id, frame)).pos as V3;
    return [0, 1, 0];
  };
  const first = ids[0] ? (() => {const p = poses[ids[0]], a = b.actors[ids[0]]; return [p.root[0], p.root[1] + 1.05 * a.scale * a.height, p.root[2]] as V3;})() : null;
  const subject = resolve(run.subjects[shot.id]);
  const cam = directCamera(shot, u, subject, first, run.panFrom[shot.id] ? resolve(run.panFrom[shot.id]) : undefined, corr);
  return {shot, run, b, ids, poses, heads, subject, cam, local};
}

/** World position of a camera-subject spec ("head:<actor>", "prop:<id>", a point) at a story frame. */
export function pointAt(story: Story6, frame: number, spec: Subject): V3 {
  const run = runAt(story, frame), b = bakeRun(story, run);
  if (Array.isArray(spec)) return spec as V3;
  if (typeof spec === 'string' && spec.startsWith('prop:')) return propWorld(b, spec.slice(5), frame, id => poseAt(b, id, frame)).pos as V3;
  if (typeof spec === 'string' && spec.startsWith('head:')) {const id = spec.slice(5), p = poseAt(b, id, frame), a = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * a.scale * a.height, p.root[2]];}
  return frameState(story, frame).subject;
}
