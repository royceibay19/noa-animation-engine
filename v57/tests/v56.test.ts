// V5.6 tests (no rendering): real V5.4 / V5.5 stories through V5.1 camera selection, hook, V5.6 pre-render QC and the
// narrator placement, then the narrator QC. Covers wide / medium / close shots, a two-person hand-over, walking, an
// animal interaction, camera transitions (cuts and moves) and the CTA; plus speaker attribution, lip sync, duplicate
// Noas, unchanged story actors, inset vs captions and the fork / cache behaviour.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {selectCameras} from '../../v55/rig/select55.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {planQC} from '../qc/plan56x.ts';
import {narrate, stripNarrator, isNarr, narratedRange, INSET, INSET_R, R_MIN} from '../narrator/narrator56.ts';
import {narratorQC} from '../narrator/qc56.ts';
import {frameState51} from '../rig/sceneState56.ts';
import {poseAt} from '../../v55/rig/performer55.ts';
import {ZONES6} from '../../m6/rig/hook6.ts';
import {faceShare} from '../narrator/pixels56.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..');
const RUNS = {flood: 'v55-flood-barrier-en-20261130-043956', puppy: 'v55-lost-puppy-en-20261130-050916', cup: 'v54-short-cup-en-20261129-191354'};
type Any = any;   // eslint-disable-line @typescript-eslint/no-explicit-any
const HIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'v55', 'history', 'en', 'hooks.json'), 'utf8'));
const cache = new Map<string, Any>();
function prepared(key: keyof typeof RUNS) {
  if (cache.has(key)) return cache.get(key);
  const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', RUNS[key], 'story.json'), 'utf8'));
  story.camera51 = Object.fromEntries(selectCameras(story, {mode: 'auto', overrides: {}, intensityScale: 1}).map((x: Any) => [x.shot, x.move]));
  const hook = selectHook7({story: story.id, sentences: story.sentences, words: story.words, names: story.names, planShots: story.planShots, clipShots: story.shots, clipFrames: story.durationInFrames, narrationEnd: story.narration.endFrame}, HIST, {hookSeconds: 'auto'});
  const q = planQC(story, hook), st = {...story, corrections: q.corrections, camera51: q.camera51};
  const r = narrate(st, hook), qc = narratorQC(r.story, hook);
  const out = {plain: st, hook, story: r.story, plan: r.narrator, qc};
  cache.set(key, out); return out;
}
const modeOf = (p: Any, shot: string) => p.plan.shots.find((s: Any) => s.shot === shot)?.mode;
const framesOf = (p: Any, shot: string) => p.qc.frames.filter((x: Any) => x.shot === shot);

for (const key of Object.keys(RUNS) as (keyof typeof RUNS)[]) {
  test(`${key}: Noa visible in 100% of narrated frames, no narrator QC error or warning, one Noa at a time`, () => {
    const p = prepared(key);
    assert.equal(p.qc.coverage.pct, 100, JSON.stringify(p.qc.coverage));
    assert.equal(p.qc.coverage.narrated, narratedRange(p.story)[1] - narratedRange(p.story)[0] + 1);
    const bad = p.qc.findings.filter((x: Any) => x.level !== 'info');
    assert.deepEqual(bad.map((x: Any) => `${x.check} ${x.at}: ${x.detail}`), []);
    assert.ok(p.plan.shots.some((s: Any) => s.mode === 'world'), 'at least one world-space narrator shot');
  });
}

test('wide and medium shots: world-space narrator (readable, standing still, beside the action)', () => {
  let ws = 0, ms = 0;
  for (const key of ['flood', 'puppy'] as const) {
    const p = prepared(key);
    for (const s of p.story.shots) {
      if (modeOf(p, s.id) !== 'world') continue;
      if (s.camera.size === 'WS') ws++; if (s.camera.size === 'MS') ms++;
      const fr = framesOf(p, s.id);
      assert.ok(fr.every((x: Any) => x.visible && x.mode === 'world' && x.r >= R_MIN), `${key} ${s.id}`);
      const a = p.story.runs.flatMap((r: Any) => r.scene.actors).find((x: Any) => x.id === 'narr-' + s.id);
      assert.equal(a.path.length, 1, 'one standing position - no foot sliding');
    }
  }
  assert.ok(ws >= 2 && ms >= 2, `world narrator in ${ws} wide and ${ms} medium shots`);
});

test('close shots (CU / MCU) keep their framing: inset narrator or world, always visible', () => {
  let n = 0;
  for (const key of ['flood', 'puppy', 'cup'] as const) {
    const p = prepared(key);
    for (const s of p.story.shots.filter((x: Any) => ['CU', 'MCU', 'ECU', 'INSERT'].includes(x.camera.size))) {
      const m = modeOf(p, s.id); if (!m || m === 'actor') continue; n++;
      if (['CU', 'ECU', 'INSERT'].includes(s.camera.size)) assert.equal(m, 'inset', `${key} ${s.id} ${s.camera.size}`);
      assert.deepEqual(p.story.corrections[s.id], p.plain.corrections[s.id], `${key} ${s.id}: close framing unchanged`);
      assert.ok(framesOf(p, s.id).every((x: Any) => x.visible), `${key} ${s.id}`);
    }
  }
  assert.ok(n >= 3, `${n} close shots checked`);
});

test('two-person hand-over: narrator never hides the hand-over or either face', () => {
  const p = prepared('cup'), hand = p.story.shots.filter((s: Any) => s.actions.some((a: Any) => /hand|give/.test(a.verb)));
  assert.ok(hand.length >= 1);
  for (const s of hand) {
    assert.ok(framesOf(p, s.id).every((x: Any) => x.visible), s.id);
    assert.equal(p.qc.findings.filter((x: Any) => x.check === 'narrator-occlusion' && x.at === s.id).length, 0, s.id);
  }
});

test('walking: the story actor walks, the narrator stands; both visible, no new framing problem', () => {
  const p = prepared('flood'), walk = p.story.shots.filter((s: Any) => s.actions.some((a: Any) => /walk|wade|run/.test(a.verb)));
  assert.ok(walk.length >= 1);
  for (const s of walk) {
    assert.ok(framesOf(p, s.id).every((x: Any) => x.visible), s.id);
    const st = frameState51(p.story, s.startFrame + 2, p.story.corrections[s.id]), st2 = frameState51(p.story, s.endFrame - 3, p.story.corrections[s.id]);
    const id = 'narr-' + s.id;
    if (st.ids.includes(id)) assert.deepEqual(st.poses[id].root, st2.poses[id].root, 'narrator root fixed while the actor walks');
  }
});

test('animal interaction (pet / feed): the puppy stays uncovered and the narrator visible', () => {
  const p = prepared('puppy'), an = p.story.shots.filter((s: Any) => s.actions.some((a: Any) => /pet|feed/.test(a.verb)) || /pet|fed/i.test(p.story.sentences.map((x: Any) => x.text).join(' ')));
  assert.ok(an.length >= 1);
  const animal = p.story.runs.flatMap((r: Any) => r.animals ?? [])[0];
  assert.ok(animal, 'the story has its puppy');
  for (const s of p.story.shots) {
    if (!(animal.present[0] < s.endFrame && animal.present[1] > s.startFrame)) continue;
    assert.ok(framesOf(p, s.id).every((x: Any) => x.visible), s.id);
    assert.equal(p.qc.findings.filter((x: Any) => x.check === 'narrator-occlusion' && x.at === s.id).length, 0, `${s.id}: narrator adds no problem near the animal`);
  }
});

test('camera transitions: visible on both sides of every cut, never two Noas, camera moves covered frame by frame', () => {
  for (const key of ['flood', 'puppy', 'cup'] as const) {
    const p = prepared(key), [n0, n1] = narratedRange(p.story);
    for (let i = 1; i < p.story.shots.length; i++) {
      const c = p.story.shots[i].startFrame; if (c - 1 < n0 || c > n1) continue;
      for (const f of [c - 1, c]) assert.ok(p.qc.frames.find((x: Any) => x.f === f)?.visible, `${key} f${f} around cut ${p.story.shots[i].id}`);
    }
    assert.equal(p.qc.findings.filter((x: Any) => x.check === 'duplicate-noa').length, 0);
    const moving = p.story.shots.filter((s: Any) => p.story.camera51[s.id]?.family && !['hold', 'legacy'].includes(p.story.camera51[s.id].family));
    for (const s of moving) assert.ok(framesOf(p, s.id).every((x: Any) => x.visible), `${key} ${s.id} ${p.story.camera51[s.id].family}`);
  }
});

test('CTA / explainer space: Noa is the story actor and speaks the narration himself - no second Noa', () => {
  for (const key of ['flood', 'puppy'] as const) {
    const p = prepared(key), cta = p.story.shots.filter((s: Any) => s.location.id === 'mind_space');
    assert.ok(cta.length >= 1);
    for (const s of cta) {
      assert.equal(modeOf(p, s.id), 'actor');
      const run = p.story.runs.find((r: Any) => s.startFrame >= r.from && s.startFrame < r.to);
      assert.ok(!run.scene.actors.some((a: Any) => isNarr(a.id)), 'no narrator actor in the CTA run');
      assert.ok(run.scene.actors.find((a: Any) => a.character === 'noa').words?.length, 'Noa carries the narration words');
      assert.ok(!p.plan.inset.segments.some((g: Any) => g.from < s.endFrame && g.to > s.startFrame), 'no inset over the CTA');
    }
  }
});

test('speaker attribution + lip sync: only Noa has the words; mouth follows the word timestamps', () => {
  for (const key of Object.keys(RUNS) as (keyof typeof RUNS)[]) {
    const p = prepared(key);
    for (const r of p.story.runs) for (const a of r.scene.actors) if (a.words) assert.equal(a.character, 'noa', `${key} ${a.id}`);
    assert.equal(p.qc.lipSync.mismatched, 0, `${key} ${JSON.stringify(p.qc.lipSync)}`);
    assert.ok(p.qc.lipSync.checked > 300);
    // a narrator mouth is open inside a word and closed in a long pause
    const w = p.story.words, gap = w.findIndex((x: Any, i: number) => i && x.start - w[i - 1].end > .35);
    const N = p.story.runs.flatMap((r: Any) => r.scene.actors).filter((a: Any) => isNarr(a.id));
    const inWord = Math.round((w[3].start + w[3].end) / 2 * 30), who = N.find((a: Any) => inWord >= a.present[0] && inWord < a.present[1]);
    if (who) {const st = frameState51(p.story, inWord, {}); assert.equal(poseAt(st.b, who.id, inWord).mouth.speaking, true);}
    if (gap > 0) {
      const f = Math.round((w[gap - 1].end + .15) * 30), who2 = N.find((a: Any) => f >= a.present[0] && f < a.present[1]);
      if (who2) {const st = frameState51(p.story, f, {}); assert.equal(poseAt(st.b, who2.id, f).mouth.speaking, false);}
    }
  }
});

test('story actors are unchanged by the narrator (same poses), and stripNarrator restores the story', () => {
  const p = prepared('flood'), plain = stripNarrator(p.story);
  assert.ok(!plain.narrator56 && !plain.runs.some((r: Any) => r.narr56 !== undefined || r.scene.actors.some((a: Any) => isNarr(a.id))));
  for (const f of [30, 300, 640, 900]) {
    const a = frameState51(p.story, f, {}), b = frameState51(plain, f, {});
    for (const id of b.ids) {assert.deepEqual(a.poses[id].root, b.poses[id].root, `f${f} ${id}`); assert.deepEqual(a.poses[id].arms, b.poses[id].arms, `f${f} ${id}`);}
  }
});

test('inset: only in fallback shots, never under captions / banner / CTA bands, small', () => {
  for (const key of Object.keys(RUNS) as (keyof typeof RUNS)[]) {
    const p = prepared(key);
    for (const g of p.plan.inset.segments) {
      assert.equal(modeOf(p, g.shot), 'inset');
      const c = INSET[g.corner as keyof typeof INSET];
      for (const z of [ZONES6.captions, ZONES6.comment, ZONES6.banner]) assert.ok(c.y + INSET_R <= z[0] || c.y - INSET_R >= z[1], `${key} ${g.shot} ${g.corner} vs ${z}`);
    }
    const insetFrames = p.plan.inset.segments.reduce((n: number, g: Any) => n + g.to - g.from, 0);
    assert.ok(insetFrames < p.story.durationInFrames * .6, `${key}: inset is a fallback, not a permanent overlay (${insetFrames} frames)`);
  }
  assert.ok(INSET_R * 2 * 1920 / 1080 < .3, 'inset narrower than 30% of the frame');
});

test('pixel visibility measure: a changed face region counts, an unchanged one does not', () => {
  const W = 270, H = 480, A = new Uint8Array(W * H * 3), B = new Uint8Array(W * H * 3);
  assert.equal(faceShare(A, B, .5, .5, .1), 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 135) ** 2 / 50 ** 2 + (y - 240) ** 2 / 50 ** 2 < 1) B[(y * W + x) * 3] = 255;
  assert.ok(faceShare(A, B, .5, .5, .1) > .9);
});
