// A short silent test clip of a video's places and camera moves (videos/<name>/clip.tsx), before the voice is recorded.
//   node --no-warnings --experimental-strip-types studio\clip.mjs <video name> [still seconds,...] [--stills-only]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openVideo} from './engine/videos.mjs';
import {openRenderer} from './engine/render.mjs';

const [name, list = '', flag] = process.argv.slice(2);
const video = await openVideo(name);
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `studio-${name}-clip-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const renderer = await openRenderer(video.dir, {}, 'clip-index.tsx');
for (const s of list.split(',').filter(Boolean)) await renderer.still(Number(s), path.join(dir, `at-${s}.png`), {scale: 1});
if (flag !== '--stills-only') await renderer.video(path.join(dir, `${name}-clip.mp4`), {scale: 2});
console.log(dir);
