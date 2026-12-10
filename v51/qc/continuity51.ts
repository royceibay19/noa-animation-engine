// V5.1 continuity QC (fork of m6/qc/continuity.ts with the V5.1 scene state / camera; M6 untouched).
// M6 continuity QC (pure): checks the staged story across cuts, using the same scene state as the renderer.
//  - location state: time of day / weather constant inside a location unless the plan declares a time jump
//  - lighting: preset changes inside one continuous scene are flagged (measured later on pixels)
//  - cast identity: one role = one character drawing, everywhere
//  - screen direction (180-degree rule): actors keep their left/right order across a cut in the same scene
//  - props: a prop's holder/position does not change across a cut without an action that changes it
//  - jump cuts: two consecutive shots that frame the same thing almost identically
import {frameState51 as frameState, runAt, bakeRun} from '../rig/sceneState51.ts';
import type {Story51 as Story6} from '../rig/sceneState51.ts';
import {propState, propWorld, poseAt} from '../../m4/rig/performer.ts';
import {project} from '../../m6/rig/camera.ts';
import type {Correction} from '../../m6/rig/camera.ts';

export type Finding = {level: 'error' | 'warning' | 'info'; check: string; at: string; detail: string};

export function checkContinuity(story: Story6 & {shots: (Story6['shots'][number] & {actions?: {actor: string; verb: string; effect?: {prop: string}}[]})[]}, corr: Record<string, Correction> = {}): Finding[] {
  const out: Finding[] = [];
  const S = story.shots;
  // cast identity
  const roleChar = new Map(story.cast.map(c => [c.role, c.character]));
  for (const r of story.runs) for (const a of r.scene.actors) {
    const want = roleChar.get(a.id);
    if (want && want !== a.character) out.push({level: 'error', check: 'cast identity', at: r.key, detail: `${a.id} drawn as ${a.character}, cast says ${want}`});
  }
  for (let i = 1; i < S.length; i++) {
    const A = S[i - 1], B = S[i], at = `${A.id}->${B.id}`;
    const sameLoc = A.location.id === B.location.id, jump = !!B.continuity?.timeJump;
    if (sameLoc && !jump && (A.location.timeOfDay !== B.location.timeOfDay || A.location.weather !== B.location.weather))
      out.push({level: 'error', check: 'location state', at, detail: `${A.location.timeOfDay}/${A.location.weather} -> ${B.location.timeOfDay}/${B.location.weather} in ${B.location.id} without a time jump`});
    const runA = runAt(story, A.endFrame - 1), runB = runAt(story, B.startFrame);
    if (runA.key !== runB.key) continue;   // a new scene: the rest only applies inside one continuous scene
    if (A.lighting !== B.lighting) out.push({level: 'warning', check: 'lighting', at, detail: `lighting preset ${A.lighting} -> ${B.lighting} inside one continuous scene (verified on pixels after rendering)`});
    const fa = A.endFrame - 1, fb = B.startFrame;
    const sa = frameState(story, fa, corr[A.id]), sb = frameState(story, fb, corr[B.id]);
    // screen direction
    const both = sa.ids.filter(id => sb.ids.includes(id)).filter(id => {const p = project(sa.cam, sa.heads[id]), q = project(sb.cam, sb.heads[id]); return p.depth > 0 && q.depth > 0 && p.x > -.05 && p.x < 1.05 && q.x > -.05 && q.x < 1.05;});
    for (let x = 0; x < both.length; x++) for (let y = x + 1; y < both.length; y++) {
      const [m, n] = [both[x], both[y]];
      const before = project(sa.cam, sa.heads[m]).x - project(sa.cam, sa.heads[n]).x, after = project(sb.cam, sb.heads[m]).x - project(sb.cam, sb.heads[n]).x;
      if (Math.abs(before) > .04 && Math.abs(after) > .04 && Math.sign(before) !== Math.sign(after)) out.push({level: 'warning', check: 'screen direction', at, detail: `${m} and ${n} swap sides across the cut (crosses the line)`});
    }
    // props across the cut (same baked scene: positions must be continuous)
    const b = bakeRun(story, runA);
    for (const v of runA.visuals) {
      const pa = propState(b, v.id, fa), pb = propState(b, v.id, fb);
      const wa = propWorld(b, v.id, fa, id => poseAt(b, id, fa)).pos, wb = propWorld(b, v.id, fb, id => poseAt(b, id, fb)).pos;
      const moved = Math.hypot(wa[0] - wb[0], wa[1] - wb[1], wa[2] - wb[2]);
      if ((pa.holder?.actor ?? null) !== (pb.holder?.actor ?? null)) out.push({level: 'error', check: 'prop holder', at, detail: `${v.id}: ${pa.holder?.actor ?? 'resting'} -> ${pb.holder?.actor ?? 'resting'} across the cut`});
      else if (!pa.holder && moved > .02) out.push({level: 'error', check: 'prop position', at, detail: `${v.id} jumps ${(moved * 100).toFixed(0)} cm across the cut`});
    }
    // jump cut: same framing, same subject, nothing moved
    if (A.camera.size === B.camera.size && A.camera.angle === B.camera.angle && A.camera.subject === B.camera.subject) {
      const da = Math.hypot(sa.cam.pos[0] - sb.cam.pos[0], sa.cam.pos[1] - sb.cam.pos[1], sa.cam.pos[2] - sb.cam.pos[2]);
      if (da < .15) out.push({level: 'warning', check: 'jump cut', at, detail: `same size/angle/subject and the camera moved only ${(da * 100).toFixed(0)} cm`});
    }
  }
  return out;
}
