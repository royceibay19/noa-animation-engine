// Phase 5 patch E: the story builder uses the semantic timing compiler; the cycle pulse starts on the spoken "repeat" word.
const fs = require('fs'), p = require('path'); let f = p.join(__dirname, 'story4f.mjs'), s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {if (s.split(a).length !== 2) throw Error('patch target not unique: ' + a.slice(0, 80)); s = s.replace(a, b);};
rep("  const comp = compile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl});", "  const speech = read(path.join(dir, 'speech.json')).words, {syncCompile} = await import('./sync5.mjs');\n  const {comp, report: sync} = syncCompile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl}, speech);   // Phase 5: meaning words -> anchors -> feasible warps");
rep("  const speech = read(path.join(dir, 'speech.json')).words, nar = placeNarrator({story, subs, cam4f}, speech);", "  const nar = placeNarrator({story, subs, cam4f}, speech);");
rep("narratorGestures: nar.gestures, speech};", "narratorGestures: nar.gestures, speech, sync};");
fs.writeFileSync(f, s);
f = p.join(__dirname, 'look4f-plan.mjs'); s = fs.readFileSync(f, 'utf8');
rep("      fx: effectsFor({env, tod: e.timeOfDay, metaphor, quality, actorZ, from: s.start, to: s.end})};", "      fx: effectsFor({env, tod: e.timeOfDay, metaphor, quality, actorZ, from: s.start, to: s.end}).map(x => {const at = r.sync?.find(q => q.beat === s.parentIdx)?.effectAt; return x.type === 'cycle-pulse' && at != null ? {...x, params: {...x.params, t0: +(at / 30).toFixed(4)}} : x;})};   // Phase 5: first pulse on the meaning word");
fs.writeFileSync(f, s);
f = p.join(__dirname, '../render/look4f.tsx'); s = fs.readFileSync(f, 'utf8');
rep("    if (e.type === 'cycle-pulse') {const u = (t % P.period) / P.period, r = P.r0 + (P.r1 - P.r0) * u;", "    if (e.type === 'cycle-pulse') {const tt = t - (P.t0 ?? 0); if (tt < 0) return null; const u = (tt % P.period) / P.period, r = P.r0 + (P.r1 - P.r0) * u;   // Phase 5: no pulse before the spoken anchor (t0)");
fs.writeFileSync(f, s); console.log('patched');
