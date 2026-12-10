'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {tokenize} = require('../src/text.cjs');
const {analyzeScript} = require('../src/analyzer.cjs');
const {validatePlan} = require('../src/validate.cjs');
const {loadPlan} = require('../src/planner-interface.cjs');
const {load, runStory, CAPS, STORIES} = require('../src/cli.cjs');

const clone = o => JSON.parse(JSON.stringify(o));
const codes = r => r.errors.map(e => e.code);
function check(id, mutate) {
  const ctx = load(id);
  const plan = clone(loadPlan(id));
  if (mutate) mutate(plan);
  return validatePlan(plan, ctx.analysis, ctx.timing, CAPS);
}
const shot = (plan, id) => plan.shots.find(s => s.id === id);

// ---------- text / timing ----------
test('number words normalise to digits', () => {
  assert.deepEqual(tokenize(['five', 'hundred', 'pesos?']).map(t => t.t), ['500', 'pesos']);
  assert.deepEqual(tokenize(['hundred-peso']).map(t => t.t), ['100', 'peso']);
});

test('script aligns to real narration despite transcript differences', () => {
  const vote = load('vote-selling').timing.alignment;
  assert.equal(vote.matchRate, 1, '"five hundred" must match Whisper "500"');
  const flood = load('flood-story').timing.alignment;
  assert.ok(flood.matchRate > 0.9, 'fuzzy match NOAA/Noa, waiting/wading');
});

test('unscripted repeated speech in narration is detected', () => {
  const a = load('good-people-corrupt').timing.alignment;
  assert.equal(a.insertions.length, 1);
  assert.ok(a.insertions[0].start > 28 && a.insertions[0].end < 35);
});

test('script without narration uses clearly marked estimated timing', () => {
  const t = load('TEST-loss-aversion').timing;
  assert.equal(t.source, 'estimated');
  assert.ok(check('TEST-loss-aversion').warnings.some(w => w.code === 'timing-estimated'));
});

// ---------- analyzer ----------
test('analyzer: negation, qualifier, fiction, hypothetical', () => {
  const a = analyzeScript('Poorly equipped hospitals. The project was allegedly never built. Meet Sam. He refused. Imagine a world without corruption.').sentences;
  assert.deepEqual(a[0].negations[0].places, ['hospitals']);
  assert.equal(a[0].negations[0].kind, 'deficit');
  assert.equal(a[1].mustQualify, 'allegedly');
  assert.ok(a[1].negations.some(n => n.places.includes('project')));
  assert.equal(a[2].claimHint, 'fiction');
  assert.equal(a[3].claimHint, 'fiction', 'pronoun continues the fiction');
  assert.equal(a[4].flags.hypothetical, 'strong');
  assert.equal(a[4].negations[0].kind, 'absence-of-bad');
});

test('comment lines in test scripts are ignored', () => {
  const a = analyzeScript('# TEST SCRIPT\nHello there.');
  assert.equal(a.sentences.length, 1);
});

// ---------- the real plans ----------
for (const st of STORIES) {
  test(`plan ${st.id} validates with no errors`, () => {
    const r = check(st.id);
    assert.deepEqual(r.errors, []);
    assert.ok(r.shots.length > 0);
    assert.equal(r.shots[0].start, 0);
  });
}

test('unsupported assets are reported, never replaced by a default', () => {
  const r = check('vote-selling');
  assert.ok(r.unsupported.some(u => u.kind === 'location' && u.id === 'barangay_street'));
  assert.ok(r.shots.every(s => s.shot.location.id !== 'living_room'));
  assert.equal(r.renderableWithV4, false);
});

test('missing character design is reported', () => {
  assert.ok(check('TEST-loss-aversion').unsupported.some(u => u.kind === 'character' && u.id === 'lia'));
});

// ---------- injected failures (must be caught) ----------
test('placeholder/default location is an error', () => {
  const r = check('vote-selling', p => { shot(p, 'V03').location.id = 'default'; });
  assert.ok(codes(r).includes('default-location'));
});

test('negated place shown positively is an error (V4 hospital bug)', () => {
  const r = check('vote-selling', p => { shot(p, 'V10').meaning.polarity = 'positive'; });
  assert.ok(codes(r).includes('negation-polarity'));
});

test('negation without stated handling is an error', () => {
  const r = check('vote-selling', p => { delete shot(p, 'V10').meaning.negationHandling; });
  assert.ok(codes(r).includes('negation'));
});

test('dropping "allegedly" is an error', () => {
  const r = check('flood-story', p => { for (const id of ['F03', 'F04']) { delete shot(p, id).meaning.qualifier; delete shot(p, id).overlay; } });
  assert.ok(codes(r).includes('qualifier'));
});

test('fiction presented as fact is an error', () => {
  const r = check('good-people-corrupt', p => { Object.assign(shot(p, 'G04').meaning, {claim: 'factual', sourceNeeded: true}); });
  assert.ok(codes(r).includes('claim-fiction'));
});

test('hypothetical presented as fact is an error', () => {
  const r = check('zero-corruption', p => { Object.assign(shot(p, 'Z01').meaning, {claim: 'factual', sourceNeeded: true}); });
  assert.ok(codes(r).includes('claim-hypothetical'));
});

test('factual claim without sourceNeeded is an error', () => {
  const r = check('flood-story', p => { delete shot(p, 'F01').meaning.sourceNeeded; });
  assert.ok(codes(r).includes('source'));
});

test('prop teleport is a continuity error', () => {
  const r = check('good-people-corrupt', p => { shot(p, 'G09').props[0].holder = 'sam'; });
  assert.ok(codes(r).includes('continuity-prop'));
});

test('unexplained location state change is a continuity error', () => {
  const r = check('vote-selling', p => { shot(p, 'V05').location.timeOfDay = 'day'; });
  assert.ok(codes(r).includes('continuity-location'));
});

test('weak opening (idle, static, no change) fails the hook check', () => {
  const r = check('vote-selling', p => {
    const s = shot(p, 'V01');
    s.actions = [{actor: 'voter', verb: 'idle', start: 0, end: 1}];
    s.camera.move = 'static'; delete s.overlay; delete s.hook;
  });
  assert.ok(codes(r).filter(c => c === 'hook').length >= 3);
});

test('same picture reused for a different meaning is an error; callbackOf makes it intentional', () => {
  const reuse = p => {
    const i = p.shots.findIndex(s => s.id === 'V09');
    const copy = clone(shot(p, 'V08'));
    copy.id = 'V09'; copy.anchor = {sentence: 5, word: 0}; copy.purpose = 'resolution';
    copy.meaning = {summary: 'unrelated reuse of V08 picture', claim: 'opinion', polarity: 'neutral', negationHandling: 'n/a'};
    copy.beat = {emotion: 'happy', intensity: 0.2}; copy.props = []; copy.actions = [{actor: 'voter', verb: 'walk', start: 0, end: 1}];
    p.shots[i] = copy;
  };
  assert.ok(codes(check('vote-selling', reuse)).includes('repeat-meaning'));
  const r = check('vote-selling', p => { reuse(p); shot(p, 'V09').continuity = {callbackOf: 'V08'}; });
  assert.ok(!codes(r).includes('repeat-meaning'));
});

test('anchors must exist and increase', () => {
  assert.ok(codes(check('lonely', p => { shot(p, 'L02').anchor = {sentence: 0, word: 99}; })).includes('anchor'));
  assert.ok(codes(check('lonely', p => { shot(p, 'L04').anchor = {sentence: 0, word: 6}; })).includes('anchor-order'));
});

test('schema violations are reported', () => {
  const r = check('lonely', p => { delete shot(p, 'L03').camera; shot(p, 'L04').purpose = 'filler'; });
  assert.ok(codes(r).filter(c => c === 'schema').length >= 2);
});

// ---------- V4 comparison ----------
test('V4 baseline reproduces known V4 failures', () => {
  const v4 = runStory('vote-selling').v4;
  assert.equal(v4.shots.filter(s => s.environment === 'home' && !s.kind).length, 6);
  assert.ok(v4.issues.some(i => /hospital.*Poorly equipped/.test(i)));
  assert.equal(v4.hookPass, false);
});
