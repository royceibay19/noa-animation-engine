// V5.3 tests: built-ins = V4, Noa + V4 cast draw byte-identically, registry (stable ids, unique names, versions,
// approval gate, read-only built-ins), malformed profiles / files, unknown names (never Sam), casting precedence and
// stability, planner + stage forks == M7 / M4 without custom characters, body proportions (fit, world scale, head
// scale), rig / hand-socket alignment of custom drawings, hand-over spacing by torso width, body-overlap detection,
// head-scale-aware QC face radius, wardrobe changes, production gates before any voice, preservation hashes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {validateProfile, bodyOf, AGES, BUILDS, STATURES, HAIR_STYLES, OUTFITS, ACCESSORIES, SKIN_TONES} from '../characters/schema.ts';
import type {Profile} from '../characters/schema.ts';
import {BUILTINS} from '../characters/builtins.ts';
import {PRESETS, applyPreset} from '../characters/presets.ts';
import {listAll, resolve, create, edit, duplicate, approve, recordPreview, setSelection, selection, CharacterError, profileHash} from '../characters/registry.ts';
import {castStory, parseCastArg, parseWardrobeArg} from '../characters/casting.ts';
import {scriptRoles} from '../characters/rolescan.ts';
import {DESIGNS} from '../planner/lexicon53.ts';
import {autoPlan} from '../../m7/planner/autoPlan.ts';
import {autoPlan as autoPlan53} from '../planner/autoPlan53.ts';
import {stage} from '../../m4/rig/stage.ts';
import {stage as stage53, torsoHalf} from '../rig/stage53.ts';
import {bodyCollisions} from '../rig/bodies.ts';
import {bake, poseAt} from '../../m4/rig/performer.ts';
import {faces} from '../qc/framing53.ts';
import {entryAt} from '../render/cast53.ts';
import {loadSvgKit} from '../tools/svgkit.mjs';
import {demoStory, posesFor} from '../tools/preview53.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), V53 = path.resolve(HERE, '..'), ROOT = path.resolve(V53, '..'), V4 = path.resolve(ROOT, '..', 'noa-engine');
const require = createRequire(import.meta.url);
const {analyzeScript} = require('../../src/analyzer.cjs');
const {alignToNarration} = require('../../src/timing.cjs');
const RUNS = ['m7-unpaid-fee-20261126-200033', 'v51-flood-story-20261127-034938', 'v52-unfinished-bridge-en-20261127-045541'].map(r => path.join(ROOT, 'out', r));
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'noa53-reg-'));
const P = (o: Partial<Profile> = {}): Profile => ({kind: 'custom', presentation: 'female', age: 'adult', build: 'average', stature: 'average', skin: 'morena', head: 'round', eyes: 'round', hair: {style: 'long', color: 'black'}, outfit: {style: 'tshirt'}, accessories: [], role: null, ...o});
/** A registry with approved characters (preview recorded first, as the creator requires). */
function registry(chars: [string, Partial<Profile>, boolean?][]) {
  const dir = tmpDir();
  for (const [name, o, ok = true] of chars) {
    const r = create(name, P(o), 'test', dir);
    if (ok) {const png = path.join(dir, `${r.id}.png`); fs.writeFileSync(png, 'x'); recordPreview(r.id, r.version, png, dir); approve(r.id, 'test', undefined, dir);}
  }
  return dir;
}

// ------------------------------------------------------------------ built-ins and identical drawing
test('built-in V4 cast values equal the V4 source (CharacterRegistry.ts + Noa2D SAM)', () => {
  const reg = fs.readFileSync(path.join(V4, 'src/characters/core/CharacterRegistry.ts'), 'utf8'), noa = fs.readFileSync(path.join(V4, 'src/characters/noa/Noa2D.tsx'), 'utf8');
  for (const b of BUILTINS.filter(x => x.profile.kind === 'v4-legacy')) {
    const l = (b.profile as any).legacy;
    const src = b.id === 'sam' ? noa.match(/export const SAM: CastProfile = \{([^}]*)\}/)![1] : reg.match(new RegExp(`${b.id}: createCharacter\\('${b.name}', \\d+, \\{([^}]*)\\}`))![1];
    for (const k of ['skin', 'hairColor', 'shirt', 'hair', 'head', 'eyes']) assert.match(src, new RegExp(`${k}:\\s*'${l[k]}'`), `${b.id}.${k}`);
    assert.match(src, new RegExp(`glasses:\\s*${l.glasses}`)); assert.match(src, new RegExp(`height:\\s*${String(l.height).replace(/^0/, '0?')}`));
  }
});

test('Noa and the five V4 designs draw byte-identically to M3 RigSvg (every 9th frame of 3 real stories, all actors)', async () => {
  const kit = await loadSvgKit(); let n = 0;
  const B = Object.fromEntries(BUILTINS.map(b => [b.id, b.profile]));
  for (const run of RUNS) {
    const st = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8'));
    for (const r of st.runs) {const b = bake(r.scene); for (const a of r.scene.actors) for (let f = r.from; f < Math.min(r.to, r.scene.frames); f += 9) {
      const pose = poseAt(b, a.id, f);
      assert.equal(kit.v53Markup(pose, {id: a.character, profile: B[a.character]}), kit.m3Markup(pose, a.character), `${a.character} f${f}`); n++;
    }}
  }
  assert.ok(n > 200, `compared ${n} drawings`);
});

test('custom drawing uses the rig transforms and hand sockets exactly (same pose -> same hands as the V4 cast)', async () => {
  const kit = await loadSvgKit();
  const st = JSON.parse(fs.readFileSync(path.join(RUNS[0], 'story.json'), 'utf8')), r = st.runs[1], b = bake(r.scene), a = r.scene.actors[0];
  for (let f = r.from; f < r.to; f += 20) {
    const pose = poseAt(b, a.id, f);
    const m3 = kit.m3Markup(pose, 'alex'), v = kit.v53Markup(pose, {id: 'x', profile: P({stature: 'tall', hair: {style: 'curly', color: 'black'}})});   // tall adult = height 1.0 = Alex
    const hands = (s: string) => [...s.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="14"/g)].map(m => `${m[1]},${m[2]}`).sort();
    assert.deepEqual(hands(v), hands(m3), `hand sockets f${f}`);
    const outer = (s: string) => s.match(/<g transform="translate\(200,556\)[^"]*"[^>]*><g transform="[^"]*"><g transform="[^"]*">/)![0].replace(/ stroke[^>]*/, '');
    assert.equal(outer(v), outer(m3), 'height / body / squash transforms');
  }
});

// ------------------------------------------------------------------ profiles and registry
test('malformed profiles get actionable errors', () => {
  assert.deepEqual(validateProfile(P(), PRESETS), []);
  const cases: [unknown, RegExp][] = [
    [null, /JSON object/], [{...P(), kind: 'v4-legacy'}, /built in and read-only/], [{...P(), build: 'wizard'}, /build must be one of slim, average/],
    [{...P(), skin: '#00FF00'}, /natural tone/], [{...P(), hair: {style: 'mohawk', color: 'black'}}, /hair.style/], [{...P(), hair: {style: 'long', color: 'green'}}, /hair.color/],
    [{...P(), outfit: {style: 'tuxedo'}}, /outfit.style must be one of/], [{...P(), outfit: {style: 'polo', color: 'blurple'}}, /outfit.color must be #RRGGBB/],
    [{...P(), accessories: ['cap', 'hard-hat']}, /both use the head slot/], [{...P(), accessories: ['jetpack']}, /unknown accessory/], [{...P(), accessories: 'cap'}, /must be a list/],
    [{...P(), colour: 'red'}, /unknown field "colour"/], [{...P(), role: 'pirate'}, /role must be one of/],
  ];
  for (const [p, re] of cases) assert.match(validateProfile(p, PRESETS).join(' | '), re);
});

test('registry: stable ids, unique accent-insensitive names, versions, approval gate, read-only built-ins', () => {
  const dir = tmpDir();
  const m = create('María', P(), 'x', dir);
  assert.equal(m.id, 'maria'); assert.equal(m.version, 1); assert.equal(m.approved, false);
  assert.throws(() => create('maria', P(), 'x', dir), /already used by María/);
  assert.throws(() => create('Sam', P(), 'x', dir), /already used by Sam/);
  assert.throws(() => create('M', P(), 'x', dir), /2-24/);
  assert.throws(() => create('Ma<b>', P(), 'x', dir), /only contain letters/);
  assert.throws(() => approve('maria', 'tester', undefined, dir), /preview of maria v1 first/);
  const png = path.join(dir, 'p.png'); fs.writeFileSync(png, 'x'); recordPreview('maria', 1, png, dir);
  assert.equal(approve('maria', 'tester', undefined, dir).approved, true);
  const v2 = edit('maria', {profile: P({outfit: {style: 'filipiniana'}}), name: 'Maria Cruz'}, 'x', dir);
  assert.equal(v2.id, 'maria'); assert.equal(v2.version, 2); assert.equal(v2.approved, false, 'an edit needs a new approval');
  assert.equal(resolve('Maria Cruz', dir).id, 'maria'); assert.equal(resolve('maria@1', dir).profile.kind === 'custom' && (resolve('maria@1', dir).profile as Profile).outfit.style, 'tshirt');
  assert.throws(() => edit('maria', {profile: P({outfit: {style: 'filipiniana'}})}, 'x', dir), /nothing changed/);
  assert.throws(() => edit('noa', {profile: P()}, 'x', dir), /Noa's look is fixed/);
  assert.throws(() => edit('sam', {profile: P()}, 'x', dir), /duplicate sam/);
  assert.throws(() => duplicate('noa', 'Noa Two', dir), /unique and is not duplicated/);
  const d = duplicate('james', 'James Two', dir);
  assert.equal(d.profile.kind, 'custom'); assert.deepEqual((d.profile as Profile).accessories, ['glasses']); assert.equal((d.profile as Profile).hair.style, 'bald');
  const again = JSON.parse(fs.readFileSync(path.join(dir, 'library', 'maria.json'), 'utf8'));
  assert.deepEqual(again.versions.map((v: any) => v.version), [1, 2]); assert.ok(again.versions[0].approval, 'v1 approval kept in history');
});

test('invalid library files stop with an actionable message (never a guess)', () => {
  const dir = tmpDir(); create('Ana', P(), 'x', dir);
  const f = path.join(dir, 'library', 'ana.json'), good = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, '{oops'); assert.throws(() => listAll(dir), /not valid JSON/);
  const j = JSON.parse(good); j.versions[0].profile.skin = 'blue'; fs.writeFileSync(f, JSON.stringify(j)); assert.throws(() => listAll(dir), /invalid: version 1: skin must be a natural tone/);
  j.versions[0].profile.skin = 'tan'; j.id = 'other'; fs.writeFileSync(f, JSON.stringify(j)); assert.throws(() => listAll(dir), /does not match the file name/);
});

test('unknown characters are errors with suggestions - nothing silently becomes Sam', () => {
  const dir = registry([['Dr Reyes', {role: 'doctor'}]]);
  assert.throws(() => resolve('Dr Reyse', dir), /unknown character "Dr Reyse"\. Did you mean: Dr Reyes \(dr-reyes\)/);
  const c = castStory({plannerCast: [{role: 'ana', character: 'sam'}], names: ['ana'], shots: ['P01'], manual: {ana: 'Nobody'}, designs: DESIGNS, dir});
  assert.match(c.errors.join(), /--cast ana=Nobody: unknown character "Nobody"/); assert.ok(!c.cast.some(x => x.role === 'ana'));
  assert.throws(() => entryAt({castProfiles: {}}, 'ana', 'ghost', 0), /not in this run's cast snapshot - refusing to draw a substitute/);
  assert.throws(() => entryAt({castProfiles: {ghost: {version: 1, sha256: '', profile: {kind: 'v4-legacy'} as any}}}, 'ana', 'ghost', 0), /marked built-in but is not one of/);
});

// ------------------------------------------------------------------ casting
test('casting precedence: manual > story name > role preset > planner; one character per role; Noa fixed', () => {
  const dir = registry([['Dr Reyes', {role: 'doctor'}], ['Officer Cruz', {role: 'police', presentation: 'male'}], ['Ana', {}], ['Ben', {age: 'child'}], ['Dr Abad', {role: 'doctor'}]]);
  const plannerCast = [{role: 'ana', character: 'sam'}, {role: 'doctor', character: 'mia'}, {role: 'police', character: 'alex'}, {role: 'child', character: 'emma'}, {role: 'clerk', character: 'james'}, {role: 'noa', character: 'noa'}];
  const base = {plannerCast, names: ['ana'], shots: ['P01'], designs: DESIGNS, dir};
  const c = castStory(base);
  assert.deepEqual(c.errors, []);
  const by = Object.fromEntries(c.cast.map(x => [x.role, `${x.character}/${x.source}`]));
  assert.deepEqual(by, {ana: 'ana/name', doctor: 'dr-abad/role', police: 'officer-cruz/role', child: 'ben/role', clerk: 'james/planner', noa: 'noa/planner'});
  assert.deepEqual(castStory(base).cast, c.cast, 'stable: same input -> same cast');
  const m = castStory({...base, manual: {doctor: 'Dr Reyes', clerk: 'mia'}});
  assert.equal(m.cast.find(x => x.role === 'doctor')!.character, 'dr-reyes'); assert.equal(m.cast.find(x => x.role === 'clerk')!.source, 'manual');
  assert.match(castStory({...base, manual: {noa: 'ana'}}).errors.join(), /narrator role/);
  assert.match(castStory({...base, manual: {clerk: 'noa'}}).errors.join(), /Noa is the narrator/);
  assert.match(castStory({...base, manual: {doctor: 'ana'}}).errors.join(), /cannot play both "(ana" and "doctor|doctor" and "ana)"/);
  assert.match(castStory({...base, manual: {pilot: 'ana'}}).errors.join(), /no role "pilot"\. Roles in this story: ana, doctor/);
  const off = castStory({...base, auto: false});
  assert.equal(off.cast.find(x => x.role === 'doctor')!.character, 'mia', '--no-auto-cast keeps the planner designs');
  // selection.json restricts the pool
  setSelection(['dr-reyes'], dir); assert.deepEqual(selection(dir), ['dr-reyes']);
  const s = castStory(base); assert.equal(s.cast.find(x => x.role === 'doctor')!.character, 'dr-reyes'); assert.equal(s.cast.find(x => x.role === 'police')!.source, 'planner');
  assert.throws(() => setSelection(['noa'], dir), /never auto-cast/);
});

test('casting: drafts need approval (or --allow-draft-characters), extra role slots must be cast, wardrobe is validated', () => {
  const dir = registry([['Ana', {}, false], ['Lola', {age: 'elderly', role: 'parent'}]]);
  const pc = [{role: 'ana', character: 'sam'}, {role: 'mother', character: 'mia'}, {role: 'worker', character: 'slot-6'}];
  const c = castStory({plannerCast: pc, names: ['ana'], shots: ['P01', 'P02'], designs: DESIGNS, dir});
  assert.match(c.errors.join(' | '), /Ana \(ana\) v1 is not approved: preview it and approve it/);
  assert.match(c.errors.join(' | '), /role "worker": this story has more roles than the five built-in V4 designs.*--cast=worker=<character> or create a character with --preset=worker/);
  const d = castStory({plannerCast: pc.slice(0, 2), names: ['ana'], shots: ['P01', 'P02'], allowDraft: true, designs: DESIGNS, dir,
    wardrobe: [{role: 'mother', shot: 'P02', outfit: 'filipiniana'}, {role: 'ana', shot: 'P09', outfit: 'polo'}, {role: 'ana', shot: 'P01', outfit: 'cape'}]});
  assert.match(d.warnings.join(), /--allow-draft-characters/); assert.equal(d.cast.find(x => x.role === 'mother')!.character, 'lola');
  assert.deepEqual(d.wardrobe, [{role: 'mother', shot: 'P02', outfit: 'filipiniana'}]);
  assert.match(d.errors.join(' | '), /no shot P09/); assert.match(d.errors.join(' | '), /unknown outfit "cape"/);
  assert.deepEqual(parseCastArg('Maria = dr-reyes, the clerk=Sam').map, {maria: 'dr-reyes', clerk: 'Sam'});
  assert.match(parseCastArg('maria').errors.join(), /ROLE=CHARACTER/); assert.match(parseWardrobeArg('maria=polo').errors.join(), /ROLE@SHOT=OUTFIT/);
});

test('wardrobe change applies from its frame and keeps body, face and hair', () => {
  const prof = P({hair: {style: 'curly', color: 'brown'}, outfit: {style: 'polo', color: 'navy'}});
  const story = {castProfiles: {ana: {version: 1, sha256: 'h', profile: prof}}, wardrobe53: [{role: 'ana', shot: 'P05', fromFrame: 300, outfit: 'barong'}]};
  assert.equal((entryAt(story, 'ana', 'ana', 299).profile as Profile).outfit.style, 'polo');
  const after = entryAt(story, 'ana', 'ana', 300).profile as Profile;
  assert.deepEqual(after.outfit, {style: 'barong'}); assert.deepEqual(after.hair, prof.hair); assert.equal(after.skin, prof.skin);
  assert.equal(entryAt(story, 'ana', 'ana', 400), entryAt(story, 'ana', 'ana', 500), 'memoised (stable drawing)');
});

// ------------------------------------------------------------------ planner / stage forks
const timingFor = (text: string) => {
  const a = analyzeScript(text); let t = 0;
  const wordTimes = a.sentences.map((s: any) => s.words.map(() => {const w = {start: t, end: t + .32}; t += .36; return w;}));
  return {analysis: a, timing: {fps: 30, duration: t, durationInFrames: Math.ceil(t * 30), sentenceSpans: a.sentences.map((s: any, i: number) => ({sentence: i, start: wordTimes[i][0].start, end: wordTimes[i].at(-1).end})), wordTimes}};
};
test('planner fork = M7 planner on real stories; V5.3 role nouns and "police officer" = one role', () => {
  for (const run of RUNS) {
    const a = analyzeScript(fs.readFileSync(path.join(run, 'narration.txt'), 'utf8')), tm = alignToNarration(a.sentences, JSON.parse(fs.readFileSync(path.join(run, 'speech.json'), 'utf8')));
    assert.deepEqual(autoPlan53('x', a, tm), autoPlan('x', a, tm), path.basename(run));
  }
  const {analysis, timing} = timingFor('Why did the police officer knock at the doorstep? The doctor walked into the permits office with a form. A teacher and a student waited at the counter. Would you open the door?');
  const p = autoPlan53('t', analysis, timing);
  assert.deepEqual(p.errors, []);
  assert.deepEqual(p.plan.cast.map((c: any) => c.role).filter((r: string) => r !== 'noa').sort(), ['doctor', 'police', 'student', 'teacher'].filter(r => p.plan.shots.some((s: any) => s.cast.some((x: any) => x.role === r))).sort());
  assert.ok(!p.plan.cast.some((c: any) => c.role === 'clerk'), '"officer" after "police" is not a second (clerk) role');
  assert.deepEqual(scriptRoles('Yesterday Maria met the police officer and a doctor. Then Maria smiled.'), {names: ['maria'], roles: ['police', 'doctor']});   // names as the M1 analyzer finds them (not sentence-initial)
});

test('stage fork = M4 stage without custom bodies (3 real stories)', () => {
  for (const run of RUNS) {
    const st = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8')), input = {story: st.id, cast: st.cast, shots: st.shots};
    assert.deepEqual(JSON.parse(JSON.stringify(stage53(input))), JSON.parse(JSON.stringify(stage(input))), path.basename(run));
  }
});

// ------------------------------------------------------------------ bodies, rig, QC
test('body proportions: every age x stature fits the 400x600 drawing; world scale / head scale by age', () => {
  for (const age of AGES) for (const stature of STATURES) {
    const b = bodyOf(P({age, stature}));
    assert.ok(b.height <= 1, `${age}/${stature} height ${b.height}`);
    const top = 556 - (556 - (215 + (4 - 215) * b.headScale)) * b.height;   // highest drawn point: hard hat at y=4
    assert.ok(top >= 0, `${age}/${stature} clips at the top (${top.toFixed(1)})`);
  }
  assert.equal(bodyOf(P({age: 'child'})).worldScale, .62); assert.equal(bodyOf(P({age: 'adult'})).worldScale, .8);
  assert.ok(bodyOf(P({age: 'child'})).headScale > bodyOf(P({age: 'teen'})).headScale && bodyOf(P({age: 'teen'})).headScale > 1);
  assert.ok(bodyOf(P({build: 'heavy'})).torso > bodyOf(P({build: 'muscular'})).torso && bodyOf(P({build: 'slim'})).torso < 1);
  assert.deepEqual(bodyOf(BUILTINS[1].profile), {height: .92, worldScale: null, headScale: 1, torso: 1}, 'V4 cast keeps its numbers');
});

const R = (id: string, o: Partial<Profile>) => {const profile = P(o); return {id, name: id, builtin: false, version: 1, profile, approved: true, approval: null, sha256: profileHash(profile)};};
test('staging with custom bodies: heights + scales from profiles, hand-over clears both torsos, props stay in hand sockets', () => {
  const rs = [R('big', {build: 'heavy', stature: 'tall'}), R('wide', {build: 'heavy'}), R('kid', {age: 'child', build: 'slim'}), R('gran', {age: 'elderly', stature: 'short'})];
  const {story, report} = demoStory(rs);
  assert.deepEqual([report.unsupported, report.unmappedVerbs, report.placeholders], [[], [], []]);
  const hand = story.runs[1], A = Object.fromEntries(hand.scene.actors.map((a: any) => [a.id, a]));
  assert.equal(A.actor1.height, bodyOf(rs[0].profile).height); assert.equal(A.actor1.scale, .8);
  const kitchen = story.runs[2].scene.actors.find((a: any) => a.id === 'actor3'); assert.equal(kitchen.scale, .62, 'child world scale');
  const b = bake(hand.scene), give = A.actor1.actions.find((x: any) => x.type === 'give'), f = Math.round((give.start + give.end) / 2);
  const gap = Math.abs(b.roots.actor1[f][0] - b.roots.actor2[f][0]), need = torsoHalf(A.actor1, 1.22) + torsoHalf(A.actor2, 1.22);
  assert.ok(gap >= need, `hand-over gap ${gap.toFixed(3)} >= torsos ${need.toFixed(3)}`);
  // the held prop follows the giver's hand socket (performer handWorld), whatever the body size
  const pre = give.start + 2, pose = poseAt(b, 'actor1', pre), held = b.events.filter((e: any) => e.f <= pre && e.prop === 'envelope').at(-1);
  assert.ok(pose.handWorld[give.hand].every((v: number) => Number.isFinite(v)));
  assert.ok(!held || held.kind !== 'detach');
});

test('body overlap detection uses torso widths', () => {
  const actor = (id: string, x: number, torso: number) => ({id, character: id, scale: .8, height: 1, seed: 1, path: [{f: 0, x, z: 0}], emotions: [], actions: [], surface: 'floor', torso53: torso});
  const run = (xs: [number, number], t = 1) => ({key: 'r', from: 0, to: 30, scene: {fps: 30, frames: 30, actors: [actor('a', xs[0], t), actor('b', xs[1], t)], props: []}} as any);
  assert.equal(bodyCollisions([run([0, .5])]).length, 0);
  assert.equal(bodyCollisions([run([0, .3])]).length, 1, 'two average bodies .30 m apart overlap (need .384)');
  assert.equal(bodyCollisions([run([0, .42])]).length, 0); assert.equal(bodyCollisions([run([0, .42], 1.22)]).length, 1, 'heavy bodies need more room');
});

test('QC face radius scales with the head scale (children are drawn with larger heads)', () => {
  const rs = [R('kid', {age: 'child'}), R('mum', {})];
  const {story} = demoStory(rs), f = 700;
  const big = faces(story, f, {}).list.find((x: any) => x.id === 'actor1')!;
  for (const r of story.runs) for (const a of r.scene.actors) delete a.headScale;
  const plain = faces({...story, id: story.id + '-plain'}, f, {}).list.find((x: any) => x.id === 'actor1')!;
  assert.ok(Math.abs(big.r / plain.r - 1.1) < 1e-9, `ratio ${big.r / plain.r}`);
});

test('every option renders (all outfits, hair styles, accessories, builds, ages) with finite coordinates', async () => {
  const kit = await loadSvgKit(), pose = posesFor({id: 'x', profile: P()}).full;
  const variants: Partial<Profile>[] = [...Object.keys(OUTFITS).map(o => ({outfit: {style: o}})), ...HAIR_STYLES.map(h => ({hair: {style: h, color: 'grey'}})),
    ...Object.keys(ACCESSORIES).map(a => ({accessories: [a]})), ...BUILDS.map(build => ({build})), ...AGES.map(age => ({age})), ...Object.keys(SKIN_TONES).map(skin => ({skin})), {presentation: 'male'}, {head: 'heart'}, {head: 'square'}, {eyes: 'sleepy'}];
  for (const v of variants) {
    const p = P(v); assert.deepEqual(validateProfile(p, PRESETS), [], JSON.stringify(v));
    const svg = kit.v53Markup(pose, {id: 'x', profile: p});
    assert.ok(svg.startsWith('<svg') && !/NaN|undefined|Infinity/.test(svg), JSON.stringify(v));
  }
  for (const [id, pr] of Object.entries(PRESETS)) for (const pres of ['male', 'female'] as const) assert.deepEqual(validateProfile({...P({presentation: pres}), ...applyPreset(P({presentation: pres}), id)}, PRESETS), [], `${id}/${pres}`);
});

// ------------------------------------------------------------------ production gates + preservation
test('production refuses unknown cast characters and bad cast syntax before any voice / output folder', () => {
  const t = tmpDir(), script = path.join(t, 'cast-test.en.txt');
  fs.writeFileSync(script, 'Why did Ana wait at the permits office? Ana brought a form to the counter. The clerk stamped it and smiled. Would you have waited that long?');
  const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(script)).digest('hex');
  fs.writeFileSync(path.join(t, 'ap.json'), JSON.stringify({scripts: {en: {sha256: sha}}}));
  const before = fs.readdirSync(path.join(ROOT, 'out')).length;
  for (const [cast, re] of [['--cast=ana=Nobodyy', /unknown character "Nobodyy"/], ['--cast=ana', /ROLE=CHARACTER/], ['--wardrobe=ana=polo', /ROLE@SHOT=OUTFIT/]] as const) {
    const r = spawnSync(process.execPath, [path.join(V53, 'produce53.mjs'), script, '--lang=en', `--approved=${path.join(t, 'ap.json')}`, cast], {encoding: 'utf8'});
    assert.equal(r.status, 2, r.stderr); assert.match(r.stdout + r.stderr, re);
  }
  assert.equal(fs.readdirSync(path.join(ROOT, 'out')).length, before, 'no output folder written');
});

test('preservation: V4..V5.2, outputs, histories and backups are byte-identical to the V5.3 baseline', () => {
  const r = spawnSync(process.execPath, [path.join(V53, 'tools', 'hashcheck.mjs')], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /files unchanged$/m);
});

// ------------------------------------------------------------------ V5.3.1 visual fixes
import {frameViolations, solveShot as solve53, HEAD_LIFT, PROP_SOLIDS} from '../qc/framing53.ts';
import {solveShot as solve51} from '../../v51/qc/framing51.ts';
const DEMO_CAST = () => [R('officer', {presentation: 'male', build: 'muscular', stature: 'tall', hair: {style: 'short', color: 'black'}, outfit: {style: 'police-uniform'}, accessories: ['police-cap']}),
  R('doc', {outfit: {style: 'doctor-coat'}}), R('kid', {age: 'child', build: 'slim', presentation: 'male', hair: {style: 'curly', color: 'black'}}),
  R('lola', {age: 'elderly', stature: 'short', hair: {style: 'short', color: 'gray'}, outfit: {style: 'baro-saya'}}), R('mang', {presentation: 'male', build: 'heavy'})];
const NEW_KINDS = new Set(['head-cut', 'cast-offscreen', 'face-hidden']);
const speeds = (runs: any[]) => runs.flatMap((r: any) => r.scene.actors.flatMap((a: any) => a.path.slice(1).map((p: any, i: number) => {const q = a.path[i], dt = (p.f - q.f) / 30; return {who: `${r.key}/${a.id} f${q.f}-${p.f}`, v: dt > 0 ? Math.hypot(p.x - q.x, p.z - q.z) / dt : Math.hypot(p.x - q.x, p.z - q.z) > 1e-6 ? Infinity : 0};})));

test('V5.3.1 framing QC finds head cuts the V5.1 solver left, and the V5.3 solver clears every demo shot', () => {
  const {story} = demoStory(DEMO_CAST());
  let found = 0;
  for (const s of story.shots) {
    const c51 = solve51(story, s.id, () => [], {}, 1, 6, story.camera51[s.id]).correction;
    for (let f = s.startFrame; f < s.endFrame; f += 3) found += frameViolations(story, f, c51, [], 1, story.camera51[s.id]).filter(v => NEW_KINDS.has(v.kind)).length;
    const left = [];
    for (let f = s.startFrame; f < s.endFrame; f++) left.push(...frameViolations(story, f, story.corrections[s.id], [], 1, story.camera51[s.id]));
    assert.deepEqual(left.map(v => v.detail), [], `${s.id} after the V5.3 solver`);
  }
  assert.ok(found > 0, 'the V5.1 framing of the demo had head cuts that V5.1 QC did not report');
});

test('V5.3.1 face-hidden: a solid prop or another character in front of a face is found', () => {
  const {story} = demoStory(DEMO_CAST()), f = 450, shot = story.shots.find((s: any) => s.id === 'D3');
  const clean = frameViolations(story, f, story.corrections.D3, [], 1, story.camera51.D3);
  assert.equal(clean.filter(v => v.kind === 'face-hidden').length, 0);
  // put the rice container straight in front of the server's face (what M4's placement did for a short server)
  const moved = JSON.parse(JSON.stringify(story)); moved.id += '-moved';
  const run = moved.runs.find((r: any) => r.from <= f && r.to > f), lola = run.scene.actors.find((a: any) => a.id === 'actor4');
  run.scene.props.find((p: any) => p.id === 'rice_container').rest[0] = lola.path[0].x;
  const v = frameViolations(moved, f, moved.corrections.D3, [], 1, moved.camera51.D3).filter(x => x.kind === 'face-hidden');
  assert.ok(v.some(x => x.actor === 'actor4' && /rice_container/.test(x.detail)), JSON.stringify(v));
  assert.ok(PROP_SOLIDS.rice_container[1] >= .34, 'container solid uses its drawn height');
  assert.ok(shot);
});

test('V5.3.1 head point follows the head scale about the neck (renderer geometry)', () => {
  const src = fs.readFileSync(path.join(V53, 'render', 'Character53.tsx'), 'utf8'), m3 = fs.readFileSync(path.join(ROOT, 'm3', 'render', 'RigSvg.tsx'), 'utf8');
  assert.ok(src.includes('translate(200,215) scale(${f(c.headScale)}) translate(-200,-215)'), 'head scales about the neck at y 215');
  assert.ok(m3.includes('<circle cx="200" cy="130" r="94"'), 'V4 head centre y 130');
  assert.ok(Math.abs(HEAD_LIFT - 85 / 426 * 1.55) < 1e-12);
  // child: centre .1 x 85 drawing units higher than a head point at the V4 fraction
  const {story} = demoStory([R('kid', {age: 'child'}), R('mum', {})]), a = story.runs[0].scene.actors.find((x: any) => x.id === 'actor1');
  assert.ok(Math.abs(HEAD_LIFT * (a.headScale - 1) * a.scale * a.height - 85 * .1 / 426 * 1.55 * a.scale * a.height) < 1e-12);
});

test('V5.3.1 staging: short server gets the container beside the head and utensils in reach; no teleports; overlapping marks spaced', () => {
  const {story, report} = demoStory(DEMO_CAST());
  assert.ok(report.adjustments.some((x: string) => /rice_container moved beside actor4/.test(x)), report.adjustments.join(' | '));
  assert.ok(!report.adjustments.some((x: string) => /walks .* to (grab utensil|scoop|serve)/.test(x)), 'the short server no longer walks to reach');
  const fast = speeds(story.runs).filter(s => s.v > 2.6);
  assert.deepEqual(fast.map(s => s.who), [], 'no path segment faster than a run (2.2 m/s)');
  // real stories staged in V5.3 mode (bodies given, all V4 cast): no teleports either
  for (const run of RUNS) {
    const st = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8')), out = stage53({story: st.id, cast: st.cast, shots: st.shots, bodies: {}});
    assert.deepEqual(speeds(out.runs).filter(s => s.v > 2.6).map(s => s.who), [], path.basename(run));
  }
  // the flood-barrier riverbank shot (Maria behind the worker): heads now apart on the marks
  const fb = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', 'v53-flood-barrier-en-20261127-132526', 'story.json'), 'utf8'));
  const bodies = Object.fromEntries(Object.entries(fb.castProfiles).filter(([, x]: any) => x.profile.kind === 'custom').map(([id, x]: any) => [id, bodyOf(x.profile)]));
  const out = stage53({story: fb.id, cast: fb.cast, shots: fb.shots, bodies}), river = out.runs.find((r: any) => r.location === 'riverbank/default' || r.scene.actors.some((a: any) => a.id === 'worker'))!;
  const m = Object.fromEntries(river.scene.actors.map((a: any) => [a.id, a]));
  const head = (a: any) => .36 * a.scale * a.height * (bodies[a.character]?.headScale ?? 1);
  assert.ok(Math.abs(m.maria.path[0].x - m.worker.path[0].x) >= head(m.maria) + head(m.worker) + .04 - 1e-9, `${m.maria.path[0].x} / ${m.worker.path[0].x}`);
  assert.ok(out.report.adjustments.some((x: string) => /maria \/ worker: marks/.test(x)));
});

test('V5.3.1 pixel QC: exposure never brightens a shot with clipped highlights; repeated shots get a QC-checked variant', () => {
  const src = fs.readFileSync(path.join(V53, 'render53.mjs'), 'utf8');
  const k = Number(src.match(/const CLIP_SAFE = ([.\d]+);/)![1]);
  assert.ok(255 * k / 255 < .98, 'pure white drops below the 0.98 clip level');
  assert.ok(src.includes("const cap = m[sh.id].bright > LIGHT.maxBright ? CLIP_SAFE : m[sh.id].bright > LIGHT.maxBright / 2 ? 1 : Infinity;"));
  assert.ok(src.includes("m[sh.id].bright > LIGHT.maxBright && (item.story.corrections[sh.id]?.exposure ?? 1) > CLIP_SAFE"), 'backstop after the corrected measurement');
  assert.ok(src.includes("contrastFor({...m[sh.id], std: m[sh.id].std * (exp[sh.id] ?? 1)})"), 'contrast re-checked after exposure');
  assert.ok(src.includes("const q = planQC(st2, item.hook);") && src.includes("warnsOf(q.findings, sid) > before"), 'variants go through the full pre-render QC');
});
