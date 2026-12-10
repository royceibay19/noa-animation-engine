// Phase 6 patch D: face point from the actor's real body size (child / elderly / adult), actor scale available to templates,
// hand-over spacing from the smaller actor's reach, hook has a visible questioning gesture, travel anchor = walk start,
// office accepted as a registered (not 4E-enriched) V5.4 environment = warning-level note in the selection check.
const fs = require('fs');
const edit = (f, pairs) => {let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) {if (s.split(a).length !== 2) throw Error(f + ': not unique / missing: ' + a.slice(0, 80)); s = s.replace(a, b);} fs.writeFileSync(f, s);};
edit('syncqc5.mjs', [["if (A.type === 'cut') {const p = poseAt(b, 'lito', f); return [p.root[0], p.root[1] + 1.45, p.root[2]];}",
  "if (A.type === 'cut' || A.type === 'walk') {const id = b.actors.lito ? 'lito' : Object.keys(b.actors)[0], p = poseAt(b, id, f), ba = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * ba.scale * ba.height, p.root[2]];}   // Phase 6: the face point of the planner (1.55 x scale x height), not a fixed adult 1.45 m"]]);
edit('sync5.mjs', [
  ["  if (A.type === 'cut') return start;", "  if (A.type === 'cut') return start;\n  if (A.type === 'walk') {const a = run.scene.actors.find(x => x.id === (A.actor ?? 'lito')), k = a?.path.findIndex((q, j) => j > 0 && Math.hypot(q.x - a.path[j - 1].x, q.z - a.path[j - 1].z) > .01); return k > 0 ? a.path[k - 1].f : null;}   // Phase 6: the first step of a walk"],
]);
edit('compile4f.mjs', [["slots: g.slots, lead: litoRole.role, roleChar});", "slots: g.slots, lead: litoRole.role, roleChar, scaleOf: r => ((opts.actorTemplates ?? {})[r === litoRole.role || !r ? litoRole.character : roleChar(r)]?.scale ?? .8)});"]]);
edit('templates6.mjs', [
  ["const vis = c.slots?.prop && HANDHELD.has(c.slots.prop.visual) ? c.slots.prop.visual : c.slots?.purchase ? 'billfan' : 'envelope4b', gx = S.cx - .35, rx = S.cx + .38;",
   "const vis = c.slots?.prop && HANDHELD.has(c.slots.prop.visual) ? c.slots.prop.visual : c.slots?.purchase ? 'billfan' : 'envelope4b', sc = Math.min(c.scaleOf?.(c.slots?.agent) ?? .8, c.scaleOf?.(c.slots?.target) ?? .8), half = sc < .7 ? .27 : .365, gx = S.cx - half, rx = S.cx + half;   // a child's shorter arm: stand closer"],
  ["anchor: {type: 'cut', what: 'the walk is under way when the beat starts (travel revealed)'},", "anchor: {type: 'walk', actor: 'lito', what: 'the first step of the walk'},"],
  ["actors: [{id: 'lito', x: S.cx, z: S.z, emo: [[0, 'curious']], actions: [mk('look', .05, .45, {target: [S.cx - .8, 1.0, S.z + .6]}), mk('look', .5, 1, {target: [S.cx, 1.05, S.z + 3]})]}], props: [], visuals: [], ve: []};",
   "actors: [{id: 'lito', x: S.cx, z: S.z, emo: [[0, 'curious']], actions: [mk('look', .05, .3, {target: [S.cx - .8, 1.0, S.z + .6]}), mk('react', .3, .7, {kind: 'shrug'}), mk('look', .72, 1, {target: [S.cx, 1.05, S.z + 3]})]}], props: [], visuals: [], ve: []};   // the open question = a questioning shrug"],
]);
edit('envqc4f.mjs', [["const bad = comp.boards.filter(b => !ENV_BY_KEY[b.env] || !FAMILY[b.env] ||", "const plain = comp.boards.filter(b => !ENV_BY_KEY[b.env] && FAMILY[b.env]).map(b => b.shot + ' ' + b.env);   // Phase 6: a registered V5.4 layout that 4E never enriched (office) is allowed and REPORTED\n  const bad = comp.boards.filter(b => !FAMILY[b.env] || (!ENV_BY_KEY[b.env] && !b.semantic) ||"]]);
console.log('patch p6d applied');
