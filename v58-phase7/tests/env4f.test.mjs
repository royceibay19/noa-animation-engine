// Phase 4E environment tests: node --no-warnings --test --experimental-strip-types v58-phase6/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {ENV4E, register4e, trafficFor, INSET_EXTRA} = await import('../env/envdefs4e.ts');
const {FAMILY, buildLayout} = await import('../../v54/env/families.ts');
const {layoutFor} = await import('../../v54/env/layoutCache.ts');
const {compile} = await import('../tools/compile4f.mjs');
const {sweptBox, vehicleBox, envQC} = await import('../tools/envqc4f.mjs');
const {registerFamily} = await import('../rig/catalog4f.ts');
const {OCCLUDERS, segmentHitsBox} = await import('../../v58-phase3c2/rig/occlusion.ts');
register4e();
const OUT = 'out/v57-escape-debt-tl-tl-20261130-103720';
const day = {timeOfDay: 'day', weather: 'clear'}, night = {timeOfDay: 'night', weather: 'clear'};

// a DIFFERENT English story (other order / durations / cast name) - compiler-level only, no English video is rendered by these tests
const ev = (id, kind, start, end, phrase) => ({id, kind, start, end, phrase, wordStart: 0, wordEnd: 0});
const EN = [ev('y1', 'work', 0, 3, 'He mixes cement.'), ev('y2', 'salary', 3, 5.5, 'Payday.'), ev('y3', 'empty-wallet', 5.5, 8, 'By night the wallet is empty.'), ev('y4', 'borrow', 8, 11, 'He asks for credit at the store.'), ev('y5', 'cycle', 11, 14, 'And it repeats.'), ev('y6', 'question', 14, 16, 'What would you do?')];
const story = {id: 'en-env-fixture', fps: 30, durationInFrames: 30 * 16, cast: [{role: 'sam', character: 'sam-c'}, {role: 'noa', character: 'noa'}], castProfiles: {'sam-c': {profile: {role: 'worker', accessories: ['hard-hat']}}}, names: ['Sam']};
const tpl = {'sam-c': {scale: .8, height: .94}, james: {scale: .8, height: .98}, emma: {scale: .8, height: .95}, mia: {scale: .8, height: .9}};
const comp = compile(EN, story, {lang: 'en', actorTemplates: tpl});

test('SELECTION: environments come from beat kind + occupation (worker -> 4E site, credit -> 4E store, home -> 4E kitchen, metaphor -> 4E mind stage), never event ids', () => {
  const env = Object.fromEntries(comp.boards.map(b => [b.kind, b.env]));
  assert.equal(env.work, ENV4E.site.key); assert.equal(env.salary, ENV4E.site.key); assert.equal(env['empty-wallet'], ENV4E.home.key); assert.equal(env.borrow, ENV4E.store.key); assert.equal(env.cycle, ENV4E.mind.key);
  for (const b of comp.boards) assert.ok(FAMILY[b.env], b.env + ' registered');
  const src = fs.readFileSync('v58-phase7/env/envdefs4e.ts', 'utf8'); assert.ok(!/V58B-|\bev\d|\bx\d'/.test(src), 'no beat / event ids in environment definitions');
});

test('CONTINUITY + TIME: one seed per location; home after work is evening; a time-of-day change enters with an explicit fade', () => {
  const seed = {}; for (const r of comp.runs) {const e = comp.env54.runs[r.key]; if (seed[e.key] !== undefined) assert.equal(seed[e.key], e.seed); seed[e.key] = e.seed;}
  const i = comp.boards.findIndex(b => b.kind === 'empty-wallet'); assert.equal(comp.env54.runs[comp.runs[i].key].timeOfDay, 'night'); assert.equal(comp.shots[i].transitionIn, 'fade');
  const j = comp.boards.findIndex(b => b.kind === 'borrow'); assert.equal(comp.env54.runs[comp.runs[j].key].timeOfDay, 'day'); assert.equal(comp.shots[j].transitionIn, 'fade');
  const k = comp.boards.findIndex(b => b.kind === 'cycle'); assert.equal(comp.shots[k].transitionIn, 'cut', 'the timeless mind stage does not count as a time change');
});

test('WALKABILITY: compiled actor positions of the English fixture never stand inside a collider of the real layout', () => {
  for (const run of comp.runs) {const e = comp.env54.runs[run.key], L = layoutFor(e.key, e.seed, e);
    for (const a of run.scene.actors) for (const p of a.path) for (const c of L.colliders) {if (c.max[1] < .06 || c.min[1] > 1 || (a.sitting && c.kind === 'furniture' && c.min[1] > .5)) continue;
      assert.ok(!(p.x + .12 > c.min[0] && p.x - .12 < c.max[0] && p.z + .12 > c.min[2] && p.z - .12 < c.max[2]), `${run.key}/${a.id} at ${p.x},${p.z} inside ${c.name}`);}}
});

test('LIGHTING: kitchen night adds a warm practical (2 lights + glow) and keeps identical solids; outdoor sets are flagged outdoor for the daylight sky; mind stage has a key light', () => {
  const d = buildLayout(ENV4E.home.key, 5, day), n = buildLayout(ENV4E.home.key, 5, night);
  assert.ok(d.lights.length >= 1 && n.lights.length >= 2 && n.lights.length > d.lights.length); assert.deepEqual(n.colliders, d.colliders);
  for (const k of ['site', 'store', 'door']) assert.equal(FAMILY[ENV4E[k].key].outdoor, true);
  assert.equal(FAMILY[ENV4E.home.key].outdoor, false); assert.ok(buildLayout(ENV4E.mind.key, 5, day).lights.length >= 1);
});

test('GEOMETRY PARITY: the renderer cache (layoutFor) and the planner (buildLayout) produce byte-identical layouts; the QC catalog holds every in-range collider', () => {
  for (const d of Object.values(ENV4E)) {
    assert.equal(JSON.stringify(layoutFor(d.key, 77, day)), JSON.stringify(buildLayout(d.key, 77, day)));
    const id = registerFamily(d.key, 77), names = new Set(OCCLUDERS[id].map(o => o.name));
    for (const c of buildLayout(d.key, 77, day).colliders) if (!c.name.startsWith('canopy') && Math.abs((c.min[0] + c.max[0]) / 2) < 7 && Math.abs((c.min[2] + c.max[2]) / 2) < 6) assert.ok(names.has(c.name), d.key + ' ' + c.name);
  }
  const src = fs.readFileSync('v58-phase7/render/ScenePreview.tsx', 'utf8'); assert.ok(src.includes('register4e()') && src.includes('Object.assign(INSET, INSET_EXTRA)'), 'renderer registers the same families and inset corners');
});

test('ENRICHMENT keeps the approved base: every V5.4 collider and sign is still there, unchanged; 4E adds no text signs (pictograms only)', () => {
  for (const d of Object.values(ENV4E)) {if (!FAMILY[d.base]) continue; const b = buildLayout(d.base, 9, day), e = buildLayout(d.key, 9, day);
    assert.deepEqual(e.colliders.slice(0, b.colliders.length), b.colliders); assert.deepEqual(e.signs, b.signs); assert.deepEqual(e.prims.slice(0, b.prims.length), b.prims);}
});

test('AMBIENT MOTION is subtle, deterministic and within budget (sway <= 0.06 rad, spin <= 2 turns/s, < 1000 primitives per layout)', () => {
  for (const d of Object.values(ENV4E)) for (const tod of d.times) {const L = buildLayout(d.key, 3, {timeOfDay: tod, weather: 'clear'});
    assert.ok(L.prims.length < 1000, d.key + ' prims ' + L.prims.length);
    for (const a of L.anims) {if (a.kind === 'sway') assert.ok(a.amp <= .06 || a.prims.every(q => q.glow), d.key + ' sway ' + a.amp); else assert.ok(a.freq <= 2, d.key + ' spin ' + a.freq);}
    assert.equal(JSON.stringify(L), JSON.stringify(buildLayout(d.key, 3, {timeOfDay: tod, weather: 'clear'})));}
  assert.notEqual(JSON.stringify(buildLayout(ENV4E.site.key, 3, day)), JSON.stringify(buildLayout(ENV4E.site.key, 4, day)), 'seed changes the dressing');
});

test('DYNAMIC VISIBILITY primitives: a swept box covers a spinning part at every angle; a passing vehicle box moves and is detected between camera and subject', () => {
  const a = {kind: 'spin', pivot: [0, 1, 0], axis: 'z', amp: 0, freq: 1, phase: 0, prims: [{t: 'box', p: [.5, 0, 0], s: [.2, .1, .1], c: '#fff'}]}, b = sweptBox(a);
  assert.ok(b.s[0] >= 1.19 && b.s[1] >= 1.19 && b.s[2] < .2, JSON.stringify(b));
  const sway = sweptBox({kind: 'sway', pivot: [0, 2, 0], axis: 'x', amp: .05, freq: 1, phase: 0, prims: [{t: 'box', p: [0, -.5, 0], s: [1, 1, .02], c: '#fff'}]});
  assert.ok(sway.s[2] > .02 && sway.s[2] < .15, 'a 0.05 rad sway sweeps only a few cm in depth');
  const [v] = trafficFor('site', 100, 160, 5); const b1 = vehicleBox(v, v.f0 + 10), b2 = vehicleBox(v, v.f0 + 60);
  assert.ok(b1 && b2 && Math.abs(b1.c[0] - b2.c[0]) > 1); assert.equal(vehicleBox(v, v.f1 + 5), null);
  const mid = {...b1, c: [0, 1, 0]}; assert.notEqual(segmentHitsBox([0, 1, 5], [0, 1, -5], mid), null);
  assert.equal(Object.keys(INSET_EXTRA).length, 2);
});

test('FULL STORY (Lito): all seven 4E environment checks pass (selection, continuity, walkability, lighting, parity, dynamic visibility, metaphor orbit behind the actor)', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), r = await build4f(OUT), res = envQC(r);
  const core = res.filter(c => !c.advisory); assert.equal(core.length, 7); for (const c of core) assert.ok(c.pass, c.name + ': ' + c.detail);   /* Phase 6 adds one advisory (non-enriched layouts) */
});
