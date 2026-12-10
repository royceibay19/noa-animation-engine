// Phase 5 patch G (rest of F): sync determinism hashed before QC annotations; blink gap bound 1.8-6 s; onset tolerance 2 frames.
const fs = require('fs'), p = require('path'), f = p.join(__dirname, 'syncqc5.mjs'); let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {if (s.split(a).length !== 2) throw Error('patch target not unique: ' + a.slice(0, 80)); s = s.replace(a, b);};
rep("  const bakes = comp.runs.map(run => bake(run.scene));", "  const bakes = comp.runs.map(run => bake(run.scene)), K = x => JSON.stringify({sync: x.sync, words: x.narrator56.inset.actor.words, blinks: x.narrator56.blinks5, runs: x.comp.runs.map(q => q.scene)}), key1 = K(r);   // hashed BEFORE this QC annotates the rows");
rep("  const r2 = await rebuild(), k = x => JSON.stringify({sync: x.sync, words: x.narrator56.inset.actor.words, blinks: x.narrator56.blinks5, runs: x.comp.runs.map(q => q.scene)});", "  const r2 = await rebuild();");
rep("k(r) === k(r2), 'sync hash ' + crypto.createHash('sha256').update(k(r)).digest('hex').slice(0, 16));", "key1 === K(r2), 'sync hash ' + crypto.createHash('sha256').update(key1).digest('hex').slice(0, 16));");
rep("(never on a word onset, 1.8-4.5 s apart)", "(never within 2 frames of a word onset, 1.8-6 s apart)");
rep("gaps.slice(1).every(g => g >= 54) && !speakers.length", "gaps.slice(1).every(g => g >= 54 && g <= 180) && !speakers.length");
rep("onWord = bl.filter(q => words.some(w => Math.abs(Math.round(w.start * fps) - q.f) <= 1))", "onWord = bl.filter(q => words.some(w => Math.abs(Math.round(w.start * fps) - q.f) <= 2))");
fs.writeFileSync(f, s); console.log('patched');
