const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
const C = 'v58-phase4e/tools/compile4e.mjs';
patch(C, [
  ["import {FAMILY} from '../../v54/env/families.ts';", "import {FAMILY} from '../../v54/env/families.ts';\nimport {trafficFor, ENV4E} from '../env/envdefs4e.ts';   // registers the 4E families (same module in Node and in the renderer bundle)"],
  ["export const ENVKEY = {site: 'flood_control_site/default', office: 'gov_office/office_floor', home: 'family_kitchen/table', store: 'sari_sari_store/default', mind: 'mind_space/default', door: 'barangay_street/doorstep'};",
   "export const ENVKEY = {site: ENV4E.site.key, office: 'gov_office/office_floor', home: ENV4E.home.key, store: ENV4E.store.key, mind: ENV4E.mind.key, door: ENV4E.door.key};"],
  // cycle: smaller pacing footprint (the beat was framed very wide)
  ["const env = 'mind', X = .45, Z = .25,", "const env = 'mind', X = .3, Z = .25,"],
  // store: the vendor now WRITES with a pen on an upright page held in her other hand (same contact mechanism as the budgeting beat)
  ["        {id: 'vendor', char: 'mia', x: vx, z: cz, emo: [[0, 'neutral']], actions: [mk('tap', .66, .96, {target: [vx + .1, .85, cz - .04], hand: 'L', count: 3})]},\n      ],\n      props: [{id: 'book', kind: 'paper', rest: [vx + .12, .8, cz - .05], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],\n      visuals: [{id: 'book', visual: 'board'}],   // upright ruled page (a held ledger seen edge-on read as a dark bar); no ink: the writing is only approximated (flagged)\n      ve: [], flags: ['writing in a HELD ledger is a tap approximation: no surface to write on, no pen contact (unsupported)'],",
   "        {id: 'vendor', char: 'mia', x: vx, z: cz, emo: [[0, 'neutral']], actions: []},\n      ],\n      props: [{id: 'book', kind: 'paper', rest: [vx - .05, .9, cz], heldBy: {actor: 'vendor', hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'pen', kind: 'paper', rest: [vx + .2, .5, cz], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],\n      visuals: [{id: 'book', visual: 'board'}, {id: 'pen', visual: 'pen'}],\n      writes: [{actor: 'vendor', hand: 'R', visual: 'book', onProp: 'book', lo: .4, hi: .98, local: scribbleLocal()}],   // the credit entry: pen-to-paper on the page she holds (4D approximation removed)\n      ve: [], flags: [],"],
  // seated budgeting: the readable labels move to a board on the kitchen wall (environment anchor); table piles become dressing
  ["props: [{id: 'book', kind: 'paper', rest: [bx - .1, .9, bz], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'piles', kind: 'paper', rest: [-.36, .78, -.45]},", "props: [{id: 'book', kind: 'paper', rest: [bx - .1, .9, bz], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'budgetboard', kind: 'paper', rest: ENV4E.home.anchors.wallBoard.p},"],
  ["      visuals: [{id: 'book', visual: 'board'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}, {id: 'pen', visual: 'pen'}],", "      visuals: [{id: 'book', visual: 'board'}, {id: 'budgetboard', visual: 'budget_board', text: c.S.budget}, {id: 'pen', visual: 'pen'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}],\n      staticProps: [{id: 'piles', at: [-.36, .78, -.45]}],"],
  ["      props: [{id: 'scale', kind: 'paper', rest: [-.3, .78, -.35]}], visuals: [{id: 'scale', visual: 'scale4b'}],", "      props: [{id: 'scale', kind: 'paper', rest: [-.3, .78, -.35]}, {id: 'budgetboard', kind: 'paper', rest: ENV4E.home.anchors.wallBoard.p}], visuals: [{id: 'scale', visual: 'scale4b'}, {id: 'budgetboard', visual: 'budget_board', text: c.S.budget}],"],
  // pen strokes: only as many points as fit in the time available (short shots write less; nothing runs past the shot)
  ["      const a = actors.find(x => x.id === w.actor), n = w.local.length, t0 = f(w.lo), per = Math.max(7, Math.floor((Math.min(f(w.hi), endF - 2) - t0 - 14) / n)), arr = [];",
   "      const t0 = f(w.lo), avail = Math.min(f(w.hi), endF - 2) - t0 - 14; w.local = w.local.slice(0, Math.max(2, Math.min(w.local.length, Math.floor(avail / 7))));\n      const a = actors.find(x => x.id === w.actor), n = w.local.length, per = Math.max(7, Math.floor(avail / n)), arr = [];"],
  // semantic time of day + explicit transitions + distant traffic
  ["  groups.forEach((g, i) => {", "  let seenWork = false, lastTod = null;   // 4E: home beats AFTER the character has been at work / been paid take place in the evening; a change of time of day is an explicit fade\n  groups.forEach((g, i) => {"],
  ["    const fam = ENVKEY[spec.env], famId = fam.split('/')[0], f = u => startF + Math.round(u * n);", "    const fam = ENVKEY[spec.env], famId = fam.split('/')[0], f = u => startF + Math.round(u * n);\n    const timeless = spec.env === 'mind', tod = !timeless && spec.env === 'home' && seenWork ? 'night' : 'day'; if (spec.env === 'site') seenWork = true;\n    const timeCut = !timeless && lastTod !== null && tod !== lastTod; if (!timeless) lastTod = tod;"],
  ["lightingEnv: 'street', timeOfDay: 'day', from: startF, to: endF,", "lightingEnv: 'street', timeOfDay: tod, from: startF, to: endF,"],
  ["    env54.runs[id] = {key: fam, seed: hashStr(fam), timeOfDay: 'day', weather: 'clear', vehicles: [], extras: []};", "    env54.runs[id] = {key: fam, seed: hashStr(fam), timeOfDay: tod, weather: 'clear', vehicles: trafficFor(spec.env, startF, endF, hashStr(id)), extras: []};"],
  ["location: {id: famId, layout: 'default', timeOfDay: 'day', weather: 'clear'},", "location: {id: famId, layout: 'default', timeOfDay: tod, weather: 'clear'},"],
  ["lighting: spec.lighting, transitionIn: spec.transitionIn ?? 'cut',", "lighting: spec.lighting, transitionIn: spec.transitionIn ?? (timeCut ? 'fade' : 'cut'),"],
  ["fx: (spec.fx ?? []).map(x => x.type), flags: spec.flags ?? [],", "fx: (spec.fx ?? []).map(x => x.type), flags: spec.flags ?? [], timeOfDay: tod, timeCut,"],
]);
// props: budget board on the wall (big readable labels), smaller icon ring / floor arrows for the cycle beat
patch('v58-phase4e/render/props4e.tsx', [
  ["    case 'stamp_check':", `    case 'budget_board': {   // cork board on the kitchen wall with three labelled envelopes: the budget labels, readable in the wide seated shot
      const names = (v.text ?? 'A|B|C').split('|');
      return <group position={p}><Bx p={[0, 0, 0]} s={[.95, .46, .03]} c="#b88a5a" /><Bx p={[0, 0, .018]} s={[.9, .41, .004]} c="#c89b6a" />
        {names.map((nm, i) => <group key={i} position={[(i - 1) * .3, -.03, .025]}><Bx p={[0, -.03, 0]} s={[.26, .17, .006]} c="#f1ead3" /><Label p={[0, .075, .006]} w={.28} h={.1} text={nm} bg="#2d4a3e" fg="#ffffff" /></group>)}</group>;
    }
    case 'stamp_check':`],
  ["Math.sin(a) * .7, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * .7 * .6]", "Math.sin(a) * .5, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * .5 * .6]"],
  ["R = .8;", "R = .6;"],
]);
patch('v58-phase4e/rig/metaphor.ts', [["icon_ring: {hw: .9, hh: .3},", "icon_ring: {hw: .72, hh: .3},"], ["  board: {hw: .145, hh: .11},", "  board: {hw: .145, hh: .11},\n  budget_board: {hw: .48, hh: .24},"]]);
console.log('patched e1');
