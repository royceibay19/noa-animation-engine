// Phase 4F look tests: node --no-warnings --test --experimental-strip-types v58-phase4f/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const L = await import('../fx/look4f.ts');
const {buildLayout} = await import('../../v54/env/families.ts');
const {ENV4E} = await import('../env/envdefs4e.ts');
const OUT = 'out/v57-escape-debt-tl-tl-20261130-103720';
const ENVS = [['site', 'day'], ['store', 'day'], ['door', 'day'], ['home', 'day'], ['home', 'night'], ['mind', 'day']], MOODS = ['tense', 'warm', 'neutral'];
const ROLES = ['establishing', 'two-shot', 'insert', 'reaction', 'tension-close', 'abstract-tracking', 'closing'], METS = [null, 'cycle', 'scarcity'];

test('DETERMINISM: rig, grade and effects are pure functions (identical on repeat); no random / clock in the look code', () => {
  for (const [e, t] of ENVS) for (const m of MOODS) {assert.deepEqual(L.rigFor(e, t, m), L.rigFor(e, t, m)); assert.deepEqual(L.gradeFor(e, t, m, 'two-shot', null), L.gradeFor(e, t, m, 'two-shot', null));
    assert.deepEqual(L.effectsFor({env: e, tod: t, metaphor: 'cycle', quality: 'high', actorZ: [.2], from: 0, to: 60}), L.effectsFor({env: e, tod: t, metaphor: 'cycle', quality: 'high', actorZ: [.2], from: 0, to: 60}));}
  const src = fs.readFileSync('v58-phase4f/fx/look4f.ts', 'utf8') + fs.readFileSync('v58-phase4f/render/look4f.tsx', 'utf8');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.now/.test(src));
});

test('LIGHTING CONTINUITY: mood never changes light direction, colour, practicals or background; key intensity stays within 0.85-1.10 of the location rig', () => {
  for (const [e, t] of ENVS) {const b = L.baseRig(e, t);
    for (const m of MOODS) {const r = L.rigFor(e, t, m); assert.equal(r.name, b.name); assert.deepEqual(r.key.p, b.key.p); assert.equal(r.key.c, b.key.c); assert.deepEqual(r.rim, b.rim); assert.deepEqual(r.practicals, b.practicals); assert.equal(r.background, b.background);
      const k = r.key.i / b.key.i; assert.ok(k >= L.BOUNDS.keyScale[0] && k <= L.BOUNDS.keyScale[1], e + t + m + ' ' + k);}}
  assert.equal(L.baseRig('store', 'day').key.c, L.baseRig('site', 'day').key.c, 'same sun for every daytime exterior');
});

test('GRADE BOUNDS for every environment x time x mood x role x metaphor (no crushed blacks, no heavy vignette, no blur)', () => {
  let n = 0; for (const [e, t] of ENVS) for (const m of MOODS) for (const r of ROLES) for (const x of METS) {const g = L.gradeFor(e, t, m, r, x); assert.ok(L.withinBounds(g), JSON.stringify([e, t, m, r, x, g])); n++;}
  assert.ok(n > 300); assert.ok(!/blur\(/.test(fs.readFileSync('v58-phase4f/render/look4f.tsx', 'utf8')), 'no CSS blur in the grade');
});

test('EVENING KITCHEN: warm lamp key + 2 practicals, cool window rim + extra, low cool ambient, darker warm grade; daytime site stays natural (neutral-warm sun, light grade)', () => {
  const n = L.rigFor('home', 'night', 'tense'), warm = c => {const v = parseInt(c.slice(1), 16); return (v >> 16) - (v & 255);};
  assert.ok(warm(n.key.c) > 60 && warm(n.rim.c) < -40 && warm(n.extra[0].c) < -40 && n.practicals.length >= 2 && n.ambient.i <= .25);
  const g = L.gradeFor('home', 'night', 'tense', 'two-shot', null), gi = L.gradeFor('home', 'night', 'tense', 'insert', null); assert.ok(gi.brightness > g.brightness && gi.lift.a === 0, 'evening insert grade keeps the object readable'); assert.ok(g.brightness < 1 && g.lift.a > 0 && g.vignette >= .15);
  const s = L.rigFor('site', 'day', 'neutral'), gs = L.gradeFor('site', 'day', 'neutral', 'establishing', null); assert.ok(s.key.i >= 2 && gs.brightness === 1 && gs.saturate >= 1 && gs.vignette <= .1);
});

test('EFFECT PLACEMENT: shaft lands behind every actor; scarcity drift is behind the actor plane; cycle effects stay below shin height; vignette is 0 at the centre', () => {
  for (const z of [-.3, .2, .8]) {const sh = L.effectsFor({env: 'home', tod: 'night', metaphor: null, quality: 'high', actorZ: [z], from: 0, to: 30}).find(e => e.type === 'shaft');
    assert.ok(sh.params.floor[2] <= z - .7 && sh.params.floor[2] <= -1.25);}
  const dr = L.effectsFor({env: 'mind', tod: 'day', metaphor: 'scarcity', quality: 'high', actorZ: [.25], from: 0, to: 30}).find(e => e.type === 'scarcity-drift');
  assert.ok(dr.params.z0 <= .25 - .8 && dr.params.z1 < dr.params.z0);
  for (const e of L.effectsFor({env: 'mind', tod: 'day', metaphor: 'cycle', quality: 'high', actorZ: [.25], from: 0, to: 30}).filter(e => e.type.startsWith('cycle'))) for (const v of e.vol) assert.ok(v.c[1] + v.s[1] / 2 <= .2, 'below the shins');
  assert.equal(L.vignetteAt(.2, .5, .5), 0); assert.ok(L.vignetteAt(.2, 0, 0) > .1 && L.vignetteAt(.2, 0, 0) <= .2); assert.ok(L.vignetteAt(.2, .5, .25) < .02, 'face zone (upper middle) stays clear');
});

test('QUALITY SWITCH: off = no effects (4E path), low = reduced effects and no decals / shafts, high = all', () => {
  const off = L.effectsFor({env: 'site', tod: 'day', metaphor: 'cycle', quality: 'off', actorZ: [0], from: 0, to: 30}), lo = L.effectsFor({env: 'site', tod: 'day', metaphor: 'cycle', quality: 'low', actorZ: [0], from: 0, to: 30}), hi = L.effectsFor({env: 'site', tod: 'day', metaphor: 'cycle', quality: 'high', actorZ: [0], from: 0, to: 30});
  assert.equal(off.length, 0); assert.ok(lo.find(e => e.type === 'dust').params.n < hi.find(e => e.type === 'dust').params.n);
  assert.equal(L.effectsFor({env: 'home', tod: 'night', metaphor: null, quality: 'low', actorZ: [0], from: 0, to: 30}).filter(e => e.type === 'shaft').length, 0);
  const src = fs.readFileSync('v58-phase4f/render/ScenePreview.tsx', 'utf8'); assert.ok(src.includes("L4.quality !== 'off'") && src.includes('<LightingSystem') && src.includes("L4.quality === 'high' && <Decals"));
});

test('AO / DECALS come from the real layout: every grounded collider of the 4E kitchen gets a contact-AO patch; decals lie on surfaces', () => {
  const lay = buildLayout(ENV4E.home.key, 9, {timeOfDay: 'night', weather: 'clear'}), ao = L.aoFrom(lay.colliders), names = new Set(ao.map(a => a.name));
  for (const c of lay.colliders) if (c.min[1] < .05 && c.max[1] > .15 && Math.abs((c.min[0] + c.max[0]) / 2) < 7) assert.ok(names.has(c.name), c.name);
  for (const d of L.decalsFor('home')) assert.ok(d.p[1] < .01 || Math.abs(d.p[2] + 2.17) < .02); assert.equal(L.decalsFor('mind').length, 0);
});

test('RENDER WIRING: look4f is written by the preview and read by the renderer; grade overlays sit on the 3D layer BEFORE the narrator inset / captions (they stay ungraded)', () => {
  const pv = fs.readFileSync('v58-phase4f/preview4f.mjs', 'utf8'), sp = fs.readFileSync('v58-phase4f/render/ScenePreview.tsx', 'utf8');
  assert.ok(pv.includes('look4f: look') && sp.includes('(story as any).look4f'));
  const iG = sp.indexOf('<GradeOverlays'), iN = sp.indexOf('<NarratorInset56'), iO = sp.indexOf('<Overlay shot'); assert.ok(iG > 0 && iG < iN && iG < iO);
  const iF = sp.indexOf('filter: gradeFilter'), iC = sp.indexOf('<ThreeCanvas'); assert.ok(iF > 0 && iF < iC, 'CSS grade on the canvas wrapper only');
  assert.ok(pv.includes('UNSUPPORTED') && /depth of field/.test(pv) && /motion blur/.test(pv), 'unsupported effects are reported');
});

test('FULL STORY (Lito): 4F look QC all pass; 1763 frames, 23 events, 131 words, narration hash unchanged', {skip: !fs.existsSync(OUT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {planLook, lookQC} = await import('../tools/look4f-plan.mjs'), r = await build4f(OUT);
  assert.equal(r.story.durationInFrames, 1763); assert.equal(new Set(r.reports.flatMap(x => x.narration.events)).size, 23); assert.equal(r.speech.length, 131);
  const q = lookQC(r, planLook(r, 'high'), OUT + '/narration.wav'); for (const c of q.checks) assert.ok(c.pass, c.name + ': ' + c.detail);
  assert.ok(crypto.createHash('sha256').update(fs.readFileSync(OUT + '/narration.wav')).digest('hex').startsWith('b5bd946b0155'));
  assert.equal(JSON.stringify(planLook(r, 'high')), JSON.stringify(planLook(await build4f(OUT), 'high')), 'deterministic across two full builds');
});
