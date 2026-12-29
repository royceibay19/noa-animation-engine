// Renders a scene file: single pictures, or a silent video. (Sound comes with the timeline phase.)
//   node --no-warnings --experimental-strip-types studio\cinematic\render.mjs <scene file> --still <frame>[,<frame>] [--hd]
//   node --no-warnings --experimental-strip-types studio\cinematic\render.mjs <scene file> --video [--from <frame> --to <frame>] [--hd]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {openRenderer} from '../engine/render.mjs';
import {loadScene, V4} from './load.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const openCinema = id => {
  const {doc, words} = loadScene(id);
  return openRenderer(here, {doc, words}, '../cinematic/render-index.tsx', {'@v4': path.join(V4, 'src')}).then(renderer => ({doc, renderer}));
};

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
  else await renderer.video(path.join(dir, 'picture.mp4'), {scale, frameRange: [from, to]});
  console.log(dir);
  process.exit(0);
}
