// Pictures of the three turon looks, in a new folder under out/.
//   node v58-turon\preview.mjs [scale]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `turon-preview-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer(), scale = Number(process.argv[2] ?? 2);
for (const [id, name] of [['Stall', '1-tindahan'], ['Wrap', '2-nagbabalot'], ['Plate', '3-turon']]) await r.still(id, 20, path.join(dir, `${name}.png`), {scale});
console.log(dir);
