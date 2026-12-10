const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 80)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4c/rig/planner4c.ts', [
  ["type Pt = {kind: 'face' | 'hand' | 'body' | 'prop'; id: string; f: number; p: V3; key: boolean};", "type Pt = {kind: 'face' | 'hand' | 'body' | 'prop'; id: string; f: number; p: V3; key: boolean; crop?: boolean};"],
  // run.frame = 'face' (reaction close-up: only the focus actor's head must be framed; hands / body / props may be cropped by the frame)
  //             'prop' (insert: faces are not required; the object, its footprint and the working hands are)
  ["key: !run.insert});\n      for (const [dx, dy, nm]", "key: !run.insert && (!run.focus || a.id === run.focus)});\n      for (const [dx, dy, nm]"],
  ["p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert});", "p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert && (!run.focus || a.id === run.focus)});"],
  ["key: hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to)});", "key: run.frame !== 'face' && hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to), crop: run.frame === 'face'});"],
  ["p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false});", "p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false, crop: run.frame === 'face'});"],
  ["key: !v.decor});} catch {/* prop not placed yet */}", "key: !v.decor && run.frame !== 'face', crop: run.frame === 'face'});} catch {/* prop not placed yet */}"],
  ["      if (ex && anchor && !v.decor) for", "      if (ex && anchor && !v.decor && run.frame !== 'face') for"],
  ["      if (v.visual === 'worry_orbit' && anchor) for", "      if (v.visual === 'worry_orbit' && anchor && run.frame !== 'face') for"],
  ["    if (!q.key && nearEdge) off.add('clipped-' + q.kind + ':' + q.id);", "    if (!q.key && nearEdge && !q.crop) off.add('clipped-' + q.kind + ':' + q.id);"],
]);
console.log('patched B');
