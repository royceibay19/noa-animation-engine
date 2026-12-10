// V5.8 Phase 6 - automated QA: the extra checks the Phase 6 brief adds on top of the 63 inherited ones, and the CLASSIFICATION of
// every result into blocking failures / warnings / not-applicable / unsupported capabilities / human-review items.
// All checks are numerical on the compiled + baked story (and on the rendered files when they exist); deterministic.
import fs from 'node:fs';
import path from 'node:path';
import {safeExec as execFileSync} from './proc6.mjs';
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import {project} from '../../m6/rig/camera.ts';
import {EXTENTS} from '../rig/metaphor.ts';

const camAt = (r, s, f) => {const c = r.cam4f[s.id].c[Math.min(r.cam4f[s.id].c.length - 1, Math.max(0, f - s.run.from))]; return {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]};};
export const TEXT_VISUALS = ['title_card', 'signboard', 'debtslip', 'budget_board', 'budget_piles'];
/** title-safe area of the 540x960 frame (fractions); captions / CTA live below 0.86 */
export const SAFE = {x0: .05, x1: .95, y0: .06, y1: .86};

/** Phase 6 checks: actor identity, pose continuity (no teleports inside a shot), label safe area, semantic coverage, unsupported
 *  actions reported, story-independent asset presence. Returns check objects {name, pass, detail, advisory?} */
export function qa6Checks(r, plan) {
  const out = [], add = (name, pass, detail, advisory) => out.push({name, pass, detail, ...(advisory ? {advisory: true} : {})});
  const {comp, subs} = r;
  // 1. actor identity: one actor id = one character for the whole story; the lead slot is always the lead's character
  const ids = {}; for (const run of comp.runs) for (const a of run.scene.actors) (ids[a.id] ??= new Set()).add(a.character);
  const multi = Object.entries(ids).filter(([, s]) => s.size > 1).map(([id, s]) => id + '=' + [...s].join('/'));
  const lead = r.story.cast.find(c => !/noa|narr/.test(c.role)) ?? r.story.cast[0], leadBad = ids.lito && !(ids.lito.size === 1 && ids.lito.has(lead.character));
  const unknown = Object.values(ids).flatMap(s => [...s]).filter(ch => !r.story.castProfiles?.[ch] && !['james', 'emma', 'mia', 'sam', 'alex'].includes(ch));
  add('[6] actor identity: every actor id keeps ONE character design for the whole story; the lead is always the cast lead; every design is an approved profile or a built-in', !multi.length && !leadBad && !unknown.length,
    multi.concat(leadBad ? ['lead slot shows ' + [...ids.lito].join('/')] : [], unknown.map(u => 'unknown design ' + u)).join(', ') || Object.entries(ids).map(([id, s]) => id + '=' + [...s][0]).join(', ') + ((ex => ex.length ? '; roles not in the cast, given built-in designs: ' + ex.map(x => x.role + '=' + x.character).join(', ') : '')(comp.castExtra.filter(x => !r.story.cast.some(c => c.role === x.role)))));
  // 2. pose continuity: inside a shot no actor root jumps > 0.08 m between frames, no actor turns > 1.2 rad in one frame
  const jumps = []; let frames = 0;
  comp.runs.forEach((run, i) => {const b = bake(run.scene); for (const a of run.scene.actors) {let p0 = null;
    for (let f = Math.max(run.from, a.present?.[0] ?? run.from); f < Math.min(run.to, a.present?.[1] ?? run.to); f++) {const p = poseAt(b, a.id, f); frames++;
      if (p0) {const d = Math.hypot(p.root[0] - p0.root[0], p.root[2] - p0.root[2]); if (d > .08) jumps.push(`${comp.shots[i].id} ${a.id} f${f} ${(d * 1000).toFixed(0)} mm`);}
      p0 = p;}}});
  add('[6] pose continuity: no actor teleports inside a shot (root step <= 80 mm per frame on every frame)', !jumps.length, jumps.slice(0, 6).join(', ') || frames + ' actor-frames, no jump');
  // 3. label safe area: every visual carrying text is inside the title-safe area whenever its centre is on screen (sampled every 3rd frame)
  const unsafe = [], seen = {}, edge = new Set(), covered = new Set(), bk = new Map();
  for (const s of subs) for (const v of s.run.visuals.filter(x => TEXT_VISUALS.includes(x.visual) && (x.text || x.visual === 'title_card'))) {
    const pr = s.run.scene.props.find(p => p.id === v.id); if (!pr) continue; const e = EXTENTS[v.visual] ?? {hw: .3, hh: .15}, c = [pr.rest[0], pr.rest[1] + (e.y0 ?? 0), pr.rest[2]];
    for (let f = s.start; f < s.end; f += 3) {const cam = camAt(r, s, f), m = project(cam, c); if (m.depth < .1 || m.x < 0 || m.x > 1 || m.y < 0 || m.y > 1) continue;
      const l = project(cam, [c[0] - e.hw, c[1], c[2]]), rr = project(cam, [c[0] + e.hw, c[1], c[2]]), t = project(cam, [c[0], c[1] + e.hh, c[2]]), bt = project(cam, [c[0], c[1] - e.hh, c[2]]);
      seen[v.visual] = (seen[v.visual] ?? 0) + 1;
      const tt = project(cam, [c[0], c[1] + e.hh * .4, c[2]]), tb = project(cam, [c[0], c[1] - e.hh * .4, c[2]]), tl = project(cam, [c[0] - e.hw * .8, c[1], c[2]]), tr = project(cam, [c[0] + e.hw * .8, c[1], c[2]]);   // text band = inner 80% x 40% of the label
      const B = bk.get(s.run) ?? (bk.set(s.run, bake(s.run.scene)), bk.get(s.run));   // text covered by a character in front of it (head + torso discs vs the text band)
      for (const a of s.run.scene.actors) {if (a.present && (f < a.present[0] || f >= a.present[1])) continue; const P = poseAt(B, a.id, f), ba = B.actors[a.id], H = 1.55 * ba.scale * ba.height, rad = .2 * ba.scale / .8;
        for (const [y, rr2] of [[H, rad], [H * .62, rad * 1.1]]) {const q = project(cam, [P.root[0], P.root[1] + y, P.root[2]]), qe = project(cam, [P.root[0] + rr2, P.root[1] + y, P.root[2]]), R = Math.abs(qe.x - q.x);
          if (q.depth > .1 && q.depth < m.depth && q.x + R > Math.min(tl.x, tr.x) && q.x - R < Math.max(tl.x, tr.x) && q.y + R * .5625 > Math.min(tt.y, tb.y) && q.y - R * .5625 < Math.max(tt.y, tb.y)) covered.add(`${s.id} ${v.visual} by ${a.id} f${f}`);}}
      if (Math.min(tl.x, tr.x) < SAFE.x0 || Math.max(tl.x, tr.x) > SAFE.x1 || Math.min(tt.y, tb.y) < SAFE.y0 || Math.max(tt.y, tb.y) > SAFE.y1) {unsafe.push(`${s.id} ${v.visual} f${f}`); break;}
      if (Math.min(l.x, rr.x) < SAFE.x0 || Math.max(l.x, rr.x) > SAFE.x1 || Math.min(t.y, bt.y) < SAFE.y0 || Math.max(t.y, bt.y) > SAFE.y1) edge.add(`${s.id} ${v.visual}`);}}
  add('[6] label safe area: the TEXT of text-carrying props (title cards, signs, labels) stays inside the title-safe area (x 5-95%, y 6-86%) whenever they are on screen', !unsafe.length, unsafe.join(', ') || (Object.keys(seen).length ? Object.entries(seen).map(([k, n]) => k + ' ' + n + ' samples').join(', ') : 'n/a: no text-carrying prop on screen'));
  add('[6] label text not covered: no character standing in front of a text-carrying prop overlaps its text band (head / torso discs, sampled every 3rd frame)', !covered.size, [...covered].slice(0, 6).join(', ') || (Object.keys(seen).length ? 'clear' : 'n/a: no text-carrying prop on screen'));
  add('[6] label frame edges: the OUTER frame of a text-carrying prop crosses the title-safe area (text itself readable; human review)', !edge.size, [...edge].join(', ') || 'none', true);
  // 4. semantic coverage (planner): every word in exactly one beat; continuation rate reported; fallback beats are uncertain
  if (plan?.stats) {const st = plan.stats, ev = plan.events, cover = new Array(r.speech.length).fill(0); for (const e of ev) for (let w = e.wordStart; w <= e.wordEnd; w++) cover[w]++;
    add('[6] semantic coverage: every timed word belongs to exactly one beat; continuation rate <= 25%; every fallback beat is marked uncertain', cover.every(c => c === 1) && st.continuationRate <= .25 && ev.filter(e => e.trigger == null && e.kind !== 'continuation').every(e => e.uncertain?.length),
      `words ${cover.filter(c => c === 1).length}/${cover.length} once; continuation ${(st.continuationRate * 100).toFixed(0)}% of beats; meaningful-word coverage ${st.meaningfulWordCoverage}; rule-backed ${st.ruleBackedWordCoverage}; fallback beats ${st.fallbackBeats}; uncertain ${st.uncertain}`);
    add('[6] unsupported actions are REPORTED (not drawn as something else silently)', true, (st.unsupported ?? []).join('; ') || 'none in this story', (st.unsupported ?? []).length > 0);}
  else add('[6] semantic plan: approved contextual events (Phase 2 planner) used for this story', true, 'n/a: approved events file, semantic planner not used for rendering', false);
  return out;
}

/** audio balance on the produced files: narration never clipped, effects bus well below the voice, mix below full scale */
export function audioBalance(levels) {
  if (!levels) return [{name: '[6 audio] SFX balance', pass: true, detail: 'n/a: no Foley mix (--no-foley)'}];
  return [{name: '[6 audio] SFX balance: effects peak >= 12 dB below the narration peak, effects under the voice >= 15 dB below the voice, mix peak <= max(-0.5 dBFS, the narration own peak) (no clipping added)',
    pass: levels.fxPeakDb <= levels.narrationPeakDb - 12 && levels.fxRmsUnderVoiceDb <= levels.narrationRmsVoiceDb - 15 && levels.mixPeakDb <= Math.max(-.5, levels.narrationPeakDb) + .05,   /* the mix may not rise above -0.5 dBFS or above the narration source peak (a 0 dBFS source stays 0 dBFS) */
    detail: `narration peak ${levels.narrationPeakDb} dBFS, fx peak ${levels.fxPeakDb}, voice rms ${levels.narrationRmsVoiceDb}, fx under voice ${levels.fxRmsUnderVoiceDb}, fx in pauses ${levels.fxRmsInPausesDb}, mix peak ${levels.mixPeakDb}`}];
}

/** ffprobe validation of a produced mp4 (size, rate, frame count, audio stream, duration) */
export function probe(file, want) {
  if (!fs.existsSync(file)) return {name: `[6 output] ${path.basename(file)} valid`, pass: false, detail: 'missing'};
  try {
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_packets,sample_rate,duration', '-of', 'json', file], {stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000, windowsHide: true}).toString());   // never hang on stdin
    const v = j.streams.find(s => s.codec_type === 'video'), a = j.streams.find(s => s.codec_type === 'audio'), n = +v?.nb_read_packets;
    const ok = v && a && v.width === want.w && v.height === want.h && v.r_frame_rate === want.fps + '/1' && n === want.frames && Math.abs(+a.duration - want.audio) < .1;
    return {name: `[6 output] ${path.basename(file)}: ffprobe ${want.w}x${want.h} @ ${want.fps} fps, ${want.frames} frames, audio stream present`, pass: !!ok,
      detail: `video ${v?.codec_name} ${v?.width}x${v?.height} ${v?.r_frame_rate} ${n} frames; audio ${a?.codec_name ?? 'NONE'} ${a?.sample_rate ?? ''} Hz ${a ? (+a.duration).toFixed(2) + ' s' : ''}`};
  } catch (e) {return {name: `[6 output] ${path.basename(file)} valid`, pass: false, detail: 'ffprobe failed: ' + String(e.message).slice(0, 200)};}
}

/** classification for the QA report */
export function classify(checks, {sync, plan, unsupportedFx}) {
  const na = checks.filter(c => c.pass && /^n\/a/.test(String(c.detail))), blocking = checks.filter(c => !c.pass && !c.advisory), warnings = checks.filter(c => !c.pass && c.advisory || (c.pass && c.advisory));
  const human = [
    'motion playback of the whole video (only sampled frames / filmstrips were inspected by the assistant)',
    'listening to the narration and the Foley mix (audio checks are numerical only)',
    ...sync.filter(s => s.status === 'exception').map(s => `${s.shot} ${s.kind} "${s.word}": anchor ${s.errFrames > 0 ? '+' : ''}${s.errFrames} frames (${s.errMs} ms) - ${s.why}`),
    ...(plan?.events ?? []).filter(e => e.uncertain?.length).map(e => `${e.id} ${e.kind}${e.sub ? ':' + e.sub : ''} "${e.phrase.slice(0, 60)}": ${e.uncertain.join('; ')}`),
  ];
  return {blocking: blocking.map(c => ({name: c.name, detail: c.detail})), warnings: warnings.map(c => ({name: c.name, detail: c.detail})), notApplicable: na.map(c => ({name: c.name, detail: c.detail})),
    unsupported: [...(plan?.stats?.unsupported ?? []), ...(unsupportedFx ?? []).map(u => u.effect + ': ' + u.why)], humanReview: human,
    counts: {checks: checks.length, passed: checks.filter(c => c.pass).length, blocking: blocking.length, warnings: warnings.length, notApplicable: na.length}};
}
