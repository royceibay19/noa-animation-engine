// M6 tests: automatic QC (framing, continuity, lighting, visual repetition), 3-6 s hooks, comment CTA near the
// end, TheQuietWhy outro. Story-agnostic: every story in m4/data/stories.json, plus injected failures.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {selectHook6, hookEndFor, historyEntry6, musicVolume6, bandsAtVideo, ZONES6, overlaps, BRAND, OUTRO6, COMMENT_LEAD, HOOK_MIN, HOOK_MAX} from '../rig/hook6.ts';
import {OFFSET, BEAT, FPS, candidates, tokens} from '../../m5/rig/hook.ts';
import {planQC, verifyFraming} from '../qc/plan.ts';
import {frameViolations, solveShot} from '../qc/framing.ts';
import {checkContinuity} from '../qc/continuity.ts';
import {light, lightingIssues, exposureFor, contrastFor, dhash, hamming, repetition, LIGHT, NEAR_DUP} from '../qc/pixels.ts';
import {directCamera, project} from '../rig/camera.ts';
import {groupCaptions} from '../../m3/rig/captions.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const STORIES = JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8'));
const inputOf = (s: any) => ({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame});
const clone = (x: any) => JSON.parse(JSON.stringify(x));

// ------------------------------------------------------------------ camera
test('camera: corrections move the picture in the documented direction', () => {
  const shot = {camera: {size: 'MS', angle: 'eye', move: 'static', subject: 'x', screenPos: 'center'}};
  const T: [number, number, number] = [0, 1.4, 0];
  const c0 = directCamera(shot, .5, T, null), p0 = project(c0, T);
  assert.ok(Math.abs(p0.x - .5) < 1e-6 && Math.abs(p0.y - .5) < 1e-6, 'subject at screen centre');
  assert.ok(project(directCamera(shot, .5, T, null, undefined, {lookDy: .2}), T).y > .5, 'lookDy > 0 moves the subject down');
  assert.ok(project(directCamera(shot, .5, T, null, undefined, {lookDx: .2}), T).x < .5, 'lookDx > 0 moves the subject left');
  const far = directCamera(shot, .5, T, null, undefined, {distScale: 1.5});
  assert.ok(far.pos[2] > c0.pos[2] * 1.4, 'distScale pulls back');
});

// ------------------------------------------------------------------ framing QC
test('framing: after automatic correction no frame of any story has a framing problem (auto, 3 s and 6 s hooks)', () => {
  for (const s of STORIES) for (const hs of ['auto', 3, 6] as const) {
    const h = selectHook6(inputOf(s), [], {hookSeconds: hs});
    const q = planQC(s, h);
    const bad = verifyFraming(s, h, q.corrections);
    assert.deepEqual(bad.slice(0, 5), [], `${s.id} hook ${hs}: ${bad.length} problem frames`);
  }
});

test('framing: injected problems are detected and the solver fixes them', () => {
  const s = STORIES[0], h = selectHook6(inputOf(s), []);
  const shot = s.shots.find((x: any) => x.camera.size === 'MS' || x.camera.size === 'MCU') ?? s.shots[1];
  const mid = Math.round((shot.startFrame + shot.endFrame) / 2);
  const bands = [{name: 'captions', y0: ZONES6.captions[0], y1: ZONES6.captions[1]}];
  // push the frame up until faces sit in the caption band
  let bad: any = null;
  for (const dy of [.1, .2, .3, .4, .5, .6, .7, .8]) {const v = frameViolations(s, mid, {lookDy: dy}, bands); if (v.some(x => x.kind === 'face-under-text')) {bad = {lookDy: dy}; break;}}
  assert.ok(bad, 'an injected pedestal puts a face under the captions');
  const fixed = solveShot(s, shot.id, () => bands, bad);
  assert.ok(fixed.after < fixed.before && fixed.remaining.filter(v => v.kind === 'face-under-text').length === 0, `solver: ${fixed.before} -> ${fixed.after}`);
  // camera pushed inside a character
  const inside = frameViolations(s, mid, {distScale: .02}, []);
  assert.ok(inside.some(v => v.kind === 'camera-inside' || v.kind === 'subject-offscreen' || v.kind === 'face-too-big'), 'camera on top of the subject is flagged');
  void h;
});

test('framing: hook frames keep faces clear of the big hook title; split halves centre their subject', () => {
  for (const s of STORIES) {
    const h = selectHook6(inputOf(s), []), q = planQC(s, h);
    if (h.visual.mode === 'split') {
      assert.ok(q.split && Math.abs(q.split.left.shiftX) < 1080 && q.split.left.zoom <= 1 && q.split.right.zoom <= 1);
      assert.match(q.split.left.focus, /^prop:|shot subject/);
    } else assert.equal(q.hook!.remaining.filter(v => v.kind === 'face-under-text').length, 0, `${s.id} face under the hook title`);
  }
});

// ------------------------------------------------------------------ continuity
test('continuity: the three stories have no continuity errors', () => {
  for (const s of STORIES) {const e = checkContinuity(s).filter(x => x.level === 'error'); assert.deepEqual(e, [], s.id);}
});
test('continuity: injected time-of-day change and wrong character drawing are caught', () => {
  const s = clone(STORIES[0]);
  const i = s.shots.findIndex((x: any, k: number) => k > 0 && x.location.id === s.shots[k - 1].location.id);
  s.shots[i].location.timeOfDay = s.shots[i].location.timeOfDay === 'night' ? 'day' : 'night';
  assert.ok(checkContinuity(s).some(x => x.check === 'location state' && x.level === 'error'));
  const t = clone(STORIES[0]); t.runs[0].scene.actors[0].character = 'james';
  assert.ok(checkContinuity(t).some(x => x.check === 'cast identity'));
});

// ------------------------------------------------------------------ lighting + visual repetition (pixels)
const img = (fn: (x: number, y: number) => number) => {const w = 90, h = 160, px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = Math.max(0, Math.min(255, Math.round(fn(x, y)))); return {w, h, px};};
test('lighting: dark, flat and clipped pictures are flagged and the corrections move them into range', () => {
  const dark = light(img((x, y) => 10 + ((x + y) % 7)));
  assert.ok(lightingIssues(dark).some(m => /too dark/.test(m)));
  assert.ok(exposureFor(dark) > 1);
  const flat = light(img(() => 120 + Math.random() * 6));
  assert.ok(lightingIssues(flat).some(m => /flat/.test(m)) && contrastFor(flat) > 1);
  const good = light(img((x, y) => 60 + (y / 160) * 120 + (x % 9) * 4));
  assert.deepEqual(lightingIssues(good), []); assert.equal(exposureFor(good), 1); assert.equal(contrastFor(good), 1);
  const bright = light(img(() => 252));
  assert.ok(lightingIssues(bright).some(m => /bright|clipped/.test(m)) && exposureFor(bright) < 1);
  assert.ok(LIGHT.target[0] >= LIGHT.minMean && LIGHT.target[1] <= LIGHT.maxMean);
});
test('visual repetition: identical pictures match, different pictures do not; history only counts other stories', () => {
  const a = img((x, y) => (x * 3 + y) % 255), b = img((x, y) => (x * 3 + y) % 255 + 2), c = img((x, y) => 255 - (x * 7 + y * 2) % 255);
  assert.equal(hamming(dhash(a), dhash(a)), 0);
  assert.ok(hamming(dhash(a), dhash(b)) <= NEAR_DUP);
  assert.ok(hamming(dhash(a), dhash(c)) > NEAR_DUP);
  const r = repetition([{key: 's/A', hash: dhash(a), story: 's'}, {key: 's/B', hash: dhash(b), story: 's'}, {key: 's/C', hash: dhash(c), story: 's'}],
    [{key: 'other/X', hash: dhash(a), story: 'other'}, {key: 's/old', hash: dhash(c), story: 's'}]);
  assert.deepEqual(r.within.map(x => x.slice(0, 2)), [['s/A', 's/B']]);
  assert.deepEqual(r.across.map(x => x.slice(0, 2)).sort(), [['s/A', 'other/X'], ['s/B', 'other/X']]);
});

// ------------------------------------------------------------------ hooks 3-6 s
test('hooks: auto length is 3-6 s and ends where a sentence or caption phrase ends', () => {
  for (const s of STORIES) {
    const h = selectHook6(inputOf(s), []);
    assert.ok(h.hookEnd >= HOOK_MIN && h.hookEnd <= HOOK_MAX, `${s.id} hook ${h.hookSeconds}s`);
    const ends = [...s.words.map((w: any) => OFFSET + Math.round(w.end * FPS) + 3), ...groupCaptions(s.words).map((g: any) => OFFSET + Math.round(g.end * FPS))];
    assert.ok(ends.includes(h.hookEnd), `${s.id} hook ends mid-phrase`);
    assert.equal(h.offset % BEAT, 0);
  }
});
test('hooks: requested 3, 4, 5 and 6 s hooks are honoured within half a second', () => {
  for (const s of STORIES) for (const want of [3, 4, 5, 6]) {
    const {end} = hookEndFor(inputOf(s), want);
    assert.ok(Math.abs(end - want * FPS) <= 15 && end >= HOOK_MIN && end <= HOOK_MAX, `${s.id} ${want}s -> ${end / FPS}s`);
  }
  assert.equal(hookEndFor(inputOf(STORIES[0]), 9).end <= HOOK_MAX, true, 'out-of-range requests are clamped');
});

// ------------------------------------------------------------------ CTA near the end + brand
test('comment CTA sits near the ending (after the hook), in its own zone, through the end card', () => {
  for (const s of STORIES) {
    const h = selectHook6(inputOf(s), []);
    assert.ok(h.comment.from >= h.outroPlan.from - COMMENT_LEAD && h.comment.from > h.hookEnd, `${s.id} comment at ${h.comment.from}`);
    assert.ok(h.comment.from > h.total * .55, 'comment is in the last part of the video');
    assert.ok(h.comment.to <= h.total && h.comment.to > h.outroPlan.press);
  }
  for (const z of ['captions', 'brand', 'subscribe', 'banner'] as const) assert.ok(!overlaps(ZONES6.comment, ZONES6[z]), `comment vs ${z}`);
  assert.ok(!overlaps(ZONES6.banner, ZONES6.captions) && !overlaps(ZONES6.brand, ZONES6.subscribe) && !overlaps(ZONES6.titleBig, ZONES6.captions));
});
test('outro is branded TheQuietWhy, timed in order, and the story ends before it', () => {
  assert.equal(BRAND.name, 'TheQuietWhy'); assert.equal(BRAND.parts.join(''), BRAND.name);
  const src = fs.readFileSync(path.join(ROOT, 'm6', 'render', 'Brand.tsx'), 'utf8');
  assert.ok(src.includes('BRAND.parts') && src.includes('BRAND.line') && !/youtube|tiktok/i.test(src));
  for (const s of STORIES) {
    const h = selectHook6(inputOf(s), []), o = h.outroPlan;
    assert.equal(h.total, OFFSET + s.durationInFrames + OUTRO6); assert.equal(o.from, OFFSET + s.durationInFrames); assert.equal(o.to, h.total);
    assert.ok(o.from < o.logo && o.logo < o.word && o.word < o.button && o.button < o.press && o.press < o.to);
    assert.ok(OFFSET + s.narration.endFrame <= o.from, 'narration finishes before the end card');
  }
});
test('text zones: captions / banner / CTA bands are reported to framing QC exactly when visible', () => {
  const s = STORIES[0], h = selectHook6(inputOf(s), []);
  assert.ok(bandsAtVideo(h, s.words, 2).some(b => b.name === 'hook title'));
  assert.ok(bandsAtVideo(h, s.words, h.offset + 1).some(b => b.name === 'hook banner'));
  assert.ok(!bandsAtVideo(h, s.words, h.hookEnd + 1).some(b => b.name === 'hook banner'));
  assert.ok(bandsAtVideo(h, s.words, h.comment.from + 1).some(b => b.name === 'comment CTA'));
  assert.ok(!bandsAtVideo(h, s.words, h.outroPlan.from + 1).some(b => b.name === 'captions'));
});

// ------------------------------------------------------------------ selection, grounding, audio
test('hook text stays grounded in the script / plan; selection deterministic; history and visual penalties change it', () => {
  for (const s of STORIES) {
    const allowed = new Set([...s.sentences.flatMap((x: any) => tokens(x.text)), ...s.planShots.flatMap((p: any) => p.overlay ? tokens(p.overlay.text) : []), ...s.shots.flatMap((sh: any) => sh.props.flatMap((p: any) => p.state ? tokens(p.state) : [])), ...tokens('fictional character source to be added before publishing')]);
    for (const c of candidates(inputOf(s))) for (const w of tokens([c.title.top, c.title.bottom, c.title.left, c.title.right, c.title.tag].filter(Boolean).join(' '))) assert.ok(allowed.has(w), `${s.id}: ${w}`);
    const a = selectHook6(inputOf(s), []), b = selectHook6(inputOf(s), []);
    assert.equal(a.signature, b.signature);
    assert.notEqual(selectHook6(inputOf(s), [historyEntry6(s.id, a, inputOf(s), 't')]).template, a.template);
    assert.notEqual(selectHook6(inputOf(s), [], {extraPenalty: {[a.template]: {p: 2, why: 'looks like another video'}}}).template, a.template);
  }
});
test('music ducks under every word, also inside the longer hook', () => {
  for (const s of STORIES) {
    const h = selectHook6(inputOf(s), [], {hookSeconds: 6});
    for (const w of s.words) assert.ok(musicVolume6(h.offset + Math.round((w.start + w.end) / 2 * FPS), s.words, h.offset, h.total, h.outroPlan.from) < .2);
  }
});

// ------------------------------------------------------------------ preservation + hygiene
test('narration used by M6 is the approved take, byte-identical', () => {
  const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  for (const s of STORIES) {
    assert.equal(sha(path.join(ROOT, '..', 'noa-engine', s.narration.source.replace(/^noa-engine\//, ''))), s.narration.sha256);
    assert.equal(sha(path.join(ROOT, 'm5', 'public', s.narration.file)), s.narration.sha256);
  }
});
test('M6 code has no story ids, scene data or double-encoded text', () => {
  const files = ['m6/rig', 'm6/qc', 'm6/render'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).map(f => path.join(ROOT, d, f))).filter(f => /\.(ts|tsx)$/.test(f)).concat(path.join(ROOT, 'm6', 'render-m6.mjs'));
  const ids = STORIES.flatMap((s: any) => [s.id, ...s.shots.map((x: any) => x.id)]);
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const id of ids) assert.ok(!new RegExp(`['"\`]${id}['"\`]`).test(t), `${path.basename(f)} mentions ${id}`);
    assert.ok(!/Ã.|â€|â‚|âœ/.test(t), `${path.basename(f)} has mojibake`);
  }
});
