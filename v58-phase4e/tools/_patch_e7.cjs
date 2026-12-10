const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { const n = s.split(a).length - 1; if (n !== 1) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4e/tools/narr4e.mjs', [
  ["const ORDER = ['top-right'", "/** 4E: the key actor's torso is protected too (a lower-corner inset sat on Lito's vest in a reaction close-up of the first 4E render):\n *  for every key face centre, a torso box 0.22 m either side, from the chin down 0.55 m, in the actor's plane. */\nexport function withBody(pts) {\n  const out = [...pts]; for (const q of pts) if (q.kind === 'face' && !q.id.includes('~')) for (const dx of [-.22, .22]) for (const dy of [-.12, -.67]) out.push({...q, kind: 'body', id: q.id + '~b', p: [q.p[0] + dx, q.p[1] + dy, q.p[2]]});\n  return out;\n}\nconst ORDER = ['top-right'"],
  ["const keyPts = collect(run, b, frames).filter(q => q.key), cams = cam4e[s.id].c,", "const keyPts = withBody(collect(run, b, frames).filter(q => q.key)), cams = cam4e[s.id].c,"],
]);
let q = fs.readFileSync('v58-phase4e/tools/qc4e.mjs', 'utf8');
const a = "const h = insetHits(collect(run, b, frames).filter(x => x.key),";
if (q.split(a).length !== 2) throw Error('qc anchor');
q = q.replace(a, "const h = insetHits((await import('./narr4e.mjs')).withBody(collect(run, b, frames).filter(x => x.key)),");
q = q.replace("the narrator inset never covers a face, working hand, key prop, label or metaphor object", "the narrator inset never covers a face, the key actor's torso, a working hand, key prop, label or metaphor object");
fs.writeFileSync('v58-phase4e/tools/qc4e.mjs', q); console.log('patched e7');
