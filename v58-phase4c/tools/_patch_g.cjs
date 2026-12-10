const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 80)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
// 1. inserts sized by the object's footprint (tight on a wallet / ledger, looser on a scale / piles)
patch('v58-phase4c/tools/director4c.mjs', [
  ["const emo = e => INTENSITY[e] ?? .3;", "import {EXTENTS} from '../rig/metaphor.ts';\nconst emo = e => INTENSITY[e] ?? .3;"],
  ["split = {at: .58, role: 'insert', size: 'CU',", "split = {at: .58, role: 'insert', size: (EXTENTS[f.reveal] && 2 * EXTENTS[f.reveal].hw > .35) ? 'CU' : 'INSERT',"],
]);
// 2. a non-focus FACE is never "allowed to be cropped": it must be fully in or fully out of the frame (hands / body / props may be cropped)
patch('v58-phase4c/rig/planner4c.ts', [["crop: !!run.insert || (!!run.focus && a.id !== run.focus)});", "crop: false});", true]]);
// 3. variation of consecutive same-role beats in one place; the last shot pulls back as a closing
patch('v58-phase4c/tools/story4c.mjs', [
  ["    const feat = features(parent, board.env, prevFeat, len / fps), plan = direct(feat); prevFeat = feat;",
   `    const feat = features(parent, board.env, prevFeat, len / fps), plan = direct(feat);
    if (prevFeat && prevFeat.role === plan.role && prevFeat.env === board.env && !plan.split) {   // same kind of beat twice in a row in one place: vary the view, keep the motivation
      plan.size = plan.size === 'MCU' ? 'MS' : plan.size === 'MS' ? 'MCU' : plan.size; plan.varied = 'alternated composition to avoid two identical shots in a row';
    }
    if (pi === comp.shots.length - 1) {plan.role = 'closing'; plan.size = 'MS'; plan.move = {kind: 'dolly-out', amt: .1, motivation: 'close the story with a slow pull back'}; delete plan.split;}
    feat.role = plan.role; prevFeat = feat;`]]);
// 4. tighter icon ring (renderer) + matching footprint
patch('v58-phase4c/render/props4c.tsx', [["Math.sin(a) * 1.3, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * 1.3 * .6]", "Math.sin(a) * .95, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * .95 * .6]"], ["<group scale={2.2}><Bx p={[0, 0, 0]} s={[.2, .11, .1]} c=\"#a9a59b\" /></group>", "<group scale={1.8}><Bx p={[0, 0, 0]} s={[.2, .11, .1]} c=\"#a9a59b\" /></group>"], ["<group scale={1.6}><Envelope", "<group scale={1.4}><Envelope"], ["<group scale={1.7}><Label p={[0, 0, 0]} w={.2} h={.13}", "<group scale={1.4}><Label p={[0, 0, 0]} w={.2} h={.13}"]]);
patch('v58-phase4c/rig/metaphor.ts', [["icon_ring: {hw: 1.45, hh: .3},", "icon_ring: {hw: 1.2, hh: .3},"]]);
// 5. lighter tunnel vision (restrained lighting)
patch('v58-phase4c/render/fx4c.tsx', [["rgba(8,8,18,.9)", "rgba(8,8,18,.7)"]]);
console.log('patched G');
