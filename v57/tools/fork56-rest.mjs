// Second part of v56/tools/fork56.mjs: render stage, production and launcher forks (same counted-replacement rules).
export function run(fork) {
  // ---------------------------------------------------------------- render stage: narrator kept valid through every re-plan
  fork('v55/render55.mjs', 'renders the V5.6 composition. Every re-plan of a camera (repetition variant, hook\n// re-selection) runs on the story WITHOUT the narrator and places him again for the new camera; the narrator QC\n// (geometric, every narrated frame) and a pixel visibility check (sampled frames rendered with and without him)\n// run before the final render.', [
    ["import {planQC} from './qc/plan56x.ts';", "import {planQC} from './qc/plan56x.ts';\nimport {narrate, stripNarrator} from './narrator/narrator56.ts';\nimport {narratorQC} from './narrator/qc56.ts';\nimport {pixelVisibility} from './narrator/pixels56.mjs';"],
    ["        const q = planQC(st2, item.hook);", "        const q = planQC(stripNarrator(st2), item.hook);"],
    // V5.6: the repetition variant also handles a shot that repeats an EARLIER shot of the same video (e.g. two wide
    // shots of the same place with the narrator on the same side); the variant must then differ from both histories
    ["    for (const sid of [...new Set(rep.across.map(([a]) => a.slice(id.length + 1)))]) {", "    const closestAll = (h, sid) => Math.min(closest(h), ...story.shots.filter(s => s.id !== sid).map(s => hamming(h, m[s.id].hash)));\n    for (const sid of [...new Set([...rep.across.map(([a]) => a.slice(id.length + 1)), ...rep.within.map(([, b]) => b.slice(id.length + 1))])]) {"],
    ["        const d = closest(mm.hash), lit = lightingIssues(mm);", "        const d = closestAll(mm.hash, sid), lit = lightingIssues(mm);"],
    ["nearest other-video shot ${64 - d}/64 bits equal", "nearest other shot ${64 - d}/64 bits equal"],
    ["looked like another video's shot", "looked like another shot (this or another video)"],
    ["        const cand = {...st2, camera51: {...item.story.camera51, [sid]: q.camera51[sid]}, corrections: {...item.story.corrections, [sid]: {...q.corrections[sid], exposure: item.story.corrections[sid]?.exposure, contrast: item.story.corrections[sid]?.contrast}}};",
     "        let cand = {...st2, camera51: {...item.story.camera51, [sid]: q.camera51[sid]}, corrections: {...item.story.corrections, [sid]: {...q.corrections[sid], exposure: item.story.corrections[sid]?.exposure, contrast: item.story.corrections[sid]?.contrast}}};\n        cand = narrate(cand, item.hook).story;   // V5.6: the narrator is placed again for the new camera"],
    ["    const q = planQC(item.story, hook);\n    item.story = {...item.story, camera51: q.camera51, corrections: {...q.corrections, ...Object.fromEntries(Object.entries(item.story.corrections).map(([k, v]) => [k, {...q.corrections[k], exposure: v.exposure, contrast: v.contrast}]))}};",
     "    const q = planQC(stripNarrator(item.story), hook);\n    item.story = {...item.story, camera51: q.camera51, corrections: {...q.corrections, ...Object.fromEntries(Object.entries(item.story.corrections).map(([k, v]) => [k, {...q.corrections[k], exposure: v.exposure, contrast: v.contrast}]))}};\n    item.story = narrate(item.story, hook).story;   // V5.6: narrator placed again for the re-selected hook's cameras"],
    ["  // ---- final render\n  const props = {story: item.story, hook: item.hook, qc: item.qc};\n  const comp = await selectComposition({serveUrl, id: `V55-${id}`, inputProps: props, browserExecutable: CHROME});",
     "  // ---- V5.6 narrator QC: geometric on every narrated frame + pixel visibility on sampled rendered frames\n  const tn = Date.now(), nq = narratorQC(item.story, item.hook);\n  findings.push(...nq.findings);\n  const props = {story: item.story, hook: item.hook, qc: item.qc};\n  const comp = await selectComposition({serveUrl, id: `V56-${id}`, inputProps: props, browserExecutable: CHROME});\n  const compOff = await selectComposition({serveUrl, id: `V56-${id}`, inputProps: {...props, narratorOff: true}, browserExecutable: CHROME});\n  const px = await pixelVisibility({serveUrl, comp, compOff, props, renderStill, CHROME, dir, nq, hook: item.hook});\n  findings.push(...px.findings);\n  fs.writeFileSync(path.join(runDir, 'story-final.json'), JSON.stringify(item.story));   // the story exactly as rendered (final cameras + narrator)\n  fs.writeFileSync(path.join(runDir, 'narrator-qc.json'), JSON.stringify({plan: item.story.narrator56, coverage: nq.coverage, lipSync: nq.lipSync, pixel: px.summary, samples: px.samples, findings: [...nq.findings, ...px.findings]}, null, 1));\n  log(`  narrator QC ${((Date.now() - tn) / 1000).toFixed(1)} s: visible in ${nq.coverage.visible}/${nq.coverage.narrated} narrated frames (${nq.coverage.pct}%: world ${nq.coverage.world}, actor ${nq.coverage.actor}, inset ${nq.coverage.inset}); lip sync ${nq.lipSync.mismatched}/${nq.lipSync.checked} frames off; pixel check ${px.summary.visible}/${px.summary.samples} sampled frames visible`);\n  for (const x of [...nq.findings, ...px.findings].filter(x => x.level !== 'info')) log(`  [${x.level}] ${x.check} ${x.at}: ${x.detail}`);"],
    ["  return {perf, video, sheet, renderSeconds,", "  return {narrator: {coverage: nq.coverage, lipSync: nq.lipSync, pixel: px.summary, modes: item.story.narrator56.shots.map(s => ({shot: s.shot, mode: s.mode, side: s.side ?? s.corner ?? null, camera: s.camera ?? null, gestures: s.gestures}))}, perf, video, sheet, renderSeconds,"],
  ]);

  // ---------------------------------------------------------------- production + launcher
  fork('v55/produce55.mjs', 'V5.6 visible narrator (step 6b) on top of V5.5. New option: --narrator=auto\n// (default). Writes out/v56-<story>-<lang>-<time>/ with narrator.json and narrator-qc.json.', [
    ["`v55-${inp.id}-${LANG}-${stamp}", "`v56-${inp.id}-${LANG}-${stamp}"],
    ["'another V5.5 production is running (v55/.production-lock); wait for it or delete the lock if it is stale'", "'another V5.6 production is running (v56/.production-lock); wait for it or delete the lock if it is stale'"],
    ["log(`V5.5 production [${LANG}] env=${ENV_MODE} quality=${QUALITY}: ${inp.path}", "log(`V5.6 production [${LANG}] env=${ENV_MODE} quality=${QUALITY} narrator=visible: ${inp.path}"],
    ["path.join(ROOT, 'v53', 'history', 'en', 'hooks.json')", "path.join(ROOT, 'v55', 'history', 'en', 'hooks.json')"],
    ["path.join(ROOT, 'v53', 'history', 'en', 'visual.json')", "path.join(ROOT, 'v55', 'history', 'en', 'visual.json')"],
    ["  // 7-9. render with pixel QC, post-render QC, audio sync", `  // 6a. V5.6 cinematic variety: a jump cut found by the continuity QC (two consecutive shots framing the same thing
  // almost identically) is re-planned: the second shot one size tighter (or wider) through the full pre-render QC; the
  // change is kept only if the jump cut is gone and no other QC warning / error appears
  await step('6a jump-cut variety (V5.6)', () => {
    const NEXT = {WS: ['MS'], MS: ['MCU', 'WS'], MCU: ['MS'], CU: ['MCU']};
    const warns = q => q.findings.filter(x => x.level !== 'info').map(x => \`\${x.check}|\${x.at}\`);
    for (const j of item.qcFull.findings.filter(x => x.check === 'jump cut')) {
      const [aId, bId0] = j.at.split('->'), before = warns(item.qcFull);
      let fixed = false;
      // second shot size, then first shot size, then a high angle on the second shot
      const tries = [bId0, aId].flatMap(id => (NEXT[item.story.shots.find(s => s.id === id).camera.size] ?? []).map(size => ({id, size, angle: null}))).concat([{id: bId0, size: null, angle: 'high'}]);
      for (const tr of tries) {
        const bId = tr.id, sh = item.story.shots.find(s => s.id === bId), size = tr.size ?? sh.camera.size;
        if (tr.angle && sh.camera.angle === tr.angle) continue;
        const st2 = {...item.story, shots: item.story.shots.map(s => s.id === bId ? {...s, camera: {...s.camera, size, ...(tr.angle ? {angle: tr.angle} : {})}} : s)};
        const q2 = planQC({...st2, corrections: undefined, camera51: story.camera51}, item.hook);
        q2.findings.push(...animalQC({...st2, corrections: q2.corrections, camera51: q2.camera51}));
        const after = warns(q2), added = after.filter(w => !before.includes(w));
        if (after.some(w => w.startsWith('jump cut|') && w.endsWith(j.at)) || added.length || q2.findings.some(x => x.level === 'error')) {log(\`  jump cut \${j.at}: \${bId} as \${size}\${tr.angle ? ' ' + tr.angle + ' angle' : ''} rejected (\${added.slice(0, 2).join(', ') || 'still a jump cut'})\`); continue;}
        item.story = {...st2, corrections: q2.corrections, camera51: q2.camera51}; item.qcFull = q2; item.qc = {hookCorr: q2.hookCorr, hookZoom: q2.hookZoom, split: q2.split};
        log(\`  jump cut \${j.at}: \${bId} re-planned \${sh.camera.size} -> \${size}\${tr.angle ? ', ' + tr.angle + ' angle' : ''} (pre-render QC passed)\`); fixed = true; break;
      }
      if (!fixed) log(\`  jump cut \${j.at}: no variant passed - kept (reported)\`);
    }
  });

  // 6b. V5.6 visible narrator: world-space Noa / Noa as the story actor / fallback inset, per shot, on the final QC cameras
  await step('6b visible narrator (V5.6)', () => {
    const r = narrate(item.story, item.hook, log);
    item.story = r.story;
    fs.writeFileSync(path.join(runDir, 'narrator.json'), JSON.stringify(r.narrator, null, 1));
    for (const s of r.narrator.shots) log(\`  \${s.shot} \${s.mode}\${s.side ? ' ' + s.side : s.corner ? ' ' + s.corner : ''}\${s.camera ? ' [camera ' + s.camera + ']' : ''}: \${s.why}\${s.gestures.length ? ' | ' + s.gestures.join('; ') : ''}\`);
    report.narrator = {shots: r.narrator.shots};
  });

  // 7-9. render with pixel QC, post-render QC, audio sync`],
    ["import {planQC} from './qc/plan56x.ts';", "import {planQC} from './qc/plan56x.ts';\nimport {narrate} from './narrator/narrator56.ts';"],
  ]);
  fork('v55/make55.mjs', 'produces through v56/produce56.mjs (visible narrator).', [
    ["path.join(HERE, 'produce55.mjs')", "path.join(HERE, 'produce56.mjs')"],
    ["'Claude Code - TEST-ONLY script approval for V5.5 testing", "'Claude Code - TEST-ONLY script approval for V5.6 testing"],
  ]);
}
