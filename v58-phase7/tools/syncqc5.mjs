// V5.8 Phase 5 synchronization QC + per-event synchronization manifest (numbers come from the real compiled / baked timeline).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {bake, poseAt, propWorld, propState} from '../../v55/rig/performer55.ts';
import {lipAt} from '../../m3/rig/face.ts';
import {project} from '../../m6/rig/camera.ts';
import {anchorFrame} from './sync5.mjs';
import {pauses, lipAgreement} from './narr5.mjs';

const camAt = (r, s, f) => {const c = r.cam4f[s.id].c[Math.min(r.cam4f[s.id].c.length - 1, Math.max(0, f - s.run.from))]; return {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]};};
const subAt = (r, f) => r.subs.find(s => f >= s.start && f < s.end);

/** world point that should be visible at the anchor (null = 2D overlay, always on screen) */
function anchorPoint(r, i, A, f, b) {
  const run = r.comp.runs[i], pose = id => poseAt(b, id, f);
  if (A.type === 'event' || (A.type === 've' && run.scene.props.some(p => p.id === A.prop))) {try {return propWorld(b, A.prop, f, pose).pos;} catch {return run.scene.props.find(p => p.id === A.prop)?.rest ?? null;}}
  if (A.type === 've') {const sp = run.scene.props.find(p => p.id === A.prop); return sp?.rest ?? null;}
  if (A.type === 'pen') {const w = run.scene.actors.find(a => a.actions.some(x => x.type === 'move')); return w ? poseAt(b, w.id, f).handWorld.R : null;}
  if (A.type === 'action') return poseAt(b, A.actor, f).handWorld.R;
  if (A.type === 'cut' || A.type === 'walk') {const id = b.actors.lito ? 'lito' : Object.keys(b.actors)[0], p = poseAt(b, id, f), ba = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * ba.scale * ba.height, p.root[2]];}   // Phase 6: the face point of the planner (1.55 x scale x height), not a fixed adult 1.45 m
  if (A.type === 'effect') return run.scene.props.find(p => p.id === 'ring')?.rest ?? null;
  return null;   // fx overlays
}

export async function syncQC(r, rebuild, narrationPath) {
  const {comp, subs, story, ctx, speech: words, sync, narrTiming: nt} = r, fps = r.fps, N = story.durationInFrames, out = [], add = (name, pass, detail) => out.push({name, pass, detail});
  const bakes = comp.runs.map(run => bake(run.scene)), K = x => JSON.stringify({sync: x.sync, words: x.narrator56.inset.actor.words, blinks: x.narrator56.blinks5, runs: x.comp.runs.map(q => q.scene)}), key1 = K(r);   // hashed BEFORE this QC annotates the rows
  // 1. semantic coverage
  const evIn = new Map(); comp.boards.forEach((b, i) => b.events.forEach(e => evIn.set(e, (evIn.get(e) ?? []).concat(i))));
  const wcount = new Array(words.length).fill(0); comp.boards.forEach(b => {for (let w = b.words[0]; w <= b.words[1]; w++) wcount[w]++;});
  const bad = sync.filter(x => !['synced', 'exception', 'merged'].includes(x.status) || (x.status !== 'synced' && !x.why));
  add('[5] semantic coverage: every contextual event and every timed word belongs to exactly one beat; every beat is synced, an explained exception, or explained merged filler (nothing silently dropped)',
    ctx.events.every(e => evIn.get(e.id)?.length === 1) && wcount.every(c => c === 1) && !bad.length,
    `${evIn.size}/${ctx.events.length} events, ${wcount.filter(c => c === 1).length}/${words.length} words once; beats: ${sync.filter(x => x.status === 'synced').length} synced, ${sync.filter(x => x.status === 'exception').length} exceptions, ${sync.filter(x => x.status === 'merged').length} merged` + (bad.length ? '; UNEXPLAINED ' + bad.map(x => x.shot).join(',') : ''));
  // 2. monotonic timing
  const wm = words.every((w, i) => w.end >= w.start && (!i || w.start >= words[i - 1].start)), sm = comp.shots.every((s, i) => s.endFrame > s.startFrame && (!i || s.startFrame === comp.shots[i - 1].endFrame)) && comp.shots[0].startFrame === 0 && comp.shots.at(-1).endFrame === N;
  const subm = subs.every((s, i) => s.end > s.start && (!i || s.start === subs[i - 1].end)), an = sync.filter(x => x.actual != null).map(x => x.actual), am = an.every((a, i) => !i || a > an[i - 1]);
  add('[5] monotonic timing: word timestamps, beats, sub-shots and synced anchors all move forward in time without gaps or overlaps', wm && sm && subm && am, `words ${wm}, beats contiguous ${sm}, sub-shots contiguous ${subm}, anchors increasing ${am} (${an.length})`);
  // 3. offsets + frame rounding + audio duration
  const groups = comp.boards.map((b, i) => ({i, t: i ? words[b.words[0]].start : 0, f: comp.shots[i].startFrame})), rnd = groups.map(g => Math.abs(g.f + (comp.boards[g.i].lead ?? 0) - g.t * fps)), leads = comp.boards.filter(b => b.lead).map(b => b.shot + (b.lead > 0 ? ' picture leads ' : ' picture lags ') + Math.abs(b.lead) + ' f');   /* Phase 6: recorded repair cut leads are measured from their own phrase onset and listed */
  const wav = nt.audio, last = N / fps, audSrc = fs.readFileSync(new URL('../render/index.tsx', import.meta.url), 'utf8');
  const noOffset = /<Audio src=\{staticFile\(story\.narration\.file\)\}\/>/.test(audSrc);
  add('[5] timeline offsets / frame rounding / audio duration: every cut = round(phrase onset x 30) (error <= 0.5 frame = 16.7 ms); narration starts at frame 0 with no offset; video covers the whole narration by less than one frame',
    rnd.every(e => e <= .5 + 1e-9) && noOffset && last >= wav.duration && last - wav.duration < 1 / fps && N === Math.ceil(wav.duration * fps - 1e-9),
    `max cut rounding ${(Math.max(...rnd) / fps * 1000).toFixed(1)} ms (after recorded cut leads: ${leads.join(', ') || 'none'}); audio ${wav.duration} s @ ${wav.sr} Hz, video ${N} frames = ${last.toFixed(3)} s (tail ${((last - wav.duration) * 1000).toFixed(1)} ms); <Audio> without offset: ${noOffset}`);
  // 4. anchor accuracy
  const disc = sync.filter(x => x.status !== 'merged' && !x.soft), ok2 = disc.filter(x => Math.abs(x.errFrames) <= 2), ex = disc.filter(x => Math.abs(x.errFrames) > 2), errs = disc.map(x => Math.abs(x.errFrames)).sort((a, b) => a - b);
  add('[5] anchor accuracy: feasible discrete contacts / reveals land within 2 frames of their meaning word; every exception carries its physical reason',
    ex.every(x => x.status === 'exception' && x.why) && ok2.length >= Math.ceil(.8 * disc.length),
    `${ok2.length}/${disc.length} within 2 frames (median ${errs[Math.floor(errs.length / 2)]} f, max ${errs.at(-1)} f = ${Math.round(errs.at(-1) / fps * 1000)} ms); soft (continuous) anchors ${sync.filter(x => x.soft).length}; exceptions: ` + (ex.map(x => `${x.shot} ${x.kind} "${x.word}" ${x.errFrames > 0 ? '+' : ''}${x.errFrames} f`).join(', ') || 'none'));
  // 5. no cut away from a contact
  const contacts = []; comp.runs.forEach((run, i) => {for (const e of bakes[i].events) contacts.push({f: e.f, what: e.kind + ':' + e.prop}); for (const v of run.visuals) for (const p of v.strokes ?? []) if (!p.up) contacts.push({f: p.f, what: 'pen:' + v.id});});
  const cuts = subs.slice(1).map(s => s.start), hit = contacts.filter(c => cuts.some(k => c.f > k - 4 && c.f < k + 4));
  add('[5] no cut away from contact: no sub-shot cut within 4 frames of any hand-over, pick, drop, grab, place or pen contact', !hit.length, hit.map(c => c.what + '@' + c.f).join(', ') || `${contacts.length} contacts, ${cuts.length} cuts, nearest ${Math.min(...contacts.map(c => Math.min(...cuts.map(k => Math.abs(c.f - k)))))} frames`);
  // 6. ownership
  const own = [];
  comp.runs.forEach((run, i) => {const b = bakes[i];
    for (const e of b.events.filter(e => e.kind === 'transfer')) {const g = run.scene.actors.find(a => a.actions.some(x => x.type === 'give' && x.prop === e.prop)), pre = propState(b, e.prop, e.f - 1), post = propState(b, e.prop, e.f + 1);
      if (pre.holder?.actor !== g?.id || post.holder?.actor !== e.actor) own.push(`${comp.shots[i].id} ${e.prop}: ${pre.holder?.actor}->${post.holder?.actor}`);}
    for (const s of subs.filter(s => s.parentIdx === i).slice(1)) for (const p of run.scene.props) {const a = propState(b, p.id, s.start - 1), c = propState(b, p.id, s.start); if (JSON.stringify(a.holder ?? null) !== JSON.stringify(c.holder ?? null) && !b.events.some(e => e.prop === p.id && e.f === s.start)) own.push(`${s.id} ${p.id} holder changes at the cut`);}
    const counted = run.scene.actors.flatMap(a => a.actions).filter(x => x.type === 'count' && x.coins); for (const x of counted) for (const c of x.coins) if (propState(b, c, run.to - 1).holder) own.push(`${c} still in hand at the end`);});
  add('[5] prop ownership: hand-overs move the prop from the giver to the receiver; no holder changes across a cut; counted bills end on the stack (not in a hand)', !own.length, own.join('; ') || 'all hand-overs and cuts consistent');
  // 7. camera / prop visibility at every anchor
  const vis = [], visOk = [];
  for (const x of sync.filter(x => x.actual != null)) {const A = comp.boards[x.beat].syncAnchor; if (!A) continue; const s = subAt(r, x.actual); x.camera = s ? {sub: s.id, role: s.result?.role ?? s.part.role, size: s.result?.size} : null;
    const p = anchorPoint(r, x.beat, A, x.actual, bakes[x.beat]); if (!p) {x.visible = 'overlay (2D, always on screen)'; visOk.push(x.shot); continue;}
    const pr = project(camAt(r, s, x.actual), p), inside = pr.depth > .1 && pr.x > .03 && pr.x < .97 && pr.y > .03 && pr.y < .97; x.visible = inside ? `on screen (${pr.x.toFixed(2)}, ${pr.y.toFixed(2)})` : `OFF SCREEN (${pr.x.toFixed(2)}, ${pr.y.toFixed(2)}, depth ${pr.depth.toFixed(2)})`;
    (inside ? visOk : vis).push(x.shot + ' ' + A.type);}
  add('[5] camera / prop visibility: at every synced anchor frame the anchor object (prop, pen hand, pointing hand, face, metaphor ring) projects inside the frame of the sub-shot camera', !vis.length, vis.join(', ') || visOk.length + ' anchors visible');
  // 8. lip-sync timing (Noa only) against the decoded voice
  const nw = r.narrator56.inset.actor.words, la = lipAgreement(nw, nt.act, fps), lb = nt.before;
  let outside = 0; for (let f = 0; f < N; f++) if (lipAt(nw, f, fps).speaking && !nw.some(w => f >= Math.floor(w.start * fps) - 2 && f <= Math.ceil(w.end * fps) + 2)) outside++;
  add('[5] lip-sync timing: Noa\'s mouth vs the decoded narration voice (10 ms energy) agrees on >= 80% of frames, not worse than the raw word windows, and never opens outside a word window (+-2 frames)',
    la.pct >= 80 && la.pct >= lb.pct && outside === 0, `${la.pct}% of ${N} frames (raw speech.json windows ${lb.pct}%; refined windows ${nt.adopted ? 'ADOPTED' : 'not adopted'}, median edge shift ${nt.medianShiftMs} ms, max ${nt.maxShiftMs} ms); mouth open on silence ${la.openSilent} f, closed on voice ${la.closedVoice} f (consonant stops / breaths); opens outside a word: ${outside}`);
  // 9. silence + blinks + silent actors
  const P = pauses(words, wav.duration, .25); let loud = 0, inner = 0;
  for (const [a, b2] of P) for (let f = Math.ceil(a * fps) + 3; f <= Math.floor(b2 * fps) - 3; f++) {inner++; if (lipAt(nw, f, fps).speaking) loud++;}
  const bl = r.narrator56.blinks5 ?? [], onWord = bl.filter(q => words.some(w => Math.abs(Math.round(w.start * fps) - q.f) <= 2)), gaps = bl.map((q, i) => i ? q.f - bl[i - 1].f : q.f);
  const speakers = comp.runs.flatMap(run => run.scene.actors.filter(a => a.words?.length).map(a => a.id));
  add('[5] silence: Noa\'s mouth rests inside every narration pause >= 0.25 s; blinks fall in pauses / phrase ends (never within 2 frames of a word onset, 1.8-6 s apart); silent story actors never lip-sync the narrator',
    loud === 0 && !onWord.length && gaps.slice(1).every(g => g >= 54 && g <= 180) && !speakers.length, `${P.length} pauses, ${inner} inner pause frames, mouth open on ${loud}; ${bl.length} blinks (${bl.filter(q => q.why === 'pause').length} in pauses, ${bl.filter(q => q.why === 'phrase end').length} at phrase ends, ${bl.filter(q => /fill/.test(q.why)).length} fills), on a word onset ${onWord.length}, min gap ${Math.min(...gaps.slice(1))} f, max gap ${Math.max(...gaps.slice(1))} f; story actors with words: ${speakers.length}`);
  // 10. narration source preserved
  const h = crypto.createHash('sha256').update(fs.readFileSync(narrationPath)).digest('hex');
  const want = r.story.narration?.sha256 ?? 'b5bd946b0155'; add('[5] narration source unchanged (sha256 recorded for this story) and only read (decoded read-only for energy)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));
  // 11. determinism of the whole synchronization
  const r2 = await rebuild();
  add('[5] deterministic synchronization: two independent builds give byte-identical anchors, warps, scenes, mouth windows and blinks', key1 === K(r2), 'sync hash ' + crypto.createHash('sha256').update(key1).digest('hex').slice(0, 16));
  return out;
}

/** per-event synchronization manifest: phrase, word range, meaning word, target time, actual action time, error, camera, prop ownership, fallback */
export function syncManifest(r) {
  const {comp, ctx, speech: words, sync, fps} = r, rows = [];
  for (const e of ctx.events) {
    const x = sync.find(q => q.events.includes(e.id)), i = x.beat, b = bake(comp.runs[i].scene), A = comp.boards[i].syncAnchor, inEv = x.wordIndex != null && x.wordIndex >= e.wordStart && x.wordIndex <= e.wordEnd;
    const held = x.actual == null ? null : comp.runs[i].scene.props.filter(p => !comp.runs[i].visuals.find(v => v.id === p.id)?.decor).map(p => {const st = propState(b, p.id, x.actual); return p.id + ':' + (st.holder ? st.holder.actor + '/' + st.holder.hand : 'rest');});
    rows.push({event: e.id, kind: e.kind, phrase: e.phrase, wordRange: [e.wordStart, e.wordEnd], words: words.slice(e.wordStart, e.wordEnd + 1).map(w => w.text).join(' '), beat: x.shot, beatKind: x.kind,
      role: inEv ? 'anchor event' : x.status === 'merged' ? 'merged filler / continuation' : 'carried by the beat anchor (' + (x.word ?? '-') + ')',
      meaningWord: inEv ? x.word : null, wordHow: inEv ? x.wordHow : null, anchor: inEv ? (A?.what ?? x.anchorWhat) : null, alternatives: inEv ? x.alternatives : undefined,
      targetTime: inEv ? +(x.wordStart).toFixed(3) : null, targetFrame: inEv ? x.target : null, actualFrame: inEv ? x.actual : null, actualTime: inEv && x.actual != null ? +(x.actual / fps).toFixed(3) : null,
      errorFrames: inEv ? x.errFrames : null, errorMs: inEv ? x.errMs : null, status: inEv ? x.status : x.status === 'merged' ? 'merged' : 'covered', why: inEv || x.status === 'merged' ? x.why : undefined,
      before: inEv ? {frame: x.before, errorFrames: x.beforeErrFrames ?? (x.before != null ? x.before - x.target : null)} : undefined, warp: inEv ? x.warp : undefined, action: inEv ? {type: x.action, anticipationFrames: x.anticipation, recoveryFrames: x.recovery} : undefined,
      camera: inEv ? x.camera : null, visible: inEv ? x.visible : null, propOwnership: inEv ? held : null, fallback: inEv && x.fallback ? 'lexicon miss: first content word used' : null});
  }
  return rows;
}
