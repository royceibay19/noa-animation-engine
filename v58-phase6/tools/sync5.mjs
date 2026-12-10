// V5.8 Phase 5 - semantic timing compiler (narration -> action synchronization). Reusable: keyed on event.kind + a per-language meaning
// lexicon + the template's declared anchor, never on event / shot ids.
//   1. every beat (group of contextual events) gets ONE meaning word from its own word range (lexicon by kind; filler words can never be
//      anchors; a continuation / reprise beat is merged filler and gets no anchor); target frame = round(word onset x fps).
//   2. the beat's declared anchor (hand-over, first bill pick, pen contact, wallet depletion, card pop-in, name card, gesture apex, effect
//      pulse) is MEASURED on a first, unwarped pass of the real performer bake.
//   3. the beat's whole timeline is warped piecewise-linearly (template fraction uA -> uT) so the anchor lands on the word. Each trial
//      is recompiled and verified with the performer (verifyPerformance): no new reach diagnostics, snaps, penetration, crossed arms,
//      worse contacts / held gaps, no action squeezed below its minimum, walking speed within 0.67-1.5x. If the full warp is not feasible
//      the largest feasible fraction is found by bisection and the residual error is recorded WITH the reason (nothing is silently dropped).
// Spoken-word timing (the word onset) is kept separate from physical action duration (the action keeps its own anticipation / recovery
// frames: anticipation = action start -> anchor, recovery = anchor -> action end, both reported).
import {compile} from './compile4f.mjs';
import {verifyPerformance} from './perf4f.mjs';
import {bake, contactFrame} from '../../v55/rig/performer55.ts';

/** meaning lexicon: kind -> patterns in PRIORITY order (first pattern that matches any word of the beat wins). Words are lower-cased, punctuation stripped. */
export const LEXICON = {
  salary: [/^(sumahod|sumasahod|sahod|suweldo|sweldo|swelduhan)$/, /^(salary|payday|paycheck|wages?|paid)$/],
  'empty-wallet': [/^(naubos|ubos|wala|tira|nauubos)$/, /^(empty|nothing|gone|runs?|out)$/],
  intro: ['NAME', /^(kwento|story)$/],
  work: [/^(nagtatrabaho|trabaho|magtrabaho|kasipag|masipag|nagsisipag)$/, /^(work|works|working|worked|hardworking|labou?r|job)$/],
  payment: [/^(binabayaran|magbayad|nagbabayad|bayad|bayaran)$/, /^(pay|pays|paying|repay|repaying|owes?)$/],
  borrow: [/^(u-utang|umutang|mangutang|uutang|utang|pautang)$/, /^(borrow|borrows|borrowing|credit|loan)$/],
  cycle: [/^(pauulit-ulit|paulit-ulit|ulit|pauulit)$/, /^(again|cycle|repeat|repeats|endless)$/, /^(katapusan|walang)$/],
  scarcity: [/^(scarcity)$/, /^(kapos|kulang|gipit)$/, /^(nakatuon|isip|makakaraos)$/, /^(short|focus|focused|survive|attention)$/],
  'future-contrast': [/^(kinabukasan)$/, /^(future)$/, /^(paghahanda|ipon|pag-iipon)$/, /^(saving|savings|save|prepare|preparing)$/],
  nonjudgment: [/^(irresponsable|responsable)$/, /^(irresponsible|responsible|careless|budget|planning)$/],
  'income-shortfall': [/^(sapat|kulang|kinikita)$/, /^(enough|short|income|earns?)$/],
  question: [/^(ikaw|kayo)$/, /^(you)$/],
  comment: [/^(comments?|mag-comment)$/, /^(ibahagi|share)$/],
};
/** grammatical filler: never an anchor (Tagalog + English) */
export const FILLER = new Set('ang ng na sa mga ay at si ni ko mo ka siya tayo kami ito iyan pa lang nalang lamang naman pero kung parang mas para din rin ba bang nang kapag tuwing ngayon kahit gaano minsan talaga agad puro may the a an and of to in on it is was are he she his her him but so as at by for with this that then when if or not just also very'.split(' '));
const norm = t => t.toLowerCase().replace(/[^a-zñ-]/g, '').replace(/^-+|-+$/g, '');

/** pick the meaning word of a beat: returns {index, text, how} or null */
export function meaningWord(kind, words, [w0, w1], names = []) {
  const pats = LEXICON[kind] ?? [], range = [];
  for (let i = w0; i <= w1; i++) if (words[i]) {const t = words[i].text; if (/^-/.test(t) && range.length && Math.abs(words[i - 1].end - words[i].start) < .02) {range.at(-1).t = norm(words[i - 1].text + t); continue;} range.push({i, t: norm(t)});}   // a reduplicated word split by the aligner ('u' + '-utang') is ONE word starting at its first part
  for (const p of pats) {
    const hit = p === 'NAME' ? range.find(w => names.some(n => norm(n) === w.t)) : range.find(w => !FILLER.has(w.t) && p.test(w.t));
    if (hit) return {index: hit.i, text: words[hit.i].text, how: p === 'NAME' ? 'character name' : 'lexicon ' + kind};
  }
  const c = range.find(w => w.t.length > 2 && !FILLER.has(w.t));
  return c ? {index: c.i, text: words[c.i].text, how: 'FALLBACK first content word (no lexicon match)', fallback: true} : null;
}

/** measured frame of a beat's declared anchor in a compiled run (null if the template has no such moment) */
export function anchorFrame(comp, i, b = bake(comp.runs[i].scene), A = [comp.boards[i].anchor].flat()[0]) {
  const run = comp.runs[i], start = comp.shots[i].startFrame; if (!A) return null;
  if (A.type === 'event') return b.events.find(e => e.kind === A.ev && e.prop === A.prop)?.f ?? null;
  if (A.type === 'pen') {const s = (run.visuals.find(v => v.strokes)?.strokes ?? []).filter(p => !p.up); return s.length ? (A.which === 'last' ? s.at(-1).f : s[0].f) : null;}
  if (A.type === 've') {const v = run.visualEvents.filter(x => x.prop === A.prop && x.key === A.key)[A.idx]; return v ? v.f + (A.at === 'mid' ? Math.round(v.ramp / 2) : 0) : null;}
  if (A.type === 'fx') {const x = (comp.fx4b[comp.shots[i].id] ?? []).find(x => x.type === A.fx); return x ? start + x.at + Math.round((A.enter ?? 0) / 2) : null; /* reveal = half way through the 2D fade-in */}
  if (A.type === 'action') {const a = run.scene.actors.find(x => x.id === A.actor)?.actions.find(x => x.type === A.act); return a ? contactFrame(a) : null;}
  if (A.type === 'cut') return start;
  if (A.type === 'walk') {const a = run.scene.actors.find(x => x.id === (A.actor ?? 'lito')), k = a?.path.findIndex((q, j) => j > 0 && Math.hypot(q.x - a.path[j - 1].x, q.z - a.path[j - 1].z) > .01); return k > 0 ? a.path[k - 1].f : null;}   // Phase 6: the first step of a walk
  return null;   // 'effect': the effect phase is set directly to the target (see syncCompile)
}

/** frames of the physical action that owns the anchor (kept at natural speed by the warp) */
export function actionWindow(comp, i, a0, A = [comp.boards[i].anchor].flat()[0]) {
  const run = comp.runs[i], acts = run.scene.actors.flatMap(a => a.actions); actionWindow.own = null;
  if (A.type === 'pen') {const mv = acts.filter(x => x.type === 'move'); actionWindow.own = 'writing'; return [Math.min(...mv.map(x => x.start)), Math.max(...mv.map(x => x.end))];}
  if (A.type === 've') {const v = run.visualEvents.filter(x => x.prop === A.prop && x.key === A.key)[A.idx]; actionWindow.own = A.key; return [v.f, v.f + v.ramp];}
  const own = acts.filter(x => x.type !== 'look' && x.start <= a0 && x.end >= a0 && (A.type !== 'event' || x.prop === A.prop || x.coins?.includes(A.prop) || x.type === A.act)).sort((x, y) => (x.end - x.start) - (y.end - y.start))[0];
  if (!own) return [a0, a0]; actionWindow.own = own.type; return [own.start, own.end];
}
const MIN_DUR = {give: 24, receive: 24, count: 30, grab: 10, place: 10, point: 10, react: 8, look: 6, offer: 10, hesitate: 8, move: 7};
const verdict = (base, t, run0, run1) => {   // why a warped run is NOT acceptable (empty = feasible)
  const why = [];
  if (t.diag.length > base.diag.length) why.push('reach / rig diagnostic: ' + t.diag.find(d => !base.diag.includes(d)));
  if (t.snaps.length > base.snaps.length) why.push('prop would snap: ' + t.snaps[0]);
  if (t.penetrations.length > base.penetrations.length) why.push('prop would penetrate a surface');
  if (t.crossed.frames > base.crossed.frames) why.push('idle arms would cross');
  if ((t.maxContact ?? 0) > Math.max(base.maxContact ?? 0, .03) + .005) why.push(`contact distance ${(t.maxContact * 1000).toFixed(0)} mm (was ${((base.maxContact ?? 0) * 1000).toFixed(0)})`);
  if (t.held.maxGap > base.held.maxGap + .01) why.push('held prop would leave the hand');
  if (t.gliding > base.gliding + 3) why.push('feet would glide');
  const nm = r => r.scene.actors.flatMap(a => a.actions).filter(x => x.type !== 'move'), a0 = nm(run0), a1 = nm(run1), st = r => (r.visuals.find(v => v.strokes)?.strokes ?? []).length;
  if (st(run1) < st(run0)) why.push(`writing would lose pen strokes (${st(run1)} of ${st(run0)})`);
  a1.forEach((x, k) => {const d0 = a0[k].end - a0[k].start, d1 = x.end - x.start, m = Math.min(d0, MIN_DUR[x.type] ?? 6); if (d1 < m - 1) why.push(`${x.type} squeezed to ${d1} frames (minimum ${m})`);});
  return why;
};

/** semantic compile: returns the warped comp + a per-beat sync report */
export function syncCompile(events, story, opts, words) {
  const fps = story.fps || 30, base = compile(events, story, opts), warp = {}, place = {}, report = [], chosen = {};
  for (let i = 0; i < base.boards.length; i++) {
    const bd = base.boards[i], sh = base.shots[i], n = sh.endFrame - sh.startFrame, ev = bd.events;
    const row = {beat: i, shot: sh.id, kind: bd.kind, events: ev, phrase: bd.phrase, wordRange: bd.words, candidates: [bd.anchor].flat().filter(Boolean).length};
    if (bd.reprise || !bd.anchor) {report.push({...row, status: 'merged', why: bd.reprise ? 'continuation / reprise beat: meaning carried by the previous beat (filler merged), no discrete anchor' : 'template has no discrete moment (closing beat)'}); continue;}
    const mw = !LEXICON[bd.kind] && bd.trigger != null && bd.trigger >= bd.words[0] && bd.trigger <= bd.words[1] ? {index: bd.trigger, text: words[bd.trigger].text, how: 'semantic planner rule (semantic6)'} : meaningWord(bd.kind, words, bd.words, story.names ?? []);   // Phase 6: general kinds use the planner's meaning word
    if (!mw) {report.push({...row, status: 'unsupported', why: 'no content word in the beat'}); continue;}
    const target = Math.round(words[mw.index].start * fps), tWord = words[mw.index].start;
    Object.assign(row, {word: mw.text, wordIndex: mw.index, wordHow: mw.how, fallback: !!mw.fallback, wordStart: tWord, target, targetMs: Math.round(tWord * 1000)});
    const solve = A => {   // one candidate anchor -> {res, k?, pl?}
      const ok = e => Math.abs(e) <= 2, ms = a => Math.round((a / fps - tWord) * 1000), what = {anchorType: A.type, anchorWhat: A.what, soft: !!A.soft};
      if (A.type === 'effect') return {res: {...what, status: 'synced', actual: target, effectAt: target, errFrames: 0, errMs: ms(target), note: 'effect phase set to the word (exact by construction)'}};
      if (A.overlay) {const c = compile(events, story, {...opts, place: {[i]: target}}), act = anchorFrame(c, i, undefined, A);
        return {pl: target, res: {...what, status: ok(act - target) ? 'synced' : 'exception', before: anchorFrame(base, i, undefined, A), actual: act, errFrames: act - target, errMs: ms(act), note: 'overlay reveal placed on the word (no body timing changed)'}};}
      const a0 = anchorFrame(base, i, undefined, A); if (a0 === null) return {res: {...what, status: 'unsupported', why: 'declared anchor not found in the baked performance'}};
      if (A.type === 'cut') return {res: {...what, status: ok(a0 - target) ? 'synced' : 'exception', before: a0, actual: a0, errFrames: a0 - target, errMs: ms(a0), note: 'reveal = the cut (the beat starts on its phrase)', why: ok(a0 - target) ? undefined : 'the meaning word is not at the start of the beat'}};
      const uA = (a0 - sh.startFrame) / n, uWant = Math.min(.99, Math.max(.01, (target - sh.startFrame) / n));
      const [w0, w1] = actionWindow(base, i, a0, A), own = actionWindow.own, d0 = (a0 - w0) / n, d1 = (w1 - a0) / n;
      const busyIn = (u0, u1) => base.runs[i].scene.actors.flatMap(a => a.actions).some(x => x.type !== 'look' && (x.end - sh.startFrame) / n > u0 + .002 && (x.start - sh.startFrame) / n < u1 - .002 && !(x.start <= a0 && x.end >= a0 && (x.end - x.start) / n <= d0 + d1 + .002));
      const knots = uT => {const k = [[0, 0]], b0 = uT - d0, b1 = uT + d1; if (uA - d0 > .005 && b0 > .005) k.push([uA - d0, b0]); k.push([uA, uT]); if (uA + d1 < .995 && b1 < .995) k.push([uA + d1, b1]); k.push([1, 1]); return k;};
      const trial = uT => {
        const k = knots(uT), lw = [];
        for (let j = 1; j < k.length; j++) {const [a, b] = k[j - 1], [c, d] = k[j], sl = (d - b) / (c - a), inner = a >= uA - d0 - 1e-9 && c <= uA + d1 + 1e-9, walk = walkIn(a, c), idle = !inner && !walk && !busyIn(a, c), l = walk ? [.67, 1.5] : inner ? [.7, 1.4] : idle ? [.05, 20] : [.33, 3];   // an idle hold (no action, no walking) may stretch / shrink freely
          const nm = inner ? (c <= uA + 1e-9 ? 'anticipation of the ' + (own ?? 'action') : 'recovery of the ' + (own ?? 'action')) : (c <= uA + 1e-9 ? 'the time before the action' : 'the time after the action');
          if (sl < l[0]) lw.push(`${nm} would be compressed ${(1 / sl).toFixed(2)}x (limit ${(1 / l[0]).toFixed(1)}x${walk ? ', walking' : ''})`); if (sl > l[1]) lw.push(`${nm} would be stretched ${sl.toFixed(2)}x (limit ${l[1]}x${walk ? ', walking' : ''})`);}
        if (lw.length) return {why: lw};
        const c = compile(events, story, {...opts, warp: {[i]: {k}}}), t = verifyPerformance(c.runs[i], fps), why = verdict(v0, t, base.runs[i], c.runs[i]);
        return {why, actual: anchorFrame(c, i, undefined, A), k};
      };
      let best = {uT: uA, actual: a0}, why = [];
      if (Math.abs(target - a0) > 1) {
        let u = uWant, full = trial(u);
        for (let k = 0; k < 5 && !full.why.length && Math.abs(full.actual - target) > 1; k++) {const nu = Math.min(.99, Math.max(.01, u - (full.actual - target) / n)), t = trial(nu); if (t.why.length) break; u = nu; full = t;}   // contact frames move non-linearly (minimum hand-over length, stroke spacing): refine
        if (!full.why.length) best = {uT: u, actual: full.actual, k: full.k};
        else {why = full.why; let lo = uA, hi = uWant;
          for (let k = 0; k < 8; k++) {const mid = (lo + hi) / 2, t = trial(mid); if (!t.why.length) {lo = mid; best = {uT: mid, actual: t.actual, k: t.k};} else {hi = mid; why = t.why; /* the constraint that binds at the feasibility edge */}}}
      }
      const err = best.actual - target, edge = target - sh.startFrame < (a0 - w0) && a0 > w0 ? 'the meaning word comes ' + (target - sh.startFrame) + ' frames after the cut but the ' + (own ?? 'action') + ' needs ' + (a0 - w0) + ' frames of anticipation; ' : '';
      return {k: best.k, res: {...what, status: ok(err) ? 'synced' : 'exception', before: a0, actual: best.actual, errFrames: err, errMs: ms(best.actual), beforeErrFrames: a0 - target, warp: best.k ? {k: best.k} : null, window: [w0, w1], action: own,
        why: ok(err) ? undefined : edge + (why.join('; ') || 'the anchor does not move further inside the feasible warp')}};
    };
    const v0 = verifyPerformance(base.runs[i], fps);
    const walkIn = (u0, u1) => base.runs[i].scene.actors.some(a => a.path.some((q, k) => k > 0 && Math.hypot(q.x - a.path[k - 1].x, q.z - a.path[k - 1].z) > .01 && (q.f - sh.startFrame) / n > u0 && (a.path[k - 1].f - sh.startFrame) / n < u1));
    const cands = [bd.anchor].flat().map((A, ci) => ({ci, A, ...solve(A)})), rank = c => c.res.actual == null ? 1e9 : Math.abs(c.res.errFrames);
    const win = [...cands].sort((x, y) => rank(x) - rank(y) || x.ci - y.ci)[0];
    if (win.k) warp[i] = {k: win.k}; if (win.pl !== undefined) place[i] = win.pl; chosen[i] = win.A;
    report.push({...row, ...win.res, candidate: win.ci, alternatives: cands.length > 1 ? cands.filter(c => c !== win).map(c => ({anchor: c.A.what, errFrames: c.res.errFrames ?? null, status: c.res.status, why: c.res.why})) : undefined});
  }
  const comp = compile(events, story, {...opts, warp, place});
  // anticipation / recovery of each synced anchor (frames from the owning action start to the anchor, and from the anchor to its end)
  for (const r of report) if (r.actual != null && r.anchorType !== 'effect' && r.anchorType !== 'cut' && !chosen[r.beat]?.overlay) {const run = comp.runs[r.beat], acts = run.scene.actors.flatMap(a => a.actions).filter(x => x.start <= r.actual && x.end >= r.actual && x.type !== 'look');
    const own = acts.sort((x, y) => (x.end - x.start) - (y.end - y.start))[0]; if (own) {r.anticipation = r.actual - own.start; r.recovery = own.end - r.actual; r.action = own.type;}
    const chk = anchorFrame(comp, r.beat, undefined, chosen[r.beat]); if (chk !== r.actual) throw Error('sync: final compile disagrees with the trial for beat ' + r.beat);}
  for (const [i, A] of Object.entries(chosen)) comp.boards[i].syncAnchor = A;   // the renderer / look plan / QC read the chosen anchor
  return {comp, report, warp, place};
}
