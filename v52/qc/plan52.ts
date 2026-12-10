// V5.2 fork of v51/qc/plan51.ts: caption bands computed with the story language's caption grouping (the renderer's).
// V5.1 pre-render QC (fork of m7/qc/plan7.ts; M7 untouched). Everything M7 checks, on the V5.1 camera, plus the
// CAMERA SAFETY pass: every selected move is verified on EVERY frame of its shot with the renderer's projection
// (framing, captions / hook text over faces and signs, sign cut, furniture occlusion, camera inside a character,
// camera envelope, near plane, flat-face angle, screen order of the characters, hand-object visibility) after the
// usual automatic framing correction. A move is accepted only if it is no worse than a static hold of the same shot;
// otherwise its intensity is reduced (x0.6, x0.35) and finally it falls back to a hold - always with the reason.
import {solveShot, solveFrames, frameViolations, WEIGHT} from '../../v51/qc/framing51.ts';
import type {ShotFraming, Violation, Band} from '../../v51/qc/framing51.ts';
import {checkContinuity} from '../../v51/qc/continuity51.ts';
import type {Finding} from '../../v51/qc/continuity51.ts';
import {ZONES6} from '../../m6/rig/hook6.ts';
import {bandsAtVideo52} from './bands52.ts';
import type {HookPlan6} from '../../m6/rig/hook6.ts';
import {frameState51 as frameState, pointAt51 as pointAt} from '../../v51/rig/sceneState51.ts';
import type {Story51 as Story51Base} from '../../v51/rig/sceneState51.ts';
type Story51 = Story51Base & {lang?: 'en' | 'tl'};
import {project, HEIGHT} from '../../m6/rig/camera.ts';
import type {Correction} from '../../m6/rig/camera.ts';
import {cappedIntensity, baseFraming, vec, LIMITS} from '../../v51/rig/camera51.ts';
import type {CamMove} from '../../v51/rig/camera51.ts';
import {propWorld, poseAt} from '../../m4/rig/performer.ts';

export type SplitHalf = {src: number; zoom: number; shiftX: number; shiftY: number; corr: Correction; focus: string};
export type CameraDecision = {shot: string; requested: {family: string; intensity: number}; final: CamMove; attempts: {intensity: number; cost: number; errors: number; interactionOff: number; orderFlips: number; kinds: string[]; accepted: boolean; why?: string}[]; hold: {cost: number; errors: number; interactionOff: number}; outcome: 'accepted' | 'reduced' | 'fallback' | 'hold' | 'legacy'; reason: string};
export type PlanQC = {corrections: Record<string, Correction>; camera51: Record<string, CamMove>; cameraDecisions: CameraDecision[]; hookCorr: Correction; hookZoom: number; split?: {left: SplitHalf; right: SplitHalf}; shots: ShotFraming[]; hook?: ShotFraming; findings: Finding[]};

export const HOOK_ZOOM = 1.12;
const SPLIT_Y = .52;
const ERROR_KINDS = new Set<Violation['kind']>(['camera-inside', 'subject-offscreen', 'camera-envelope', 'near-plane']);
const HOLD: CamMove = {family: 'hold', dir: 1, intensity: 0, window: [0, 1], source: 'fallback', reasons: []};
const HAND_TYPES = new Set(['grab', 'place', 'give', 'receive', 'count', 'holdHigh']);

/** Frames of the shot where a prop being handled (grab/place/give/count) is outside the frame. */
export function interactionOffscreen(story: Story51, shotId: string, corr: Correction, mv: CamMove): number {
  const sh = story.shots.find(s => s.id === shotId)!;
  let n = 0;
  for (let f = sh.startFrame; f < sh.endFrame; f += 2) {
    const st = frameState(story, f, corr, mv);
    for (const id of st.ids) for (const a of st.b.actors[id].actions as {type: string; start: number; end: number; prop?: string}[]) {
      if (!HAND_TYPES.has(a.type) || f < a.start || f > a.end || !a.prop) continue;
      const p = project(st.cam, propWorld(st.b, a.prop, f, x => st.poses[x] ?? poseAt(st.b, x, f)).pos as never);
      if (p.depth <= 0 || p.x < .02 || p.x > .98 || p.y < .02 || p.y > .98) n++;
    }
  }
  return n;
}
/** Times the left/right order of two on-screen characters flips INSIDE the shot (crossing the line). */
export function orderFlips(story: Story51, shotId: string, corr: Correction, mv: CamMove): number {
  const sh = story.shots.find(s => s.id === shotId)!;
  const order = (f: number) => {const st = frameState(story, f, corr, mv); return st.ids.map(id => ({id, p: project(st.cam, st.heads[id])})).filter(x => x.p.depth > 0 && x.p.x > -.05 && x.p.x < 1.05);};
  const a = order(sh.startFrame), b = order(sh.endFrame - 1);
  let n = 0;
  for (const x of a) for (const y of a) {
    if (x.id >= y.id) continue;
    const X = b.find(z => z.id === x.id), Y = b.find(z => z.id === y.id);
    if (X && Y && Math.abs(x.p.x - y.p.x) > .04 && Math.abs(X.p.x - Y.p.x) > .04 && Math.sign(x.p.x - y.p.x) !== Math.sign(X.p.x - Y.p.x)) {
      // only the CAMERA crossing the line counts: compare with the hold camera at the same frames
      const H = (f: number, id: string) => {const st = frameState(story, f, corr, HOLD); return project(st.cam, st.heads[id]).x;};
      if (Math.sign(H(sh.startFrame, x.id) - H(sh.startFrame, y.id)) === Math.sign(H(sh.endFrame - 1, x.id) - H(sh.endFrame - 1, y.id))) n++;
    }
  }
  return n;
}
const costOf = (vs: Violation[]) => vs.reduce((w, v) => w + WEIGHT[v.kind], 0);
const errorsOf = (vs: Violation[]) => vs.filter(v => ERROR_KINDS.has(v.kind)).length;

/** The camera safety check of ONE shot: hold baseline, then the requested move at x1 / x0.6 / x0.35 intensity, each
 *  solved for framing and verified on every frame; the first that is no worse than the hold wins, else a hold. */
export function checkMove(story: Story51, shotId: string, req: CamMove, bandsAt: (f: number) => Band[]): {decision: CameraDecision; framing: ShotFraming} {
  const s = story.shots.find(x => x.id === shotId)!;
  const holdRes = solveShot(story, s.id, bandsAt, {}, 1, 1, {...HOLD, reasons: req.reasons});
  const hold = {cost: costOf(holdRes.remaining), errors: errorsOf(holdRes.remaining), interactionOff: interactionOffscreen(story, s.id, holdRes.correction, HOLD)};
  const dec: CameraDecision = {shot: s.id, requested: req.requested ?? {family: req.family, intensity: req.intensity}, final: req, attempts: [], hold, outcome: 'hold', reason: ''};
  if (req.family === 'hold') {dec.reason = req.reasons.join('; ') || 'hold selected'; return {decision: dec, framing: holdRes};}
  const seconds = (s.endFrame - s.startFrame) / (story.fps || 30);
  const bf = baseFraming(s, frameState(story, s.startFrame, {}, HOLD).subject), D = vec.len(vec.sub(bf.look, bf.pos));
  for (const k of [1, .6, .35]) {
    const want = +(req.intensity * k).toFixed(3), cap = cappedIntensity({...req, intensity: want}, seconds, D);
    if (cap.intensity < LIMITS.minEffective) {dec.attempts.push({intensity: want, cost: 0, errors: 0, interactionOff: 0, orderFlips: 0, kinds: [], accepted: false, why: cap.capped ?? `intensity ${cap.intensity} below ${LIMITS.minEffective}`}); break;}
    const mv: CamMove = {...req, intensity: cap.intensity, reasons: [...req.reasons, ...(cap.capped ? [cap.capped] : [])]};   // pre-capped: the renderer's cap is then a no-op
    const res = solveShot(story, s.id, bandsAt, {}, 1, 2, mv);
    const cost = costOf(res.remaining), errors = errorsOf(res.remaining), off = interactionOffscreen(story, s.id, res.correction, mv), flips = orderFlips(story, s.id, res.correction, mv);
    const kinds = [...new Set(res.remaining.map(v => v.kind))];
    const ok = cost <= hold.cost + 1e-9 && errors <= hold.errors && off <= hold.interactionOff && flips === 0;
    const why = [cost > hold.cost + 1e-9 ? `framing cost ${cost.toFixed(1)} > hold ${hold.cost.toFixed(1)} (${kinds.join(', ')})` : '', errors > hold.errors ? `${errors} error frame(s)` : '', off > hold.interactionOff ? `hand-object prop off screen in ${off} sampled frame(s)` : '', flips ? 'characters swap sides (crosses the line)' : '', cap.capped ?? ''].filter(Boolean).join('; ');
    dec.attempts.push({intensity: mv.intensity, cost: +cost.toFixed(2), errors, interactionOff: off, orderFlips: flips, kinds, accepted: ok, ...(why ? {why} : {})});
    if (ok) {
      dec.final = mv; dec.outcome = mv.intensity < req.intensity - 1e-9 ? 'reduced' : 'accepted';
      dec.reason = dec.outcome === 'reduced' ? `intensity ${req.intensity} -> ${mv.intensity}: ${dec.attempts.map(a => a.why).filter(Boolean).join(' | ')}` : 'safe on every frame';
      return {decision: dec, framing: res};
    }
  }
  const why = dec.attempts.map(a => `@${a.intensity}: ${a.why}`).join(' | ');
  dec.final = {...HOLD, reasons: [`fallback from ${req.family}: ${why}`]}; dec.outcome = 'fallback'; dec.reason = why;
  return {decision: dec, framing: holdRes};
}

export function planQC(story: Story51, hook: HookPlan6, requested: Record<string, CamMove> = story.camera51 ?? {}): PlanQC {
  const bandsAt = (sf: number) => bandsAtVideo52(hook, story.words, sf + hook.offset, story.lang ?? 'en');
  const camera51: Record<string, CamMove> = {}, decisions: CameraDecision[] = [], shots: ShotFraming[] = [];
  for (const s of story.shots) {
    const req = requested[s.id];
    if (!req || req.family === 'legacy') {   // V5 camera: exactly M7's QC
      const res = solveShot(story, s.id, bandsAt, {}, 1, 1, req);
      shots.push(res); if (req) camera51[s.id] = req;
      decisions.push({shot: s.id, requested: {family: 'legacy', intensity: 1}, final: req ?? {...HOLD, family: 'legacy', source: 'legacy'}, attempts: [], hold: {cost: 0, errors: 0, interactionOff: 0}, outcome: 'legacy', reason: 'V5 camera'});
      continue;
    }
    const {decision, framing} = checkMove(story, s.id, req, bandsAt);
    camera51[s.id] = decision.final; shots.push(framing); decisions.push(decision);
  }
  const st51: Story51 = {...story, camera51};
  const corrections = Object.fromEntries(shots.map(s => [s.shot, s.correction]));
  const findings: Finding[] = [];
  for (const d of decisions) if (d.outcome === 'fallback' || d.outcome === 'reduced') findings.push({level: 'info', check: `camera ${d.outcome}`, at: d.shot, detail: `${d.requested.family}@${d.requested.intensity}: ${d.reason}`});
  for (const s of shots) {
    if (s.fixes.length) findings.push({level: 'info', check: 'framing (auto-fixed)', at: s.shot, detail: `${s.before} problem frame(s) -> ${s.after}: ${s.fixes.join('; ')}`});
    const kinds = [...new Set(s.remaining.map(v => v.kind + (v.band ? ` (${v.band})` : '')))];
    for (const k of kinds) {
      const vs = s.remaining.filter(v => v.kind + (v.band ? ` (${v.band})` : '') === k);
      findings.push({level: ERROR_KINDS.has(k.split(' ')[0] as Violation['kind']) ? 'error' : 'warning', check: k.startsWith('sign') ? 'sign framing / caption overlap' : k.startsWith('face-occluded') ? 'furniture occlusion' : k.startsWith('camera-envelope') || k.startsWith('near-plane') || k.startsWith('face-angle') || k.startsWith('set-edge') ? 'camera geometry' : 'framing', at: s.shot, detail: `${k}: ${vs.length} frame(s), e.g. f${vs[0].frame} ${vs[0].detail}`});
    }
  }
  // hook frames (pre-roll): faces clear of the big title, starting from the shot's own correction
  let hookCorr: Correction = {}, hookRes: ShotFraming | undefined, split: PlanQC['split'];
  const srcShot = story.shots.find(s => s.id === hook.visual.shot)!;
  if (hook.visual.mode !== 'split') {
    const frames = hook.visual.mode === 'flashforward' ? Array.from({length: Math.ceil(hook.teaser / 2) + 1}, (_, i) => Math.min(srcShot.endFrame - 1, hook.visual.src + i * 2)) : [hook.visual.src];
    hookRes = solveFrames(st51, `hook:${srcShot.id}`, frames, () => [{name: 'hook title', y0: ZONES6.titleBig[0], y1: ZONES6.titleBig[1]}], corrections[srcShot.id], HOOK_ZOOM);
    hookCorr = hookRes.correction;
    if (hookRes.fixes.length) findings.push({level: 'info', check: 'hook framing (auto-fixed)', at: hookRes.shot, detail: hookRes.fixes.join('; ')});
    for (const v of hookRes.remaining.slice(0, 2)) findings.push({level: 'warning', check: 'hook framing', at: hookRes.shot, detail: v.detail});
  } else {
    const half = (src: number, focusSpec: string | null, cx: number): SplitHalf => {
      const shot = story.shots.find(s => src >= s.startFrame && src < s.endFrame)!;
      const corr = corrections[shot.id] ?? {};
      const zoom = +Math.max(.55, Math.min(1, (HEIGHT[shot.camera.size] ?? 2) / 3.2)).toFixed(3);
      const st = frameState(st51, src, corr);
      const p = project(st.cam, focusSpec ? pointAt(st51, src, focusSpec) : st.subject, zoom);
      return {src, zoom, corr, focus: focusSpec ?? 'shot subject', shiftX: Math.round((cx - p.x) * 1080), shiftY: Math.round(Math.max(-.25, Math.min(.25, SPLIT_Y - p.y)) * 1920)};
    };
    const leftState = (hook.title.left ?? '').replace(' ✔', '').toLowerCase();
    const shotA = story.shots.find(s => hook.visual.src >= s.startFrame && hook.visual.src < s.endFrame)!;
    const claim = shotA.props.find(p => p.state && p.state.toLowerCase().replace(/\s*-\s*/g, ' ').startsWith(leftState.slice(0, 12)));
    split = {left: half(hook.visual.src, claim ? `prop:${claim.id}` : null, .25), right: half(hook.visual.srcB ?? hook.visual.src, null, .75)};
    findings.push({level: 'info', check: 'split layout', at: 'hook', detail: `left ${split.left.focus} zoom ${split.left.zoom} shift ${split.left.shiftX}px; right ${split.right.focus} zoom ${split.right.zoom} shift ${split.right.shiftX}px`});
  }
  findings.push(...checkContinuity(st51 as never, corrections));
  return {corrections, camera51, cameraDecisions: decisions, hookCorr, hookZoom: HOOK_ZOOM, split, shots, hook: hookRes, findings};
}

/** Re-verify every story frame with the final camera plan + corrections (tests, report). */
export function verifyFraming(story: Story51, hook: HookPlan6, corrections: Record<string, Correction>) {
  const bad: string[] = [];
  for (const s of story.shots) for (let f = s.startFrame; f < s.endFrame; f++) {
    const v = frameViolations(story, f, corrections[s.id] ?? {}, bandsAtVideo52(hook, story.words, f + hook.offset, story.lang ?? 'en'));
    for (const x of v) bad.push(`${s.id} f${f} ${x.kind}${x.band ? ` (${x.band})` : ''}: ${x.detail}`);
  }
  return bad;
}
