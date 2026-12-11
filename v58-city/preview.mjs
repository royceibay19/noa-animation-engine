// Still pictures of the city.  node v58-city\preview.mjs [scale]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `city-preview-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
for (const [id, name] of [['Air', '1-mula-sa-itaas'], ['Street', '2-sa-kalye'], ['Wide', '3-buong-lungsod']]) await r.still(id, 20, path.join(dir, `${name}.png`), {scale: +(process.argv[2] || 1)});
console.log(dir);
