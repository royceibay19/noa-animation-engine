// Phase 4B compiler tests (node --test --experimental-strip-types v58-phase4b/tests/). Numerical/structural only.
import test from 'node:test';
import assert from 'node:assert/strict';
const {compile, STR, workplaceFor} = await import('../tools/compile4b.mjs');
const ev = (id, kind, start, end, phrase = 'x') => ({id, kind, start, end, phrase, wordStart: 0, wordEnd: 0});
const story = (profile) => ({id: 's', fps: 30, durationInFrames: 30 * 20, cast: [{role: 'sam', character: 'sam-c'}, {role: 'noa', character: 'noa'}], castProfiles: {'sam-c': {profile}}, names: ['Sam']});
const EVENTS = [ev('E1', 'salary', 0, 2), ev('E2', 'payment', 2, 5), ev('E3', 'empty-wallet', 5, 7), ev('E4', 'borrow', 7, 10), ev('E5', 'continuation', 10, 10.5), ev('E6', 'scarcity', 10.5, 14), ev('E7', 'continuation', 14, 16.2), ev('E8', 'question', 16.2, 18), ev('E9', 'comment', 18, 20)];
const tpl = {'sam-c': {scale: .8, height: .94}, james: {scale: .8, height: .98}, emma: {scale: .8, height: .95}, mia: {scale: .8, height: .9}};

test('occupation decides the workplace (worker -> site, others -> office)', () => {
  assert.equal(workplaceFor({role: 'worker'}), 'site');
  assert.equal(workplaceFor({accessories: ['hard-hat']}), 'site');
  assert.equal(workplaceFor({role: 'teacher'}), 'office');
});
test('English narration compiles with English labels; Tagalog with Tagalog labels', () => {
  const en = compile(EVENTS, story({role: 'worker'}), {lang: 'en', actorTemplates: tpl}), tl = compile(EVENTS, story({role: 'worker'}), {lang: 'tl', actorTemplates: tpl});
  assert.equal(en.meta.lang, 'en');
  const label = c => JSON.stringify(c.runs.flatMap(r => r.visuals.map(v => v.text ?? '')).concat(Object.values(c.fx4b).flat().map(x => x.labels ?? [])));
  assert.match(label(en), /DEBT|BILLS|COMMENT/); assert.doesNotMatch(label(en), /UTANG|BILYAHE|MAG-COMMENT/);
  assert.match(label(tl), /UTANG|BILYAHE|MAG-COMMENT/);
  assert.deepEqual(en.shots.map(s => [s.startFrame, s.endFrame]), tl.shots.map(s => [s.startFrame, s.endFrame]));   // timing is language independent
});
test('shots tile the narration exactly; every event is owned by one shot', () => {
  const c = compile(EVENTS, story({role: 'worker'}), {lang: 'en', actorTemplates: tpl});
  assert.equal(c.shots[0].startFrame, 0); assert.equal(c.shots.at(-1).endFrame, 600);
  c.shots.forEach((s, i) => i && assert.equal(s.startFrame, c.shots[i - 1].endFrame));
  const owned = c.boards.flatMap(b => b.events).sort(); assert.deepEqual(owned, EVENTS.map(e => e.id).sort());
});
test('short continuation is absorbed (filler); long continuation becomes a reprise shot', () => {
  const c = compile(EVENTS, story({role: 'worker'}), {lang: 'en', actorTemplates: tpl});
  assert.ok(c.boards.find(b => b.events.includes('E5')).events.length > 1);       // 0.5 s -> merged into previous shot
  const rep = c.boards.find(b => b.events.includes('E7')); assert.ok(rep.reprise && rep.events.length === 1);   // 2.2 s -> own shot
});
test('behaviour does not depend on event ids (renamed ids give the same shot structure)', () => {
  const renamed = EVENTS.map((e, i) => ({...e, id: 'zz' + (99 - i)}));
  const a = compile(EVENTS, story({role: 'worker'}), {lang: 'en', actorTemplates: tpl}), b = compile(renamed, story({role: 'worker'}), {lang: 'en', actorTemplates: tpl});
  assert.deepEqual(a.boards.map(x => [x.kind, x.variant, x.start, x.end, x.env]), b.boards.map(x => [x.kind, x.variant, x.start, x.end, x.env]));
});
test('unknown kinds fall back to a reflective beat and are flagged, not dropped', () => {
  const c = compile([ev('Q1', 'mystery-kind', 0, 3)], {...story({role: 'worker'}), durationInFrames: 90}, {lang: 'en', actorTemplates: tpl});
  assert.equal(c.boards[0].knownKind, false); assert.equal(c.shots.length, 1);
});
test('repeat occurrences of a kind get different variants (no repeated filler shots)', () => {
  const c = compile([ev('a', 'work', 0, 2), ev('b', 'work', 2, 4), ev('c', 'work', 4, 6)], {...story({role: 'worker'}), durationInFrames: 180}, {lang: 'en', actorTemplates: tpl});
  assert.deepEqual(c.boards.map(b => b.variant), [0, 1, 2]);
});
test('string tables cover the same keys in both languages', () => assert.deepEqual(Object.keys(STR.en).sort(), Object.keys(STR.tl).sort()));
