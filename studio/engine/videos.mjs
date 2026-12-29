// The video folders, and checking that the one asked for exists.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {checkVideoFolder} from '../reference/gate.mjs';

const videos = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'videos');

export async function openVideo(name) {
  const names = fs.readdirSync(videos);
  if (!names.includes(name)) throw Error(`there is no video called "${name}". Videos: ${names.join(', ')}`);
  const dir = path.join(videos, name), file = f => pathToFileURL(path.join(dir, f)).href;
  checkVideoFolder(dir); // videos made from a reference need an approved blueprint
  const {story} = await import(file('story.ts'));
  const sfx = fs.existsSync(path.join(dir, 'sfx.mjs')) ? (await import(file('sfx.mjs'))).default : undefined;
  return {name, dir, story, sfx, script: fs.readFileSync(path.join(dir, 'script.txt'), 'utf8').replace(/\r/g, '').split('\n').filter(Boolean).join(' ')};
}
