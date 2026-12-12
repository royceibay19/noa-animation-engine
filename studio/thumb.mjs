// The thumbnails of a video (videos/<name>/thumb.tsx), one per platform, 1080x1920.
//   node --no-warnings --experimental-strip-types studio\thumb.mjs <video name> [platform,platform,...]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openVideo} from './engine/videos.mjs';
import {openRenderer} from './engine/render.mjs';

const [name, list = 'facebook,tiktok,instagram'] = process.argv.slice(2);
const video = await openVideo(name);
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out', `studio-${name}-thumbs-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
for (const platform of list.split(',')) {
  await (await openRenderer(video.dir, {platform}, 'thumb-index.tsx')).still(0, path.join(dir, `${platform}.png`), {scale: 2});
  console.log(path.join(dir, `${platform}.png`));
}
