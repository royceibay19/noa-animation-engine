const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/tools/story4d.mjs', [
  ["  const comp = compile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl});", "  const comp = compile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl});\n  const {actPass} = await import('./perf4d.mjs'), {placeNarrator} = await import('./narr4d.mjs');\n  comp.runs.forEach((run, i) => {comp.boards[i].acting = actPass(run, fps);});   // semantic acting pass (anticipatory gaze, follow-through) BEFORE cameras are planned"],
  ["  // ---- report per sub-shot\n", "  // ---- narrator: Noa as a word-aligned inset in a free corner of every shot (checked against the final 4D cameras)\n  const speech = read(path.join(dir, 'speech.json')).words, nar = placeNarrator({story, subs, cam4d}, speech);\n  // ---- report per sub-shot\n"],
  ["      fallbackReasons: s.reasons, status: r.degraded ? 'degraded' : 'ok',", "      acting: s.board.acting ?? [], flags: s.board.flags ?? [], narrator: nar.narrator56.shots.find(x => x.shot === s.id),\n      fallbackReasons: s.reasons, status: r.degraded ? 'degraded' : 'ok',"],
  ["  return {dir, story, ctx, comp, subs, env54, fx4b, cam4d, reports, lang, tmpl, fps};", "  return {dir, story, ctx, comp, subs, env54, fx4b, cam4d, reports, lang, tmpl, fps, narrator56: nar.narrator56, narratorGestures: nar.gestures, speech};"],
]);
console.log('patched s1');
