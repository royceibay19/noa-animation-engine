// V5.8 Phase 4D performance layer.
//  - actPass(): semantic acting pass on a staged run. It REUSES the performer's own capabilities (look / react actions, seeded blinks, breathing, anticipation and
//    follow-through inside grab / give / receive, planted feet) and only adds what is missing: an anticipatory gaze before every hand action and a follow-through
//    reaction after a strong emotional beat. Driven by action type + emotion intensity, never by beat ids.
//  - verifyPerformance(): frame-by-frame checks of the PLANNED pose / contact from the baked performer (numerical; not a visual judgement).
import {bake, poseAt, propWorld, propState} from '../../v55/rig/performer55.ts';
import {OCCLUDERS} from '../../v58-phase3c2/rig/occlusion.ts';

const HAND_ACTS = new Set(['give', 'receive', 'count', 'move', 'grab', 'place', 'tap', 'offer', 'hesitate']);
const STRONG = {sad: 'sad', fear: 'fear', shocked: 'shock'};
const overlaps = (a, x0, x1) => a.some(o => o.type === 'look' && o.start < x1 && o.end > x0);

/** Adds anticipatory gaze + follow-through reactions where the staged run has none. Mutates run.scene.actors; returns notes. */
export function actPass(run, fps = 30) {
  const notes = [], acts = run.scene.actors.filter(a => !/^narr|^noa/.test(a.id));
  for (const a of acts) {
    const hand = a.actions.filter(x => HAND_ACTS.has(x.type)).sort((p, q) => p.start - q.start);
    // gaze target of an action: the other person, else the object / point it works on
    const target = x => x.type === 'give' ? x.to : x.type === 'receive' ? x.from : x.type === 'count' ? [x.stackAt?.[0] ?? 0, (x.stackAt?.[1] ?? .8) + .1, x.stackAt?.[2] ?? 0] : x.at ?? x.target ?? null;
    let i = 0; while (i < hand.length) {   // merge a chain of hand actions (e.g. the pen strokes of one line of writing) into ONE gaze window
      let j = i; while (j + 1 < hand.length && hand[j + 1].start <= hand[j].end + 3) j++;
      const first = hand[i], last = hand[j], s0 = Math.max(run.from, first.start - 10), s1 = Math.min(run.to, last.end + 6), t = target(first);
      if (t && !overlaps(a.actions, s0, s1) && !(typeof t === 'string' && t === a.id)) {a.actions.push({type: 'look', target: t, start: s0, end: s1}); notes.push(`${a.id}: anticipatory gaze at ${typeof t === 'string' ? t : 'the work point'} f${s0}-${s1}`);}
      i = j + 1;
    }
    // follow-through: a strong emotion that is still on at the end of the beat shows in the body (react) if nothing already does
    const last = a.emotions.at(-1)?.e, kind = STRONG[last], len = run.to - run.from;
    if (kind && len >= 1.5 * fps && !a.actions.some(x => x.type === 'react' && x.end > run.to - .45 * len)) {
      const s0 = Math.round(run.to - .3 * len), s1 = run.to - 2;
      if (!a.actions.some(x => HAND_ACTS.has(x.type) && x.end > s0)) {a.actions.push({type: 'react', kind, start: s0, end: s1}); notes.push(`${a.id}: follow-through '${kind}' reaction f${s0}-${s1} (emotion ${last} still on at the end of the beat)`);}
    }
    a.actions.sort((p, q) => p.start - q.start);
  }
  return notes;
}

const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Frame-by-frame verification of a staged run (planned pose / contact). */
export function verifyPerformance(run, fps = 30) {
  const b = bake(run.scene), N = run.to - run.from, out = {diag: [], footSlide: {max: 0, stances: 0}, gliding: 0, crossed: {frames: 0, of: 0}, contacts: [], held: {maxGap: 0, frames: 0}, snaps: [], persistence: [], penetrations: [], speakingLito: 0};
  const actors = run.scene.actors, real = actors.filter(a => !/^narr|^noa/.test(a.id));
  for (const d of b.diagnostics) out.diag.push(d);
  const poses = {}; for (let f = run.from; f < run.to; f++) for (const a of actors) {const p = poseAt(b, a.id, f); (poses[a.id] ??= {})[f] = p; for (const d of p.diagnostics) if (!out.diag.includes(d)) out.diag.push(d);}
  // planted feet: world position constant inside a stance; and no gliding (both feet planted while the root travels)
  for (const a of real) for (const s of ['L', 'R']) {let start = null;
    for (let f = run.from; f < run.to; f++) {const ft = poses[a.id][f].feet[s]; if (ft.planted) {if (!start) {start = ft.world; out.footSlide.stances++;} else out.footSlide.max = Math.max(out.footSlide.max, Math.hypot(ft.world[0] - start[0], ft.world[1] - start[1]));} else start = null;}}
  for (const a of real) for (let f = run.from + 1; f < run.to; f++) {const p = poses[a.id][f], q = poses[a.id][f - 1]; if (p.feet.L.planted && p.feet.R.planted && Math.hypot(p.root[0] - q.root[0], p.root[2] - q.root[2]) * fps > .15) out.gliding++;}
  // crossed arms (screen-based hands: L must stay on the left of R) outside frames where a hand action is running
  for (const a of real) {const busy = a.actions.filter(x => HAND_ACTS.has(x.type) || x.type === 'react' || x.type === 'point').map(x => [x.start - 6, x.end + 6]);
    for (let f = run.from; f < run.to; f++) {if (busy.some(([s0, s1]) => f >= s0 && f <= s1)) continue; out.crossed.of++; const p = poses[a.id][f]; if (p.handWorld.L[0] > p.handWorld.R[0] + .01) out.crossed.frames++;}}
  // contacts: pen strokes (chained move) and individual bill counting
  for (const a of real) for (const x of a.actions) {
    if (x.type === 'move' && x.at && run.visuals.some(v => v.strokes)) {const f = Math.round(x.start + (x.end - x.start) / 2), h = poses[a.id][f]?.handWorld[x.hand ?? 'R']; if (h) out.contacts.push({kind: 'pen', actor: a.id, f, dist: +d3(h, x.at).toFixed(4)});}
    if (x.type === 'give' && x.to) {const f = Math.round((x.start + x.end) / 2), g = poses[a.id]?.[f]?.handWorld[x.hand ?? 'R'], rcv = poses[x.to]?.[f]?.handWorld[x.toHand ?? (x.hand === 'R' ? 'L' : 'R')]; if (g && rcv) out.contacts.push({kind: 'handoff', actor: a.id, f, dist: +d3(g, rcv).toFixed(4)});}
    if (x.type === 'count' && x.item === 'coin') {const n = x.count, dur = x.end - x.start;
      for (let i = 0; i < n; i++) {const pick = Math.round(x.start + dur * (i + .35) / n), drop = Math.round(x.start + dur * (i + .75) / n), hp = poses[a.id][pick]?.handWorld[x.hand ?? 'R'], hd = poses[a.id][drop]?.handWorld[x.hand ?? 'R'], rest = b.props[x.coins[i]].rest;
        if (hp) out.contacts.push({kind: 'bill-pick', actor: a.id, f: pick, dist: +d3(hp, rest).toFixed(4)});
        if (hd) out.contacts.push({kind: 'bill-drop', actor: a.id, f: drop, dist: +d3(hd, [x.stackAt[0], x.stackAt[1] + i * .009, x.stackAt[2]]).toFixed(4)});
        const end = propWorld(b, x.coins[i], run.to - 1, id => poses[id]?.[run.to - 1] ?? poseAt(b, id, run.to - 1)).pos, want = [x.stackAt[0], x.stackAt[1] + i * .009, x.stackAt[2]];
        out.persistence.push({prop: x.coins[i], dist: +d3(end, want).toFixed(4)});}}
  }
  // held props stay with the hand; props never snap (except at the instant of a transfer / attach / detach); nothing rests inside a surface
  const evF = new Set((b.events ?? []).flatMap(e => [e.f - 1, e.f, e.f + 1]));
  for (const p of run.scene.props) {let prev = null;
    for (let f = run.from; f < run.to; f++) {
      let w; try {w = propWorld(b, p.id, f, id => poses[id]?.[f] ?? poseAt(b, id, f)).pos;} catch {prev = null; continue;}
      const st = propState(b, p.id, f); if (st.holder && f >= (p.from ?? 0)) {const hw = poses[st.holder.actor]?.[f]?.handWorld[st.holder.hand]; if (hw) {const g = d3(w, hw); out.held.maxGap = Math.max(out.held.maxGap, g); out.held.frames++;}}
      if (prev && !evF.has(f) && f >= (p.from ?? 0) + 2 && d3(w, prev) > .10) out.snaps.push(`${p.id}@${f - run.from}: ${d3(w, prev).toFixed(3)} m in one frame`);
      prev = w;
    }
    if (!p.heldBy) {let w; try {w = propWorld(b, p.id, run.to - 1, id => poses[id]?.[run.to - 1] ?? poseAt(b, id, run.to - 1)).pos;} catch {continue;}
      for (const bx of OCCLUDERS[run.occ] ?? []) {if (bx.role !== 'surface') continue; const top = bx.c[1] + bx.s[1] / 2, bot = bx.c[1] - bx.s[1] / 2;
        if (Math.abs(w[0] - bx.c[0]) < bx.s[0] / 2 && Math.abs(w[2] - bx.c[2]) < bx.s[2] / 2 && w[1] > bot + .005 && w[1] < top - .02) out.penetrations.push(`${p.id} inside ${bx.name} (y ${w[1].toFixed(3)} < top ${top.toFixed(3)})`);}}
  }
  // the narrator words never move Lito's mouth: only an actor that carries `words` speaks
  for (const a of real) if (a.words?.length) out.speakingLito++;
  out.maxContact = out.contacts.length ? Math.max(...out.contacts.map(c => c.dist)) : null;
  out.maxPersistErr = out.persistence.length ? Math.max(...out.persistence.map(c => c.dist)) : null;
  return out;
}
