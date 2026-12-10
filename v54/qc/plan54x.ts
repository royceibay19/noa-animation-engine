// V5.4 camera fallback chain on top of the forked V5.3 QC (plan54.ts): V5.1 already reduces a move or falls back to
// a hold (with the reason). If a shot STILL has camera-geometry errors after that (camera inside / against set
// geometry, near plane, subject off screen) - or its action is unreadable in >= 20% of its frames (acting character off
// screen, face or active prop hidden) - the shot is retried one size wider (INSERT -> CU -> MCU -> MS -> WS, at most two
// steps) and the wider size is kept only if the error frames go down. Every fallback is logged as a finding.
import {planQC as planQC54} from './plan54.ts';
import type {PlanQC} from './plan54.ts';

const GEOM = new Set(['camera-inside', 'camera-envelope', 'near-plane', 'subject-offscreen']);
const SIZES = ['INSERT', 'CU', 'MCU', 'MS', 'WS'];
/** Story-readability problems that a wider framing can solve: the actor is off screen, a face or the active prop is hidden. */
const READ = new Set(['cast-offscreen', 'face-hidden', 'prop-hidden']);
const READ_SHARE = .2;
export type Fallback54 = {shot: string; from: string; to: string; before: number; after: number; kept: boolean; reason: string};

export function planQC(story: any, hook: any, requested?: any): PlanQC & {fallbacks54: Fallback54[]} {
  let q = planQC54(story, hook, requested);
  const fallbacks: Fallback54[] = [];
  const frames = (id: string) => {const sh = story.shots.find((x: {id: string}) => x.id === id); return Math.max(1, sh.endFrame - sh.startFrame);};
  const read = (qq: PlanQC, id: string) => (qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => READ.has(v.kind));
  // geometry errors always count; readability problems count when they cover >= 20% of the shot's frames
  const errs = (qq: PlanQC, id: string) => {const r = read(qq, id); return [...(qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => GEOM.has(v.kind)), ...(r.length >= READ_SHARE * frames(id) ? r : [])];};
  const total = (qq: PlanQC, id: string) => (qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => GEOM.has(v.kind) || READ.has(v.kind)).length;
  for (let round = 0; round < 2; round++) {
    const bad = q.shots.filter(s => errs(q, s.shot).length > 0);
    const tried: Fallback54[] = [];
    for (const s of bad) {
      const shot = story.shots.find((x: {id: string}) => x.id === s.shot), i = SIZES.indexOf(shot.camera.size);
      if (i < 0 || i >= SIZES.length - 1) continue;
      const kinds = [...new Set(errs(q, s.shot).map((v: {kind: string; detail: string}) => v.detail.replace(/[\d.]+ m/g, '#m')))].slice(0, 2).join('; ');
      tried.push({shot: s.shot, from: shot.camera.size, to: SIZES[i + 1], before: total(q, s.shot), after: 0, kept: false, reason: kinds});
      shot.camera.size = SIZES[i + 1];
    }
    if (!tried.length) break;
    const q2 = planQC54(story, hook, requested);
    for (const t of tried) {
      // compare ALL problem frames of the shot (geometry + readability, no threshold) before / after
      t.after = total(q2, t.shot); t.kept = t.after < t.before;
      if (!t.kept) story.shots.find((x: {id: string}) => x.id === t.shot).camera.size = t.from;
    }
    fallbacks.push(...tried);
    q = tried.some(t => !t.kept) ? planQC54(story, hook, requested) : q2;
  }
  for (const f of fallbacks) q.findings.push({level: 'info', check: f.kept ? 'camera fallback (wider shot)' : 'camera fallback (tried, not better)', at: f.shot, detail: `${f.from} -> ${f.to}: ${f.before} -> ${f.after} problem frame(s) (geometry errors / unreadable action); ${f.reason}`});
  return Object.assign(q, {fallbacks54: fallbacks});
}
export type {PlanQC};
