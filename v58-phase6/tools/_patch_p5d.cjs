// Phase 5 patch D: candidate anchors. A template may declare several meaningful moments (e.g. work: grip the block = work starts,
// set it down = work done; question: cut to Lito facing the viewer, pointing apex). Each candidate is solved independently (same
// feasibility rules); the one landing closest to the meaning word wins (ties: the first). All candidates are reported.
const fs = require('fs'), p = require('path'); let f = p.join(__dirname, 'sync5.mjs'), s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {if (s.split(a).length !== 2) throw Error('patch target not unique: ' + a.slice(0, 80)); s = s.replace(a, b);};
const cut = (a, b) => {const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('cut ' + a.slice(0, 40)); return [i, j];};
rep("export function anchorFrame(comp, i, b = bake(comp.runs[i].scene)) {\n  const run = comp.runs[i], A = comp.boards[i].anchor,", "export function anchorFrame(comp, i, b = bake(comp.runs[i].scene), A = [comp.boards[i].anchor].flat()[0]) {\n  const run = comp.runs[i],");
rep("export function actionWindow(comp, i, a0) {\n  const run = comp.runs[i], A = comp.boards[i].anchor,", "export function actionWindow(comp, i, a0, A = [comp.boards[i].anchor].flat()[0]) {\n  const run = comp.runs[i],");
// replace the per-beat body from the effect line to the report push with a candidate solver
const [i0] = cut("    if (bd.anchor.type === 'effect')", "x");
const [, j1] = cut("      warp: warp[i] ?? null, window: [w0, w1], why:", "\n  }\n  const comp");
const body = `    const solve = A => {   // one candidate anchor -> {res, k?, pl?}
      const ok = e => Math.abs(e) <= 2, ms = a => Math.round((a / fps - tWord) * 1000), what = {anchorType: A.type, anchorWhat: A.what, soft: !!A.soft};
      if (A.type === 'effect') return {res: {...what, status: 'synced', actual: target, effectAt: target, errFrames: 0, errMs: ms(target), note: 'effect phase set to the word (exact by construction)'}};
      if (A.overlay) {const c = compile(events, story, {...opts, place: {[i]: target}}), act = anchorFrame(c, i, undefined, A);
        return {pl: target, res: {...what, status: ok(act - target) ? 'synced' : 'exception', before: anchorFrame(base, i, undefined, A), actual: act, errFrames: act - target, errMs: ms(act), note: 'overlay reveal placed on the word (no body timing changed)'}};}
      const a0 = anchorFrame(base, i, undefined, A); if (a0 === null) return {res: {...what, status: 'unsupported', why: 'declared anchor not found in the baked performance'}};
      if (A.type === 'cut') return {res: {...what, status: ok(a0 - target) ? 'synced' : 'exception', before: a0, actual: a0, errFrames: a0 - target, errMs: ms(a0), note: 'reveal = the cut (the beat starts on its phrase)', why: ok(a0 - target) ? undefined : 'the meaning word is not at the start of the beat'}};
      const uA = (a0 - sh.startFrame) / n, uWant = Math.min(.97, Math.max(.03, (target - sh.startFrame) / n));
      const [w0, w1] = actionWindow(base, i, a0, A), own = actionWindow.own, d0 = (a0 - w0) / n, d1 = (w1 - a0) / n;
      const busyIn = (u0, u1) => base.runs[i].scene.actors.flatMap(a => a.actions).some(x => x.type !== 'look' && (x.end - sh.startFrame) / n > u0 + .002 && (x.start - sh.startFrame) / n < u1 - .002 && !(x.start <= a0 && x.end >= a0 && (x.end - x.start) / n <= d0 + d1 + .002));
      const knots = uT => {const k = [[0, 0]], b0 = uT - d0, b1 = uT + d1; if (uA - d0 > .005 && b0 > .005) k.push([uA - d0, b0]); k.push([uA, uT]); if (uA + d1 < .995 && b1 < .995) k.push([uA + d1, b1]); k.push([1, 1]); return k;};
      const trial = uT => {
        const k = knots(uT), lw = [];
        for (let j = 1; j < k.length; j++) {const [a, b] = k[j - 1], [c, d] = k[j], sl = (d - b) / (c - a), inner = a >= uA - d0 - 1e-9 && c <= uA + d1 + 1e-9, walk = walkIn(a, c), idle = !inner && !walk && !busyIn(a, c), l = walk ? [.67, 1.5] : inner ? [.7, 1.4] : idle ? [.05, 20] : [.33, 3];   // an idle hold (no action, no walking) may stretch / shrink freely
          const nm = inner ? (c <= uA + 1e-9 ? 'anticipation of the ' + (own ?? 'action') : 'recovery of the ' + (own ?? 'action')) : (c <= uA + 1e-9 ? 'the time before the action' : 'the time after the action');
          if (sl < l[0]) lw.push(\`\${nm} would be compressed \${(1 / sl).toFixed(2)}x (limit \${(1 / l[0]).toFixed(1)}x\${walk ? ', walking' : ''})\`); if (sl > l[1]) lw.push(\`\${nm} would be stretched \${sl.toFixed(2)}x (limit \${l[1]}x\${walk ? ', walking' : ''})\`);}
        if (lw.length) return {why: lw};
        const c = compile(events, story, {...opts, warp: {[i]: {k}}}), t = verifyPerformance(c.runs[i], fps), why = verdict(v0, t, base.runs[i], c.runs[i]);
        return {why, actual: anchorFrame(c, i, undefined, A), k};
      };
      let best = {uT: uA, actual: a0}, why = [];
      if (Math.abs(target - a0) > 1) {
        let u = uWant, full = trial(u);
        for (let k = 0; k < 5 && !full.why.length && Math.abs(full.actual - target) > 1; k++) {const nu = Math.min(.97, Math.max(.03, u - (full.actual - target) / n)), t = trial(nu); if (t.why.length) break; u = nu; full = t;}   // contact frames move non-linearly (minimum hand-over length, stroke spacing): refine
        if (!full.why.length) best = {uT: u, actual: full.actual, k: full.k};
        else {why = full.why; let lo = uA, hi = uWant;
          for (let k = 0; k < 8; k++) {const mid = (lo + hi) / 2, t = trial(mid); if (!t.why.length) {lo = mid; best = {uT: mid, actual: t.actual, k: t.k};} else {hi = mid; why = t.why; /* the constraint that binds at the feasibility edge */}}}
      }
      const err = best.actual - target, edge = uWant !== (target - sh.startFrame) / n || target - sh.startFrame < (a0 - w0) ? 'the meaning word comes ' + (target - sh.startFrame) + ' frames after the cut but the ' + (own ?? 'action') + ' needs ' + (a0 - w0) + ' frames of anticipation; ' : '';
      return {k: best.k, res: {...what, status: ok(err) ? 'synced' : 'exception', before: a0, actual: best.actual, errFrames: err, errMs: ms(best.actual), beforeErrFrames: a0 - target, warp: best.k ? {k: best.k} : null, window: [w0, w1], action: own,
        why: ok(err) ? undefined : edge + (why.join('; ') || 'the anchor does not move further inside the feasible warp')}};
    };
    const v0 = verifyPerformance(base.runs[i], fps);
    const walkIn = (u0, u1) => base.runs[i].scene.actors.some(a => a.path.some((q, k) => k > 0 && Math.hypot(q.x - a.path[k - 1].x, q.z - a.path[k - 1].z) > .01 && (q.f - sh.startFrame) / n > u0 && (a.path[k - 1].f - sh.startFrame) / n < u1));
    const cands = [bd.anchor].flat().map((A, ci) => ({ci, A, ...solve(A)})), rank = c => c.res.actual == null ? 1e9 : Math.abs(c.res.errFrames);
    const win = [...cands].sort((x, y) => rank(x) - rank(y) || x.ci - y.ci)[0];
    if (win.k) warp[i] = {k: win.k}; if (win.pl !== undefined) place[i] = win.pl; chosen[i] = win.A;
    report.push({...row, ...win.res, candidate: win.ci, alternatives: cands.length > 1 ? cands.filter(c => c !== win).map(c => ({anchor: c.A.what, errFrames: c.res.errFrames ?? null, status: c.res.status, why: c.res.why})) : undefined});`;
s = s.slice(0, i0) + body + s.slice(j1);
rep("const fps = story.fps || 30, base = compile(events, story, opts), warp = {}, place = {}, report = [];", "const fps = story.fps || 30, base = compile(events, story, opts), warp = {}, place = {}, report = [], chosen = {};");
rep("anchorType: bd.anchor?.type ?? null, anchorWhat: bd.anchor?.what ?? null, soft: !!bd.anchor?.soft};", "candidates: [bd.anchor].flat().filter(Boolean).length};");
rep("    const chk = anchorFrame(comp, r.beat); if (chk !== r.actual)", "    const chk = anchorFrame(comp, r.beat, undefined, chosen[r.beat]); if (chk !== r.actual)");
rep("for (const r of report) if (r.actual != null && r.anchorType !== 'effect') {", "for (const r of report) if (r.actual != null && r.anchorType !== 'effect' && r.anchorType !== 'cut' && !chosen[r.beat]?.overlay) {");
rep("  return {comp, report, warp, place};", "  for (const [i, A] of Object.entries(chosen)) comp.boards[i].syncAnchor = A;   // the renderer / look plan / QC read the chosen anchor\n  return {comp, report, warp, place};");
fs.writeFileSync(f, s);
// templates: candidate anchors
f = p.join(__dirname, 'compile4f.mjs'); s = fs.readFileSync(f, 'utf8');
rep("anchor: {type: 'event', ev: 'attach', prop: 'blk', what: 'hand grips the hollow block (work starts)'},", "anchor: [{type: 'event', ev: 'attach', prop: 'blk', what: 'hand grips the hollow block (work starts)'}, {type: 'event', ev: 'detach', prop: 'blk', what: 'block set down on the bench (work done)'}],");
rep("anchor: {type: 'action', actor: 'lito', act: 'point', what: 'points at the viewer (gesture apex)'},", "anchor: [{type: 'action', actor: 'lito', act: 'point', what: 'points at the viewer (gesture apex)'}, {type: 'cut', what: 'cut to Lito facing the viewer (direct address revealed)'}],");
rep("anchor: {type: 'pen', which: 'last', what: 'last pen stroke of the budget entry (responsible planning completes)'},", "anchor: [{type: 'pen', which: 'last', what: 'last pen stroke of the budget entry (responsible planning completes)'}, {type: 'pen', which: 'first', what: 'first pen stroke of the budget entry (planning starts)'}],");
fs.writeFileSync(f, s); console.log('patched');
