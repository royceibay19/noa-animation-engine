// V5.8 Phase 4D automated checks (numerical; NOT human approval). Regression (the 4B suite on the parent beats) + camera-specific checks.
import crypto from 'node:crypto';

const hashOf = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
export const fingerprint = r => hashOf({cam: r.cam4f, rep: r.reports.map(x => ({id: x.id, c: x.composition, m: x.movement, f: x.fallbackReasons, t: x.trajectory, v: x.visibility}))});

export async function runQC4f(r, buildAgain) {
  const {runQC} = await import('./qc_reg.mjs');
  const {verifyTrajectory} = await import('../rig/planner4f.ts');
  const {project} = await import('../../m6/rig/camera.ts');
  const {bake, poseAt} = await import('../../v55/rig/performer55.ts');
  const {trajStats} = await import('../rig/trajectory.ts');
  const {verifyPerformance} = await import('./perf4f.mjs'), {lipAt} = await import('../../m3/rig/face.ts'), {INSET, INSET_R} = await import('../../v56/narrator/narrator56.ts'), {ASPECT} = await import('../../m6/rig/camera.ts'), {collect} = await import('../rig/planner4f.ts'), {insetHits} = await import('./narr4f.mjs');
  const {comp, subs, ctx, story, dir, reports, cam4f, fps} = r, N = story.durationInFrames, out = [], add = (name, pass, detail, extra) => out.push({name, pass, detail, ...(extra ?? {})});

  // ---- A. regression: the whole 4B suite on the parent beats (coverage, timing, audio, words, ownership, expression, motion, continuity, assets)
  const parentPlans = comp.shots.map((s, i) => {
    const mine = subs.filter(x => x.parentIdx === i), rs = mine.map(x => x.result), ok = rs.every(x => !x.degraded && x.v.ok);
    const first = mine[0].part.move.kind, finalK = rs[0].move.kind, notes = (first !== 'hold' && finalK === 'hold') ? ['requested move (' + first + ') rejected by environment QC at every amplitude; static hold kept'] : [];
    return {id: s.id, run: comp.runs[i], status: ok ? 'ok' : 'degraded', move: finalK === 'hold' ? 'static' : finalK, notes, chosen: {ok, minFace: Math.min(...rs.map(x => x.v.metrics.minFace)), exempt: [...new Set(rs.flatMap(x => x.v.metrics.exempt ?? []))]}};
  });
  const reg = await runQC({comp, plans: parentPlans, story, events: ctx.events, dir, runs: comp.runs});
  for (const c of reg) out.push({...c, name: '[4B regression] ' + c.name});

  // ---- B. timing of the sub-shots: tile 0..N exactly, parent boundaries preserved, narration untouched
  const bad = []; subs.forEach((s, i) => {
    if (i && s.start !== subs[i - 1].end) bad.push(s.id + ' gap/overlap');
    const par = comp.shots[s.parentIdx]; if (s.k === 0 && s.start !== par.startFrame) bad.push(s.id + ' parent start'); if (subs[i + 1]?.parentIdx !== s.parentIdx && s.end !== par.endFrame) bad.push(s.id + ' parent end');
    if (cam4f[s.id].c.length !== s.end - s.start) bad.push(s.id + ' trajectory length ' + cam4f[s.id].c.length + ' != ' + (s.end - s.start));
    if (s.end - s.start < 24) bad.push(s.id + ' shorter than 0.8 s');
  });
  add('[4E] sub-shots tile 0..' + N + ' exactly; one camera sample per frame; no flash cuts', !bad.length && subs[0].start === 0 && subs.at(-1).end === N, bad.length ? bad.join('; ') : `${subs.length} shots, ${subs.reduce((a, s) => a + cam4f[s.id].c.length, 0)} frame-indexed camera samples`);
  const evSeen = new Set(reports.flatMap(x => x.narration.events)), wr = reports.map(x => x.narration.wordRange);
  add('[4E] all events and timed words remain covered by the director output', ctx.events.every(e => evSeen.has(e.id)) && Math.min(...wr.map(x => x[0])) === 0 && Math.max(...wr.map(x => x[1])) === r.speech.length - 1, `${evSeen.size}/${ctx.events.length} events; word ranges ${Math.min(...wr.map(x => x[0]))}..${Math.max(...wr.map(x => x[1]))}`);

  // ---- C. trajectories: continuity, easing, speed limits
  const traj = [], smooth = [];
  for (const rp of reports) {
    const cams = cam4f[rp.id].c.map(a => ({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]})), st = trajStats(cams, fps), L = Math.hypot(cams[0].look[0] - cams[0].pos[0], cams[0].look[1] - cams[0].pos[1], cams[0].look[2] - cams[0].pos[2]);
    if (st.maxJump > .06) traj.push(`${rp.id} jump ${st.maxJump}`);
    if (st.maxSpeed / L > (rp.movement.final === 'track' ? .25 : .16)) traj.push(`${rp.id} speed ${(st.maxSpeed / L).toFixed(3)} L/s`);   // a track is paced by the character's own walking speed
    if (st.maxAccel / L > .5) traj.push(`${rp.id} accel ${(st.maxAccel / L).toFixed(3)} L/s2`);
    if (st.maxFovRate > 4) traj.push(`${rp.id} fov rate ${st.maxFovRate}`);
    if (rp.movement.moving) {const v1 = Math.hypot(...[0, 1, 2].map(i => cams[1].pos[i] - cams[0].pos[i])) * fps, vend = Math.hypot(...[0, 1, 2].map(i => cams.at(-1).pos[i] - cams.at(-2).pos[i])) * fps; smooth.push(`${rp.id}:${(v1).toFixed(3)}/${vend.toFixed(3)}`); if (v1 > .35 * st.maxSpeed + 1e-3 || vend > .35 * st.maxSpeed + 1e-3) traj.push(`${rp.id} does not ease in/out`);}
  }
  add('[4E] trajectories continuous, eased in/out, within speed / acceleration / focal-rate limits', !traj.length, traj.length ? traj.join('; ') : `max speed ${Math.max(...reports.map(x => x.trajectory.maxSpeed))} u/s, max jump ${Math.max(...reports.map(x => x.trajectory.maxJump))} u/frame over ${reports.length} shots`);

  // ---- D. independent obstruction + clipping cross-check on the ODD frames (the planner sampled the even ones), same geometry
  const cross = [];
  for (const s of subs) {
    const cams = cam4f[s.id].c.map(a => ({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]})), run = Object.assign(structuredClone(s.run), {cropIdle: ['MCU', 'CU', 'INSERT'].includes(s.result.size)});
    const v = verifyTrajectory(run.occ ?? run.set, cams, run, 1, 0); if (!v.ok) cross.push(`${s.id}: ${v.fail}`);   // fresh clone, fresh point collection, every frame
  }
  add('[4E] independent per-frame re-verification from the stored trajectories: faces, hands, props, labels, orbit items, projection margins, swept camera path', !cross.length, cross.length ? cross.join('; ') : `all ${subs.length} stored trajectories pass on every frame`);
  // projection: every key face centre inside the 9:16 safe area on EVERY frame
  const outSafe = []; for (const s of subs) {
    const run = s.run, b = bake(run.scene), cams = cam4f[s.id].c;
    for (let f = run.from; f < run.to; f++) for (const a of run.scene.actors) {
      if (/^narr|^noa/.test(a.id) || (run.focus && a.id !== run.focus) || run.insert) continue;
      const p = poseAt(b, a.id, f), ba = b.actors[a.id], c = cams[f - run.from], pr = project({pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, [p.root[0], p.root[1] + 1.55 * ba.scale * ba.height, p.root[2]]);
      if (pr.x < .1 || pr.x > .9 || pr.y < .06 || pr.y > .9) {outSafe.push(`${s.id}@${f - run.from} ${a.id} (${pr.x.toFixed(2)},${pr.y.toFixed(2)})`); break;}
    }
  }
  add('[4E] every face centre stays inside the 9:16 safe area on every frame', !outSafe.length, outSafe.length ? outSafe.slice(0, 5).join('; ') : 'x 0.10-0.90, y 0.06-0.90 on all frames');

  // ---- E. continuity of direction: camera stays on the +z side of the action line; left/right order of the two people never flips
  const dirBad = [];
  for (const par of new Set(subs.map(s => s.parentIdx))) {
    const mine = subs.filter(s => s.parentIdx === par); let sign = null;
    for (const s of mine) {
      const run = s.run, b = bake(run.scene), ac = run.scene.actors.filter(a => !/^narr|^noa/.test(a.id)), cams = cam4f[s.id].c;
      for (let f = run.from; f < run.to; f += 3) {
        const c = cams[f - run.from], zmax = Math.max(...ac.map(a => poseAt(b, a.id, f).root[2])); if (c[2] < zmax + .3) {dirBad.push(`${s.id}@${f - run.from} camera not in front of the action`); break;}
        if (ac.length >= 2) {const cam = {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, xs = ac.map(a => project(cam, poseAt(b, a.id, f).root).x), sg = Math.sign(xs[0] - xs[1]); if (sign === null) sign = sg; else if (sg !== sign) {dirBad.push(`${s.id}@${f - run.from} left/right order flipped`); break;}}
      }
    }
  }
  add('[4E] screen direction: camera stays in front of the action (no 180 degree crossing) and the two people never swap sides', !dirBad.length, dirBad.length ? dirBad.join('; ') : 'consistent in every beat, including cut-ins');

  // ---- F. determinism
  if (buildAgain) {const again = await buildAgain(); add('[4E] deterministic: a second full build gives byte-identical trajectories and reports', fingerprint(again) === fingerprint(r), fingerprint(r).slice(0, 16));}

  // ---- H. performance + contact (planned pose from the baked performer, frame by frame; numerical, not a visual judgement)
  const perf = comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, fps)}));
  const sum = k => perf.flatMap(p => p[k]);
  const wantPen = comp.runs.some(rn => rn.visuals.some(v => v.strokes)), wantCount = comp.runs.some(rn => rn.scene.actors.some(a => a.actions.some(x => x.type === 'count'))), pen = perf.flatMap(p => p.contacts.filter(c => c.kind === 'pen')), bills = perf.flatMap(p => p.contacts.filter(c => c.kind !== 'pen'));
  add('[4E] pen-to-paper: every stroke contact within 35 mm of its target (hand reaches the planned page point)', (pen.length > 0 || !wantPen) && pen.every(c => c.dist <= .035), pen.length ? pen.length + ' stroke contacts, worst ' + Math.max(...pen.map(c => c.dist)).toFixed(4) + ' m' : wantPen ? 'NO writing contacts found' : 'n/a: no writing beat in this story');
  add('[4E] individual bill counting: every pick / drop within 80 mm of the bill / stack (includes the performer\'s 20 mm hover)', (bills.length > 0 || !wantCount) && bills.every(c => c.dist <= .08), bills.length ? bills.length + ' contacts, worst ' + Math.max(...bills.map(c => c.dist)).toFixed(4) + ' m' : wantCount ? 'NO counting contacts found' : 'n/a: no counting / pick-up beat in this story');
  const pers = perf.flatMap(p => p.persistence); add('[4E] counted bills end exactly on the stack (persistent ownership, no teleport)', (pers.length > 0 || !wantCount) && pers.every(c => c.dist <= .015), pers.length ? pers.map(c => c.prop + ' ' + c.dist).join(', ') : wantCount ? 'no counted bills' : 'n/a: no counting beat in this story');
  add('[4E] held props stay with the hand, never snap (> 0.10 m in one frame) and never rest inside a surface', perf.every(p => p.held.maxGap <= .12 && !p.snaps.length && !p.penetrations.length), perf.map(p => p.snaps.concat(p.penetrations)).flat().slice(0, 4).join(' | ') || 'max hand-prop gap ' + Math.max(...perf.map(p => p.held.maxGap)).toFixed(3) + ' m, no snaps, no penetration');
  const cr = perf.reduce((a, p) => ({f: a.f + p.crossed.frames, of: a.of + p.crossed.of}), {f: 0, of: 0}); add('[4E] no crossed arms outside hand actions', cr.f / Math.max(1, cr.of) <= .03, cr.f + ' of ' + cr.of + ' idle frames crossed');
  const walkFrames = comp.runs.reduce((a, run) => a + run.scene.actors.reduce((m, ac) => m + (ac.path.length > 1 ? run.to - run.from : 0), 0), 0), glide = perf.reduce((a, p) => a + p.gliding, 0);
  add('[4E] feet: planted feet do not slide (max stance drift <= 20 mm) and gliding frames <= 15% of walking frames', perf.every(p => p.footSlide.max <= .02) && glide <= .15 * Math.max(1, walkFrames), 'stance drift ' + Math.max(...perf.map(p => p.footSlide.max)).toFixed(4) + ' m over ' + perf.reduce((a, p) => a + p.footSlide.stances, 0) + ' stances; gliding ' + glide + ' of ' + walkFrames + ' walking frames');
  add('[4E] Lito never lip-syncs the narration (only an actor that carries words speaks)', perf.every(p => p.speakingLito === 0), 'story actors with words: ' + perf.reduce((a, p) => a + p.speakingLito, 0));
  const flagged = comp.boards.filter(b => b.flags?.length), borrow = comp.boards.filter(b => b.kind === 'borrow');
  add('[4E] store credit writing: every held-ledger beat has real pen-to-page contacts (4D tap approximation replaced) or is explicitly flagged', (borrow.length > 0 || !ctx.events.some(e => e.kind === 'borrow')) && borrow.every(b => b.flags?.length || comp.runs.find(r => r.key === b.shot)?.visuals?.find(v => v.id === 'book')?.strokes?.length), borrow.map(b => b.shot + ': ' + (b.flags?.length ? 'FLAGGED ' + b.flags.join('; ') : (comp.runs.find(r => r.key === b.shot)?.visuals?.find(v => v.id === 'book')?.strokes?.length ?? 0) + ' pen contacts on the held page')).join(' | '));
  // ---- I. narrator (inset mode)
  const N56 = r.narrator56, segs = N56.inset.segments, covered = segs.reduce((a, s) => a + (s.to - s.from), 0), left = N56.shots.filter(s => s.mode === 'none');
  const roleOf = Object.fromEntries(reports.map(x => [x.id, x.role])), TIGHT = new Set(['insert', 'reaction', 'tension-close', 'abstract-wide', 'abstract-tracking', 'direct-address']);
  add('[4E] narrator present in every shot that has a free corner; only tight cut-ins / metaphor shots may omit her, each with a recorded reason (>= 80% of frames)', covered / N >= .8 && left.every(s => TIGHT.has(roleOf[s.shot]) && s.why), (100 * covered / N).toFixed(1) + '% of frames (' + N56.shots.filter(s => s.mode === 'inset').length + ' of ' + N56.shots.length + ' shots); left out: ' + (left.map(s => s.shot + ' [' + roleOf[s.shot] + '] covers ' + s.conflictWith.join(',')).join('; ') || 'none'));
  const over = []; for (const s of subs) {const sg = segs.find(x => x.shot === s.id); if (!sg) continue; const c = INSET[sg.corner], rx = INSET_R / ASPECT * 1.08, ry = INSET_R * 1.08, run = s.run, b = bake(run.scene), frames = []; for (let f = run.from; f < run.to; f++) frames.push(f);
    const h = insetHits((await import('./narr4f.mjs')).withBody(collect(run, b, frames).filter(x => x.key)), f => cam4f[s.id].c[f - run.from], {x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry}); if (h.length) over.push(s.id + '@' + (h[0].f - run.from) + ' ' + h[0].name);}
  add('[4E] the narrator inset never covers a face, the key actor torso, a working hand, key prop, label or metaphor object (projected bounding boxes, EVERY frame of every shot)', !over.length, over.length ? over.slice(0, 5).join('; ') : 'no overlaps on any frame');
  const nb = bake({fps, frames: N, actors: [N56.inset.actor], props: []}), words = r.speech; let agree = 0, wordFrames = 0, smile = 0, quietNeg = 0;
  const negFrames = new Set(); for (const s of subs) if (['empty-wallet', 'payment', 'borrow', 'cycle', 'scarcity', 'future-contrast', 'income-shortfall', 'work', 'income-shortfall'].includes(s.board.kind)) for (let f = s.start; f < s.end; f++) negFrames.add(f);
  for (let f = 0; f < N; f++) {const t = f / fps, act = (tt) => words.some(w => tt >= w.start && tt < w.end), p = poseAt(nb, 'narr-inset', f), want = act(t) || act(t - 2 / fps) || act(t + 2 / fps), exact = act(t); if (exact) wordFrames++; if (p.mouth.speaking === exact || (p.mouth.speaking && want)) agree++; if (negFrames.has(f) && !p.mouth.speaking) {quietNeg++; if (p.face.mouth > 165) smile++;}}
  add('[4E] narrator mouth follows the approved word timing (' + words.length + ' timed entries): speaking flag agrees with the word windows', agree / N >= .93, (100 * agree / N).toFixed(1) + '% of ' + N + ' frames agree (' + wordFrames + ' frames inside a word)');
  add('[4E] narrator never smiles on debt / scarcity / work beats', smile / Math.max(1, quietNeg) <= .1, smile + ' of ' + quietNeg + ' non-speaking frames on those beats have a smile-curved mouth');
  // ---- J. insert framing: eyes out of frame in every insert frame; objects inside the safe frame
  const insBad = []; for (const s of subs.filter(x => x.run.frame === 'prop')) {const run = s.run, b = bake(run.scene);
    for (let f = run.from; f < run.to; f++) for (const a of run.scene.actors) {if (/^narr|^noa/.test(a.id)) continue; const p = poseAt(b, a.id, f), ba = b.actors[a.id], c = cam4f[s.id].c[f - run.from], pr = project({pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, [p.root[0], p.root[1] + 1.55 * ba.scale * ba.height, p.root[2]]); if (pr.x > 0 && pr.x < 1 && pr.y > 0 && pr.y < 1) {insBad.push(s.id + '@' + (f - run.from) + ' ' + a.id + ' eyes in frame'); break;}}}
  add('[4E] inserts: nobody\'s eyes are cut by the frame edge (face centre fully outside every insert frame)', !insBad.length, insBad.length ? insBad.slice(0, 4).join('; ') : subs.filter(x => x.run.frame === 'prop').length + ' inserts, the object is the subject');
  // ---- G. counts (informational)
  const moving = reports.filter(x => x.movement.moving), holds = reports.length - moving.length, rej = reports.reduce((a, x) => a + x.fallbackReasons.length, 0), widened = reports.filter(x => x.composition.widened).length, degraded = reports.filter(x => x.status !== 'ok').length;
  add('[4E] no degraded shots (every shot has a verified safe camera)', !degraded, `${reports.length} shots: ${moving.length} moving, ${holds} static holds; ${rej} rejected candidate trajectories recorded; ${widened} widened compositions; ${degraded} degraded`, {counts: {shots: reports.length, moving: moving.length, static: holds, rejected: rej, widened, degraded}});
  // ---- J. Phase 4E living environments
  const {envQC} = await import('./envqc4f.mjs'); for (const c of envQC(r)) out.push(c);
  return out;
}
