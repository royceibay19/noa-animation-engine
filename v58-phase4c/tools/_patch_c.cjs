const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 80)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4c/rig/planner4c.ts', [
  // 1. insert / reaction shots have no key face: fall back to the key points themselves (was max of an empty set = -Infinity)
  ["yTop = Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22;", "yTop = (kp.some(p => p.kind === 'face') ? Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22 : Math.max(...kp.map(p => p.p[1])) + .12);"],
  // 4. denser frame sampling for the static base (a table leg crossed a tapping hand on one frame only)
  ["const sampleFrames = (run: Run, n = 6)", "const sampleFrames = (run: Run, n = 12)"],
  // 4. soft preference for low foreground cover (not only the hard limit)
  ["const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 +", "const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 + m.fgCover * 3 +"],
  // 2. cropping rules: decor props, non-focus faces and (close compositions) idle hands / body may be cut by the frame edge
  ["key: run.frame !== 'face' && hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to), crop: run.frame === 'face'});", "key: run.frame !== 'face' && hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to), crop: run.frame === 'face' || !!run.cropIdle});"],
  ["p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false, crop: run.frame === 'face'});", "p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false, crop: run.frame === 'face' || !!run.cropIdle});"],
  ["key: !run.insert && (!run.focus || a.id === run.focus)});\n      for (const [dx, dy, nm]", "key: !run.insert && (!run.focus || a.id === run.focus), crop: !!run.focus && a.id !== run.focus});\n      for (const [dx, dy, nm]"],
  ["p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert && (!run.focus || a.id === run.focus)});", "p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert && (!run.focus || a.id === run.focus), crop: !!run.focus && a.id !== run.focus});"],
  ["crop: run.frame === 'face'});} catch {/* prop not placed yet */}", "crop: run.frame === 'face' || !!v.decor || !!run.cropIdle});} catch {/* prop not placed yet */}"],
  // 3. slack: moving shots are based on a framing with extra room around every footprint, then verified against the REAL geometry
  ["for (const [dx, dy, nm] of [[-.2, 0, 'L'], [.2, 0, 'R'], [0, .22, 'T']] as [number, number, string][])", "const sl = run.slack ?? 0;\n      for (const [dx, dy, nm] of [[-.2 - sl, 0, 'L'], [.2 + sl, 0, 'R'], [0, .22 + sl, 'T']] as [number, number, string][])"],
  ["p: [anchor[0] + sx * ex.hw, anchor[1] + (ex.y0 ?? 0) + sy * ex.hh, anchor[2]]", "p: [anchor[0] + sx * (ex.hw + (run.slack ?? 0)), anchor[1] + (ex.y0 ?? 0) + sy * (ex.hh + (run.slack ?? 0)), anchor[2]]"],
  ["p: [it.pos[0] + sx * it.r, it.pos[1] + sy * it.r, it.pos[2]]", "p: [it.pos[0] + sx * (it.r + (run.slack ?? 0)), it.pos[1] + sy * (it.r + (run.slack ?? 0)), it.pos[2]]"],
]);
// director: specific roles before the generic ones; establishing only when nothing more specific explains the shot; reveal size by object
patch('v58-phase4c/tools/director4c.mjs', [
  ["  if (f.address) p = {role: 'direct-address', size: 'MCU', move: mv('dolly-in', .05, 'engage the viewer: a slow push toward the person speaking to them')};\n  else if (f.abstract && f.travel >= .8)", "  if (f.address && f.travel < .8) p = {role: 'direct-address', size: 'MCU', move: mv('dolly-in', .05, 'engage the viewer: a slow push toward the person speaking to them')};\n  else if (f.abstract && f.travel >= .8)"],
  ["  else if (f.locationChange && longEnough) p = {role: 'establishing', size: f.actors >= 2 ? 'WS' : 'MS', move: mv('dolly-in', .1, 'establish the new place before the action')};\n  else if (f.handoff)", "  else if (f.handoff)"],
  ["  else if (f.reveal && f.actors === 1) p = {role: 'object-reveal', size: 'MCU', move: mv('dolly-in', .07, 'move toward the object the character is inspecting')};\n  else if (f.actors >= 2)", "  else if (f.reveal && f.actors === 1) p = {role: 'object-reveal', size: f.reveal === 'wallet4b' ? 'MCU' : 'MS', move: mv('dolly-in', .07, 'move toward the object the character is inspecting')};\n  else if (f.locationChange && longEnough) p = {role: 'establishing', size: f.actors >= 2 ? 'WS' : 'MS', move: mv('dolly-in', .1, 'establish the new place before the action')};\n  else if (f.actors >= 2)"],
]);
// pipeline: per-attempt run clone carries cropIdle (close compositions) and slack (moving attempts)
patch('v58-phase4c/tools/story4c.mjs', [
  ["      const size = sizes[si], base = planShot({...structuredClone(run)}, size, prevStage);", "      const size = sizes[si], close = ['MCU', 'CU', 'INSERT'].includes(size), moving = si === 0 && s.part.move.kind !== 'hold', ra = Object.assign(structuredClone(run), {cropIdle: close, slack: moving ? .05 : 0}), base = planShot(ra, size, prevStage);"],
  ["        const cams = buildTrajectory(c0, t, frames, t.kind === 'track' ? subjX : undefined), v = verifyTrajectory(set, cams, run);", "        const cams = buildTrajectory(c0, t, frames, t.kind === 'track' ? subjX : undefined), v = verifyTrajectory(set, cams, Object.assign(structuredClone(run), {cropIdle: close}));"],
  ["      const base = planShot({...structuredClone(run)}, s.part.size, prevStage), cams = buildTrajectory(base.cam.from, {kind: 'hold', amt: 0}, frames), v = verifyTrajectory(set, cams, run);", "      const close = ['MCU', 'CU', 'INSERT'].includes(s.part.size), ra = Object.assign(structuredClone(run), {cropIdle: close}), base = planShot(ra, s.part.size, prevStage), cams = buildTrajectory(base.cam.from, {kind: 'hold', amt: 0}, frames), v = verifyTrajectory(set, cams, ra);"],
]);
console.log('patched C');
