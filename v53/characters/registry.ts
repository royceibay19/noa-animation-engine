// V5.3 persistent character registry. One JSON file per custom character in <dir>/library/<id>.json, never deleted
// or rewritten in place except to APPEND a version, an approval or a preview record. Built-ins (Noa + V4 cast) live
// in code and are read-only. Default dir: v53/characters (override with NOA53_CHAR_DIR, used by the tests).
//   stable id   : chosen once from the first name (slug), never changes (renaming keeps the id)
//   unique name : case- and accent-insensitive, across built-ins and custom characters
//   versions    : every edit appends {version, at, profile, note}; approvals and previews are per version
//   selection   : <dir>/selection.json = the pool automatic casting may use (empty = every approved custom character)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateProfile, SKIN_TONES, HAIR_COLORS, SCHEMA_VERSION} from './schema.ts';
import type {AnyProfile, Profile} from './schema.ts';
import {BUILTINS, BUILTIN_IDS} from './builtins.ts';
import {PRESETS} from './presets.ts';

export class CharacterError extends Error {}
export const DEFAULT_DIR = process.env.NOA53_CHAR_DIR ? path.resolve(process.env.NOA53_CHAR_DIR) : path.dirname(fileURLToPath(import.meta.url));

export type Version = {version: number; at: string; profile: AnyProfile; note?: string; approval?: {at: string; by: string} | null; previews?: string[]; renamedTo?: string};
export type Entry = {schema: number; id: string; name: string; builtin: boolean; createdAt: string; versions: Version[]};
export type Resolved = {id: string; name: string; builtin: boolean; version: number; profile: AnyProfile; approved: boolean; approval: {at: string; by: string} | null; sha256: string};

export const nameKey = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const slug = (n: string) => nameKey(n).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
const canon = (o: unknown): string => Array.isArray(o) ? `[${o.map(canon).join(',')}]` : o && typeof o === 'object' ? `{${Object.keys(o).sort().map(k => `${JSON.stringify(k)}:${canon((o as any)[k])}`).join(',')}}` : JSON.stringify(o);
export const profileHash = (p: AnyProfile) => crypto.createHash('sha256').update(canon(p)).digest('hex');
const now = () => new Date().toISOString();

export function validName(n: unknown): string | null {
  if (typeof n !== 'string') return 'name must be text';
  const t = n.normalize('NFC').trim();
  if (t.length < 2 || t.length > 24) return `name must be 2-24 characters (got ${t.length})`;
  if (!/^[\p{L}][\p{L}\p{M} .'\-]*$/u.test(t)) return 'name may only contain letters, spaces, dots, hyphens and apostrophes, starting with a letter';
  return null;
}

const libDir = (dir: string) => path.join(dir, 'library');
const fileOf = (dir: string, id: string) => path.join(libDir(dir), `${id}.json`);
function readEntry(file: string): Entry {
  let e: Entry;
  try {e = JSON.parse(fs.readFileSync(file, 'utf8'));} catch (x) {throw new CharacterError(`character file ${file} is not valid JSON (${(x as Error).message}); fix or move it - nothing was changed`);}
  const bad: string[] = [];
  if (!e || typeof e !== 'object') bad.push('not an object');
  else {
    if (e.schema !== SCHEMA_VERSION) bad.push(`schema ${e.schema} (expected ${SCHEMA_VERSION})`);
    if (typeof e.id !== 'string' || e.id !== path.basename(file, '.json')) bad.push(`id "${e.id}" does not match the file name`);
    if (validName(e.name)) bad.push(validName(e.name)!);
    if (!Array.isArray(e.versions) || !e.versions.length) bad.push('no versions');
    else e.versions.forEach((v, i) => {
      if (v.version !== i + 1) bad.push(`version ${i + 1} is numbered ${v.version}`);
      const pe = validateProfile(v.profile, PRESETS); if (pe.length) bad.push(`version ${v.version}: ${pe.join('; ')}`);
    });
  }
  if (bad.length) throw new CharacterError(`character file ${file} is invalid: ${bad.join('; ')}. Fix or move the file - production will not guess.`);
  return {...e, builtin: false};
}
function writeEntry(dir: string, e: Entry, create = false) {
  fs.mkdirSync(libDir(dir), {recursive: true});
  const tmp = fileOf(dir, e.id) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({...e, builtin: undefined}, null, 2));
  if (create && fs.existsSync(fileOf(dir, e.id))) {fs.unlinkSync(tmp); throw new CharacterError(`character id ${e.id} already exists`);}
  fs.renameSync(tmp, fileOf(dir, e.id));
}

export function listAll(dir = DEFAULT_DIR): Entry[] {
  const builtins: Entry[] = BUILTINS.map(b => ({schema: SCHEMA_VERSION, id: b.id, name: b.name, builtin: true, createdAt: b.approval.at, versions: [{version: 1, at: b.approval.at, profile: b.profile, approval: b.approval, note: 'built in (read-only)'}]}));
  const files = fs.existsSync(libDir(dir)) ? fs.readdirSync(libDir(dir)).filter(f => f.endsWith('.json')).sort() : [];
  const custom = files.map(f => readEntry(path.join(libDir(dir), f)));
  const seen = new Map<string, string>();
  for (const e of [...builtins, ...custom]) {
    const k = nameKey(e.name);
    if (seen.has(k)) throw new CharacterError(`two characters share the name "${e.name}" (${seen.get(k)} and ${e.id}); rename one with the creator`);
    seen.set(k, e.id);
  }
  return [...builtins, ...custom];
}

const toResolved = (e: Entry, v: Version): Resolved => ({id: e.id, name: e.name, builtin: e.builtin, version: v.version, profile: v.profile, approved: !!v.approval, approval: v.approval ?? null, sha256: profileHash(v.profile)});

/** Close matches for an unknown reference (edit distance on names / ids). */
function suggest(ref: string, all: Entry[]) {
  const d = (a: string, b: string) => {const m = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length];};
  const k = nameKey(ref);
  return all.map(e => ({e, s: Math.min(d(k, nameKey(e.name)), d(k, e.id))})).filter(x => x.s <= Math.max(2, Math.floor(k.length / 3))).sort((a, b) => a.s - b.s).slice(0, 3).map(x => `${x.e.name} (${x.e.id})`);
}

/** Resolve "id", "Name" or "id@version". Unknown names are an actionable error - never a default character. */
export function resolve(ref: string, dir = DEFAULT_DIR, all = listAll(dir)): Resolved {
  const m = String(ref).trim().match(/^(.*?)(?:@v?(\d+))?$/)!;
  const key = nameKey(m[1]);
  const e = all.find(x => x.id === m[1].trim().toLowerCase()) ?? all.find(x => nameKey(x.name) === key);
  if (!e) {
    const s = suggest(m[1], all);
    throw new CharacterError(`unknown character "${m[1].trim()}".${s.length ? ` Did you mean: ${s.join(', ')}?` : ''} Known: ${all.map(x => x.id).join(', ')}. Create it with make-characters-v53.cmd create, or list them with make-characters-v53.cmd list.`);
  }
  const v = m[2] ? e.versions.find(x => x.version === Number(m[2])) : e.versions.at(-1);
  if (!v) throw new CharacterError(`character ${e.id} has no version ${m[2]} (versions 1-${e.versions.length})`);
  return toResolved(e, v);
}

function checkNewName(name: string, all: Entry[], selfId?: string) {
  const err = validName(name); if (err) throw new CharacterError(err);
  const clash = all.find(e => nameKey(e.name) === nameKey(name) && e.id !== selfId);
  if (clash) throw new CharacterError(`the name "${name}" is already used by ${clash.name} (${clash.id}); names must be unique`);
}
function checkProfile(p: unknown) {
  const e = validateProfile(p, PRESETS);
  if (e.length) throw new CharacterError('invalid character profile:\n  - ' + e.join('\n  - '));
}

export function create(name: string, profile: Profile, note = 'created', dir = DEFAULT_DIR): Resolved {
  const all = listAll(dir);
  checkNewName(name, all); checkProfile(profile);
  let id = slug(name) || 'character';
  if (BUILTIN_IDS.includes(id) || all.some(e => e.id === id)) {let k = 2; while (all.some(e => e.id === `${id}-${k}`) || BUILTIN_IDS.includes(`${id}-${k}`)) k++; id = `${id}-${k}`;}
  const e: Entry = {schema: SCHEMA_VERSION, id, name: name.normalize('NFC').trim(), builtin: false, createdAt: now(), versions: [{version: 1, at: now(), profile, note, approval: null, previews: []}]};
  writeEntry(dir, e, true);
  return toResolved(e, e.versions[0]);
}

function loadCustom(id: string, dir: string, verb: string): Entry {
  const all = listAll(dir), r = resolve(id, dir, all), e = all.find(x => x.id === r.id)!;
  if (e.builtin) throw new CharacterError(`${e.name} (${e.id}) is a built-in approved design and cannot be ${verb}. ${e.id === 'noa' ? "Noa's look is fixed." : `Use "duplicate ${e.id} --name=..." to make an editable copy.`}`);
  return e;
}

/** New version with a changed profile (and/or a new display name). Approval resets: the new version needs a preview + approval. */
export function edit(id: string, change: {profile?: Profile; name?: string}, note = 'edited', dir = DEFAULT_DIR): Resolved {
  const e = loadCustom(id, dir, 'edited');
  const prof = change.profile ?? (e.versions.at(-1)!.profile as Profile);
  checkProfile(prof);
  if (change.name) checkNewName(change.name, listAll(dir), e.id);
  if (!change.name && profileHash(prof) === profileHash(e.versions.at(-1)!.profile)) throw new CharacterError('nothing changed - no new version written');
  const v: Version = {version: e.versions.length + 1, at: now(), profile: prof, note, approval: null, previews: [], ...(change.name ? {renamedTo: change.name} : {})};
  const next = {...e, name: change.name ? change.name.normalize('NFC').trim() : e.name, versions: [...e.versions, v]};
  writeEntry(dir, next);
  return toResolved(next, v);
}

/** Editable copy. Custom -> same profile. V4 cast -> nearest custom options (look is similar, not pixel-identical). Noa -> refused. */
export function duplicate(id: string, name: string, dir = DEFAULT_DIR): Resolved {
  const all = listAll(dir), r = resolve(id, dir, all);
  if (r.profile.kind === 'noa-original') throw new CharacterError("Noa's hand-drawn design is unique and is not duplicated (it would no longer be Noa). Create a new character instead.");
  const prof: Profile = r.profile.kind === 'custom' ? structuredClone(r.profile) : fromLegacy(r.profile.legacy);
  return create(name, prof, `duplicated from ${r.id} v${r.version}`, dir);
}

/** V4 cast numbers -> the closest V5.3 custom options. */
export function fromLegacy(l: {skin: string; hairColor: string; shirt: string; hair: string; head: string; eyes: string; glasses: boolean; height: number}): Profile {
  const near = (hex: string, pal: Record<string, string>) => {const c = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const a = c(hex);
    return Object.entries(pal).map(([k, v]) => [k, c(v).reduce((s, x, i) => s + (x - a[i]) ** 2, 0)] as const).sort((x, y) => x[1] - y[1])[0][0];};
  return {kind: 'custom', presentation: l.hair === 'long' ? 'female' : 'male', age: 'adult', build: 'average', stature: l.height >= .97 ? 'tall' : l.height >= .91 ? 'average' : 'short',
    skin: near(l.skin, SKIN_TONES), head: l.head as Profile['head'], eyes: l.eyes as Profile['eyes'],
    hair: l.hair === 'bald' ? {style: 'bald', color: near(l.hairColor, HAIR_COLORS)} : {style: l.hair as Profile['hair']['style'], color: near(l.hairColor, HAIR_COLORS)},
    outfit: {style: 'tshirt', color: l.shirt.toUpperCase()}, accessories: l.glasses ? ['glasses'] : [], role: null};
}

/** Record that a preview sheet was rendered for a version (needed before approval). */
export function recordPreview(id: string, version: number, file: string, dir = DEFAULT_DIR) {
  const all = listAll(dir), e = all.find(x => x.id === id);
  if (!e || e.builtin) return;
  const v = e.versions.find(x => x.version === version); if (!v) throw new CharacterError(`no version ${version} of ${id}`);
  v.previews = [...new Set([...(v.previews ?? []), file])];
  writeEntry(dir, e);
}

/** Approve the current (or given) version. A preview sheet of that exact version must exist first. */
export function approve(id: string, by: string, version?: number, dir = DEFAULT_DIR): Resolved {
  const e = loadCustom(id, dir, 'approved (already approved)');
  const v = version ? e.versions.find(x => x.version === version) : e.versions.at(-1);
  if (!v) throw new CharacterError(`no version ${version} of ${e.id}`);
  if (!by || !by.trim()) throw new CharacterError('approval needs a name: --by="your name"');
  const shown = (v.previews ?? []).filter(f => fs.existsSync(f));
  if (!shown.length) throw new CharacterError(`render and look at the preview of ${e.id} v${v.version} first: make-characters-v53.cmd preview ${e.id}`);
  v.approval = {at: now(), by: by.trim()};
  writeEntry(dir, e);
  return toResolved(e, v);
}

const selFile = (dir: string) => path.join(dir, 'selection.json');
export function selection(dir = DEFAULT_DIR): string[] {
  if (!fs.existsSync(selFile(dir))) return [];
  let s; try {s = JSON.parse(fs.readFileSync(selFile(dir), 'utf8'));} catch {throw new CharacterError(`${selFile(dir)} is not valid JSON; fix it or run "make-characters-v53.cmd select --clear"`);}
  if (!Array.isArray(s?.characters) || s.characters.some((x: unknown) => typeof x !== 'string')) throw new CharacterError(`${selFile(dir)} must be {"characters": ["id", ...]}`);
  return s.characters;
}
export function setSelection(refs: string[], dir = DEFAULT_DIR): string[] {
  const all = listAll(dir), ids = [...new Set(refs.map(r => resolve(r, dir, all).id))];
  const noa = ids.filter(i => i === 'noa'); if (noa.length) throw new CharacterError('Noa is the narrator and is never auto-cast into story roles; leave her out of the selection');
  fs.writeFileSync(selFile(dir), JSON.stringify({characters: ids, at: now()}, null, 2));
  return ids;
}
