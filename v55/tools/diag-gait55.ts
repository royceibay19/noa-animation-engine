// V5.4 vs V5.5 gait comparison on the same controlled paths. Run from noa-v5-storyboard:
//   node v55/tools/diag-gait55.ts      -> table + v55/verify/gait-compare.json
import fs from 'node:fs';
import {gaitMetrics, PATHS} from './gait-metrics.ts';

const rows: Record<string, unknown>[] = [];
for (const [name, path] of Object.entries(PATHS)) {
  for (const [label, engine, turn] of [['V5.4', 'v54', false], ['V5.5 front-only art', 'v55', false], ['V5.5 turn art', 'v55', true]] as const) {
    const m = gaitMetrics(engine, path, {turn});
    rows.push({path: name, engine: label, ...m});
    console.log(`${name.padEnd(22)} ${label.padEnd(20)} slip max ${String(m.slipPxMax).padStart(6)} px mean ${String(m.slipPxMean).padStart(6)} | arm opp/with leg ${m.armOppositeOwnLeg}/${m.armWithOwnLeg} | arms same/opp dir ${m.armsSameDir}/${m.armsOppositeDir} | facing mismatch ${m.facingMismatch} | stride ${m.strideMean} m ${m.cadenceHz} Hz | minY ${m.minFootWorldY}`);
  }
}
const tired = gaitMetrics('v55', PATHS['walk screen-right'], {turn: true, gait: [{f: 0, style: 'tired'}]});
rows.push({path: 'walk screen-right', engine: 'V5.5 turn art, tired', ...tired});
console.log('tired walk', JSON.stringify(tired));
fs.mkdirSync('v55/verify', {recursive: true});
fs.writeFileSync('v55/verify/gait-compare.json', JSON.stringify(rows, null, 1));
