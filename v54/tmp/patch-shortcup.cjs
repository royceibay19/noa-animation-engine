// one-off patch: short-cup fixes (market / sari-sari staging data, service positions, counter hand-over, MCU action framing,
// count-money target, market contrast). Applies to V5.4 files only.
const fs = require('fs');
const patch = (f, a, b, n = 1) => {let s = fs.readFileSync(f, 'utf8'); const c = s.split(a).length - 1; if (c !== n) throw Error(`${f}: ${c} x ${a.slice(0, 70)}`); fs.writeFileSync(f, s.split(a).join(b));};

// ---- market stall module: depth parameter
patch('v54/env/modules.ts', `export function stall(L: Layout, R: Rand, x: number, z: number, w = 1.8) {
  L.module('stall');
  L.box([x, .82, z], [w, .05, .8], '#9c7a50');
  L.box([x, .41, z + .38], [w, .8, .03], R.pick(['#5d8fbf', '#c45a42', '#e0b648']));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl([x + sx * (w / 2 + .05), 1.15, z + sz * .5], .03, 2.3, '#7d7d76');`,
`export function stall(L: Layout, R: Rand, x: number, z: number, w = 1.8, d = .8) {
  L.module('stall');
  L.box([x, .82, z], [w, .05, d], '#9c7a50');
  L.box([x, .41, z + d / 2 - .02], [w, .8, .03], R.pick(['#5d8fbf', '#c45a42', '#e0b648']));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.cyl([x + sx * (w / 2 + .05), 1.15, z + sz * (d / 2 + .1)], .03, 2.3, '#7d7d76');`);
patch('v54/env/modules.ts', `    L.box([cx, .93, z + .05], [.38, .16, .32], '#b8915c');`, `    L.box([cx, .93, z + .05 * d / .8], [.38, .16, Math.min(.32, d - .12)], '#b8915c');`);
patch('v54/env/modules.ts', `    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, 1.04, z + (k < 3 ? -.04 : .1)], .055, fruit, {shadow: false});`, `    for (let k = 0; k < 6; k++) L.sph([cx + (k % 3 - 1) * .1, 1.04, z + (k < 3 ? -.04 : .1) * d / .8], .055, fruit, {shadow: false});`);
patch('v54/env/modules.ts', "  L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - .45], [x + w / 2 + .1, 1.1, z + .45]);\n  L.collide(`stall-roof@${x.toFixed(1)}`, 'structure', [x - w / 2 - .15, 2.2, z - .65], [x + w / 2 + .15, 2.4, z + .65]);",
  "  L.collide(`stall@${x.toFixed(1)}`, 'furniture', [x - w / 2 - .1, 0, z - d / 2 - .03], [x + w / 2 + .1, 1.1, z + d / 2 + .03]);\n  L.collide(`stall-roof@${x.toFixed(1)}`, 'structure', [x - w / 2 - .15, 2.2, z - d / 2 - .25], [x + w / 2 + .15, 2.4, z + d / 2 + .25]);");

// ---- market family: slim front stall, vendor mark just behind it, darker floor with joints (contrast)
patch('v54/env/families.ts', `  def: def({marks: {left: {pos: [-.8, 0, .35]}, center: {pos: [0, 0, .25]}, right: {pos: [.8, 0, .3]}, background: {pos: [0, 0, -1.45]}, offscreen: {pos: [2.6, 0, .5]}},
    anchors: {stall: {type: 'counter', center: [0, .85, -.7], size: [1.6, .5], access: [[0, 0, -.2], [.6, 0, -.2], [-.6, 0, -.2], [0, 0, -1.4]]}},
    subjects: {stall: [0, 1.05, -.7], market: [0, 1.4, -2]},`,
`  // the front stall is slim (0.5 m): the vendor (just behind it) and a customer (front access) both reach its middle
  def: def({marks: {left: {pos: [-.8, 0, .35]}, center: {pos: [0, 0, .25]}, right: {pos: [.8, 0, .3]}, background: {pos: [0, 0, -.92]}, offscreen: {pos: [2.6, 0, .5]}},
    anchors: {stall: {type: 'counter', center: [0, .85, -.55], size: [1.6, .4], access: [[0, 0, -.2], [.6, 0, -.2], [-.6, 0, -.2], [0, 0, -.92], [.6, 0, -.92], [-.6, 0, -.92]]}},
    subjects: {stall: [0, 1.05, -.55], market: [0, 1.4, -2]},`);
patch('v54/env/families.ts', `    L.box([0, -.02, -2], [24, .04, 16], '#8b8579', {shadow: false}); L.module('market-floor');
    stall(L, R, 0, -.75, 1.9);`, `    L.box([0, -.02, -2], [24, .04, 16], '#6c675d', {shadow: false}); L.module('market-floor');
    for (let x = -6; x <= 6; x += 1.5) L.box([x, -.005, -2], [.04, .01, 16], '#57534b', {shadow: false});   // floor joints (contrast)
    stall(L, R, 0, -.55, 1.9, .5);`);
patch('v54/env/families.ts', `    L.box([.55, .95, -.6], [.2, .12, .2], '#e8e8e8'); L.box([.55, 1.06, -.6], [.24, .02, .24], '#c8ccd0');`, `    L.box([.62, .92, -.55], [.18, .1, .18], '#e8e8e8'); L.box([.62, 1.0, -.55], [.22, .02, .22], '#c8ccd0');`);

// ---- sari-sari: vendor stands just behind the counter (both sides within reach of its middle)
patch('v54/env/families.ts', `background: {pos: [0, 0, -1.35]}, offscreen: {pos: [2.6, 0, .6]}},
    anchors: {counter: {type: 'counter', center: [0, 1.0, -.82], size: [1.5, .22], access: [[0, 0, -.45], [.55, 0, -.45], [-.55, 0, -.45], [0, 0, -1.3]]},`,
  `background: {pos: [0, 0, -1.18]}, offscreen: {pos: [2.6, 0, .6]}},
    anchors: {counter: {type: 'counter', center: [0, 1.0, -.82], size: [1.5, .22], access: [[0, 0, -.45], [.55, 0, -.45], [-.55, 0, -.45], [0, 0, -1.18], [.5, 0, -1.18], [-.5, 0, -1.18]]},`);
patch('v54/world/world.ts', `  sari_sari_store: [{x: 0, z: -1.45, what: 'vendor behind the counter'}],`, `  sari_sari_store: [{x: 0, z: -1.18, what: 'vendor behind the counter'}],`);

// ---- planner helper: service roles behind the counter
fs.appendFileSync('v54/planner/context54.ts', `
/** Service roles stand BEHIND the counter in families whose counter lies between the customer marks and the back mark
 * (market stall, sari-sari window); everyone else keeps the M7 order left / right / center. */
export const SERVICE = /^(vendor|vendors|clerk|cashier|storekeeper|shopkeeper)$/;
export function positions54(roles: string[], explainer: boolean, loc: {marks: Record<string, {pos: number[]}>; anchors: Record<string, {type: string; center: number[]}>}) {
  const front = loc.marks.center.pos[2], back = loc.marks.background.pos[2];
  const behindCounter = Object.values(loc.anchors).some(a => a.type === 'counter' && a.center[2] < front && a.center[2] > back);
  const order = ['left', 'right', 'center']; let k = 0, served = false;
  return roles.map(role => {
    if (explainer) return {role, position: 'center'};
    if (behindCounter && !served && SERVICE.test(role)) {served = true; return {role, position: 'background'};}
    return {role, position: order[k++] ?? 'center'};
  });
}
`);

// ---- fork rules
let k = fs.readFileSync('v54/tools/fork54.mjs', 'utf8');
const rep = (a, b) => {if (!k.includes(a)) throw Error('fork anchor missing: ' + a.slice(0, 60)); k = k.replace(a, b);};
// planner
rep(`import {chooseLocation} from './context54.ts';"],`, `import {chooseLocation, positions54} from './context54.ts';"],`);
const plannerAnchor = `  ["(id === 'riverbank' ? 'rain' : 'clear')",`;
const plannerRules = [
  ["      cast: roles.map((role, i) => ({role, position: explainer ? 'center' : ['left', 'right', 'center'][i] as string})),", "      cast: positions54(roles, explainer, loc),   // V5.4: service roles behind the counter"],
  ["propAction && variant % 2 === 0 ? 'INSERT' : propAction ? 'MS'", "propAction && variant % 2 === 0 ? 'MCU' : propAction ? 'MS'"],
  ["    const subject = textProp && k > 0 ? textProp.id : size === 'INSERT' && propAction ? propAction.target : main;",
   "    // V5.4: an action on a prop is framed hands-and-face (MCU on the prop; staging frames the actor's head with it), never an insert that cuts the actor off\n    const subject = textProp && k > 0 ? textProp.id : (size === 'INSERT' || size === 'MCU') && propAction ? propAction.target : main;"],
  ["        const pid = nearProp(w);\n        if (pid) {",
   "        let pid = verb === 'count-money' ? nearProp(w, ['coin', 'money']) : nearProp(w);\n        if (!pid && verb === 'count-money' && nearProp(w)) {verb = 'inspect'; a.verb = 'inspect'; pid = nearProp(w); note(id, `\"${s.words[w]}\" has no money or coins to count here - shown as inspecting the ${pid}`);}   // V5.4\n        if (pid) {"],
];
rep(plannerAnchor, plannerRules.map(r => '  ' + JSON.stringify(r) + ',').join('\n') + '\n' + plannerAnchor);
// staging
const stageAnchor = `  ["const k = Math.min(.2, short / 2) * (dx >= 0 ? 1 : -1);", "const k = Math.min(.28, short / 2) * (dx >= 0 ? 1 : -1);"],`;
const stageRules = [
  ["          if (dist2(here(), posAt(A[to], a0)) > .9) moveTo(A[to], [here()[0] + (posAt(A[to], a0)[0] < here()[0] ? -.7 : .7), 0, here()[2]], a0, s, `receive ${pid} from ${a.id}`);",
   `          // V5.4: giver and receiver on opposite sides of a counter / stall: each steps to the access point on their own side
          // and the hand-over meets over the counter (nobody walks through it)
          const across = Object.entries(loc.anchors).map(([n, an]) => ({n, ...an})).find(an => (an.type === 'counter' || an.type === 'table') && Math.min(here()[2], posAt(A[to], a0)[2]) < an.center[2] - an.size[1] / 2 && Math.max(here()[2], posAt(A[to], a0)[2]) > an.center[2] + an.size[1] / 2 && [here(), posAt(A[to], a0)].every(p => Math.abs(p[0] - an.center[0]) < an.size[0] / 2 + .6));
          if (across) {
            const acc = (p: V3) => across.access.filter(q => (q[2] < across.center[2]) === (p[2] < across.center[2])).sort((u, v) => dist2(u, p) - dist2(v, p))[0];
            const ga = acc(here()), ra = acc(posAt(A[to], a0));
            if (ga && dist2(here(), ga) > .05) {const arr = moveTo(a, [ga[0], 0, ga[2]], a0, s, \`step to the \${across.n} to hand over \${pid}\`); if (arr > a0) {a1 = Math.max(a1, arr + (a1 - a0)); a0 = arr;}}
            if (ra && dist2(posAt(A[to], a0), ra) > .05) moveTo(A[to], [ra[0], 0, ra[2]], a0, s, \`step to the \${across.n} to receive \${pid}\`);
            report.adjustments.push(\`\${sh.id}: hand-over of \${pid} across the \${across.n}\`);
          } else if (dist2(here(), posAt(A[to], a0)) > .9) moveTo(A[to], [here()[0] + (posAt(A[to], a0)[0] < here()[0] ? -.7 : .7), 0, here()[2]], a0, s, \`receive \${pid} from \${a.id}\`);`],
  ["          const meet = (): V3 => {const r = posAt(A[to], a0), h = here(); return [(h[0] + r[0]) / 2, 1.0 * a.scale, Math.max(h[2], r[2]) + .05];};",
   "          const meet = (): V3 => {const r = posAt(A[to], a0), h = here(); return across ? [(h[0] + r[0]) / 2, across.center[1] + .12, across.center[2]] : [(h[0] + r[0]) / 2, 1.0 * a.scale, Math.max(h[2], r[2]) + .05];};"],
  ["          if (!reachable(a, here(), giveHand, meet(), false) || !reachable(A[to], posAt(A[to], a0), recvHand, meet(), false)) {",
   "          if (across && (!reachable(a, here(), giveHand, meet(), false) || !reachable(A[to], posAt(A[to], a0), recvHand, meet(), false))) report.adjustments.push(`${sh.id}: hand-over of ${pid} across the ${across.n} may be out of reach`);\n          if (!across && (!reachable(a, here(), giveHand, meet(), false) || !reachable(A[to], posAt(A[to], a0), recvHand, meet(), false))) {"],
];
rep(stageAnchor, stageAnchor + '\n' + stageRules.map(r => '  ' + JSON.stringify(r) + ',').join('\n'));
fs.writeFileSync('v54/tools/fork54.mjs', k);
console.log('ok');
