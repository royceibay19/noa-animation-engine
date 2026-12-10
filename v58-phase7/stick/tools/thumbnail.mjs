// Renders the cover picture (1080 x 1920).
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/thumbnail.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-thumbnail-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
await (await openRenderer()).still({}, 0, path.join(dir, 'thumbnail.png'), {id: 'NOA-Thumbnail', scale: 2});
console.log(path.join(dir, 'thumbnail.png'));
