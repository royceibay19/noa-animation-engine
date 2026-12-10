// V5.3 character creator. make-characters-v53.cmd (no arguments) = step-by-step menu; or subcommands:
//   list                                  all characters (built-in + custom), versions, approval, casting pool
//   show <id|name>[@version]              one character's profile and history
//   options | presets                     every allowed value / the role presets
//   create --name="Maria" --presentation=female --skin=morena --hair=long [--preset=teacher --age= --build= --stature=
//          --head= --eyes= --hair-color= --outfit= --color= --trim= --accessories=a,b|none] | create --name=.. --file=profile.json
//   edit <id> [same options] [--rename="New name"]     appends a new version (approval resets)
//   duplicate <id> --name="New name"      editable copy (V4 cast -> nearest options; Noa cannot be duplicated)
//   preview <id> [...]                    renders the front-facing preview sheet (needed before approval)
//   approve <id> --by="your name"         approves the current version (after its preview)
//   select <id> [...] | select --clear    casting pool for automatic role-based casting
//   lineup <id> [...] | demo <id> x2..5 | clearance <id> [...]
// Data: v53/characters/library/<id>.json (one per character, versions appended, nothing deleted).
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
import {listAll, resolve, create, edit, duplicate, approve, selection, setSelection, CharacterError, DEFAULT_DIR} from './registry.ts';
import {PRESENTATIONS, AGES, BUILDS, STATURES, HEADS, EYES, HAIR_STYLES, SKIN_TONES, HAIR_COLORS, CLOTHING_COLORS, OUTFITS, ACCESSORIES, validateProfile} from './schema.ts';
import {PRESETS, applyPreset} from './presets.ts';

const args = process.argv.slice(2), opt = k => {const a = args.find(x => x.startsWith(`--${k}=`)); return a === undefined ? undefined : a.slice(k.length + 3).replace(/^"|"$/g, '');};
const pos = args.filter(a => !a.startsWith('--'));
const say = (...a) => console.log(...a);

function profileFromFlags(base = {}) {
  let p = {kind: 'custom', ...structuredClone(base)};
  const preset = opt('preset');
  if (opt('presentation')) p.presentation = opt('presentation');
  if (preset) p = applyPreset(p, preset);
  for (const k of ['age', 'build', 'stature', 'skin', 'head', 'eyes']) if (opt(k)) p[k] = opt(k);
  if (opt('hair') || opt('hair-color')) p.hair = {style: opt('hair') ?? p.hair?.style, color: opt('hair-color') ?? p.hair?.color ?? 'black'};
  if (opt('outfit')) p.outfit = {style: opt('outfit')};
  if (opt('color')) p.outfit = {...(p.outfit ?? {style: 'tshirt'}), color: opt('color')};
  if (opt('trim')) p.outfit = {...(p.outfit ?? {style: 'tshirt'}), trim: opt('trim')};
  if (opt('accessories') !== undefined) p.accessories = opt('accessories') === 'none' || opt('accessories') === '' ? [] : opt('accessories').split(',').map(s => s.trim());
  if (opt('role') !== undefined) p.role = opt('role') === 'none' ? null : opt('role');
  // beginner defaults (never skin, hair or presentation: those are always the user's choice)
  p = {age: 'adult', build: 'average', stature: 'average', head: 'round', eyes: 'round', outfit: {style: 'tshirt'}, accessories: [], role: null, ...p};
  return p;
}
const summary = (p) => p.kind !== 'custom' ? (p.kind === 'noa-original' ? 'Noa (fixed hand-drawn design)' : `V4 design (${p.legacy.hair === 'bald' ? 'bald' : p.legacy.hair + ' hair'}, ${p.legacy.head} head${p.legacy.glasses ? ', glasses' : ''})`)
  : `${p.presentation}, ${p.age}, ${p.build}, ${p.stature}; skin ${p.skin}; ${p.head} head, ${p.eyes} eyes; ${p.hair.style === 'bald' ? 'bald' : `${p.hair.style} ${p.hair.color} hair`}; ${p.outfit.style}${p.outfit.color ? ' ' + p.outfit.color : ''}; ${p.accessories.join(', ') || 'no accessories'}; role ${p.role ?? 'none'}`;

function list() {
  const all = listAll(), sel = selection();
  say(`${'id'.padEnd(18)}${'name'.padEnd(20)}${'ver'.padEnd(5)}${'status'.padEnd(26)}look`);
  for (const e of all) {
    const v = e.versions.at(-1);
    say(`${e.id.padEnd(18)}${e.name.padEnd(20)}${('v' + v.version).padEnd(5)}${(e.builtin ? 'built-in' : v.approval ? `approved (${v.approval.by})` : (v.previews?.length ? 'draft, previewed' : 'draft')).padEnd(26)}${summary(v.profile)}${sel.includes(e.id) ? '  [in casting pool]' : ''}`);
  }
  say(`\ncasting pool: ${sel.length ? sel.join(', ') + ' (selection.json)' : 'every approved custom character (no selection made)'}`);
}
function show(ref) {
  const r = resolve(ref), e = listAll().find(x => x.id === r.id);
  say(`${r.name} (${r.id}) - showing v${r.version}${r.builtin ? ' - built in, read-only' : ''}\n${JSON.stringify(r.profile, null, 2)}\nprofile sha256 ${r.sha256}\nhistory:`);
  for (const v of e.versions) say(`  v${v.version} ${v.at} ${v.note ?? ''}${v.renamedTo ? ` (renamed to ${v.renamedTo})` : ''} - ${v.approval ? `approved by ${v.approval.by} ${v.approval.at}` : 'not approved'}${v.previews?.length ? `; previews: ${v.previews.join(', ')}` : ''}`);
}
function options() {
  say(`presentation: ${PRESENTATIONS.join(', ')}\nage: ${AGES.join(', ')}\nbuild: ${BUILDS.join(', ')}\nstature: ${STATURES.join(', ')}\nhead: ${HEADS.join(', ')}\neyes: ${EYES.join(', ')}\nhair: ${HAIR_STYLES.join(', ')}`);
  say(`skin (natural tones): ${Object.keys(SKIN_TONES).join(', ')}\nhair-color: ${Object.keys(HAIR_COLORS).join(', ')}`);
  say(`outfit:\n${Object.entries(OUTFITS).map(([k, o]) => `  ${k.padEnd(16)} ${o.group.padEnd(12)} ${o.label}${o.note ? ' - ' + o.note : ''}`).join('\n')}`);
  say(`color / trim: #RRGGBB or ${Object.keys(CLOTHING_COLORS).join(', ')}\naccessories (one per slot):\n${Object.entries(ACCESSORIES).map(([k, a]) => `  ${k.padEnd(14)} ${a.slot.padEnd(6)} ${a.label}`).join('\n')}`);
}
function presets() {for (const [k, p] of Object.entries(PRESETS)) say(`${k.padEnd(11)} ${p.label.padEnd(15)} outfit ${p.outfit.male === p.outfit.female ? p.outfit.male : `${p.outfit.female} (female) / ${p.outfit.male} (male)`}; accessories ${p.accessories.join(', ') || 'none'}; suggested age ${p.age} - ${p.note}`);}

async function preview(mode, refs) {const {run} = await import('../tools/preview53.mjs'); const r = await run(mode, refs); say(`\nwritten: ${r.files.join('\n         ') || r.dir}`); return r;}

// ------------------------------------------------------------------ interactive menu
async function menu() {
  const rl = readline.createInterface({input: process.stdin, output: process.stdout});
  const ask = async (q, def) => {const a = (await rl.question(`${q}${def !== undefined ? ` [${def}]` : ''}: `)).trim(); return a || def || '';};
  const pick = async (q, list, def) => {
    say(`\n${q}`); list.forEach((x, i) => say(`  ${i + 1}) ${x}`));
    for (;;) {const a = await ask('choose a number', def !== undefined ? String(list.indexOf(def) + 1) : undefined); const n = Number(a); if (n >= 1 && n <= list.length) return list[n - 1]; if (list.includes(a)) return a; say('  please type one of the numbers');}
  };
  try {
    for (;;) {
      say('\nNoa V5.3 - characters\n  1) list characters\n  2) create a new character\n  3) preview a character (render its sheet)\n  4) edit a character (new version)\n  5) duplicate a character\n  6) choose the casting pool\n  7) approve a character\n  8) show the options\n  0) exit');
      const c = await ask('choose');
      try {
        if (c === '0' || c === '') return;
        if (c === '1') list();
        if (c === '8') {options(); presets();}
        if (c === '2' || c === '4') {
          const cur = c === '4' ? resolve(await ask('character id or name to edit')) : null;
          if (cur && cur.builtin) throw new CharacterError(`${cur.name} is built in and read-only; use 5) duplicate`);
          const b = cur ? structuredClone(cur.profile) : {kind: 'custom'};
          const name = c === '2' ? await ask('name (2-24 letters)') : await ask('new name (Enter keeps)', cur.name);
          const pr = await pick('role preset (sets clothes + accessories only)', ['none', ...Object.keys(PRESETS)], b.role ?? 'none');
          let p = {...b, presentation: await pick('presentation', [...PRESENTATIONS], b.presentation)};
          if (pr !== 'none') p = applyPreset(p, pr); else p.role = null;
          p.age = await pick('age', [...AGES], p.age ?? 'adult'); p.build = await pick('body build', [...BUILDS], p.build ?? 'average'); p.stature = await pick('stature', [...STATURES], p.stature ?? 'average');
          p.skin = await pick('skin tone', Object.keys(SKIN_TONES), p.skin); p.head = await pick('head shape', [...HEADS], p.head ?? 'round'); p.eyes = await pick('eyes', [...EYES], p.eyes ?? 'round');
          const hs = await pick('hair', [...HAIR_STYLES], p.hair?.style); p.hair = {style: hs, color: hs === 'bald' ? (p.hair?.color ?? 'black') : await pick('hair colour', Object.keys(HAIR_COLORS), p.hair?.color ?? 'black')};
          const os = await pick('outfit', Object.keys(OUTFITS), p.outfit?.style ?? 'tshirt');
          const col = await ask(`outfit colour (Enter = default ${OUTFITS[os].color}; a name like ${Object.keys(CLOTHING_COLORS).slice(0, 4).join('/')} or #RRGGBB)`, p.outfit?.style === os ? p.outfit?.color : undefined);
          p.outfit = {style: os, ...(col ? {color: col} : {})};
          say(`accessories: ${Object.keys(ACCESSORIES).join(', ')}`);
          const acc = await ask('accessories, comma separated (none for none)', (p.accessories ?? []).join(',') || 'none');
          p.accessories = acc === 'none' ? [] : acc.split(',').map(s => s.trim()).filter(Boolean);
          const errs = validateProfile(p, PRESETS); if (errs.length) throw new CharacterError('not saved:\n  - ' + errs.join('\n  - '));
          say(`\n${name}: ${summary(p)}`);
          if (!/^y/i.test(await ask('save? (yes/no)', 'yes'))) continue;
          const r = cur ? edit(cur.id, {profile: p, ...(name !== cur.name ? {name} : {})}, 'edited in the menu') : create(name, p, 'created in the menu');
          say(`saved ${r.name} (${r.id}) v${r.version} - draft. Next: 3) preview, then 7) approve.`);
          if (/^y/i.test(await ask('render the preview sheet now? (yes/no)', 'yes'))) await preview('sheet', [r.id]);
        }
        if (c === '3') await preview('sheet', [await ask('character id or name')]);
        if (c === '5') {const r = duplicate(await ask('character to copy'), await ask('name of the copy')); say(`created ${r.name} (${r.id}) v1 (draft)`);}
        if (c === '6') {list(); const a = await ask('ids for the casting pool, comma separated (clear = every approved character)'); say(a === 'clear' ? (fs.rmSync(path.join(DEFAULT_DIR, 'selection.json'), {force: true}), 'pool cleared') : `pool: ${setSelection(a.split(',').map(s => s.trim()).filter(Boolean)).join(', ')}`);}
        if (c === '7') {const r = approve(await ask('character id or name'), await ask('your name (recorded with the approval)')); say(`approved ${r.name} v${r.version}`);}
      } catch (e) {if (e instanceof CharacterError) say(`\n!! ${e.message}`); else throw e;}
    }
  } finally {rl.close();}
}

async function main() {
  const [cmd, ...rest] = pos;
  if (!cmd) return menu();
  switch (cmd) {
    case 'list': return list();
    case 'show': return show(rest[0] ?? '');
    case 'options': return options();
    case 'presets': return presets();
    case 'create': {
      const name = opt('name'); if (!name) throw new CharacterError('create needs --name="..."');
      let p;
      if (opt('file')) {try {p = JSON.parse(fs.readFileSync(path.resolve(opt('file')), 'utf8'));} catch (e) {throw new CharacterError(`--file: ${e.message}`);}}
      else {
        for (const k of ['presentation', 'skin', 'hair']) if (!opt(k)) throw new CharacterError(`create needs --${k}=... (see "make-characters-v53.cmd options"); skin, hair and presentation are never chosen for you`);
        p = profileFromFlags();
      }
      const r = create(name, p, opt('note') ?? 'created'); say(`created ${r.name} (${r.id}) v${r.version} - draft: ${summary(r.profile)}\nnext: make-characters-v53.cmd preview ${r.id}`); return;
    }
    case 'edit': {
      const cur = resolve(rest[0] ?? '');
      if (cur.builtin) throw new CharacterError(`${cur.name} (${cur.id}) is built in and read-only; use "duplicate ${cur.id} --name=..."`);
      const changing = ['preset', 'presentation', 'age', 'build', 'stature', 'skin', 'head', 'eyes', 'hair', 'hair-color', 'outfit', 'color', 'trim', 'accessories', 'role'].some(k => opt(k) !== undefined);
      const r = edit(cur.id, {...(changing ? {profile: profileFromFlags(cur.profile)} : {}), ...(opt('rename') ? {name: opt('rename')} : {})}, opt('note') ?? 'edited');
      say(`${r.name} (${r.id}) is now v${r.version} - draft (preview + approve again): ${summary(r.profile)}`); return;
    }
    case 'duplicate': {const r = duplicate(rest[0] ?? '', opt('name') ?? ''); say(`created ${r.name} (${r.id}) v1 - draft: ${summary(r.profile)}`); return;}
    case 'approve': {const r = approve(rest[0] ?? '', opt('by') ?? '', opt('version') ? Number(opt('version')) : undefined); say(`approved ${r.name} (${r.id}) v${r.version} by ${r.approval.by}`); return;}
    case 'select': {
      if (args.includes('--clear')) {fs.rmSync(path.join(DEFAULT_DIR, 'selection.json'), {force: true}); say('casting pool cleared (every approved custom character)'); return;}
      say(`casting pool: ${setSelection(rest).join(', ')}`); return;
    }
    case 'preview': await preview('sheet', rest); return;
    case 'lineup': case 'demo': case 'clearance': await preview(cmd, rest); return;
    default: throw new CharacterError(`unknown command "${cmd}" (list, show, options, presets, create, edit, duplicate, preview, approve, select, lineup, demo, clearance)`);
  }
}
main().catch(e => {console.error(`ERROR: ${e instanceof CharacterError ? e.message : e.stack}`); process.exitCode = e instanceof CharacterError ? 2 : 1;});
