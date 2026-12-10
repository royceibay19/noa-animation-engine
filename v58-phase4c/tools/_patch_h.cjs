const fs = require('fs');
const f = 'v58-phase4c/tools/story4c.mjs'; let s = fs.readFileSync(f, 'utf8');
function once(a, b) { if (s.split(a).length !== 2) throw Error('miss: ' + a.slice(0, 80)); s = s.replace(a, b); }
// plan a moving shot first on a framing with slack, then (before widening the composition) on a slack-free framing so a hold / tiny move can still use the requested composition
once("      for (const sN of [12, 60]) {   // sparse base search first; if the dense check then rejects it, search again on (almost) every frame\n      if (accepted) break;\n      const ra = Object.assign(structuredClone(run), {cropIdle: close, slack: moving ? .05 : 0, sampleN: sN}), base = planShot(ra, size, prevStage);",
  "      for (const [sl, sN] of (moving ? [.05, 0] : [0]).flatMap(x => [12, 60].map(n => [x, n]))) {   // slack framing first, then slack-free; sparse base search first, then (almost) every frame\n      if (accepted) break;\n      const ra = Object.assign(structuredClone(run), {cropIdle: close, slack: sl, sampleN: sN}), base = planShot(ra, size, prevStage);");
once("reasons.push({composition: size, movement: 'static', samples: sN, why:", "reasons.push({composition: size, movement: 'static', samples: sN, slack: sl, why:");
once("reasons.push({composition: size, movement: t.kind + (t.amt ? ' ' + t.amt.toFixed(3) : ''), samples: sN, why: v.fail});", "reasons.push({composition: size, movement: t.kind + (t.amt ? ' ' + t.amt.toFixed(3) : ''), samples: sN, slack: sl, why: v.fail});");
fs.writeFileSync(f, s); console.log('patched H');
