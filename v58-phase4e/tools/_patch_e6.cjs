const fs = require('fs');
const f = 'v58-phase4e/tools/envqc4e.mjs'; let s = fs.readFileSync(f, 'utf8');
const a = "  return out;\n}\n\n/** Environment manifest";
if (s.split(a).length !== 2) throw Error('anchor');
s = s.replace(a, `  // 7. metaphor orbit never passes in front of the character (found on frames in the first 4E render: a debt item crossed Lito's face; props do not occlude in the box QC)
  const orb = [];
  for (const run of runs) for (const v of run.visuals.filter(v => v.visual === 'icon_ring')) {const p = run.scene.props.find(q => q.id === v.id), front = p.rest[2] + .5 * .6 + .12;
    for (const a of run.scene.actors) for (const q of a.path) if (front >= q.z - .05) orb.push(run.key + ' orbit front z ' + front.toFixed(2) + ' vs ' + a.id + ' z ' + q.z);}
  add('[4E env] metaphor orbit items pass BEHIND the character (never between camera and face / body)', !orb.length, orb.slice(0, 3).join(' | ') || 'orbit front edge behind the actor plane in every metaphor run');
  return out;
}

/** Environment manifest`);
fs.writeFileSync(f, s); console.log('patched e6');
