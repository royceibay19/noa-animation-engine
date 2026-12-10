// Phase 5 patch F: (1) a split cut is moved off any contact (>= 5 frames away; nearest free frame, sub-shots stay >= MIN_SUB);
// (2) blink candidates never sit on a word onset, long gaps always get a fill; (3) sync determinism hashed before QC annotations.
const fs = require('fs'), p = require('path'); let f, s;
const rep = (a, b) => {if (s.split(a).length !== 2) throw Error('patch target not unique: ' + a.slice(0, 80)); s = s.replace(a, b);};
f = p.join(__dirname, 'story4f.mjs'); s = fs.readFileSync(f, 'utf8');
rep("      if (at * len >= MIN_SUB && (1 - at) * len >= MIN_SUB) parts =", `      {const b0 = bake(parent.scene), cf = b0.events.map(e => e.f).concat(parent.visuals.flatMap(v => (v.strokes ?? []).filter(q => !q.up).map(q => q.f)));   // Phase 5: never cut within 4 frames of a contact
        const ok = k => cf.every(c => Math.abs(c - k) > 4) && k - shot.startFrame >= MIN_SUB && shot.endFrame - k >= MIN_SUB, k0 = shot.startFrame + Math.round(at * len);
        if (!ok(k0)) for (let d = 1; d < len; d++) {if (ok(k0 + d)) {at = (k0 + d - shot.startFrame) / len; break;} if (ok(k0 - d)) {at = (k0 - d - shot.startFrame) / len; break;}}}
      if (at * len >= MIN_SUB && (1 - at) * len >= MIN_SUB) parts =`);
fs.writeFileSync(f, s);
f = p.join(__dirname, 'narr5.mjs'); s = fs.readFileSync(f, 'utf8');
rep("  cand.sort((x, y) => x.f - y.f); const out = [];", "  const N0 = Math.round(duration * fps), on = words.map(w => Math.round(w.start * fps)), free = g => g >= 0 && g < N0 - 4 && on.every(s => Math.abs(s - g) > 2);   // never blink on a word onset\n  for (let k = cand.length - 1; k >= 0; k--) if (!free(cand[k].f)) {const g = [1, 2, 3, -1, 4, 5].map(d => cand[k].f + d).find(free); if (g === undefined) cand.splice(k, 1); else cand[k].f = g;}\n  cand.sort((x, y) => x.f - y.f || (x.why === 'pause' ? -1 : 1)); const out = [];");
rep("    const mid = (a + b) / 2, bd = words.map(w => Math.round(w.end * fps)).filter(f => f - a > 40 && b - f > 40 && !starts.some(s => Math.abs(s - f) <= 1)).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid))[0];\n    if (bd !== undefined) {out.splice(k, 0, {f: bd, why: 'fill (word boundary)'}); k--;}",
    "    const mid = Math.round((a + b) / 2), ends = words.map(w => Math.round(w.end * fps)).filter(f => f - a >= 54 && b - f >= 54 && free(f)).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid));\n    const g = ends[0] ?? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(d => mid + d).find(free);\n    if (g !== undefined) {out.splice(k, 0, {f: g, why: ends.length ? 'fill (word boundary)' : 'fill (mid-phrase)'}); k--;}");
rep("  for (const c of cand) if (!out.length || c.f - out.at(-1).f >= 54) out.push(c);   // >= 1.8 s apart\n  const N = Math.round(duration * fps), starts = words.map(w => Math.round(w.start * fps));",
    "  for (const c of cand) if (!out.length || c.f - out.at(-1).f >= 54) out.push(c);   // >= 1.8 s apart\n  const N = N0;");
fs.writeFileSync(f, s);
f = p.join(__dirname, 'syncqc5.mjs'); s = fs.readFileSync(f, 'utf8');
rep("  const bakes = comp.runs.map(run => bake(run.scene));", "  const bakes = comp.runs.map(run => bake(run.scene)), K = x => JSON.stringify({sync: x.sync, words: x.narrator56.inset.actor.words, blinks: x.narrator56.blinks5, runs: x.comp.runs.map(q => q.scene)}), key1 = K(r);   // hashed BEFORE this QC annotates the rows");
rep("  const r2 = await rebuild(), k = x => JSON.stringify({sync: x.sync, words: x.narrator56.inset.actor.words, blinks: x.narrator56.blinks5, runs: x.comp.runs.map(q => q.scene)});\n  add('[5] deterministic synchronization: two independent builds give byte-identical anchors, warps, scenes, mouth windows and blinks', k(r) === k(r2), 'sync hash ' + crypto.createHash('sha256').update(k(r)).digest('hex').slice(0, 16));",
    "  const r2 = await rebuild();\n  add('[5] deterministic synchronization: two independent builds give byte-identical anchors, warps, scenes, mouth windows and blinks', key1 === K(r2), 'sync hash ' + crypto.createHash('sha256').update(key1).digest('hex').slice(0, 16));");
rep("  add('[5] silence: Noa\'s mouth rests inside every narration pause >= 0.25 s; blinks fall in pauses / phrase ends (never on a word onset, 1.8-4.5 s apart); silent story actors never lip-sync the narrator',\n    loud === 0 && !onWord.length && gaps.slice(1).every(g => g >= 54) && !speakers.length,",
    "  add('[5] silence: Noa\'s mouth rests inside every narration pause >= 0.25 s; blinks fall in pauses / phrase ends (never within 2 frames of a word onset, 1.8-6 s apart); silent story actors never lip-sync the narrator',\n    loud === 0 && !onWord.length && gaps.slice(1).every(g => g >= 54 && g <= 180) && !speakers.length,");
rep("onWord = bl.filter(q => words.some(w => Math.abs(Math.round(w.start * fps) - q.f) <= 1))", "onWord = bl.filter(q => words.some(w => Math.abs(Math.round(w.start * fps) - q.f) <= 2))");
fs.writeFileSync(f, s); console.log('patched');
