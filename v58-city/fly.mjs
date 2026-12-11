// The camera flies from high above the city down to Boyet's cart, in Full HD.  node v58-city\\fly.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from './render.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `city-fly-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer(), file = path.join(dir, 'city-fly.mp4');
await r.video('Fly', file, {scale: 2});
console.log(file);
