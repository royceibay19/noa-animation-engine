const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
// handoff contact: giver's hand meets the receiver's hand at the middle of the give action
patch('v58-phase4d/tools/perf4d.mjs', [
  ["    if (x.type === 'count' && x.item === 'coin') {", "    if (x.type === 'give' && x.to) {const f = Math.round((x.start + x.end) / 2), g = poses[a.id]?.[f]?.handWorld[x.hand ?? 'R'], rcv = poses[x.to]?.[f]?.handWorld[x.toHand ?? (x.hand === 'R' ? 'L' : 'R')]; if (g && rcv) out.contacts.push({kind: 'handoff', actor: a.id, f, dist: +d3(g, rcv).toFixed(4)});}\n    if (x.type === 'count' && x.item === 'coin') {"],
]);
patch('v58-phase4d/preview4d.mjs', [
  ["const preview = {...story, id: path.basename(out), lang: r.lang,", "const {verifyPerformance} = await import('./tools/perf4d.mjs');\nconst perfReport = comp.runs.map((run, i) => ({shot: comp.shots[i].id, kind: comp.boards[i].kind, ...verifyPerformance(run, r.fps)}));\nfs.writeFileSync(path.join(out, 'performance-4d.json'), JSON.stringify(perfReport, null, 1));\nfs.writeFileSync(path.join(out, 'narrator-4d.json'), JSON.stringify({shots: r.narrator56.shots, segments: r.narrator56.inset.segments, gestures: r.narratorGestures, words: r.speech.length}, null, 1));\nconst preview = {...story, id: path.basename(out), lang: r.lang, narrator56: r.narrator56,"],
]);
// frames: also sample the actual contact frames and the frames either side of every cut
patch('v58-phase4d/tools/frames4d.mjs', [
  ["  fs.writeFileSync(path.join(dir, 'contact-sheet-index.json')", `  // contact frames (pen strokes, bill picks / drops, handoffs) and the two frames around every cut: where the planned contact / transition must look right
  const perfFile = path.join(dir, 'performance-4d.json'), extra = [];
  if (fs.existsSync(perfFile)) {
    const perf = JSON.parse(fs.readFileSync(perfFile, 'utf8'));
    for (const p of perf) {const c = p.contacts.filter(x => x.kind !== 'pen' || p.contacts.filter(y => y.kind === 'pen').indexOf(x) % 2 === 0); for (const x of c) extra.push({f: x.f, label: p.shot + ' ' + x.kind + ' ' + x.dist});}
    for (const r of rep) if (r.cut) {extra.push({f: r.narration.startFrame - 1, label: r.id + ' before cut'}, {f: r.narration.startFrame, label: r.id + ' after cut'});}
    const files = extra.map((e, i) => {const f = path.join(fr, 'c_' + i + '.png'); grab(Math.max(0, e.f) / fps, f); return f;});
    for (let i = 0; i < files.length; i += 6) {const part = files.slice(i, i + 6); while (part.length < 6) part.push(part[0]); const o = path.join(dir, 'contact-frames-' + String(i / 6 + 1).padStart(2, '0') + '.png'); execFileSync('ffmpeg', ['-v', 'error', '-y', ...part.flatMap(f => ['-i', f]), '-filter_complex', 'hstack=6,scale=1620:-1', o]);}
    fs.writeFileSync(path.join(dir, 'contact-frames-index.json'), JSON.stringify(extra.map((e, i) => ({sheet: 'contact-frames-' + String(Math.floor(i / 6) + 1).padStart(2, '0') + '.png', col: i % 6 + 1, frame: e.f, label: e.label})), null, 1));
  }
  fs.writeFileSync(path.join(dir, 'contact-sheet-index.json')`],
]);
console.log('patched r1');
