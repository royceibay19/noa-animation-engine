const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { const n = s.split(a).length - 1; if (n !== 1) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4e/tools/qc4e.mjs', [["  return out;\n}", "  // ---- J. Phase 4E living environments\n  const {envQC} = await import('./envqc4e.mjs'); for (const c of envQC(r)) out.push(c);\n  return out;\n}"]]);
patch('v58-phase4e/preview4e.mjs', [
  ["// Phase 4D full preview: director", "// Phase 4E full preview (living environments): director"],
  ["fs.writeFileSync(path.join(out, 'qc-4e.json'), JSON.stringify(qc, null, 2));", "fs.writeFileSync(path.join(out, 'qc-4e.json'), JSON.stringify(qc, null, 2));\nconst {envManifest} = await import('./tools/envqc4e.mjs'); fs.writeFileSync(path.join(out, 'env-manifest-4e.json'), JSON.stringify(envManifest(r), null, 1));"],
  ["const t1 = Date.now();", "const t1 = Date.now(), os = await import('node:os'), mem = {minFreeMB: Infinity, maxNodeRssMB: 0, totalMB: Math.round(os.totalmem() / 2 ** 20)};\nconst memTimer = setInterval(() => {mem.minFreeMB = Math.min(mem.minFreeMB, Math.round(os.freemem() / 2 ** 20)); mem.maxNodeRssMB = Math.max(mem.maxNodeRssMB, Math.round(process.memoryUsage().rss / 2 ** 20));}, 1000);"],
  ["const runtime = (Date.now() - t1) / 1000; fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify({renderSeconds: +runtime.toFixed(1), planningSeconds: +((t1 - t0) / 1000).toFixed(1)}));",
   "clearInterval(memTimer); const runtime = (Date.now() - t1) / 1000; fs.writeFileSync(path.join(out, 'runtime.json'), JSON.stringify({renderSeconds: +runtime.toFixed(1), planningSeconds: +((t1 - t0) / 1000).toFixed(1), memory: {...mem, note: 'system free RAM minimum and this Node process RSS peak, sampled every 1 s during bundling + rendering (Chrome renderer processes are included only through the system free RAM figure)'}}));"],
]);
console.log('patched e5');
