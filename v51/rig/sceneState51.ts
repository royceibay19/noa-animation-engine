// V5.1 scene state (fork of m6/rig/sceneState.ts; M6 untouched): identical shot / run / pose / subject resolution,
// but the camera comes from the V5.1 engine using the story's camera plan (story.camera51[shotId]).
// Shared by the V5.1 renderer, framing QC, continuity QC and the tests - one projection everywhere.
import {poseAt, propWorld} from '../../m4/rig/performer.ts';
import type {Baked, Pose} from '../../m4/rig/performer.ts';
import type {StagedRun, Subject} from '../../m4/rig/stage.ts';
import {bakeRun, present, runAt, shotAt} from '../../m6/rig/sceneState.ts';
import type {Story6, Shot6} from '../../m6/rig/sceneState.ts';
import {directCamera51} from './camera51.ts';
import type {Cam51, CamMove, Correction, V3} from './camera51.ts';
export {bakeRun, present, runAt, shotAt};
export type {Shot6};

export type Story51 = Story6 & {camera51?: Record<string, CamMove>};
export type FrameState51 = {shot: Shot6; run: StagedRun; b: Baked; ids: string[]; poses: Record<string, Pose>; heads: Record<string, V3>; subject: V3; cam: Cam51; local: number; u: number; move?: CamMove};

const headOf = (b: Baked, id: string, p: Pose): V3 => {const a = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * a.scale * a.height, p.root[2]];};
/** World point of a subject spec at a frame (no camera involved). */
export function resolveAt(story: Story6, frame: number, spec: Subject | undefined, poses?: Record<string, Pose>): V3 {
  const run = runAt(story, frame), b = bakeRun(story, run);
  const pose = (id: string) => poses?.[id] ?? poseAt(b, id, frame);
  const go = (s: Subject | undefined): V3 => {
    if (!s) return [0, 1, 0];
    if (Array.isArray(s)) return s as V3;
    if (typeof s === 'object' && 'mix' in s) {const [x, y, k] = s.mix; const A = go(x), B = go(y); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];}
    if (s.startsWith('head:')) {const id = s.slice(5); return b.actors[id] ? headOf(b, id, pose(id)) : [0, 1, 0];}
    if (s.startsWith('prop:')) return propWorld(b, s.slice(5), frame, pose).pos as V3;
    return [0, 1, 0];
  };
  return go(spec);
}

export function frameState51(story: Story51, frame: number, corr: Correction = {}, moveOverride?: CamMove): FrameState51 {
  const shot = shotAt(story, frame), run = runAt(story, frame), b = bakeRun(story, run);
  const local = frame - shot.startFrame, u = local / Math.max(1, shot.endFrame - shot.startFrame - 1);
  const ids = Object.keys(b.actors).filter(id => present(b, id, frame));
  const poses: Record<string, Pose> = Object.fromEntries(ids.map(id => [id, poseAt(b, id, frame)]));
  const heads: Record<string, V3> = Object.fromEntries(ids.map(id => [id, headOf(b, id, poses[id])]));
  const subject = resolveAt(story, frame, run.subjects[shot.id], poses);
  const first = ids[0] ? (() => {const p = poses[ids[0]], a = b.actors[ids[0]]; return [p.root[0], p.root[1] + 1.05 * a.scale * a.height, p.root[2]] as V3;})() : null;
  const panFrom = run.panFrom[shot.id] ? resolveAt(story, frame, run.panFrom[shot.id], poses) : undefined;
  const move = moveOverride ?? story.camera51?.[shot.id];
  // a move's `from` point is taken at the shot's first frame (fixed start orientation, deterministic)
  const from = move?.from ? resolveAt(story, shot.startFrame, move.from) : undefined;
  const seconds = (shot.endFrame - shot.startFrame) / (story.fps || 30);
  const cam = directCamera51(shot, u, subject, first, panFrom, corr, move, seconds, from);
  return {shot, run, b, ids, poses, heads, subject, cam, local, u, move};
}

/** World position of a camera-subject spec at a story frame (V5.1 equivalent of m6 pointAt). */
export function pointAt51(story: Story51, frame: number, spec: Subject): V3 {
  if (Array.isArray(spec) || typeof spec === 'string') return resolveAt(story, frame, spec);
  return frameState51(story, frame).subject;
}
