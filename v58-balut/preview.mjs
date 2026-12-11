// Renders the two sample pictures of the new look.
//   node --no-warnings v58-balut\preview.mjs <folder>
import fs from 'node:fs';
import path from 'node:path';
import {openRenderer} from './render.mjs';

const dir = path.resolve(process.argv[2]);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
await r.still('Candle', 0, path.join(dir, '1-silaw.png'), {scale: 2});
await r.still('Faces', 0, path.join(dir, '2-mga-mukha.png'), {scale: 2});
console.log('ok ' + dir);
