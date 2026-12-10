// Renders cover pictures (1080 x 1920). Add --choices for the three alternative designs, --scene for the loan shop one.
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/thumbnail.mjs [--choices]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-thumbnail-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
const wanted = process.argv.includes('--choices') ? [1, 2, 3].map(n => [`NOA-Thumbnail-${n}`, `thumbnail-${n}.png`]) : process.argv.includes('--scene') ? [['NOA-Thumbnail-Scene', 'thumbnail-scene.png']] : [['NOA-Thumbnail', 'thumbnail.png']];
const r = await openRenderer();
for (const [id, file] of wanted) {
  await r.still({}, 0, path.join(dir, file), {id, scale: 2});
  console.log(path.join(dir, file));
}
