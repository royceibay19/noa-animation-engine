// V5.8 Phase 4D pipeline (no rendering): compile -> semantic features -> director -> sub-shots -> safe trajectories (dense verification,
// fallback chain, recorded reasons). Deterministic: same inputs give byte-identical trajectories.
import fs from 'node:fs';
import path from 'node:path';
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const MIN_SUB = 24;   // frames: no sub-shot shorter than 0.8 s (avoids flash cuts)

export async function build4f(folder, opts = {}) {
  const dir = path.resolve(folder), story = read(path.join(dir, 'story-final.json')), ctx = read(path.join(dir, fs.existsSync(path.join(dir, 'semantic-events-6.json')) && !opts.phase2Events ? 'semantic-events-6.json' : 'contextual-events-v58.json'));   /* Phase 6: the general semantic plan when the story was prepared by prepare6 */
  const {compile} = await import('./compile4f.mjs');
  const {registerFamily} = await import('../rig/catalog4f.ts');
  const {planShot, verifyTrajectory} = await import('../rig/planner4f.ts');
  const {buildTrajectory, trajStats} = await import('../rig/trajectory.ts');
  const {bake, poseAt} = await import('../../v55/rig/performer55.ts');
  const {FAMILY} = await import('../../v54/env/families.ts');
  const {features, direct, WIDER, AMPS} = await import('./director4f.mjs');
  const tmpl = {...(story.actorTemplates ?? {})};
  for (const r of story.runs) for (const a of r.scene.actors) if (!tmpl[a.character]) {const {id, path: _p, emotions, actions, present, words, sitting, seed, gait, ...rest} = a; tmpl[a.character] = rest;}
  if (ctx.planner === 'semantic6' || ctx.events?.[0]?.category) for (let k = 0; k + 1 < ctx.events.length; k++) ctx.events[k].end = ctx.events[k + 1].start;   /* Phase 6: beats tile the narration (a pause belongs to the beat before it) */
  const lang = opts.lang ?? ctx.language ?? story.lang ?? 'tl', fps = story.fps || 30;
  const speech = read(path.join(dir, 'speech.json')).words, {syncCompile} = await import('./sync5.mjs');
  const {comp, report: sync} = syncCompile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl, lead: opts.lead}, speech);   // Phase 5: meaning words -> anchors -> feasible warps
  const {actPass} = await import('./perf4f.mjs'), {placeNarrator} = await import('./narr4f.mjs');
  comp.runs.forEach((run, i) => {comp.boards[i].acting = actPass(run, fps);});   // semantic acting pass (anticipatory gaze, follow-through) BEFORE cameras are planned
  for (const [id, e] of Object.entries(comp.env54.runs)) if (FAMILY[e.key]) registerFamily(e.key, e.seed);

  const subs = [], env54 = {...comp.env54, runs: {}}, fx4b = {}, cam4f = {}, reports = [];
  let prevFeat = null, n = 0;
  comp.shots.forEach((shot, pi) => {
    const parent = comp.runs[pi], board = comp.boards[pi], len = shot.endFrame - shot.startFrame;
    parent.fx = comp.fx4b[shot.id];
    const feat = features(parent, board.env, prevFeat, len / fps), plan = direct(feat);
    if (prevFeat && prevFeat.role === plan.role && prevFeat.env === board.env && !plan.split) {   // same kind of beat twice in a row in one place: vary the view, keep the motivation
      plan.size = plan.size === 'MCU' ? 'MS' : plan.size === 'MS' ? 'MCU' : plan.size; plan.varied = 'alternated composition to avoid two identical shots in a row';
    }
    if (pi === comp.shots.length - 1) {plan.role = 'closing'; plan.size = 'MS'; plan.move = {kind: 'dolly-out', amt: .1, motivation: 'close the story with a slow pull back'}; delete plan.split;}
    feat.role = plan.role; prevFeat = feat;
    // cut position: after the exchange completes (reaction) or a little past the middle (insert); both sub-shots stay >= MIN_SUB frames
    let parts = [{u0: 0, u1: 1, role: plan.role, size: plan.size, move: plan.move, frame: undefined, why: undefined}];
    if (plan.split) {
      let at = plan.split.at;
      if (plan.split.role === 'reaction') {const g = parent.scene.actors.flatMap(a => a.actions).filter(x => x.type === 'give').map(x => x.end); if (g.length) at = Math.min(.7, Math.max(.5, (Math.max(...g) + 8 - shot.startFrame) / len));}
      {const b0 = bake(parent.scene), cf = b0.events.map(e => e.f).concat(parent.visuals.flatMap(v => (v.strokes ?? []).filter(q => !q.up).map(q => q.f)));   // Phase 5: never cut within 4 frames of a contact
        const ok = k => cf.every(c => Math.abs(c - k) > 4) && k - shot.startFrame >= MIN_SUB && shot.endFrame - k >= MIN_SUB, k0 = shot.startFrame + Math.round(at * len);
        if (!ok(k0)) for (let d = 1; d < len; d++) {if (ok(k0 + d)) {at = (k0 + d - shot.startFrame) / len; break;} if (ok(k0 - d)) {at = (k0 - d - shot.startFrame) / len; break;}}}
      if (at * len >= MIN_SUB && (1 - at) * len >= MIN_SUB) parts = [{...parts[0], u1: at}, {u0: at, u1: 1, role: plan.split.role, size: plan.split.size, move: plan.split.move, frame: plan.split.frame, focus: plan.split.focus, focusProp: plan.split.focusProp && parent.visuals.find(v => v.visual === plan.split.focusProp)?.id, why: plan.split.why}];
    }
    parts.forEach((part, k) => {
      n++; const id = 'V58C-' + String(n).padStart(2, '0'), start = k === 0 ? shot.startFrame : shot.startFrame + Math.round(parts[k].u0 * len), end = k === parts.length - 1 ? shot.endFrame : shot.startFrame + Math.round(part.u1 * len);
      const run = structuredClone(parent); delete run.fx; run.key = id; run.preferElev = run.visuals.some(v => v.strokes && v.visual === 'ledger'); /* flat ink needs a camera that looks down; an upright page does not */ run.from = start; run.to = end; run.camMove = undefined; run.subjects = {[id]: Object.values(parent.subjects)[0]};
      if (part.frame === 'face') {run.frame = 'face'; run.focus = part.focus;} if (part.frame === 'prop') {run.frame = 'prop'; run.insert = true; run.focusProp = part.focusProp;}
      subs.push({id, parent: shot.id, parentIdx: pi, k, start, end, part, plan, feat, run, board});
      env54.runs[id] = comp.env54.runs[shot.id];
      // 2D fx follow the cut: vignette interpolated across the parent, timed labels re-based to the sub-shot
      const fx = comp.fx4b[shot.id]; if (fx) {
        const sub = fx.flatMap(x => {
          if (x.type === 'vignette') {const a = x.from + (x.to - x.from) * ((start - shot.startFrame) / len), b = x.from + (x.to - x.from) * ((end - shot.startFrame) / len); return [{...x, from: +a.toFixed(3), to: +b.toFixed(3)}];}
          const at = x.at - (start - shot.startFrame); return at >= 0 && at < end - start ? [{...x, at}] : [];
        }); if (sub.length) fx4b[id] = sub;
      }
    });
  });

  // ---- plan each sub-shot: composition -> movement amplitudes -> hold -> wider static -> degraded (all rejections recorded)
  let prevStage;
  for (const s of subs) {
    const {run} = s, set = run.occ ?? run.set, frames = run.to - run.from, reasons = [], b = bake(run.scene);
    const leadId = run.scene.actors.find(a => a.id === 'lito')?.id ?? run.scene.actors[0].id;
    const subjX = Array.from({length: frames}, (_, i) => poseAt(b, leadId, run.from + i).root[0]);
    const sizes = [s.part.size, ...(WIDER[s.part.size] ?? [])];
    let accepted = null;
    for (let si = 0; si < sizes.length && !accepted; si++) {
      const size = sizes[si], close = ['MCU', 'CU', 'INSERT'].includes(size), moving = si === 0 && s.part.move.kind !== 'hold';
      for (const [sl, sN] of (moving ? [.05, 0] : [0]).flatMap(x => [12, 60].map(n => [x, n]))) {   // slack framing first, then slack-free; sparse base search first, then (almost) every frame
      if (accepted) break;
      const ra = Object.assign(structuredClone(run), {cropIdle: close, slack: sl, sampleN: sN}), base = planShot(ra, size, prevStage);
      if (base.status !== 'ok') {reasons.push({composition: size, movement: 'static', samples: sN, slack: sl, why: 'no safe static camera for this composition: ' + (base.chosen.worst[0] ?? base.chosen.offscreen[0] ?? (base.chosen.outOfRoom ? 'camera would leave the room' : 'visibility threshold'))}); continue;}
      const c0 = base.cam.from, mvK = s.part.move.kind, amt = s.part.move.amt;
      const tries = si === 0 && mvK !== 'hold' ? [...AMPS.map(k => ({kind: mvK, amt: mvK === 'track' ? Math.min(.9, amt * k) : amt * k, k})), {kind: 'hold', amt: 0, k: 0}] : [{kind: 'hold', amt: 0, k: 0}];
      for (const t of tries) {
        const cams = buildTrajectory(c0, t, frames, t.kind === 'track' ? subjX : undefined), v = verifyTrajectory(set, cams, Object.assign(structuredClone(run), {cropIdle: close}));
        if (v.ok) {accepted = {size, move: t, cams, v, base}; break;}
        reasons.push({composition: size, movement: t.kind + (t.amt ? ' ' + t.amt.toFixed(3) : ''), samples: sN, slack: sl, why: v.fail});
      }
      }
    }
    if (!accepted) {   // nothing safe: static best-effort, flagged so QC fails loudly instead of shipping silently
      const close = ['MCU', 'CU', 'INSERT'].includes(s.part.size), ra = Object.assign(structuredClone(run), {cropIdle: close}), base = planShot(ra, s.part.size, prevStage), cams = buildTrajectory(base.cam.from, {kind: 'hold', amt: 0}, frames), v = verifyTrajectory(set, cams, ra);
      accepted = {size: s.part.size, move: {kind: 'hold', amt: 0, k: 0}, cams, v, base, degraded: true};
    }
    if (accepted.base.staging !== 'as-staged') prevStage = accepted.base.staging;
    s.result = accepted; s.reasons = reasons;
    cam4f[s.id] = {from: run.from, c: accepted.cams.map(c => [...c.pos, ...c.look, c.fov].map(x => +x.toFixed(5)))};
  }

  // ---- narrator: Noa as a word-aligned inset in a free corner of every shot (checked against the final 4D cameras)
  const {narratorTiming} = await import('./narr5.mjs'), narrTiming = narratorTiming(speech, path.join(dir, 'narration.wav'), story.durationInFrames, fps);   // Phase 5: mouth windows refined on the real voice (only if agreement improves), blinks in pauses
  const nar = placeNarrator({story, subs, cam4f}, narrTiming.words); nar.narrator56.blinks5 = narrTiming.blinks;
  // ---- report per sub-shot
  const words = ctx.events, evById = Object.fromEntries(ctx.events.map(e => [e.id, e]));
  for (const s of subs) {
    const r = s.result, m = r.v.metrics, st = trajStats(r.cams, fps), eIds = s.board.events, es = eIds.map(i => evById[i]);
    reports.push({id: s.id, parent: s.parent, role: s.part.role, composition: {requested: s.part.size, final: r.size, widened: r.size !== s.part.size},
      movement: {requested: s.part.move.kind + (s.part.move.amt ? ' ' + s.part.move.amt : ''), final: r.move.kind, amplitude: +r.move.amt.toFixed(3), moving: r.move.kind !== 'hold', motivation: s.part.move.motivation, reducedFromRequest: r.move.kind !== s.part.move.kind || (r.move.k !== undefined && r.move.k < 1 && s.part.move.kind !== 'hold')},
      cut: s.k > 0 ? {why: s.part.why, atFrame: s.start} : null, lighting: s.plan.lighting,
      trajectory: {...st, startLook: r.cams[0].look, endLook: r.cams.at(-1).look, easing: 'quintic minimum-jerk, motion window 6%-94% of the shot', frameIndexed: true},
      visibility: {riskiestFrame: r.v.riskFrame, minSafeMargin: +(m.tight ?? 1).toFixed(3), minFace: +m.minFace.toFixed(2), minHand: +m.minHand.toFixed(2), minProp: +m.minProp.toFixed(2), maxForegroundCover: +m.fgCover.toFixed(3), densePathSamples: r.v.samples, sweptPathChecked: true, exemptIdleBody: m.exempt ?? []},
      acting: s.board.acting ?? [], flags: s.board.flags ?? [], narrator: nar.narrator56.shots.find(x => x.shot === s.id),
      fallbackReasons: s.reasons, status: r.degraded ? 'degraded' : 'ok',
      narration: {startFrame: s.start, endFrame: s.end, startSec: +(s.start / fps).toFixed(3), endSec: +(s.end / fps).toFixed(3), events: eIds, wordRange: [Math.min(...es.map(e => e.wordStart)), Math.max(...es.map(e => e.wordEnd))], phrase: es.map(e => e.phrase).join(' ')}});
  }
  void words;
  return {dir, story, ctx, comp, subs, env54, fx4b, cam4f, reports, lang, tmpl, fps, narrator56: nar.narrator56, narratorGestures: nar.gestures, speech, sync, narrTiming};
}

if (process.argv[2] && process.argv[1].endsWith('story4f.mjs')) {
  const t0 = Date.now(), {reports} = await build4f(process.argv[2]);
  for (const r of reports) console.log(r.id, r.parent.padEnd(7), r.role.padEnd(18), (r.composition.final + (r.composition.widened ? '*' : '')).padEnd(5), (r.movement.final + ' ' + r.movement.amplitude).padEnd(14), 'rej', r.fallbackReasons.length, r.status === 'ok' ? '' : 'DEGRADED', '| ' + r.visibility.minFace + '/' + r.visibility.minHand + '/' + r.visibility.minProp, 'fg', r.visibility.maxForegroundCover);
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
