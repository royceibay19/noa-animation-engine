const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 80)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4c/rig/planner4c.ts', [
  ["type Metrics = {exempt?: string[];", "type Metrics = {tight?: number; exempt?: string[];"],
  ["  let minFace = 1, minHand = 1, minProp = 1; const worst: string[] = [], off = new Set<string>(), exempt = new Set<string>();", "  let minFace = 1, minHand = 1, minProp = 1, tight = 1; const worst: string[] = [], off = new Set<string>(), exempt = new Set<string>();"],
  ["    if (q.key && !v.onScreen) off.add(q.kind + ':' + q.id);", "    if (q.key && v.onScreen) tight = Math.min(tight, v.x, 1 - v.x, v.y, 1 - v.y);   // distance of the most marginal key point to the frame border\n    if (q.key && !v.onScreen) off.add(q.kind + ':' + q.id);"],
  ["  return {ok, minFace, minHand, minProp, offscreen: [...off], fgCover: fg.cover, fgBy: fg.by, inside, outOfRoom, worst, exempt: [...exempt]};", "  return {ok, minFace, minHand, minProp, offscreen: [...off], fgCover: fg.cover, fgBy: fg.by, inside, outOfRoom, worst, exempt: [...exempt], tight};"],
  // verifyTrajectory: remember the riskiest frame (least margin + most cover + least visibility) and accumulate tightness
  ["  const pts = collect(run, b, frames); let acc: Metrics | null = null, fail: string | null = null;\n  for (const f of frames) {", "  const pts = collect(run, b, frames); let acc: Metrics | null = null, fail: string | null = null, riskFrame = 0, riskScore = -1;\n  for (const f of frames) {"],
  ["    if (!m.ok && !fail) fail = 'frame '", "    const risk = m.fgCover * 2 + (1 - Math.min(m.minFace, m.minHand, m.minProp)) * 2 + (.2 - Math.min(m.tight ?? 1, .2)); if (risk > riskScore) {riskScore = risk; riskFrame = f - run.from;}\n    if (!m.ok && !fail) fail = 'frame '"],
  ["exempt: [...new Set([...(acc.exempt ?? []), ...(m.exempt ?? [])])]};\n  }\n  const occ = ", "exempt: [...new Set([...(acc.exempt ?? []), ...(m.exempt ?? [])])], tight: Math.min(acc.tight ?? 1, m.tight ?? 1)};\n  }\n  const occ = "],
  ["  return {ok: !fail, fail, metrics: acc!, samples: frames.length};", "  return {ok: !fail, fail, metrics: acc!, samples: frames.length, riskFrame, riskScore: +riskScore.toFixed(3)};"],
]);
patch('v58-phase4c/tools/story4c.mjs', [
  ["visibility: {minFace:", "visibility: {riskiestFrame: r.v.riskFrame, minSafeMargin: +(m.tight ?? 1).toFixed(3), minFace:"],
]);
console.log('patched D');
