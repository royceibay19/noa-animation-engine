// One picture per place, close-up and wide, for checking. Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/stills.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';
import {ORDER, shotAt, TOUR_SECONDS} from '../barangay.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-barangay-stills-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
const frames = Array.from({length: Math.floor(TOUR_SECONDS * 30)}, (_, f) => ({f, ...shotAt(f / 30)}));
let n = 0;
for (const phase of ['close', 'wide']) for (const k of ORDER) {
  const mine = frames.filter(c => c.spot === k && c.phase === phase);
  await r.still({}, mine[Math.floor(mine.length / 2)].f, path.join(dir, `still-${String(++n).padStart(2, '0')}.png`), {id: 'NOA-Barangay'});
}
console.log(dir);
