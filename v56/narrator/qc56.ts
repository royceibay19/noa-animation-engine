// V5.6 narrator QC (geometric, every narrated frame; the pixel sampling is done by render56.mjs on real renders).
// Checks: narrator-visible (Noa readable on screen in every narrated frame: world narrator, Noa as story actor, or the
// inset), narrator-readable (face size / angle), narrator-occlusion (problems the narrator adds to the V5.5 framing
// QC: hiding a story face, a prop, an animal; or being hidden himself), caption overlap (his face / the inset under
// captions, banner or CTA), duplicate-noa (two Noas visible at once), speaker attribution (only Noa has the narration
// words; nobody else moves the mouth), lip-sync timing (mouth open inside words, closed in pauses), narrator foot
// sliding, and repeated gestures. Errors / warnings are never auto-hidden; info lines carry the measurements.
import {frameState51} from '../rig/sceneState56.ts';
import {frameViolations} from '../qc/framing56.ts';
import type {Violation} from '../qc/framing56.ts';
import {project, visibleHeight, ASPECT} from '../../m6/rig/camera.ts';
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import {isNarr, stripNarrator, narratedRange, zoomAt, bandsAt, INSET, INSET_R, R_MIN} from './narrator56.ts';
type Any = any;   // eslint-disable-line @typescript-eslint/no-explicit-any

export type NarrFinding = {level: 'error' | 'warning' | 'info'; check: string; at: string; detail: string};
export type NarrFrame = {f: number; shot: string; mode: 'world' | 'actor' | 'inset' | 'none'; id?: string; x?: number; y?: number; r?: number; visible: boolean; why?: string};
export type NarrQC = {findings: NarrFinding[]; frames: NarrFrame[]; coverage: {narrated: number; visible: number; pct: number; world: number; actor: number; inset: number}; lipSync: {checked: number; mismatched: number; pct: number}};

const HIDING = new Set(['face-hidden', 'face-occluded', 'face-cut', 'head-cut', 'face-under-text', 'face-angle']);
const keyOf = (v: Violation) => `${v.kind}|${v.actor ?? ''}|${v.band ?? ''}`;
const wordAt = (words: Any[], t: number, pad = 0) => words.some(w => t >= w.start - pad && t < w.end + pad);

export function narratorQC(story: Any, hook: Any, opts: {step?: number} = {}): NarrQC {
  const findings: NarrFinding[] = [], frames: NarrFrame[] = [], step = opts.step ?? 1;
  const N = story.narrator56;
  const [n0, n1] = narratedRange(story), base = stripNarrator(story);
  if (!N) {findings.push({level: 'error', check: 'narrator-visible', at: 'story', detail: 'no V5.6 narrator plan (story.narrator56 missing)'}); return {findings, frames, coverage: {narrated: n1 - n0 + 1, visible: 0, pct: 0, world: 0, actor: 0, inset: 0}, lipSync: {checked: 0, mismatched: 0, pct: 0}};}
  const words = story.words ?? [];
  const insetB = N.inset.actor ? bake({fps: 30, frames: story.durationInFrames, actors: [N.inset.actor], props: []} as never) : null;
  const added = new Map<string, number>(), hiddenNarr = new Map<string, number>(), dup: number[] = [];
  let lipChecked = 0, lipBad = 0;
  const lipBadAt: number[] = [];
  for (let f = n0; f <= n1; f += step) {
    const shot = story.shots.find((s: Any) => f >= s.startFrame && f < s.endFrame) ?? story.shots.at(-1);
    const corr = story.corrections?.[shot.id] ?? {}, zoom = zoomAt(hook, f), bands = bandsAt(story, hook, f);
    const st = frameState51(story, f, corr);
    const seg = N.inset.segments.find((s: Any) => f >= s.from && f < s.to);
    const noas = st.ids.filter(id => st.b.actors[id].character === 'noa');
    const vs = frameViolations(story, f, corr, bands, zoom);
    // problems the narrator adds to the shot (vs the same frame without him)
    const had = new Set(frameViolations(base, f, corr, bands, zoom).map(keyOf));
    for (const v of vs) if (!had.has(keyOf(v)) && !(v.actor && noas.includes(v.actor) && !isNarr(v.actor))) {const k = `${shot.id}: ${v.kind}${v.actor ? ' ' + v.actor : ''}`; added.set(k, (added.get(k) ?? 0) + 1);}
    let visible = 0, rec: NarrFrame = {f, shot: shot.id, mode: 'none', visible: false, why: 'no Noa on screen'};
    for (const id of noas) {
      const a = st.b.actors[id], h = st.heads[id], p = project(st.cam, h, zoom);
      if (p.depth <= .05) continue;
      const r = .4 * a.scale * a.height / visibleHeight(st.cam, p.depth, zoom), hw = r / ASPECT;
      const hid = vs.filter(v => v.actor === id && HIDING.has(v.kind));
      // eyes (eye to eye) and brows .. mouth on screen; a close-up may crop hair / ears by design
      const onScreen = p.x - hw * .42 >= 0 && p.x + hw * .42 <= 1 && p.y - r * .5 >= 0 && p.y + r * .5 <= 1;
      const ok = onScreen && r >= R_MIN && !hid.length;
      if (onScreen) visible++;
      if (!ok && (onScreen || isNarr(id))) {const k = `${shot.id} ${id}: ${!onScreen ? 'off screen' : r < R_MIN ? `face too small (${r.toFixed(3)})` : hid.map(v => v.kind).join('+')}`; hiddenNarr.set(k, (hiddenNarr.get(k) ?? 0) + 1);}
      if (ok && !rec.visible) rec = {f, shot: shot.id, mode: isNarr(id) ? 'world' : 'actor', id, x: +p.x.toFixed(3), y: +p.y.toFixed(3), r: +r.toFixed(3), visible: true};
      // lip sync of the visible speaking Noa
      if (ok) {
        const sp = poseAt(st.b, id, f).mouth.speaking, t = f / 30;
        const inWord = wordAt(words, t, -.04), clearPause = !wordAt(words, t, .1);
        if (inWord || clearPause) {lipChecked++; if ((inWord && !sp && !wordAt(words, (f - 2) / 30, -.04)) || (clearPause && sp)) {lipBad++; lipBadAt.push(f);}}
      }
    }
    if (seg) {
      visible++;
      const c = INSET[seg.corner as keyof typeof INSET], under = bands.filter(b => c.y - INSET_R < b.y1 && c.y + INSET_R > b.y0);
      if (under.length) {const k = `${shot.id} inset: under ${under.map(b => b.name).join(', ')}`; hiddenNarr.set(k, (hiddenNarr.get(k) ?? 0) + 1);}
      if (!rec.visible && !under.length) rec = {f, shot: shot.id, mode: 'inset', x: c.x, y: c.y, r: INSET_R, visible: true};
      if (insetB) {const sp = poseAt(insetB, 'narr-inset', f).mouth.speaking, t = f / 30, inWord = wordAt(words, t, -.04), clearPause = !wordAt(words, t, .1); if (inWord || clearPause) {lipChecked++; if ((inWord && !sp && !wordAt(words, (f - 2) / 30, -.04)) || (clearPause && sp)) {lipBad++; lipBadAt.push(f);}}}
    }
    if (visible > 1) dup.push(f);
    frames.push(rec);
  }
  const vis = frames.filter(x => x.visible).length, cov = {narrated: frames.length, visible: vis, pct: +(100 * vis / Math.max(1, frames.length)).toFixed(2),
    world: frames.filter(x => x.mode === 'world').length, actor: frames.filter(x => x.mode === 'actor').length, inset: frames.filter(x => x.mode === 'inset').length};
  findings.push({level: cov.pct < 100 ? 'warning' : 'info', check: 'narrator-visible', at: 'story', detail: `Noa readable on screen in ${vis}/${frames.length} narrated frames (${cov.pct}%): world ${cov.world}, as story actor ${cov.actor}, inset ${cov.inset}`});
  const missing = frames.filter(x => !x.visible);
  if (missing.length) {
    const spans: string[] = []; let s0 = missing[0].f, prev = s0;
    for (const x of missing.slice(1).concat([{f: Infinity} as NarrFrame])) {if (x.f > prev + step) {spans.push(`f${s0}-${prev}`); s0 = x.f;} prev = x.f;}
    findings.push({level: 'warning', check: 'narrator-visible', at: 'frames', detail: `not visible in ${spans.slice(0, 8).join(', ')}${spans.length > 8 ? ` (+${spans.length - 8})` : ''}`});
  }
  for (const [k, n] of hiddenNarr) findings.push({level: 'warning', check: 'narrator-readable', at: k.split(' ')[0], detail: `${k}: ${n} frame(s)`});
  for (const [k, n] of added) findings.push({level: 'warning', check: 'narrator-occlusion', at: k.split(':')[0], detail: `the narrator adds a framing problem: ${k} in ${n} frame(s)`});
  if (dup.length) findings.push({level: 'error', check: 'duplicate-noa', at: `f${dup[0]}`, detail: `${dup.length} frame(s) show more than one Noa`});
  // speaker attribution: only Noa (story actor / narrator) carries the narration words; nobody else lip-syncs
  const speakers = story.runs.flatMap((r: Any) => r.scene.actors.filter((a: Any) => a.words).map((a: Any) => ({run: r.key, a})));
  const wrong = speakers.filter((x: Any) => x.a.character !== 'noa');
  if (wrong.length) findings.push({level: 'error', check: 'speaker-attribution', at: wrong[0].run, detail: `${wrong.map((x: Any) => x.a.id).join(', ')} would lip-sync Noa's narration`});
  let otherMouth = 0;
  for (let f = n0; f <= n1; f += 5) {const st = frameState51(story, f, {}); for (const id of st.ids) if (st.b.actors[id].character !== 'noa' && poseAt(st.b, id, f).mouth.speaking) otherMouth++;}
  if (otherMouth) findings.push({level: 'error', check: 'speaker-attribution', at: 'story', detail: `${otherMouth} sampled frame(s) where a supporting actor's mouth speaks`});
  findings.push({level: 'info', check: 'speaker-attribution', at: 'story', detail: `narration words on ${speakers.map((x: Any) => x.a.id).filter((v: string, i: number, l: string[]) => l.indexOf(v) === i).join(', ') || 'nobody'} (+ inset: ${N.inset.actor ? 'yes' : 'no'}); the planner has no dialogue lines, so all speech is attributed to Noa`});
  const lipPct = +(100 * lipBad / Math.max(1, lipChecked)).toFixed(2);
  findings.push({level: lipPct > 3 ? 'warning' : 'info', check: 'lip-sync timing', at: 'story', detail: `mouth state vs narration word timestamps: ${lipBad}/${lipChecked} checked frames disagree (${lipPct}%)${lipBadAt.length ? `, e.g. f${lipBadAt.slice(0, 5).join(', f')}` : ''}`});
  // foot sliding: the world narrator stands still in his shot
  for (const r of story.runs) for (const a of r.scene.actors.filter((x: Any) => isNarr(x.id))) {
    const b = frameState51(story, a.present[0], {}).b, roots = b.roots[a.id], s = roots.slice(a.present[0], a.present[1]).filter(Boolean);
    const drift = Math.max(...s.map((p: Any) => Math.hypot(p[0] - s[0][0], p[2] - s[0][2])));
    if (drift > .01) findings.push({level: 'warning', check: 'narrator-feet', at: a.id, detail: `root moves ${drift.toFixed(3)} m while standing`});
  }
  // gestures: no identical gesture in consecutive narrator shots
  const gs = (N.shots as Any[]).map(s => ({shot: s.shot, g: (s.gestures as string[]).filter(x => /^points|^shrug/.test(x)).map(x => x.split(' ')[0])}));
  for (let i = 1; i < gs.length; i++) for (const g of gs[i].g) if (gs[i - 1].g.includes(g)) findings.push({level: 'warning', check: 'narrator-gesture', at: gs[i].shot, detail: `same gesture "${g}" as the previous shot`});
  findings.push({level: 'info', check: 'narrator-modes', at: 'story', detail: (N.shots as Any[]).map(s => `${s.shot} ${s.mode}${s.corner ? ' ' + s.corner : s.side ? ' ' + s.side : ''}${s.camera ? ' [camera ' + s.camera + ']' : ''}`).join(', ')});
  return {findings, frames, coverage: cov, lipSync: {checked: lipChecked, mismatched: lipBad, pct: lipPct}};
}
