// M7 pre-render QC (fork of M6 plan.ts using framing7: adds sign/caption overlap + furniture occlusion).
// M6 pre-render QC: framing corrections for every shot and for the hook frames, the split-screen layout,
// and continuity findings. Pure - runs in Node before anything is rendered.
import {solveShot, solveFrames, frameViolations} from './framing7.ts';
import type {ShotFraming} from './framing7.ts';
import {checkContinuity} from '../../m6/qc/continuity.ts';
import type {Finding} from '../../m6/qc/continuity.ts';
import {bandsAtVideo, ZONES6} from '../../m6/rig/hook6.ts';
import type {HookPlan6} from '../../m6/rig/hook6.ts';
import {frameState, pointAt} from '../../m6/rig/sceneState.ts';
import type {Story6} from '../../m6/rig/sceneState.ts';
import {project, HEIGHT} from '../../m6/rig/camera.ts';
import type {Correction} from '../../m6/rig/camera.ts';

export type SplitHalf = {src: number; zoom: number; shiftX: number; shiftY: number; corr: Correction; focus: string};
export type PlanQC = {corrections: Record<string, Correction>; hookCorr: Correction; hookZoom: number; split?: {left: SplitHalf; right: SplitHalf}; shots: ShotFraming[]; hook?: ShotFraming; findings: Finding[]};

export const HOOK_ZOOM = 1.12;
/** Vertical position of a frame's eye-line target in the split halves (below the labels, above the bottom). */
const SPLIT_Y = .52;

export function planQC(story: Story6, hook: HookPlan6): PlanQC {
  const bandsAt = (sf: number) => bandsAtVideo(hook, story.words, sf + hook.offset);
  const shots = story.shots.map(s => solveShot(story, s.id, bandsAt));
  const corrections = Object.fromEntries(shots.map(s => [s.shot, s.correction]));
  const findings: Finding[] = [];
  for (const s of shots) {
    if (s.fixes.length) findings.push({level: 'info', check: 'framing (auto-fixed)', at: s.shot, detail: `${s.before} problem frame(s) -> ${s.after}: ${s.fixes.join('; ')}`});
    const kinds = [...new Set(s.remaining.map(v => v.kind + (v.band ? ` (${v.band})` : '')))];
    for (const k of kinds) {
      const vs = s.remaining.filter(v => v.kind + (v.band ? ` (${v.band})` : '') === k);
      findings.push({level: k.startsWith('camera-inside') || k.startsWith('subject-offscreen') ? 'error' : 'warning', check: k.startsWith('sign') ? 'sign framing / caption overlap' : k.startsWith('face-occluded') ? 'furniture occlusion' : 'framing', at: s.shot, detail: `${k}: ${vs.length} frame(s), e.g. f${vs[0].frame} ${vs[0].detail}`});
    }
  }
  // hook frames (pre-roll): faces clear of the big title, starting from the shot's own correction
  let hookCorr: Correction = {}, hookRes: ShotFraming | undefined, split: PlanQC['split'];
  const srcShot = story.shots.find(s => s.id === hook.visual.shot)!;
  if (hook.visual.mode !== 'split') {
    const frames = hook.visual.mode === 'flashforward' ? Array.from({length: Math.ceil(hook.teaser / 2) + 1}, (_, i) => Math.min(srcShot.endFrame - 1, hook.visual.src + i * 2)) : [hook.visual.src];
    hookRes = solveFrames(story, `hook:${srcShot.id}`, frames, () => [{name: 'hook title', y0: ZONES6.titleBig[0], y1: ZONES6.titleBig[1]}], corrections[srcShot.id], HOOK_ZOOM);
    hookCorr = hookRes.correction;
    if (hookRes.fixes.length) findings.push({level: 'info', check: 'hook framing (auto-fixed)', at: hookRes.shot, detail: hookRes.fixes.join('; ')});
    for (const v of hookRes.remaining.slice(0, 2)) findings.push({level: 'warning', check: 'hook framing', at: hookRes.shot, detail: v.detail});
  } else {
    // split: each half is framed wider so its subject (the claim prop on the left, the reality shot's subject on
    // the right) fits half the width, and is shifted to the centre of its half
    const half = (src: number, focusSpec: string | null, cx: number): SplitHalf => {
      const shot = story.shots.find(s => src >= s.startFrame && src < s.endFrame)!;
      const corr = corrections[shot.id] ?? {};
      const zoom = +Math.max(.55, Math.min(1, (HEIGHT[shot.camera.size] ?? 2) / 3.2)).toFixed(3);
      const st = frameState(story, src, corr);
      const p = project(st.cam, focusSpec ? pointAt(story, src, focusSpec) : st.subject, zoom);
      return {src, zoom, corr, focus: focusSpec ?? 'shot subject', shiftX: Math.round((cx - p.x) * 1080), shiftY: Math.round(Math.max(-.25, Math.min(.25, SPLIT_Y - p.y)) * 1920)};
    };
    const leftState = (hook.title.left ?? '').replace(' ✔', '').toLowerCase();
    const shotA = story.shots.find(s => hook.visual.src >= s.startFrame && hook.visual.src < s.endFrame)!;
    const claim = shotA.props.find(p => p.state && p.state.toLowerCase().replace(/\s*-\s*/g, ' ').startsWith(leftState.slice(0, 12)));
    split = {left: half(hook.visual.src, claim ? `prop:${claim.id}` : null, .25), right: half(hook.visual.srcB ?? hook.visual.src, null, .75)};
    findings.push({level: 'info', check: 'split layout', at: 'hook', detail: `left ${split.left.focus} zoom ${split.left.zoom} shift ${split.left.shiftX}px; right ${split.right.focus} zoom ${split.right.zoom} shift ${split.right.shiftX}px`});
  }
  findings.push(...checkContinuity(story as never, corrections));
  return {corrections, hookCorr, hookZoom: HOOK_ZOOM, split, shots, hook: hookRes, findings};
}

/** Re-verify every story frame with the final corrections (used by tests and the report). */
export function verifyFraming(story: Story6, hook: HookPlan6, corrections: Record<string, Correction>) {
  const bad: string[] = [];
  for (const s of story.shots) for (let f = s.startFrame; f < s.endFrame; f++) {
    const v = frameViolations(story, f, corrections[s.id] ?? {}, bandsAtVideo(hook, story.words, f + hook.offset));
    for (const x of v) bad.push(`${s.id} f${f} ${x.kind}${x.band ? ` (${x.band})` : ''}: ${x.detail}`);
  }
  return bad;
}
