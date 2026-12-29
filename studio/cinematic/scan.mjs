// Reads the project's real files and compares them with what the studio offers: which assets there are, which are missing, new or double.
//   node --no-warnings --experimental-strip-types studio\cinematic\scan.mjs        prints the report
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {groupOf, OFFERED, titleOf} from './library.ts';
import {listScenes, loadScene, fileOf, V4} from './load.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), studio = path.join(here, '..'), parts = path.join(studio, 'parts');
export const PREVIEWS = path.join(here, 'previews');
const ts = createRequire(path.join(V4, 'node_modules/noop.js'))('typescript');
const text = f => fs.readFileSync(f, 'utf8'), sha = data => crypto.createHash('sha1').update(data).digest('hex').slice(0, 16);
const slash = f => f.split(path.sep).join('/');
/** The file a picture of an asset is kept in. */
export const previewFile = name => path.join(PREVIEWS, name.replace(/\.\w+$/, '').replace(/[^\w-]+/g, '-') + '.webp');

/** Parts that are tools or belong to one video, so they cannot be put in a scene by themselves. Everything else that is found and not offered is reported as new. */
const TOOLS = {
  base3d: 'building block', cards: 'building block', kit: 'camera and title tool', film: 'camera effect', hook: 'opening of a video', looks: 'light', person3d: 'draws the 3D cast', set: 'building block', stage: 'draws the picture', thumbclose: 'thumbnail', thumbframe: 'thumbnail',
  crowds: 'crowd of one video', 'props/base': 'building block', 'places/kit3d': 'building block', 'props/sky': 'sky and weather of a place', 'props/life': 'moving traffic and effects', 'food/banana#Shine': 'building block',
  'props/cars#Wheel': 'part of the car', 'props/cars#Cockpit': 'view from the driver seat', 'props/city#Strata': 'ground layers of one video', 'places/champorado#Sea': 'sea around the small galleon', 'places/galleon#Sea': 'part of the galleon', 'places/galleon#Islands': 'part of the galleon',
  'props/nature#Block': 'building block', 'props/nature#Pole': 'building block', 'props/nature#Egg': 'building block', 'props/nature#Horizon': 'part of the countryside', 'props/nature#Husk': 'effect of one video', 'props/nature#Water': 'needs a sky to mirror', 'props/nature#Motes': 'dust in the light', 'props/office#Stamp': 'flat sticker',
};
const toolOf = name => TOOLS[name] ?? TOOLS[name.split('#')[0]];

const parsed = new Map();
/** The exported parts of one source file, with the comment above each. Kept until the file changes. */
function exportsOf(file) {
  const {mtimeMs, size} = fs.statSync(file), key = `${mtimeMs},${size}`, was = parsed.get(file);
  if (was?.key === key) return was.found;
  const code = text(file), source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), found = [];
  for (const s of source.statements) {
    if (!s.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    const about = (ts.getJSDocCommentsAndTags(s).map(d => ts.getTextOfJSDocComment(d.comment)).filter(Boolean).pop() ?? '').trim(), line = source.getLineAndCharacterOfPosition(s.getStart()).line + 1;
    const put = (id, body, kind) => found.push({id, about, line, code: body.getText(source), kind});
    if (ts.isFunctionDeclaration(s) && s.name) put(s.name.text, s, 'function');
    if (ts.isTypeAliasDeclaration(s)) put(s.name.text, s, 'type');
    if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (d.initializer) put(d.name.getText(source), d, ts.isArrowFunction(d.initializer) ? 'function' : 'value');
  }
  parsed.set(file, {key, found});
  return found;
}
const under = (dir, keep) => fs.existsSync(dir) ? fs.readdirSync(dir, {recursive: true, withFileTypes: true}).filter(e => e.isFile() && keep(e.name)).map(e => path.join(e.parentPath, e.name)).sort() : [];

/** The studio's own parts: what is drawn (capital letter) and what is painted. */
function studioParts() {
  const drawn = new Map(), painted = new Map();
  for (const file of [...under(parts, n => n.endsWith('.tsx')), path.join(studio, 'lib/tex.ts')]) {
    const where = slash(path.relative(studio, file)), stem = where.replace(/^parts\//, '').replace(/\.tsx?$/, '');
    for (const e of exportsOf(file)) {
      const one = {...e, file, where: `studio/${where}`};
      if (e.kind === 'function' && /^[A-Z]/.test(e.id) && where.endsWith('.tsx')) drawn.set(`${stem}#${e.id}`, one);
      else if (e.kind === 'function' && e.id !== 'paint' && /\bpaint\(/.test(e.code)) painted.set(`${stem}#${e.id}`, one);
    }
  }
  return {drawn, painted};
}
/** V4 keeps its assets in lists of names inside its files. */
function v4Parts() {
  const src = path.join(V4, 'src'), out = new Map();
  const list = (file, id, prefix, about) => {
    const full = path.join(src, file), e = fs.existsSync(full) && exportsOf(full).find(x => x.id === id);
    if (e) for (const [, name] of e.code.matchAll(/'(\w+)'/g)) if (name !== 'none') out.set(prefix + name, {about, line: e.line, code: '', file: full, where: `noa-engine/src/${file}`});
  };
  const single = (file, ids, prefix) => {const full = path.join(src, file); if (fs.existsSync(full)) for (const e of exportsOf(full)) if (ids.test(e.id) && e.kind === 'function') out.set(prefix + e.id, {about: e.about, line: e.line, code: '', file: full, where: `noa-engine/src/${file}`});};
  const quoted = (file, names, prefix, keys = false) => {
    const full = path.join(src, file), code = fs.existsSync(full) ? text(full) : '';
    for (const name of names) {const at = code.search(keys ? new RegExp(`^\\s*${name}:`, 'm') : new RegExp(`['"]${name}['"]`)); if (at >= 0 && !out.has(prefix + name)) out.set(prefix + name, {about: '', line: code.slice(0, at).split('\n').length + (keys ? 1 : 0), code: '', file: full, where: `noa-engine/src/${file}`});}
  };
  list('environments/procedural/ObjectLibrary.tsx', 'ObjectType', 'v4:object/', 'From V4\'s object library.');
  list('environments/procedural/DetailedAssets.tsx', 'DetailedAssetType', 'v4:detail/', 'A small detail V4 puts in its rooms.');
  list('Props.tsx', 'PropType', 'v4:hold/', 'Made to be held in a V4 character\'s hand.');
  single('environments/furniture/Furniture.tsx', /./, 'v4:furniture/');
  single('environments/sets/ClassroomSet.tsx', /^Student/, 'v4:furniture/');
  const bare = (kind, start = 'v4:') => OFFERED[kind].filter(n => n.startsWith(start)).map(n => n.slice(start.length));
  quoted('Environment.tsx', bare('place'), 'v4:');
  // V4 only changes the dressing for these
  quoted('environments/procedural/SceneDressing.tsx', bare('place'), 'v4:');
  quoted('characters/core/CharacterRegistry.ts', bare('character'), 'v4:', true);
  quoted('environments/core/ToonMaterial.tsx', bare('material', 'v4:toon/'), 'v4:toon/', true);
  // the grey room is what V4 draws for any other name
  const room = path.join(src, 'Environment.tsx');
  if (fs.existsSync(room)) out.set('v4:plain', {about: 'The grey room V4 draws for any place it does not know.', line: 10, code: '', file: room, where: 'noa-engine/src/Environment.tsx'});
  return out;
}

const hashed = new Map();
function hashOf(file) {
  const {mtimeMs, size} = fs.statSync(file), key = `${mtimeMs},${size}`, was = hashed.get(file);
  if (was?.key === key) return was.hash;
  const hash = sha(fs.readFileSync(file)); hashed.set(file, {key, hash});
  return hash;
}
/** Rendered rooms and cut-outs that the videos stand their characters in. */
const pictures = () => {const dir = path.join(studio, 'videos'); return under(dir, n => /\.(png|jpe?g|webp)$/i.test(n)).filter(f => path.basename(path.dirname(f)) === 'plates');};

export const readIndex = () => {try {return JSON.parse(text(path.join(PREVIEWS, 'index.json')));} catch {return {};}};

/** The inventory. `dir` is the folder of scene files, `offered` what the studio can draw; a test gives its own. */
export function scan(dir = undefined, offered = OFFERED) {
  const {drawn, painted} = studioParts(), v4 = v4Parts(), index = readIndex(), assets = [], missing = [];
  // the characters: a list of names in the file that draws them
  const cast = new Map();
  for (const [where, id] of [['lib/toon.ts', 'Who'], ['videos/handaan/cast.ts', 'Name']]) {
    const file = path.join(studio, where), list = exportsOf(file).find(e => e.id === id);
    for (const [, name] of list?.code.matchAll(/'(\w+)'/g) ?? []) cast.set(name, {file, where: `studio/${where}`, line: list.line, code: '', about: ''});
  }
  const find = (name, kind) => name.startsWith('v4:') ? v4.get(name) : kind === 'character' ? cast.get(name) : kind === 'texture' ? painted.get(name) : drawn.get(name);
  const put = (name, kind, at, more = {}) => {
    const kept = index[name], shot = !!kept && fs.existsSync(previewFile(name));
    assets.push({name, kind, title: titleOf(name), group: groupOf(name, kind), file: at.where, line: at.line, about: at.about, preview: shot ? kept.hash : '', old: shot && kept.hash !== hashOf(at.file), ...(kept?.box && {box: kept.box}), ...more});
  };
  for (const [kind, names] of Object.entries(offered)) for (const name of names) {
    const at = find(name, kind);
    if (at) put(name, kind, at); else missing.push(`${titleOf(name)}: the studio offers "${name}", but no file has it`);
  }
  // which parts are covered with which painted surface: only what a part itself uses, not what is inside another part it draws
  for (const a of assets) if (a.kind === 'texture') {
    const word = new RegExp(`\\b${a.name.split('#')[1]}\\(`);
    a.usedBy = assets.filter(b => ['prop', 'place'].includes(b.kind) && !b.name.startsWith('v4:') && word.test(drawn.get(b.name)?.code ?? '')).map(b => b.title);
  }
  const files = pictures(), sizes = new Map();
  for (const f of files) {
    const name = `videos/${slash(path.relative(path.join(studio, 'videos'), f))}`;
    put(name, 'picture', {file: f, where: `studio/${name}`, line: 0, about: ''});
    const size = fs.statSync(f).size; sizes.set(size, [...sizes.get(size) ?? [], f]);
  }
  const copies = [];
  for (const same of sizes.values()) if (same.length > 1) {
    const by = new Map(); for (const f of same) by.set(hashOf(f), [...by.get(hashOf(f)) ?? [], slash(path.relative(studio, f))]);
    copies.push(...[...by.values()].filter(l => l.length > 1));
  }
  // two names for one drawing: their pictures are the same to the last dot
  const looks = new Map();
  for (const a of assets) if (a.preview && ['place', 'prop', 'character'].includes(a.kind)) {const h = hashOf(previewFile(a.name)); looks.set(h, [...looks.get(h) ?? [], a.title]);}
  const twins = [...looks.values()].filter(l => l.length > 1);
  // one word for different drawings, for example a Jar in two files
  const names = new Map();
  for (const a of assets) if (['prop', 'place'].includes(a.kind)) {const id = a.name.split(/[#/]/).pop().toLowerCase(); names.set(id, [...names.get(id) ?? [], a.title]);}
  const shared = [...names.values()].filter(l => l.length > 1), offer = new Set(assets.map(a => a.name));
  const fresh = [...drawn].filter(([name]) => !offer.has(name) && !toolOf(name)).map(([name, e]) => ({name, title: titleOf(name), file: e.where, line: e.line}));
  for (const [name, at] of cast) if (!offer.has(name)) fresh.push({name, title: titleOf(name), file: at.where, line: at.line});
  for (const s of listScenes(dir)) {
    try {const {doc} = loadScene(s.id, dir); if (doc.voice) fileOf(doc.voice, 'voice');} catch (e) {missing.push(`Scene file "${s.title}": ${e.message}`);}
  }
  return {assets, missing, fresh, shared, copies, twins, tools: [...drawn.keys()].filter(n => !offer.has(n) && toolOf(n)).length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {assets, missing, fresh, shared, copies, twins, tools} = scan(), show = (title, list) => console.log(`${title}: ${list.length || 'none'}${list.map(l => `\n  - ${l}`).join('')}`);
  for (const kind of [...new Set(assets.map(a => a.kind))]) console.log(`${kind}: ${assets.filter(a => a.kind === kind).length}`);
  show('missing', missing); show('found but not offered yet', fresh.map(f => `${f.name} (${f.file}:${f.line})`));
  show('same name, different drawing', shared.map(l => l.join(' / '))); show('one drawing under two names', twins.map(l => l.join(' = '))); show('identical picture files', copies.map(l => l.join(' = ')));
  show('without an up-to-date preview', assets.filter(a => !a.preview || a.old).map(a => a.name)); console.log(`building blocks left out: ${tools}`);
}
