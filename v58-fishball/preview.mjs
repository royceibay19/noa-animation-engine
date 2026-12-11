// Still pictures of the looks.  node v58-fishball\preview.mjs [scale]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `fishball-preview-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
for (const [id, name] of [['Cart', '1-si-boyet'], ['Full', '2-kariton'], ['Balls', '3-fishball']]) await r.still(id, 20, path.join(dir, `${name}.png`), {scale: +(process.argv[2] || 1)});
console.log(dir);
