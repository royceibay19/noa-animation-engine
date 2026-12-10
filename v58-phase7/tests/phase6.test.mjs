// Phase 6 tests: general semantic planner (fresh EN + TL fixtures), general templates through the real sync compiler + performer,
// QA negative cases (bad ownership / identity, teleport, missed anchor classification, corrupt mp4, audio offset), repair bounds,
// held-out evaluation sanity. node --no-warnings --test --experimental-strip-types v58-phase6/tests/   (run from the project root)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {safeExec as execFileSync, aacFallbacks} from '../tools/proc6.mjs';   // stdin ignored, -nostdin, hard timeout, one AAC fallback
const FF = {timeout: 60000};
import {timed, EN, TL} from './fixtures6.mjs';
const {planStory} = await import('../tools/semantic6.mjs');

const cover = (p, n) => {const c = new Array(n).fill(0); for (const e of p.events) for (let w = e.wordStart; w <= e.wordEnd; w++) c[w]++; return c;};

test('PLANNER (fresh English fixture): travel / purchase hand-over / meal preparation / question found; phone reported unsupported; every word once; only cast actors', () => {
  const sp = timed(EN.text), p = planStory(sp, EN.meta), kinds = p.events.map(e => e.kind + (e.sub ? ':' + e.sub : ''));
  for (const k of ['travel', 'handover', 'handle:prepare', 'question']) assert.ok(kinds.includes(k), k + ' in ' + kinds);
  assert.equal(p.events[0].slots.agent, 'rosa'); assert.equal(p.events.find(e => e.kind === 'travel').slots.env, 'store');
  assert.equal(p.events.find(e => e.sub === 'prepare').slots.env, 'home');
  assert.ok(p.stats.unsupported.some(u => /phone/.test(u)), 'the phone is reported, not drawn');
  assert.ok(cover(p, sp.words.length).every(c => c === 1));
  const roles = new Set(EN.meta.cast.map(c => c.role)); for (const e of p.events) for (const a of [e.slots.agent, e.slots.target, ...(e.slots.others ?? [])].filter(Boolean)) assert.ok(roles.has(a), 'invented actor ' + a);
  assert.ok(p.stats.continuationRate <= .25);
});

test('PLANNER (fresh Tagalog fixture): purchase + hand-over in both directions (patient-focus "iniabot ... ng tindera"), emotion, question', () => {
  const sp = timed(TL.text), p = planStory(sp, TL.meta), h = p.events.filter(e => e.kind === 'handover');
  assert.equal(h.length, 2); assert.deepEqual([h[0].slots.agent, h[0].slots.target], ['carlo', 'tindera']); assert.deepEqual([h[1].slots.agent, h[1].slots.target], ['tindera', 'carlo']);
  assert.ok(h[0].slots.purchase, 'buying = money changes hands'); assert.equal(h[0].slots.prop.visual, 'billfan'); assert.equal(h[1].slots.prop?.noun, 'the bought goods', '"ito" = the goods (unknown noun "gatas"), never the money');
  assert.equal(p.events.find(e => e.kind === 'emotion').slots.emotion, 'sad'); assert.equal(p.events.at(-1).kind, 'question');
  assert.ok(cover(p, sp.words.length).every(c => c === 1));
});

test('NO HARDCODING: planner / templates / repair / QA contain no beat ids, story names or test-story places', () => {
  for (const f of ['semantic6.mjs', 'templates6.mjs', 'repair6.mjs', 'qa6.mjs', 'prepare6.mjs']) {
    const s = fs.readFileSync(path.join('v58-phase7/tools', f), 'utf8');
    assert.ok(!/V58B-\d|V58C-\d|\bS\d\d\b/.test(s), f + ': beat id'); assert.ok(!/\b(Ben|Lola|Ising|Lito|Rosa|Carlo|Alex)\b/.test(s), f + ': story name');
  }
});

/** compile a fixture with the real sync compiler + performer */
async function compileFixture(F) {
  const sp = timed(F.text), p = planStory(sp, F.meta), reg = await import('../../v53/characters/registry.ts'), schema = await import('../../v53/characters/schema.ts');
  const castProfiles = {}, tmpl = {}; for (const c of F.meta.cast.filter(c => c.character !== 'noa')) {const r = reg.resolve(c.character), b = schema.bodyOf(r.profile); castProfiles[c.character] = {profile: r.profile}; tmpl[c.character] = {character: c.character, scale: b.worldScale ?? .8, height: b.height, surface: 'floor', headScale: b.headScale, torso53: b.torso};}
  const story = {id: 'fixture-' + F.meta.lang, fps: 30, durationInFrames: Math.ceil(sp.duration * 30), cast: F.meta.cast, castProfiles, names: F.meta.names, lang: F.meta.lang};
  for (let k = 0; k + 1 < p.events.length; k++) p.events[k].end = p.events[k + 1].start;
  const {syncCompile} = await import('../tools/sync5.mjs'), {repairSync} = await import('../tools/repair6.mjs');
  const build = async o => {const {comp, report} = syncCompile(p.events, story, {lang: F.meta.lang, actorTemplates: tmpl, lead: o.lead}, sp.words); return {comp, sync: report, fps: 30};};
  return {sp, p, story, rep: await repairSync(build, {})};
}

test('GENERAL TEMPLATES (English + Tagalog fixtures): every beat compiles, performer clean (no reach / snap / penetration), anchors synced or explained, repair within bounds', async () => {
  const {verifyPerformance} = await import('../tools/perf4f.mjs'), {MAX_LEAD} = await import('../tools/repair6.mjs');
  for (const F of [EN, TL]) {
    const {rep} = await compileFixture(F), {comp, sync} = rep.r;
    comp.runs.forEach((run, i) => {const v = verifyPerformance(run, 30); assert.deepEqual(v.diag, [], comp.shots[i].id + ' ' + comp.boards[i].kind); assert.deepEqual(v.snaps, [], comp.shots[i].id); assert.equal(v.penetrations.length, 0);});
    for (const s of sync) if (s.status === 'exception') assert.ok(s.why, 'exception without reason: ' + s.shot); else if (s.status === 'synced') assert.ok(Math.abs(s.errFrames) <= 2);
    assert.ok(sync.filter(s => s.status === 'synced').length >= Math.ceil(.6 * sync.filter(s => s.status !== 'merged').length), F.meta.lang + ' sync rate');
    for (const L of Object.values(rep.lead)) assert.ok(Math.abs(L) <= MAX_LEAD);
    for (const a of rep.log.filter(a => a.accepted === true && a.costAfter != null && a.healthAfter != null)) {assert.ok(a.costAfter < a.costBefore); assert.ok(a.healthAfter <= a.healthBefore);}
    assert.ok(!comp.boards.some(b => b.kind === 'scarcity' || b.kind === 'cycle'), 'no finance metaphor in a non-debt story');
  }
});

test('QA NEGATIVE: bad identity (one actor id, two designs) and a teleport are caught; the clean fixture passes both', async () => {
  const {qa6Checks} = await import('../tools/qa6.mjs'), {rep, story, sp, p} = await compileFixture(TL), comp = rep.r.comp;
  const r = {comp, subs: [], story: {...story, castProfiles: {...story.castProfiles}}, speech: sp.words, cam4f: {}};
  const get = (rr, k) => qa6Checks(rr, p).find(c => c.name.includes(k));
  assert.ok(get(r, 'actor identity').pass, get(r, 'actor identity').detail); assert.ok(get(r, 'pose continuity').pass, get(r, 'pose continuity').detail);
  const bad = structuredClone(comp), a = bad.runs.find(run => run.scene.actors.some(x => x.id === 'tindera')).scene.actors.find(x => x.id === 'tindera'); a.character = 'mang-tonyo';
  assert.ok(!get({...r, comp: bad}, 'actor identity').pass, 'two designs for one role must fail');
  const tp = structuredClone(comp), run = tp.runs[0], L = run.scene.actors[0], f0 = run.from + 10; L.path = [{f: run.from, x: 0, z: .2}, {f: f0, x: 0, z: .2}, {f: f0 + 1, x: 1.2, z: .2}];
  const pc = get({...r, comp: tp}, 'pose continuity'); assert.ok(!pc.pass, 'a 1.2 m jump in one frame must fail'); assert.match(pc.detail, /mm/);
});

test('QA NEGATIVE: classification puts a failing check in BLOCKING, an advisory in WARNINGS, an n/a pass in NOT-APPLICABLE, an anchor exception in HUMAN REVIEW', async () => {
  const {classify} = await import('../tools/qa6.mjs');
  const c = classify([{name: 'a', pass: false, detail: 'x'}, {name: 'b', pass: false, advisory: true, detail: 'y'}, {name: 'c', pass: true, detail: 'n/a: no writing beat'}, {name: 'd', pass: true, detail: 'ok'}],
    {sync: [{shot: 'X', kind: 'give', status: 'exception', word: 'w', errFrames: 9, errMs: 300, why: 'missed anchor'}], plan: null, unsupportedFx: []});
  assert.deepEqual([c.counts.blocking, c.counts.warnings, c.counts.notApplicable, c.counts.passed], [1, 1, 1, 2]);
  assert.ok(c.humanReview.some(h => /X give "w": anchor \+9 frames \(300 ms\) - missed anchor/.test(h)));
  assert.ok(c.humanReview.some(h => /motion playback/.test(h)) && c.humanReview.some(h => /listening/.test(h)), 'playback / listening are always human items');
});

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'noa6-'));
test('QA NEGATIVE: a missing / corrupt / wrong-size mp4 fails ffprobe validation; a correct one passes', async () => {
  const {probe} = await import('../tools/qa6.mjs'), d = tmp(), want = {w: 540, h: 960, fps: 30, frames: 30, audio: 1};
  assert.equal(probe(path.join(d, 'none.mp4'), want).pass, false);
  fs.writeFileSync(path.join(d, 'bad.mp4'), Buffer.alloc(5000, 7)); assert.equal(probe(path.join(d, 'bad.mp4'), want).pass, false);
  const mk = (f, size) => execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', `color=c=gray:s=${size}:r=30:d=1`, '-f', 'lavfi', '-i', 'sine=f=440:d=1', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', path.join(d, f)], FF);
  mk('ok.mp4', '540x960'); mk('small.mp4', '270x480');
  assert.equal(probe(path.join(d, 'ok.mp4'), want).pass, true, probe(path.join(d, 'ok.mp4'), want).detail);
  assert.equal(probe(path.join(d, 'small.mp4'), want).pass, false);
});

test('QA NEGATIVE: an mp4 whose narration is 120 ms late fails the sample-level offset check; the aligned one passes', async () => {
  const {verifyAudio} = await import('../tools/audio5.mjs'), crypto = await import('node:crypto'), d = tmp(), d2 = tmp(), wav = path.join(d, 'narration.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', "aevalsrc='0.5*sin(2*PI*(220+180*sin(2*PI*1.3*t))*t)*(gt(mod(t,0.7),0.25))+0.001*sin(2*PI*7919*t)':s=44100:d=3", '-ac', '1', '-c:a', 'pcm_s16le', wav], FF);
  const h = crypto.createHash('sha256').update(fs.readFileSync(wav)).digest('hex');
  for (const [dir, delay] of [[d, 0], [d2, 120]]) {
    execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=540x960:r=30:d=3', '-i', wav, '-af', `adelay=${delay}:all=1`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', '3', path.join(dir, 'preview-6.mp4')], FF);
    fs.writeFileSync(path.join(dir, 'frame-qc-5.json'), '[]');
  }
  const ok = verifyAudio(d, wav, 90, false, h), late = verifyAudio(d2, wav, 90, false, h);
  assert.ok(ok[1].pass, ok[1].detail); assert.ok(!late[1].pass, 'late audio must fail: ' + late[1].detail);
  assert.ok(verifyAudio(d, wav, 90, false, 'deadbeef0000')[0].pass === false, 'a different narration hash must fail');
});

test('HELD-OUT: every word in exactly one beat on all 13 held-out scripts; continuation rate far below the Phase 2 planner', async () => {
  const {evaluate} = await import('../tools/heldout6.mjs'), e = evaluate();
  assert.equal(e.stories, 13); assert.ok(e.summary.everyWordOnce); assert.ok(e.summary.phase6ContinuationRate < .2 && e.summary.phase2ContinuationRate > .8, JSON.stringify(e.summary));
});

const BRIDGE = 'out/v58-phase6-story-unfinished-bridge-en-1796261054340';
test('QA NEGATIVE: a sign whose text is behind the actor\'s head is caught ("label text not covered"); the staged sign is clear and inside the safe area', {skip: !fs.existsSync(BRIDGE)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {qa6Checks} = await import('../tools/qa6.mjs'), r = await build4f(BRIDGE, {lead: {2: 11, 8: 14}});
  const get = rr => qa6Checks(rr, null).filter(c => /label text not covered|label safe area/.test(c.name));
  for (const c of get(r)) assert.ok(c.pass, c.name + ': ' + c.detail);
  const s = r.subs.find(x => x.run.visuals.some(v => v.visual === 'signboard')), sign = s.run.scene.props.find(p => p.id === 'sign'), lead = s.run.scene.actors.find(a => a.id === 'lito');
  sign.rest = [lead.path[0].x, 1.2, lead.path[0].z - .4];   // the sign directly behind the actor's head
  assert.ok(!get(r).find(c => /not covered/.test(c.name)).pass, 'covered text must fail');
});

// FFmpeg 9.1 native AAC encoder hangs forever on a MONO hard-gated tone with EXACT digital silence at -b:a 192k (the 2026-12-03 72-minute test hang).
const HANG_SIGNAL = "aevalsrc='0.5*sin(2*PI*(220+180*sin(2*PI*1.3*t))*t)*(gt(mod(t,0.7),0.25))':s=44100:d=3";
test('SUBPROCESS SAFETY: the exact FFmpeg AAC hang (mono, digital-silence gaps, 192k) is killed by the timeout and retried ONCE at 128k; the output is a valid mp4 and the fallback is recorded', async () => {
  const {probe} = await import('../tools/qa6.mjs'), d = tmp(), wav = path.join(d, 'gated.wav'), mp4 = path.join(d, 'gated.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', HANG_SIGNAL, '-ac', '1', '-c:a', 'pcm_s16le', wav], FF);   // PCM: no encoder, no hang
  const n0 = aacFallbacks.length, t0 = Date.now();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=540x960:r=30:d=3', '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', '3', mp4], {timeout: 8000});
  assert.equal(aacFallbacks.length, n0 + 1, 'exactly one fallback recorded'); assert.equal(aacFallbacks.at(-1).to, '128k'); assert.equal(aacFallbacks.at(-1).out, mp4);
  assert.ok(Date.now() - t0 < 40000, 'timeout + fallback finish in bounded time');
  const p = probe(mp4, {w: 540, h: 960, fps: 30, frames: 90, audio: 3}); assert.ok(p.pass, p.detail);
});
test('SUBPROCESS SAFETY: a never-ending ffmpeg command is killed at its timeout with a clear error (no hang, no fallback for a non-AAC job)', () => {
  const n0 = aacFallbacks.length, t0 = Date.now();
  assert.throws(() => execFileSync('ffmpeg', ['-v', 'error', '-re', '-f', 'lavfi', '-i', 'sine=f=440', '-f', 'null', '-'], {timeout: 2500}), /timed out after 2.5 s/);
  assert.ok(Date.now() - t0 < 15000); assert.equal(aacFallbacks.length, n0);
});
