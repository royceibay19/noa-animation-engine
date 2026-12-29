// Finds and reads scene files, with the word times and recording they name.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {problems} from './format.ts';
import {fromV4} from './v4import.ts';

const here = path.dirname(fileURLToPath(import.meta.url)), studio = path.join(here, '..'), SCENES = path.join(here, 'scenes');
export const V4 = path.resolve(studio, '../../noa-engine');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

/** The real file behind a name in a scene file: 'videos/<name>/voice.mp3', or 'v4:narration.mp3'. */
export function fileOf(name, kind) {
  const old = name.startsWith('v4:'), base = old ? path.join(V4, kind === 'speech' ? 'src' : 'public') : path.join(studio, 'videos');
  const file = old ? path.resolve(base, name.slice(3)) : path.resolve(studio, name);
  if (!file.startsWith(base + path.sep)) throw Error(`"${name}" is outside the project folders`);
  if (!fs.existsSync(file)) throw Error(`${kind} file not found: ${name}`);
  return file;
}

export function listScenes() {
  const own = fs.readdirSync(SCENES).filter(f => f.endsWith('.json')).map(f => ({id: f.slice(0, -5), title: read(path.join(SCENES, f)).title, from: 'studio'}));
  const v4 = fs.existsSync(path.join(V4, 'src/episode.json')) ? [{id: 'v4:episode.json', title: 'V4 episode', from: 'v4'}] : [];
  return [...own, ...v4];
}

/** A checked scene file and the words spoken in it. */
export function loadScene(id) {
  if (!listScenes().some(s => s.id === id)) throw Error(`there is no scene file called "${id}"`);
  const doc = id === 'v4:episode.json' ? fromV4(read(path.join(V4, 'src/episode.json'))) : read(path.join(SCENES, `${id}.json`));
  const wrong = problems(doc);
  if (wrong.length) throw Error(`${id} cannot be opened:\n- ${wrong.join('\n- ')}`);
  return {doc, words: doc.speech ? read(fileOf(doc.speech, 'speech')).words : []};
}
