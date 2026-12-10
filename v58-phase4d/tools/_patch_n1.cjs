const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4d/rig/metaphor.ts', [["  board: {hw: .13, hh: .1},", "  board: {hw: .145, hh: .11},"]]);
// inset overlap = rectangle overlap between the inset box and the projected BOUNDING BOX of each key object (corner points alone missed an edge crossing a page)
const bboxHit = `
/** Key points grouped per object (id without the ~suffix) -> projected bounding box; true if any box intersects the inset box. */
export function insetHits(keyPts, camOf, box) {
  const by = new Map();
  for (const q of keyPts) {const a = camOf(q.f), pr = project({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]}, q.p); if (pr.depth <= .1) continue; const k = q.f + '|' + q.kind + ':' + q.id.split('~')[0], b = by.get(k) ?? {x0: 9, x1: -9, y0: 9, y1: -9, name: q.kind + ':' + q.id.split('~')[0], f: q.f}; b.x0 = Math.min(b.x0, pr.x); b.x1 = Math.max(b.x1, pr.x); b.y0 = Math.min(b.y0, pr.y); b.y1 = Math.max(b.y1, pr.y); by.set(k, b);}
  const hits = []; for (const b of by.values()) if (b.x1 > box.x0 && b.x0 < box.x1 && b.y1 > box.y0 && b.y0 < box.y1) hits.push(b);
  return hits;
}
`;
let n = fs.readFileSync('v58-phase4d/tools/narr4d.mjs', 'utf8');
n = n.replace("const ORDER = ", bboxHit + "const ORDER = ");
const oldScore = n.slice(n.indexOf("    const score = corner => {"), n.indexOf("    const tried = "));
n = n.replace(oldScore, `    const score = corner => {
      const c = INSET[corner], hit = insetHits(keyPts, f => cams[Math.min(cams.length - 1, f - run.from)], {x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry});
      return {corner, hits: hit.length, what: [...new Set(hit.map(h => h.name))]};
    };
`);
fs.writeFileSync('v58-phase4d/tools/narr4d.mjs', n);
// QC uses the same rule on every frame
patch('v58-phase4d/tools/qc4d.mjs', [
  ["{collect} = await import('../rig/planner4d.ts');", "{collect} = await import('../rig/planner4d.ts'), {insetHits} = await import('./narr4d.mjs');"],
  ["    for (const q of collect(run, b, frames).filter(x => x.key)) {const a = cam4d[s.id].c[q.f - run.from], pr = project({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]}, q.p); if (pr.depth > .1 && Math.abs(pr.x - c.x) < rx && Math.abs(pr.y - c.y) < ry) {over.push(s.id + '@' + (q.f - run.from) + ' ' + q.kind + ':' + q.id); break;}}}",
   "    const h = insetHits(collect(run, b, frames).filter(x => x.key), f => cam4d[s.id].c[f - run.from], {x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry}); if (h.length) over.push(s.id + '@' + (h[0].f - run.from) + ' ' + h[0].name);}"],
  ["'[4D] the narrator inset never covers a face, working hand, key prop, label or metaphor object (checked on EVERY frame of every shot)'", "'[4D] the narrator inset never covers a face, working hand, key prop, label or metaphor object (projected bounding boxes, EVERY frame of every shot)'"],
]);
// frames: sample the middle of the frame interval (toFixed(3) of the frame start rounded up to the NEXT frame)
patch('v58-phase4d/tools/frames4d.mjs', [["const grab = (t, f) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(3),", "const grab = (t, f) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', (t + .5 / fps).toFixed(4),"]]);
console.log('patched n1');
