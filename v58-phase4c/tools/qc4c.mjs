// V5.8 Phase 4C automated checks (numerical; NOT human approval). Regression (the 4B suite on the parent beats) + camera-specific checks.
import crypto from 'node:crypto';

const hashOf = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
export const fingerprint = r => hashOf({cam: r.cam4c, rep: r.reports.map(x => ({id: x.id, c: x.composition, m: x.movement, f: x.fallbackReasons, t: x.trajectory, v: x.visibility}))});

export async function runQC4c(r, buildAgain) {
  const {runQC} = await import('../../v58-phase4b/tools/qc4b.mjs');
  const {verifyTrajectory} = await import('../rig/planner4c.ts');
  const {project} = await import('../../m6/rig/camera.ts');
  const {bake, poseAt} = await import('../../v55/rig/performer55.ts');
  const {trajStats} = await import('../rig/trajectory.ts');
  const {comp, subs, ctx, story, dir, reports, cam4c, fps} = r, N = story.durationInFrames, out = [], add = (name, pass, detail, extra) => out.push({name, pass, detail, ...(extra ?? {})});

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
    if (cam4c[s.id].c.length !== s.end - s.start) bad.push(s.id + ' trajectory length ' + cam4c[s.id].c.length + ' != ' + (s.end - s.start));
    if (s.end - s.start < 24) bad.push(s.id + ' shorter than 0.8 s');
  });
  add('[4C] sub-shots tile 0..' + N + ' exactly; one camera sample per frame; no flash cuts', !bad.length && subs[0].start === 0 && subs.at(-1).end === N, bad.length ? bad.join('; ') : `${subs.length} shots, ${subs.reduce((a, s) => a + cam4c[s.id].c.length, 0)} frame-indexed camera samples`);
  const evSeen = new Set(reports.flatMap(x => x.narration.events)), wr = reports.map(x => x.narration.wordRange);
  add('[4C] all 23 events and 131 timed words remain covered by the director output', ctx.events.every(e => evSeen.has(e.id)) && Math.min(...wr.map(x => x[0])) === 0 && Math.max(...wr.map(x => x[1])) === 130, `${evSeen.size}/${ctx.events.length} events; word ranges ${Math.min(...wr.map(x => x[0]))}..${Math.max(...wr.map(x => x[1]))}`);

  // ---- C. trajectories: continuity, easing, speed limits
  const traj = [], smooth = [];
  for (const rp of reports) {
    const cams = cam4c[rp.id].c.map(a => ({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]})), st = trajStats(cams, fps), L = Math.hypot(cams[0].look[0] - cams[0].pos[0], cams[0].look[1] - cams[0].pos[1], cams[0].look[2] - cams[0].pos[2]);
    if (st.maxJump > .06) traj.push(`${rp.id} jump ${st.maxJump}`);
    if (st.maxSpeed / L > (rp.movement.final === 'track' ? .25 : .16)) traj.push(`${rp.id} speed ${(st.maxSpeed / L).toFixed(3)} L/s`);   // a track is paced by the character's own walking speed
    if (st.maxAccel / L > .5) traj.push(`${rp.id} accel ${(st.maxAccel / L).toFixed(3)} L/s2`);
    if (st.maxFovRate > 4) traj.push(`${rp.id} fov rate ${st.maxFovRate}`);
    if (rp.movement.moving) {const v1 = Math.hypot(...[0, 1, 2].map(i => cams[1].pos[i] - cams[0].pos[i])) * fps, vend = Math.hypot(...[0, 1, 2].map(i => cams.at(-1).pos[i] - cams.at(-2).pos[i])) * fps; smooth.push(`${rp.id}:${(v1).toFixed(3)}/${vend.toFixed(3)}`); if (v1 > .35 * st.maxSpeed + 1e-3 || vend > .35 * st.maxSpeed + 1e-3) traj.push(`${rp.id} does not ease in/out`);}
  }
  add('[4C] trajectories continuous, eased in/out, within speed / acceleration / focal-rate limits', !traj.length, traj.length ? traj.join('; ') : `max speed ${Math.max(...reports.map(x => x.trajectory.maxSpeed))} u/s, max jump ${Math.max(...reports.map(x => x.trajectory.maxJump))} u/frame over ${reports.length} shots`);

  // ---- D. independent obstruction + clipping cross-check on the ODD frames (the planner sampled the even ones), same geometry
  const cross = [];
  for (const s of subs) {
    const cams = cam4c[s.id].c.map(a => ({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]})), run = Object.assign(structuredClone(s.run), {cropIdle: ['MCU', 'CU', 'INSERT'].includes(s.result.size)});
    const v = verifyTrajectory(run.occ ?? run.set, cams, run, 1, 0); if (!v.ok) cross.push(`${s.id}: ${v.fail}`);   // fresh clone, fresh point collection, every frame
  }
  add('[4C] independent per-frame re-verification from the stored trajectories: faces, hands, props, labels, orbit items, projection margins, swept camera path', !cross.length, cross.length ? cross.join('; ') : `all ${subs.length} stored trajectories pass on every frame`);
  // projection: every key face centre inside the 9:16 safe area on EVERY frame
  const outSafe = []; for (const s of subs) {
    const run = s.run, b = bake(run.scene), cams = cam4c[s.id].c;
    for (let f = run.from; f < run.to; f++) for (const a of run.scene.actors) {
      if (/^narr|^noa/.test(a.id) || (run.focus && a.id !== run.focus) || run.insert) continue;
      const p = poseAt(b, a.id, f), ba = b.actors[a.id], c = cams[f - run.from], pr = project({pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, [p.root[0], p.root[1] + 1.55 * ba.scale * ba.height, p.root[2]]);
      if (pr.x < .1 || pr.x > .9 || pr.y < .06 || pr.y > .9) {outSafe.push(`${s.id}@${f - run.from} ${a.id} (${pr.x.toFixed(2)},${pr.y.toFixed(2)})`); break;}
    }
  }
  add('[4C] every face centre stays inside the 9:16 safe area on every frame', !outSafe.length, outSafe.length ? outSafe.slice(0, 5).join('; ') : 'x 0.10-0.90, y 0.06-0.90 on all frames');

  // ---- E. continuity of direction: camera stays on the +z side of the action line; left/right order of the two people never flips
  const dirBad = [];
  for (const par of new Set(subs.map(s => s.parentIdx))) {
    const mine = subs.filter(s => s.parentIdx === par); let sign = null;
    for (const s of mine) {
      const run = s.run, b = bake(run.scene), ac = run.scene.actors.filter(a => !/^narr|^noa/.test(a.id)), cams = cam4c[s.id].c;
      for (let f = run.from; f < run.to; f += 3) {
        const c = cams[f - run.from], zmax = Math.max(...ac.map(a => poseAt(b, a.id, f).root[2])); if (c[2] < zmax + .3) {dirBad.push(`${s.id}@${f - run.from} camera not in front of the action`); break;}
        if (ac.length >= 2) {const cam = {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, xs = ac.map(a => project(cam, poseAt(b, a.id, f).root).x), sg = Math.sign(xs[0] - xs[1]); if (sign === null) sign = sg; else if (sg !== sign) {dirBad.push(`${s.id}@${f - run.from} left/right order flipped`); break;}}
      }
    }
  }
  add('[4C] screen direction: camera stays in front of the action (no 180 degree crossing) and the two people never swap sides', !dirBad.length, dirBad.length ? dirBad.join('; ') : 'consistent in every beat, including cut-ins');

  // ---- F. determinism
  if (buildAgain) {const again = await buildAgain(); add('[4C] deterministic: a second full build gives byte-identical trajectories and reports', fingerprint(again) === fingerprint(r), fingerprint(r).slice(0, 16));}

  // ---- G. counts (informational)
  const moving = reports.filter(x => x.movement.moving), holds = reports.length - moving.length, rej = reports.reduce((a, x) => a + x.fallbackReasons.length, 0), widened = reports.filter(x => x.composition.widened).length, degraded = reports.filter(x => x.status !== 'ok').length;
  add('[4C] no degraded shots (every shot has a verified safe camera)', !degraded, `${reports.length} shots: ${moving.length} moving, ${holds} static holds; ${rej} rejected candidate trajectories recorded; ${widened} widened compositions; ${degraded} degraded`, {counts: {shots: reports.length, moving: moving.length, static: holds, rejected: rej, widened, degraded}});
  return out;
}
