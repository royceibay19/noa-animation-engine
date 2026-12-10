// V5.8 Phase 6 - BOUNDED, LOGGED repair of synchronization exceptions (deterministic; never teleports props, never retimes the
// narration, never changes word timings). One repair kind is automatic: the MOTIVATED CUT LEAD - the picture of a beat starts up to
// MAX_LEAD frames before (lead > 0) or after (lead < 0) its phrase, so an action whose anticipation is longer than the time between the
// cut and the meaning word can start earlier (or an action that cannot be pushed later starts later). The previous beat gives / takes
// those frames. Every attempt is a full recompile + re-verification by the performer (syncCompile); an attempt is ACCEPTED only if
//   - the total anchor error of the exceptions shrinks, and
//   - no beat that was synced becomes an exception, and
//   - the previous beat keeps >= MIN_PREV frames and its own synced anchor stays >= GUARD frames before the new cut.
// Rejected attempts are logged with the reason; after MAX_ATTEMPTS the remaining exceptions are reported, never hidden.
export const MAX_LEAD = 24, MAX_ATTEMPTS = 4, MIN_PREV = 30, GUARD = 6, MAX_TAIL_TRIALS = 7;
const cost = sync => sync.filter(s => s.status === 'exception' && s.errFrames != null).reduce((a, s) => a + Math.abs(s.errFrames), 0);
import {verifyPerformance} from './perf4f.mjs';
/** physical health of the beats around a changed cut: performer diagnostics + prop snaps + penetrations + crossed-arm frames (must not grow) */
const health = (r, beats) => beats.filter(i => r.comp.runs[i]).reduce((a, i) => {const v = verifyPerformance(r.comp.runs[i], r.fps); return a + v.diag.length + v.snaps.length + v.penetrations.length + v.crossed.frames;}, 0);
const status = sync => Object.fromEntries(sync.map(s => [s.beat, s.status]));

export async function repairSync(build, opts = {}) {
  let lead = {...(opts.lead ?? {})}, r = await build({...opts, lead}), log = [];
  const before = r.sync.map(s => ({shot: s.shot, kind: s.kind, status: s.status, errFrames: s.errFrames ?? null}));
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const ex = r.sync.filter(s => s.status === 'exception' && s.errFrames != null && s.beat > 0 && !(lead[s.beat] && Math.abs(lead[s.beat]) >= MAX_LEAD));
    if (!ex.length) break;
    const trial = {...lead}, plan = [];
    for (const s of ex) {
      const i = s.beat, cur = trial[i] ?? 0, want = Math.max(-MAX_LEAD, Math.min(MAX_LEAD, cur + s.errFrames + Math.sign(s.errFrames) * 2));
      const prev = r.comp.shots[i - 1], start = r.comp.shots[i].startFrame + cur, prevAnchor = r.sync.find(x => x.beat === i - 1 && x.actual != null)?.actual;
      let L = want;   // bound by the previous beat (length + its own anchor) and by this beat's own anchor (lag)
      if (L > 0) {L = Math.min(L, start - prev.startFrame - MIN_PREV); if (prevAnchor != null) L = Math.min(L, start - prevAnchor - GUARD);}
      if (L < 0 && s.actual != null) L = Math.max(L, -(s.actual - start - GUARD));
      if (L === cur) {plan.push({shot: s.shot, skipped: `no room: wanted ${want} frames, bounded to ${L} by the previous beat (length / its anchor) or this beat's anchor`}); continue;}
      trial[i] = L; plan.push({shot: s.shot, lead: L, errBefore: s.errFrames});
    }
    const moves = plan.filter(p => p.lead !== undefined);
    if (!moves.length) {log.push({attempt, plan, result: 'nothing left to try'}); break;}
    const t = await build({...opts, lead: trial}), st0 = status(r.sync), st1 = status(t.sync);
    const broke = Object.keys(st1).filter(k => st0[k] === 'synced' && st1[k] !== 'synced').map(k => t.sync.find(x => x.beat === +k).shot);
    const near = [...new Set(moves.flatMap(p => {const b = r.sync.find(x => x.shot === p.shot).beat; return [b - 1, b];}))], h0 = health(r, near), h1 = health(t, near);
    const c0 = cost(r.sync), c1 = cost(t.sync), ok = !broke.length && c1 < c0 && h1 <= h0;
    log.push({attempt, plan, costBefore: c0, costAfter: c1, healthBefore: h0, healthAfter: h1, newlyBroken: broke, accepted: ok,
      after: moves.map(p => {const x = t.sync.find(y => y.shot === p.shot); return {shot: p.shot, status: x.status, errFrames: x.errFrames ?? null, why: x.why};}),
      reason: ok ? 'total exception error reduced, no synced beat lost, no new snap / reach / penetration / crossed arms' : h1 > h0 ? 'rejected: the moved cut creates physical defects (diagnostics + snaps + penetrations + crossed-arm frames ' + h0 + ' -> ' + h1 + ')' : broke.length ? 'rejected: a synced beat would become an exception (' + broke.join(', ') + ')' : 'rejected: exception error not reduced'});
    if (ok) {lead = trial; r = t;}
    else {   // retry once with only the single best move of this attempt (a joint move can fail where one alone helps)
      let best = null;
      for (const p of moves) {const one = {...lead, [r.sync.find(x => x.shot === p.shot).beat]: p.lead}, u = await build({...opts, lead: one}), s1 = status(u.sync);
        const bi = r.sync.find(x => x.shot === p.shot).beat, br = Object.keys(s1).some(k => st0[k] === 'synced' && s1[k] !== 'synced'), cu = cost(u.sync); if (!br && health(u, [bi - 1, bi]) <= health(r, [bi - 1, bi]) && cu < (best?.c ?? cost(r.sync))) best = {one, u, c: cu, shot: p.shot};}
      log.push({attempt: attempt + '.single', tried: moves.map(p => p.shot), accepted: !!best, kept: best?.shot ?? null, costAfter: best?.c ?? null});
      if (best) {lead = best.one; r = best.u;} else break;
    }
  }
  // Phase 7: TAIL EXTENSION. An action that lands too EARLY because its beat is too short for it (the action needs its whole
  // grab -> carry -> place chain before the next cut) cannot be helped by moving its own cut. Instead the NEXT cut moves later
  // (lead[i+1] < 0: the next picture starts after its phrase onset), giving the chain room so the anchor can sit on the word.
  // Trials: L = want, want-2, ... (at most MAX_TAIL_TRIALS builds); the same acceptance rules (error falls, no synced beat lost,
  // health of beats i and i+1 does not grow); the lowest-error accepted trial wins (ties: the smaller move).
  for (const s of r.sync.filter(s => s.status === 'exception' && s.errFrames < 0 && !opts.noTail)) {
    const i = s.beat, n = i + 1; if (!r.comp.shots[n] || (lead[n] ?? 0) !== 0) continue;
    const want = Math.min(MAX_LEAD, -s.errFrames + 2), Ls = []; for (let L = want; L >= 2 && Ls.length < MAX_TAIL_TRIALS; L -= 2) Ls.push(L);
    const st0 = status(r.sync), c0 = cost(r.sync), h0 = health(r, [i, n]), trials = []; let best = null;
    for (const L of Ls) {
      const t = await build({...opts, lead: {...lead, [n]: -L}}), st1 = status(t.sync), x = t.sync.find(y => y.beat === i);
      const broke = Object.keys(st1).filter(k => st0[k] === 'synced' && st1[k] !== 'synced').map(k => t.sync.find(y => y.beat === +k).shot);
      const c1 = cost(t.sync), h1 = health(t, [i, n]), ok = !broke.length && c1 < c0 && h1 <= h0;
      trials.push({nextCutLater: L, status: x.status, errFrames: x.errFrames ?? null, cost: c1, health: h1, newlyBroken: broke, accepted: ok, why: x.why ?? null});
      if (ok && (!best || c1 < best.c)) best = {L, t, c: c1};
    }
    log.push({attempt: 'tail ' + s.shot, kind: 'tail extension (next cut later)', errBefore: s.errFrames, costBefore: c0, healthBefore: h0, trials, accepted: !!best, kept: best ? {nextShot: r.comp.shots[n].id, nextCutLater: best.L} : null,
      reason: best ? 'total exception error reduced, no synced beat lost, no new snap / reach / penetration / crossed arms' : 'rejected: every trial lost a synced beat, created a physical defect or did not reduce the error'});
    if (best) {lead = {...lead, [n]: -best.L}; r = best.t;}
  }
  const after = r.sync.map(s => ({shot: s.shot, kind: s.kind, status: s.status, errFrames: s.errFrames ?? null, lead: lead[s.beat] ?? 0}));
  return {r, lead, log, before, after, bounds: {MAX_LEAD, MAX_ATTEMPTS, MIN_PREV, GUARD, MAX_TAIL_TRIALS}};
}
