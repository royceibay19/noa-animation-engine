// Renders the camera tour of the barangay (no sound).
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/tour.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-barangay-${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
await r.video({}, path.join(dir, 'barangay-tour.mp4'), {id: 'NOA-Barangay', scale: 2, onProgress: () => {}});
console.log(dir);
