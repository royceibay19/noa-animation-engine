// Renders a scene file: single pictures, or a video with its sound.
//   node --no-warnings --experimental-strip-types studio\cinematic\render.mjs <scene file> --still <frame>[,<frame>] [--hd]
//   node --no-warnings --experimental-strip-types studio\cinematic\render.mjs <scene file> --video [--from <frame> --to <frame>] [--hd]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {openRenderer} from '../engine/render.mjs';
import {loadScene, V4} from './load.mjs';
import {mixOf} from './mix.mjs';
import {safeExec} from '../lib/proc.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const openCinema = id => {
  const {doc, words} = loadScene(id);
  return openRenderer(here, {doc, words}, '../cinematic/render-index.tsx', {'@v4': path.join(V4, 'src')}).then(renderer => ({doc, renderer}));
};

/** Renders a file with its sound into `dir`: video.mp4, and sound.wav on its own. */
export async function renderVideo(doc, renderer, dir, {scale = 1, from = 0, to = doc.durationInFrames - 1, concurrency} = {}) {
  // the sound first: it takes seconds, and a mistake in it should not cost a finished render
  const {file, report} = await mixOf(doc), picture = path.join(dir, 'picture.mp4'), out = path.join(dir, 'video.mp4'), seconds = (to - from + 1) / doc.fps;
  fs.copyFileSync(file, path.join(dir, 'sound.wav'));
  await renderer.video(picture, {scale, frameRange: [from, to], ...(concurrency && {concurrency})});
  safeExec('ffmpeg', ['-v', 'error', '-i', picture, '-ss', String(from / doc.fps), '-t', String(seconds), '-i', file, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(seconds), '-movflags', '+faststart', out]);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, ...rest] = process.argv.slice(2), after = name => {const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1];};
  const stop = message => {console.error(message); process.exit(2);};
  const stills = after('--still')?.split(',').map(Number), scale = rest.includes('--hd') ? 2 : 1;
  if (!id || (!stills && !rest.includes('--video'))) stop('use: render.mjs <scene file> --still <frame,frame> | --video [--from <frame> --to <frame>] [--hd]');
  const {doc, renderer} = await openCinema(id).catch(e => stop(e.message)), last = doc.durationInFrames - 1;
  const [from, to] = [Number(after('--from') ?? 0), Number(after('--to') ?? last)];
  if ([...(stills ?? []), from, to].some(f => !Number.isInteger(f) || f < 0 || f > last) || from > to) stop(`frames go from 0 to ${last}`);
  const dir = path.join(here, '../../out', `cinematic-${id.replace(/[^\w-]+/g, '-')}-${Date.now()}`);
  fs.mkdirSync(dir, {recursive: true});
  if (stills) for (const f of stills) await renderer.still(f / 30, path.join(dir, `frame-${f}.png`), {scale});
  else console.log('sound:', JSON.stringify(await renderVideo(doc, renderer, dir, {scale, from, to})));
  console.log(dir);
  process.exit(0);
}
