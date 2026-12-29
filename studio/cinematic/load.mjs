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

export function listScenes(dir = SCENES) {
  const own = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => ({id: f.slice(0, -5), title: read(path.join(dir, f)).title, from: 'studio'}));
  const v4 = fs.existsSync(path.join(V4, 'src/episode.json')) ? [{id: 'v4:episode.json', title: 'V4 episode', from: 'v4'}] : [];
  return [...own, ...v4];
}

/** A checked scene file and the words spoken in it. */
export function loadScene(id, dir = SCENES) {
  if (!listScenes(dir).some(s => s.id === id)) throw Error(`there is no scene file called "${id}"`);
  const doc = id === 'v4:episode.json' ? fromV4(read(path.join(V4, 'src/episode.json'))) : read(path.join(dir, `${id}.json`));
  const wrong = problems(doc);
  if (wrong.length) throw Error(`${id} cannot be opened:\n- ${wrong.join('\n- ')}`);
  return {doc, words: wordsOf(doc)};
}
export const wordsOf = doc => doc.speech ? read(fileOf(doc.speech, 'speech')).words : [];

/** The file name for a title: plain letters, numbers and dashes. */
export function nameFor(title) {
  const name = String(title ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  if (!name || /^(con|prn|aux|nul|com\d|lpt\d)$/.test(name)) throw Error('Give the scene file a name with letters or numbers.');
  return name;
}
/** Writes a checked scene file and gives back its name. `id` is the file that was opened: with the same name it is updated, and the version
 *  before goes to the history folder; with a new name a new file is made. A different scene file is never replaced. */
export function saveScene({id, title, doc}, dir = SCENES) {
  const name = nameFor(title), file = path.join(dir, `${name}.json`), full = {...doc, title: String(title).trim()}, wrong = problems(full);
  if (wrong.length) throw Error(`This cannot be saved:\n- ${wrong.join('\n- ')}`);
  if (full.speech) fileOf(full.speech, 'speech');
  if (full.voice) fileOf(full.voice, 'voice');
  if (fs.existsSync(file)) {
    if (name !== id) throw Error(`There is already a scene file called "${name}". Choose another name.`);
    fs.mkdirSync(path.join(dir, 'history'), {recursive: true});
    fs.copyFileSync(file, path.join(dir, 'history', `${name}-${Date.now()}.json`));
  }
  // written beside it first, so a power cut cannot leave half a file
  fs.writeFileSync(`${file}.part`, JSON.stringify(full, null, 2) + '\n');
  fs.renameSync(`${file}.part`, file);
  return name;
}
