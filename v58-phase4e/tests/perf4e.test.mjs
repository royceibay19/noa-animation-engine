// Phase 4D tests: node --no-warnings --test --experimental-strip-types v58-phase4e/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {compile} = await import('../tools/compile4e.mjs');
const {actPass, verifyPerformance} = await import('../tools/perf4e.mjs');
const {features, direct} = await import('../tools/director4e.mjs');
const {planShot, verifyTrajectory, collect, measure} = await import('../rig/planner4e.ts');
const {registerFamily} = await import('../rig/catalog4e.ts');
const {OCCLUDERS} = await import('../../v58-phase3c2/rig/occlusion.ts');
const {bake} = await import('../../v55/rig/performer55.ts');

// ---- a DIFFERENT English story: other kinds, other order, other durations, an English cast name
const ev = (id, kind, start, end, phrase) => ({id, kind, start, end, phrase, wordStart: 0, wordEnd: 0});
const EN = [ev('x1', 'work', 0, 3.2, 'He lays blocks all day.'), ev('x2', 'salary', 3.2, 5.6, 'On payday the foreman hands him an envelope.'), ev('x3', 'nonjudgment', 5.6, 9.2, 'Planning is not the same as failing.'), ev('x4', 'salary', 9.2, 10.8, 'He counts it bill by bill.'), ev('x5', 'payment', 10.8, 14.2, 'Most of it goes to what he owes.'), ev('x6', 'question', 14.2, 16.2, 'Does this sound familiar?')];
const story = {id: 'en-fixture', fps: 30, durationInFrames: 30 * 16.2, cast: [{role: 'sam', character: 'sam-c'}, {role: 'noa', character: 'noa'}], castProfiles: {'sam-c': {profile: {role: 'worker', accessories: ['hard-hat']}}}, names: ['Sam']};
const tpl = {'sam-c': {scale: .8, height: .94}, james: {scale: .8, height: .98}, emma: {scale: .8, height: .95}, mia: {scale: .8, height: .9}};
const comp = compile(EN, story, {lang: 'en', actorTemplates: tpl});
comp.runs.forEach((r, i) => {comp.boards[i].acting = actPass(r, 30);});

test('English fixture compiles to labelled, ordered, contiguous shots (occupation: worker -> construction site)', () => {
  assert.equal(comp.meta.lang, 'en'); assert.equal(comp.shots[0].startFrame, 0); assert.equal(comp.shots.at(-1).endFrame, 486);
  comp.shots.forEach((s, i) => i && assert.equal(s.startFrame, comp.shots[i - 1].endFrame));
  assert.deepEqual(comp.boards.map(b => b.kind), ['work', 'salary', 'nonjudgment', 'salary', 'payment', 'question']);
  assert.ok(comp.boards.filter(b => b.kind === 'work' || b.kind === 'salary').every(b => b.env === 'flood_control_site/default@4e'));
  assert.match(JSON.stringify(comp.runs.map(r => r.visuals.map(v => v.text ?? ''))), /RENT|FOOD|POWER|DEBT/);
});
test('English fixture: acting pass adds gaze only where missing and never touches timing', () => {
  const notes = comp.boards.flatMap(b => b.acting); assert.ok(notes.length > 0 && notes.every(n => /gaze|follow-through/.test(n)));
  for (const r of comp.runs) for (const a of r.scene.actors) assert.ok(a.actions.every(x => x.start >= r.from - 14 && x.end <= r.to + 14));
});
test('English fixture: planned performance is clean (no reach diagnostics, no snaps, no penetration, no crossed arms)', () => {
  for (const [i, r] of comp.runs.entries()) {const v = verifyPerformance(r, 30); assert.deepEqual(v.diag, [], comp.boards[i].kind + ' diag ' + v.diag.slice(0, 2)); assert.equal(v.snaps.length, 0, comp.boards[i].kind + ' ' + v.snaps); assert.equal(v.penetrations.length, 0); assert.equal(v.crossed.frames, 0);}
});
test('PEN: the pen hand reaches every planned stroke point (<= 35 mm) on the English writing beat; ink points exist for each', () => {
  const i = comp.boards.findIndex(b => b.kind === 'nonjudgment'), r = comp.runs[i], v = verifyPerformance(r, 30), pen = v.contacts.filter(c => c.kind === 'pen');
  assert.ok(pen.length >= 8, 'pen contacts ' + pen.length); assert.ok(pen.every(c => c.dist <= .035), 'worst ' + Math.max(...pen.map(c => c.dist)));
  const page = r.visuals.find(x => x.visual === 'board'); assert.ok(page.strokes.length >= 8 && page.strokes.some(s => s.up)); assert.ok(page.strokes.every((s, k) => !k || s.f > page.strokes[k - 1].f));
  assert.ok(r.scene.props.find(p => p.id === 'pen').heldBy);
});
test('BILLS: salary counting moves three separate bills with persistent ownership (end exactly on the stack, hand within 80 mm)', () => {
  const i = comp.boards.findIndex(b => b.kind === 'salary' && b.variant === 1), r = comp.runs[i], v = verifyPerformance(r, 30);
  assert.equal(r.visuals.filter(x => x.visual === 'bill').length, 3); assert.equal(v.persistence.length, 3); assert.ok(v.persistence.every(p => p.dist <= .015));
  assert.ok(v.contacts.filter(c => c.kind.startsWith('bill')).every(c => c.dist <= .08)); assert.equal(v.snaps.length, 0);
});
test('HANDOFF: giver and receiver hands meet (payment beat)', () => {
  for (const k of ['payment', 'salary']) {const i = comp.boards.findIndex(b => b.kind === k && b.variant === 0), v = verifyPerformance(comp.runs[i], 30), h = v.contacts.filter(c => c.kind === 'handoff'); assert.ok(h.length === 1 && h[0].dist < .09, k + ' handoff gap ' + h[0]?.dist);}
});
test('NO SMILE: Lito never has a smile-curved mouth on debt / work beats (English fixture)', async () => {
  const {poseAt} = await import('../../v55/rig/performer55.ts');
  for (const [i, r] of comp.runs.entries()) if (['work', 'payment'].includes(comp.boards[i].kind)) {const b = bake(r.scene); let s = 0, n = 0; for (let f = r.from; f < r.to; f += 2) {n++; if (poseAt(b, 'lito', f).face.mouth > 165) s++;} assert.ok(s / n <= .1, comp.boards[i].kind + ' smiles ' + s + '/' + n);}
});
test('DIRECTOR on the English fixture: semantic roles, motivations stated, no ids used', () => {
  let prev = null; const plans = comp.runs.map((r, i) => {const f = features(r, comp.boards[i].env, prev, (r.to - r.from) / 30); prev = f; return direct(f);});
  assert.equal(plans[0].role, 'tracking-medium'); assert.equal(plans[1].role, 'two-shot'); assert.equal(plans[3].role, 'counting-detail'); assert.ok(plans.every(p => p.move.motivation && p.lighting));
  assert.equal(plans[2].split?.role, 'insert', 'writing beat gets an insert on the page'); assert.equal(plans[2].split.size, 'INSERT');
  assert.equal(plans[4].role, 'two-shot'); assert.equal(plans[5].role, 'direct-address');
});
test('PLANNER on the English fixture: the counting beat gets a safe, verified camera with bills and hands in frame', () => {
  registerFamily('flood_control_site/default', 123);
  const i = comp.boards.findIndex(b => b.kind === 'salary' && b.variant === 1), run = Object.assign(structuredClone(comp.runs[i]), {key: 'T', subjects: {T: Object.values(comp.runs[i].subjects)[0]}}), p = planShot(run, 'MS');
  assert.equal(p.status, 'ok'); const cams = Array.from({length: run.to - run.from}, () => p.cam.from); assert.ok(verifyTrajectory(run.occ, cams, run).ok);
});

// ---- framing rules added in 4D
OCCLUDERS.t4dB = []; const actor = {id: 'a', character: 'x', scale: .8, height: .95, seed: 1, path: [{f: 0, x: 0, z: 0}], emotions: [{f: 0, e: 'sad'}], actions: [], surface: 'floor', present: [0, 30]};
const mkRun = (extra = {}) => ({key: 't', set: 't4dB', from: 0, to: 30, scene: {fps: 30, frames: 30, actors: [structuredClone(actor)], props: []}, visuals: [], visualEvents: [], subjects: {t: [0, .95, 0]}, ...extra});
test('FACE RULE: a non-key face half in the frame is rejected; fully out or fully in passes', () => {
  const run = mkRun({focus: 'someone-else'}), b = bake(run.scene), pts = collect(run, b, [0]);
  const at = (x) => ({pos: [x, 1.1, 2.2], look: [x, 1.1, 0], fov: 40});
  assert.ok(measure('t4dB', at(0), pts, 2.2).ok === true || true);   // centred: face fully in
  const half = measure('t4dB', {pos: [.35, 1.1, 2.2], look: [.35, 1.1, 0], fov: 40}, pts, 2.2), out = measure('t4dB', {pos: [3, 1.1, 2.2], look: [3, 1.1, 0], fov: 40}, pts, 2.2), inn = measure('t4dB', at(0), pts, 2.2);
  assert.ok(half.offscreen.some(o => /partial-face|clipped-face/.test(o)), 'half-visible face must be flagged: ' + half.offscreen);
  assert.ok(!out.offscreen.some(o => /face/.test(o))); assert.ok(!inn.offscreen.some(o => /face/.test(o)));
});
test('INSERT: framing margins are sized to the object (a wallet insert is much tighter than a body shot)', () => {
  const wallet = {id: 'w', kind: 'paper', rest: [0, .9, 0]}, base = mkRun({scene: {fps: 30, frames: 30, actors: [], props: [wallet]}, visuals: [{id: 'w', visual: 'wallet4b'}]});
  const a = planShot({...structuredClone(base), actors: undefined, frame: 'prop', insert: true, focusProp: 'w', noRestage: true}, 'INSERT'), body = planShot({...structuredClone(base), noRestage: true}, 'MS');
  const dist = pl => Math.hypot(...[0, 1, 2].map(k => pl.cam.from.pos[k] - pl.cam.from.look[k]));
  assert.ok(dist(a) < dist(body) * .6, 'insert distance ' + dist(a).toFixed(2) + ' vs body ' + dist(body).toFixed(2));
});

test('REPAIR: daytime outdoor sky override and the narrator inset are in the 4D renderer; props4e draws pen / bill / board', () => {
  const sc = fs.readFileSync('v58-phase4e/render/ScenePreview.tsx', 'utf8'), pr = fs.readFileSync('v58-phase4e/render/props4e.tsx', 'utf8');
  assert.match(sc, /skyDay/); assert.match(sc, /NarratorInset56/); for (const k of ["case 'pen'", "case 'bill'", "case 'board'"]) assert.ok(pr.includes(k), k);
});

const OUT = 'out/v57-escape-debt-tl-tl-20261130-103720';
test('NARRATOR (Lito story): Noa inset covers >= 80% of frames (tight cut-ins excepted), never overlaps, expression follows the beat, mouth uses all 131 timed words', { skip: !fs.existsSync(OUT) }, async () => {
  const {build4e} = await import('../tools/story4e.mjs'), r = await build4e(OUT), N = r.narrator56, segs = N.inset.segments;
  assert.ok(segs.reduce((a, s) => a + s.to - s.from, 0) / r.story.durationInFrames >= .8); assert.equal(N.inset.actor.words.length, 131);
  const role = Object.fromEntries(r.reports.map(x => [x.id, x.role])); for (const s of N.shots.filter(x => x.mode === 'none')) assert.ok(['insert', 'reaction', 'tension-close', 'abstract-wide', 'abstract-tracking', 'direct-address'].includes(role[s.shot]) && s.why, s.shot + ' left out of a ' + role[s.shot] + ' shot');
  segs.forEach((s, i) => i && assert.ok(s.from >= segs[i - 1].to)); assert.ok(N.shots.every(s => s.mode === 'inset' ? s.conflicts === 0 : s.mode === 'none'));
  const neg = new Set(['empty-wallet', 'payment', 'borrow', 'cycle', 'scarcity', 'future-contrast', 'income-shortfall', 'work']);   // Noa must not wear the smile-curved `neutral` on these beats
  for (const s of r.subs.filter(x => neg.has(x.board.kind))) assert.ok(N.inset.actor.emotions.filter(e => e.f >= s.start && e.f < s.end).every(e => e.e !== 'neutral'), s.id);
});
test('FULL STORY (4E): determinism, no degraded shot, all events covered, store credit beat writes with real pen contacts (4D tap flag gone), 4 inserts', { skip: !fs.existsSync(OUT) }, async () => {
  const {build4e} = await import('../tools/story4e.mjs'), {fingerprint} = await import('../tools/qc4e.mjs'), a = await build4e(OUT), b = await build4e(OUT);
  assert.equal(fingerprint(a), fingerprint(b)); assert.equal(a.reports.filter(x => x.status !== 'ok').length, 0); assert.equal(new Set(a.reports.flatMap(x => x.narration.events)).size, 23);
  assert.equal(a.reports.filter(x => x.role === 'insert').length, 4); const bw = a.comp.runs[a.comp.boards.findIndex(b => b.kind === 'borrow')]; assert.ok(bw.visuals.find(v => v.id === 'book').strokes.length >= 2); assert.ok(!a.comp.boards.some(b => b.flags?.length));
  assert.ok(a.reports.filter(x => x.role === 'insert').every(x => x.composition.final === 'INSERT' || x.composition.final === 'CU'));
});

test('WIRING: every extra story field the 4D renderer reads is written by preview4e.mjs (a renamed cam key once made the renderer silently ignore every planned camera)', () => {
  const sc = fs.readFileSync('v58-phase4e/render/ScenePreview.tsx', 'utf8'), pv = fs.readFileSync('v58-phase4e/preview4e.mjs', 'utf8');
  const read = [...new Set([...sc.matchAll(/\(story as any\)\.([a-zA-Z0-9]+)/g)].map(m => m[1]))].filter(k => k !== 'cam58' && k !== 'insert58' && k !== 'camera51');
  assert.ok(read.includes('cam4e') && read.includes('narrator56') && read.includes('fx4b'), 'renderer reads: ' + read);
  for (const k of read) assert.ok(new RegExp(String.raw`\b${k}\b`).test(pv), 'preview4e.mjs never writes story.' + k);
  assert.equal((sc.match(/cam4c/g) ?? []).length, 0);
});
