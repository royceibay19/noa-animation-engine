// Renders the acted scenes (silent, with captions). Add --stills for one picture per line instead.
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/acted.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openRenderer} from '../render.mjs';
import {buildShow} from '../acting.ts';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const show = buildShow(JSON.parse(fs.readFileSync(path.join(here, '../stories/hulog-acted.json'), 'utf8')));
const stills = process.argv.includes('--stills');
const dir = path.join(root, 'out', `stick-acted-${stills ? 'stills-' : ''}${Date.now()}`); fs.mkdirSync(dir, {recursive: true});
const r = await openRenderer();
if (stills) {
  const at = [.9, ...show.scenes.flatMap(s => s.lines.map(l => (l.start + l.end) / 2))];
  for (const [i, t] of at.entries()) await r.still({}, Math.round(t * 30), path.join(dir, `still-${String(i).padStart(2, '0')}.png`), {id: 'NOA-Acted', scale: 1});
} else await r.video({}, path.join(dir, 'acted-scenes-4-5.mp4'), {id: 'NOA-Acted', scale: 2, onProgress: () => {}});
console.log(dir);
