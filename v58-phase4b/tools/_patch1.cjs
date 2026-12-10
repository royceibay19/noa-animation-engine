const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 70)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4b/rig/catalog4b.ts', [['  OCCLUDERS[id] = boxes as never;', `  // solid primitives the colliders omit (chairs, window grilles, shelves, crates): boxes/cylinders tall enough to hide a hand or prop
  for (const p of L.prims) {
    if (p.t === 'sph' || p.shadow === false || p.glow) continue;
    const top = p.p[1] + p.s[1] / 2, bot = p.p[1] - p.s[1] / 2, cx = p.p[0], cz = p.p[2];
    if (top < .25 || bot > 2.4 || Math.min(p.s[0], p.s[2]) < .015 || Math.max(p.s[0], p.s[1], p.s[2]) > 9 || cx < -7 || cx > 7 || cz < -6 || cz > 6) continue;
    boxes.push({name: 'prim@' + p.p.map(x => +x.toFixed(2)).join(','), c: [...p.p] as [number, number, number], s: p.t === 'cyl' ? [p.s[0], p.s[1], p.s[0]] : [...p.s] as [number, number, number], role: 'storage'} as never);
  }
  OCCLUDERS[id] = boxes as never;`]]);
patch('v58-phase4b/rig/planner4b.ts', [["      pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: true});", "      pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: true});\n      for (const [dx, dy, nm] of [[-.2, 0, 'L'], [.2, 0, 'R'], [0, .22, 'T']] as [number, number, string][]) pts.push({kind: 'face', id: a.id + '~' + nm, f, p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: true});   // head edges + hat: a half-cropped head must fail"]]);
patch('v58-phase4b/render/props4b.tsx', [["if (ve('gone', 0) > .5) return null;", "if (ve('gone', 0) > .5) return <group />;"],
  ["const c = ve('close', 0), R = 1.05 - .5 * c, sc = .9 + .9 * c;", "const c = ve('close', 0), R = 1.0 - .35 * c, sc = .8 + .6 * c;"],
  ["position={[Math.cos(a) * R, Math.sin(t * 1.3 + i) * .06 + (i % 2 ? .12 : -.1), Math.sin(a) * R * .55]} scale={sc}>", "position={[Math.cos(a) * R, Math.sin(t * 1.3 + i) * .06 + (i % 2 ? .22 : -.18), -Math.abs(Math.sin(a)) * R * .6 - .25]} scale={sc}>"],
  ['<Label p={[0, 0, 0]} w={1.6} h={.34} text={v.text ?? \'\'} bg="#1f2a44" fg="#ffe45b" />', '<Label p={[0, 0, 0]} w={1.05} h={.26} text={v.text ?? \'\'} bg="#1f2a44" fg="#ffe45b" />']]);
patch('v58-phase4b/render/fx4b.tsx', [["bottom: 120, display: 'flex', justifyContent: 'center', gap: 22,", "bottom: 70, display: 'flex', justifyContent: 'center', gap: 10,"],
  ["fontSize: 34, padding: '14px 26px', borderRadius: 40,", "fontSize: 19, padding: '7px 14px', borderRadius: 30, whiteSpace: 'nowrap',"],
  ["left: 40, bottom: 150, opacity: k, transform: `translateX(${(1 - k) * -60}px)`, background: '#111d', color: '#ffe45b', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 46, padding: '10px 26px', borderLeft: '10px solid #ffe45b'", "left: 24, bottom: 90, opacity: k, transform: `translateX(${(1 - k) * -40}px)`, background: '#111d', color: '#ffe45b', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 26, padding: '6px 14px', borderLeft: '6px solid #ffe45b'"]]);
patch('v58-phase4b/tools/qc4b.mjs', [["const NEG = new Set(['empty-wallet',", "const NEG = new Set(['work', 'empty-wallet',"], ['const SMILE_MOUTH = 170;', 'const SMILE_MOUTH = 165;'],
  ['(neutral 171, hopeful 181, happy 185; sad 158, determined 169)', '(neutral 171, determined 169 and hopeful 181 render as visible smiles; sad/fear 158 do not)'],
  ['Lito mouth curve <= 170 on all negative beats', 'Lito mouth curve <= 165 (no visible smile) on all negative beats']]);
patch('v58-phase4b/tools/compile4b.mjs', [["bills: 'BILYAHE|PAGKAIN'", "bills: 'BAYARIN|PAGKAIN'"],
  ["emo: [[0, tired ? 'neutral' : 'determined'], [.7, tired ? 'sad' : 'determined']]", "emo: [[0, 'sad']]"],
  ["emo: [[0, 'determined'], [.5, 'sad']], actions: [mk('look', .1, .5, {target: [cx, 1.9, cz - .4]})", "emo: [[0, 'sad']], actions: [mk('look', .1, .5, {target: [cx, 1.9, cz - .4]})"],
  ["emo: [[0, 'sad'], [.4, 'determined'], [.78, 'sad']]", "emo: [[0, 'sad']]"]]);
let s = fs.readFileSync('v58-phase4b/tools/compile4b.mjs', 'utf8');
const bi = s.indexOf('  borrow(c) {'), bj = s.indexOf('  cycle(c) {');
s = s.slice(0, bi) + `  borrow(c) {   // both stand OUTSIDE the store window (no grille between them and the camera); the vendor keeps the credit ledger and writes in it
    const env = 'store', k = ENVKEY.store, [cx, cz] = mark(k, 'center'), vx = cx + .35;
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true,
      actors: [
        {id: 'lito', x: cx - .4, z: cz, emo: [[0, 'sad']], actions: [mk('look', 0, .12, {target: 'vendor'}), mk('hesitate', .12, .4, {target: 'vendor', hand: 'R'}), mk('offer', .42, .72, {to: 'vendor', hand: 'R'})]},
        {id: 'vendor', char: 'mia', x: vx, z: cz, emo: [[0, 'neutral']], actions: [mk('tap', .66, .96, {target: [vx + .1, .85, cz - .04], hand: 'L', count: 3})]},
      ],
      props: [{id: 'book', kind: 'paper', rest: [vx + .12, .8, cz - .05], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'book', visual: 'ledger'}],
      ve: [{prop: 'book', key: 'lines', u: .66, to: 6, ramp: .3}],
    };
  },
` + s.slice(bj);
fs.writeFileSync('v58-phase4b/tools/compile4b.mjs', s);
patch('v58-phase4b/tools/compile4b.mjs', [
  ["const env = 'home', [cx, cz] = mark(ENVKEY.home, 'right'), x = cx + .5, z = cz, v = c.occ;", "const env = 'home', [cx, cz] = mark(ENVKEY.home, 'right'), x = cx + .5, z = cz + 1.4, v = c.occ;   // in front of the chairs, table behind them"],
  ["props: [{id: 'money', kind: 'paper', rest: [x - .3, .8, z - .1], heldBy: {actor: 'lito', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],", "props: [{id: 'money', kind: 'paper', rest: [x - .3, .8, z - .1], heldBy: {actor: 'lito', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}, {id: 'debts', kind: 'paper', rest: [x + .6, .8, z - .1], heldBy: {actor: 'creditor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],"],
  ["      staticProps: [{id: 'debts', at: [.5, .79, -.4]}],\n", ''],
  ["mk('look', .42, .75, {target: [.5, .85, -.4]})", "mk('look', .42, .75, {target: [x + .45, .95, z]})"]]);
patch('v58-phase4b/tools/make-scene4b.cjs', [["fs.mkdirSync(dst, { recursive: true });", "s = once(s, \"case 'mind_space': return <MindSpace />;\", \"case 'mind_space': return <><MindSpace /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]}><circleGeometry args={[60, 40]} /><meshBasicMaterial color=\\\"#1c2034\\\" /></mesh></>;\");\nfs.mkdirSync(dst, { recursive: true });"]]);
console.log('patched');
