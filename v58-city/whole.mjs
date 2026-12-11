// Pictures of the whole city.  node v58-city\\whole.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `city-whole-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
for (const [id, name] of [['Whole', '1-buong-lungsod'], ['Map', '2-mapa']]) await r.still(id, 20, path.join(dir, `${name}.png`), {scale: 1.5});
console.log(dir);
