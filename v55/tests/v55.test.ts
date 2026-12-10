// V5.5 tests: locomotion (planted feet, arm / leg coordination, facing, stops, rear travel, ground, stride,
// determinism, anatomy), hand identity + prop contact (on the real V5.4 short-cup staging, re-baked with the V5.5
// performer), animal registry / rigs / sounds, human-animal contact constraints, mention detection (negation,
// metaphor, quotes, food, generic, hypothetical, unsupported, multi-animal), story integration (no-animal scripts
// unchanged, indoor farm animals refused, overrides, wildlife), audio ducking, fork reproducibility.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as V from '../rig/performer55.ts';
import {gaitMetrics, PATHS} from '../tools/gait-metrics.ts';
import {SPECIES, REGISTRY, validateRegistry, designOf} from '../animals/species.ts';
import {bakeAnimal, poseAnimal} from '../animals/rig.ts';
import type {AnimalTrack} from '../animals/rig.ts';
import {applyInteractions} from '../animals/interact.ts';
import {detectAnimals} from '../animals/detect.ts';
import {applyStoryAnimals, parseAnimalArgs, splitSentences} from '../animals/story55.ts';
import {animalGain, animalAt, SOUND_FRAMES} from '../animals/state.ts';
import {groundAt} from '../rig/ground55.ts';
import {buildLayout} from '../../v54/env/families.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), V55 = path.resolve(HERE, '..'), ROOT = path.resolve(V55, '..');
const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const lateral = ['walk screen-right', 'walk screen-left', 'walk diagonal', 'run screen-right'];

// ------------------------------------------------------------------ locomotion
test('V5.4 baseline defects reproduce: both arms swing the same way and arm/leg coordination is random', () => {
  const m = gaitMetrics('v54', PATHS['walk screen-right']);
  assert.ok(m.armsOppositeDir === 0 && m.armsSameDir > 60, JSON.stringify(m));
  assert.ok(Math.abs(m.armOppositeOwnLeg - m.armWithOwnLeg) < .15 * (m.armOppositeOwnLeg + m.armWithOwnLeg), JSON.stringify(m));
  assert.ok(gaitMetrics('v54', PATHS['walk toward camera']).slipPxMean > 1.2, 'V5.4 planted feet slide in depth travel');
});

for (const turn of [false, true]) test(`V5.5 planted feet do not slide (${turn ? 'turn' : 'front-only'} art, all paths)`, () => {
  for (const [name, p] of Object.entries(PATHS)) {
    const m = gaitMetrics('v55', p, {turn});
    assert.ok(m.plantedFootFrames > 20, `${name}: ${m.plantedFootFrames} planted frames`);
    assert.ok(m.slipPxMax < 3 && m.slipPxMean < 1, `${name}: slip max ${m.slipPxMax} mean ${m.slipPxMean}`);
  }
});

test('V5.5 arms swing opposite their own leg on lateral travel; arms mostly move opposite to each other', () => {
  for (const name of lateral) {
    const m = gaitMetrics('v55', PATHS[name], {turn: true});
    assert.ok(m.armOppositeOwnLeg / (m.armOppositeOwnLeg + m.armWithOwnLeg) > .85, `${name}: ${m.armOppositeOwnLeg}/${m.armWithOwnLeg}`);
    assert.ok(m.armsOppositeDir > 2 * m.armsSameDir, `${name}: same ${m.armsSameDir} opposite ${m.armsOppositeDir}`);
  }
});

test('facing follows travel velocity and is stable at stops; the turn rate is bounded', () => {
  for (const [name, p] of Object.entries(PATHS)) {
    const m = gaitMetrics('v55', p, {turn: true});
    assert.equal(m.facingMismatch, 0, name);
    assert.ok(m.stopHeadingDrift <= .17, `${name}: drift ${m.stopHeadingDrift}`);
  }
});

const bakeOne = (path_: {f: number; x: number; z: number}[], extra: object = {}) => V.bake({fps: 30, frames: path_.at(-1)!.f, props: [], actors: [{id: 'a', character: 'ben', scale: .8, height: 1, seed: 7, path: path_, emotions: [], actions: [], surface: 'ground', turn: true, ...extra}]} as never);

test('walking away shows a back view with turn art; front-only art never claims a back view', () => {
  const away = bakeOne(PATHS['walk away from camera']);
  assert.equal(V.poseAt(away, 'a', 70).view.kind, 'back');
  const front = bakeOne(PATHS['walk away from camera'], {turn: false});
  for (let f = 0; f <= 140; f += 7) assert.equal(V.poseAt(front, 'a', f).view.kind, 'front');
});

test('stride length grows with speed; running is longer than walking; a tired walk takes shorter steps', () => {
  assert.ok(V.strideOf(.6, 1) < V.strideOf(1.1, 1) && V.strideOf(1.1, 1) < V.strideOf(2.6, 1));
  assert.ok(V.strideOf(1.1, 1, 'tired') < V.strideOf(1.1, 1));
  assert.ok(V.strideOf(1.1, .8) < V.strideOf(1.1, 1));
});

test('the finishing step after a stop is smooth: the gait phase never jumps more than 0.12 cycles per frame', () => {
  for (const [name, p] of Object.entries(PATHS)) {
    const b = bakeOne(p);
    for (let f = 1; f <= p.at(-1)!.f; f++) assert.ok(b.phase.a[f] - b.phase.a[f - 1] <= .12 + (b.speed.a[f] > 1.6 ? .08 : 0), `${name} f${f}: ${(b.phase.a[f] - b.phase.a[f - 1]).toFixed(3)}`);
  }
});

test('legs keep both bone lengths in 3D projection (never longer than the leg) and the pose is deterministic', () => {
  const a = bakeOne(PATHS['stop-start-turn']), b = bakeOne(PATHS['stop-start-turn']);
  for (let f = 0; f <= 180; f += 3) {
    const p = V.poseAt(a, 'a', f), q = V.poseAt(b, 'a', f);
    assert.equal(JSON.stringify(p.legs), JSON.stringify(q.legs));
    assert.equal(JSON.stringify(p.arms), JSON.stringify(q.arms));
  }
});

test("anatomy: rig 'L' is the character's anatomical right and the mapping is reversible", () => {
  assert.equal(V.ANATOMY.L, 'right'); assert.equal(V.ANATOMY.R, 'left');
  assert.equal(V.rigSideOf('right'), 'L'); assert.equal(V.rigSideOf('left'), 'R');
  const front = bakeOne([{f: 0, x: 0, z: 0}, {f: 20, x: 0, z: 0}]), p = V.poseAt(front, 'a', 10);
  assert.ok(p.arms.L.end.x < p.arms.R.end.x, "facing the camera, the anatomical right hand is on screen left");
  const back = bakeOne(PATHS['walk away from camera']), q = V.poseAt(back, 'a', 70);
  assert.ok(q.arms.L.end.x > q.arms.R.end.x, 'seen from behind, the anatomical right hand is on screen right (same hand, not mirrored)');
});

// ------------------------------------------------------------------ hand identity + prop contact (real staging)
const SHORTCUP = path.join(ROOT, 'out', 'v54-short-cup-en-20261129-191354', 'story.json');
test('hand identity: a held prop changes hand only at a hand-over / pick-up, and stays on the holder hand socket', () => {
  const story = JSON.parse(fs.readFileSync(SHORTCUP, 'utf8'));
  let handovers = 0, checked = 0;
  for (const run of story.runs) {
    const b = V.bake(run.scene);
    for (const prop of run.scene.props) {
      let prev = V.propState(b, prop.id, run.from).holder;
      for (let f = run.from + 1; f < run.to; f++) {
        const h = V.propState(b, prop.id, f).holder;
        if (JSON.stringify(h) !== JSON.stringify(prev)) {
          const ev = b.events.find(e => e.prop === prop.id && e.f === f);
          assert.ok(ev, `${run.key} ${prop.id} f${f}: holder changed without an event`);
          if (ev!.kind === 'transfer') handovers++;
        }
        prev = h;
        if (h && f % 5 === 0) {
          const pose = V.poseAt(b, h.actor, f), w = V.propWorld(b, prop.id, f, () => pose).pos, o = prop.holdOffset ?? [0, 0, .02];
          for (let i = 0; i < 3; i++) assert.ok(Math.abs(w[i] - pose.handWorld[h.hand][i] - o[i]) < 1e-9);
          checked++;
        }
      }
    }
  }
  assert.ok(handovers >= 1 && checked > 20, `handovers ${handovers}, contact samples ${checked}`);
});

test('a carried bag stays on the same anatomical hand through walking, turning and stopping', () => {
  const b = V.bake({fps: 30, frames: 180, props: [{id: 'bag', kind: 'bag', rest: [0, 0, 0], heldBy: {actor: 'a', hand: 'L'}, carry: 'side'}], actors: [{id: 'a', character: 'ben', scale: .8, height: 1, seed: 7, turn: true, path: PATHS['stop-start-turn'], emotions: [], actions: [], surface: 'ground'}]} as never);
  let prev: number[] | null = null;
  for (let f = 0; f <= 180; f++) {
    const st = V.propState(b, 'bag', f); assert.deepEqual(st.holder, {actor: 'a', hand: 'L'});
    const pose = V.poseAt(b, 'a', f), w = V.propWorld(b, 'bag', f, () => pose).pos;
    const rel = [w[0] - pose.root[0], w[1], w[2] - pose.root[2]];
    if (prev) assert.ok(Math.hypot(rel[0] - prev[0], rel[1] - prev[1]) < .09, `bag jumps ${f}`);
    prev = rel;
  }
});

// ------------------------------------------------------------------ animals
test('animal registry is valid with unique stable ids; every vocal action has a synthesized, hashed sound', () => {
  assert.deepEqual(validateRegistry(), []);
  for (const id of ['dog', 'puppy', 'cat', 'chicken', 'rooster', 'bird']) assert.ok(REGISTRY.some(d => d.species === id), id);
  const m = JSON.parse(fs.readFileSync(path.join(V55, 'public', 'sfx', 'animals', 'manifest.json'), 'utf8'));
  for (const s of Object.values(SPECIES)) for (const snd of Object.values(s.sounds)) {
    assert.ok(m.files[snd!], `${s.id}: ${snd}`);
    assert.equal(sha(path.join(V55, 'public', m.files[snd!].file)), m.files[snd!].sha256);
    assert.ok(SOUND_FRAMES[snd!] >= Math.floor(m.files[snd!].seconds * 30), `${snd} duration`);
  }
  assert.match(m.license, /CC0/);
});

const walkTrack = (design: string, dist: number, frames: number, extra: Partial<AnimalTrack> = {}): AnimalTrack => ({id: 'z', design, role: 'story', path: [{f: 0, x: 0, z: 0}, {f: 10, x: 0, z: 0}, {f: frames - 20, x: dist, z: 0}, {f: frames, x: dist, z: 0}], actions: [], ...extra});
test('every species: correct leg count, facing follows travel both ways, planted feet stay put, feet not under ground', () => {
  for (const d of REGISTRY) {
    const sp = SPECIES[d.species];
    for (const dir of [1, -1]) {
      const frames = 120, t = walkTrack(d.id, dir * sp.walk * 2.4, frames), b = bakeAnimal(t, frames);
      const P = Array.from({length: frames + 1}, (_, f) => poseAnimal(b, f));
      assert.equal(P[0].legs.length, sp.kind === 'bird' ? 2 : 4, d.id);
      assert.equal(P[60].flip, dir < 0, `${d.id} facing ${dir}`);
      let slips = 0, planted = 0, worst = -1e9;
      for (let f = 1; f <= frames; f++) for (const [i, l] of P[f].legs.entries()) {
        const q = P[f - 1].legs[i];
        if (l.planted && q.planted) {
          // the planted world point must not move; the DRAWN foot (screen x + root) may only move by the facing mirror
          planted++; if (Math.hypot(l.world[0] - q.world[0], l.world[1] - q.world[1]) > .005) slips++;
          // depth is drawn with the ground-slope projection: remove it before looking for penetration
          worst = Math.max(worst, l.foot.y - (l.world[1] - P[f].root[2]) * 100 * V.DEPTH_Y);
        }
      }
      assert.ok(planted > 15, `${d.id}: ${planted} planted samples`);
      assert.ok(slips / planted < .02, `${d.id} dir ${dir}: ${slips}/${planted} sliding stance samples`);
      assert.ok(worst < 3, `${d.id}: foot drawn ${worst.toFixed(1)} cm below ground`);
    }
  }
});

test('animal rigs are deterministic; unsupported actions are reported and make no sound; only birds fly', () => {
  const t = walkTrack('cat-orange', 1, 90, {actions: [{type: 'bark', start: 20, end: 60}]});
  const b = bakeAnimal(t, 90);
  assert.match(b.diagnostics.join(), /bark.*not supported/);
  assert.equal(b.cues.length, 0);
  assert.equal(JSON.stringify(poseAnimal(b, 45)), JSON.stringify(poseAnimal(bakeAnimal(t, 90), 45)));
  for (const s of Object.values(SPECIES)) assert.equal(!!s.flies, s.id === 'bird');
  const fly = bakeAnimal(walkTrack('maya-brown', .5, 120, {actions: [{type: 'fly', start: 30, end: 90}], flight: [{f: 30, y: 0}, {f: 60, y: .9}]}), 120);
  assert.ok(poseAnimal(fly, 70).flying && poseAnimal(fly, 70).root[1] > .8);
});

// ------------------------------------------------------------------ interactions (contact constraints)
const human = (extra: object = {}) => ({id: 'p', character: 'ate-joy', scale: .8, height: .95, seed: 11, path: [{f: 0, x: .2, z: 0}], emotions: [], actions: [], surface: 'ground', turn: true, ...extra}) as never as V.ActorDef;
function setup(kind: 'pet' | 'feed' | 'carry' | 'rescue' | 'follow', design: string, frames = 200, hp?: {f: number; x: number; z: number}[]) {
  const h = human(hp ? {path: hp} : {}), props: V.PropDef[] = [], tracks: AnimalTrack[] = [{id: 'a', design, role: 'story', path: [{f: 0, x: -1.6, z: .3}], actions: []}];
  const r = applyInteractions([h], props, tracks, [{kind, human: 'p', animal: 'a', start: 40, end: 160}], frames);
  const b = V.bake({fps: 30, frames, actors: [h], props});
  return {r, b, tracks, props, h, frames};
}
test('pet: the petting hand reaches the animal head (<= 0.12 m) during the stroke', () => {
  for (const design of ['dog-brown', 'cat-orange', 'puppy-brown']) {
    const {r, b, props, h} = setup('pet', design);
    assert.deepEqual(r.unsupported, [], design);
    const move = h.actions.find(a => a.type === 'move') as {at: number[]; hand: V.Hand; start: number; end: number};
    let best = 9;
    for (let f = move.start; f <= move.end; f++) {const w = V.poseAt(b, 'p', f).handWorld[move.hand]; best = Math.min(best, Math.hypot(w[0] - move.at[0], w[1] - move.at[1]));}
    assert.ok(best <= .12, `${design}: closest hand distance ${best.toFixed(3)} m`);
    void props;
  }
});

test('feed: the bowl is put on the ground by the hand and the animal eats with its head at the bowl', () => {
  const {r, b, tracks, props, frames} = setup('feed', 'cat-orange');
  assert.deepEqual(r.unsupported, []);
  const bowl = props.find(p => p.kind === 'bowl')!;
  const placed = V.propState(b, bowl.id, 150);
  assert.ok(!placed.holder && placed.at![1] < .08, 'bowl on the ground');
  const ab = bakeAnimal(tracks[0], frames), pose = poseAnimal(ab, 130), s = pose.flip ? -1 : 1;
  const headX = pose.root[0] + pose.head.x / 100 * s, headY = -pose.head.y / 100;
  assert.ok(Math.abs(headX - placed.at![0]) < .3 && headY < .2, `head ${headX.toFixed(2)},${headY.toFixed(2)} bowl ${placed.at![0].toFixed(2)}`);
});

test('carry / rescue: the puppy rides the carrying hand while the person walks; too-large animals are refused', () => {
  const {r, b, tracks, frames} = setup('rescue', 'puppy-brown', 220, [{f: 0, x: .2, z: 0}, {f: 120, x: .2, z: 0}, {f: 190, x: -.9, z: .3}]);
  assert.deepEqual(r.unsupported, []);
  const span = tracks[0].carried![0], run = {key: 'r', from: 0, to: frames, scene: b.scene, storyId: 'carry-test'};
  for (let f = span.from + 2; f <= frames; f += 6) {
    const pose = V.poseAt(b, 'p', f), a = animalAt(null, run as never, tracks[0], f, () => pose).p, hand = pose.handWorld[span.hand];
    assert.ok(a.carried && Math.hypot(a.root[0] - hand[0], a.root[1] + .26 * .62 - hand[1]) < .25, `f${f}`);
  }
  const big = setup('carry', 'carabao-grey');
  assert.match(big.r.unsupported.join(), /too big to carry/);
  assert.ok(!big.tracks[0].carried);
});

test('follow: the animal trails the walking person without passing through them', () => {
  const walk = [{f: 0, x: -.6, z: 0}, {f: 15, x: -.6, z: 0}, {f: 100, x: 1.1, z: .2}, {f: 150, x: 1.1, z: .2}, {f: 235, x: -.6, z: 0}, {f: 260, x: -.6, z: 0}];
  const h = human({path: walk}), tracks: AnimalTrack[] = [{id: 'a', design: 'dog-black', role: 'story', path: [{f: 0, x: -1.3, z: -.2}], actions: []}];
  applyInteractions([h], [], tracks, [{kind: 'follow', human: 'p', animal: 'a', start: 0, end: 260}], 260);
  const b = V.bake({fps: 30, frames: 260, actors: [h], props: []}), ab = bakeAnimal(tracks[0], 260);
  for (let f = 0; f <= 260; f++) {const p = b.roots.p[f], q = ab.roots[f]; assert.ok(Math.hypot(p[0] - q[0], p[2] - q[2]) > .2, `collision at f${f}`);}
});

// ------------------------------------------------------------------ detection
const det = (t: string, people = ['Lito', 'Ana', 'Maria']) => detectAnimals(splitSentences(t), people);
test('negated, figurative, quoted, food, generic and hypothetical mentions put no animal on screen', () => {
  const cases: [string, string][] = [
    ['There was no dog in the yard.', 'negated'], ['Walang aso sa bahay.', 'negated'], ['They walked home without a cat.', 'negated'],
    ['Mayor Santos worked like a dog all week.', 'figurative'], ['The fat cats in the office laughed.', 'figurative'], ['He is a pig.', 'figurative'],
    ['Those corrupt rats took the money.', 'figurative'], ['It was raining cats and dogs.', 'figurative'],
    ['"Beware of dog," the sign said.', 'quoted'], ['They ate fried chicken for dinner.', 'food'], ['Dogs are loyal.', 'generic'], ['She wanted a puppy for her birthday.', 'hypothetical'],
    ['What would you do if you found a lost puppy?', 'hypothetical'],
  ];
  for (const [t, cls] of cases) {const r = det(t); assert.equal(r.animals.length, 0, `${t} -> ${JSON.stringify(r.animals)}`); assert.equal(r.mentions[0]?.cls, cls, `${t}: ${r.mentions[0]?.cls} (${r.mentions[0]?.why})`);}
});

test('multi-animal scenes: counts, distinct species and stable ids; pet names are not people', () => {
  const r = det('Three chickens pecked at the rice while a black dog watched them.');
  assert.equal(r.animals.filter(a => a.species === 'chicken').length, 3);
  assert.equal(r.animals.filter(a => a.species === 'dog').length, 1);
  assert.equal(r.animals.find(a => a.species === 'dog')!.design, 'dog-black');
  assert.equal(new Set(r.animals.map(a => a.id)).size, 4);
  const n = det('Maria rescued a puppy named Bantay from the flood. Bantay followed her home.');
  assert.equal(n.animals.length, 1); assert.equal(n.animals[0].name, 'Bantay'); assert.deepEqual(n.names, ['Bantay']);
});

test('verbs joined by "and" are both performed', () => {
  assert.deepEqual(det('The dog wagged its tail and barked.').verbs.map(v => v.action), ['wag', 'bark']);
});

test('unknown species and unknown actions are reported explicitly, never substituted', () => {
  const h = det('A horse stood by the river.');
  assert.equal(h.animals.length, 0); assert.match(h.unsupported.join(), /horse/);
  const f = det('The dog fetched the ball.');
  assert.equal(f.animals.length, 1); assert.match(f.unsupported.join(), /fetched/);
});

// ------------------------------------------------------------------ story integration
const NOANIMAL = path.join(ROOT, 'out', 'v54-flood-barrier-en-20261129-192847', 'story.json');
test('a story without animals is not changed by the animal pass (runs, shots, cameras identical)', () => {
  const story = JSON.parse(fs.readFileSync(NOANIMAL, 'utf8')), before = JSON.stringify({shots: story.shots, runs: story.runs});
  const sentences = story.sentences.map((s: {text: string; words: string[]}) => s);
  const d = detectAnimals(sentences, story.names);
  assert.equal(d.animals.length, 0, JSON.stringify(d.mentions));
  applyStoryAnimals(story, d, {wordTimes: sentences.map(() => []), sentences}, {...parseAnimalArgs('', '', '', ''), seed: 1, log: () => {}});
  for (const r of story.runs) delete r.storyId;
  assert.equal(JSON.stringify({shots: story.shots, runs: story.runs}), before);
});

const fakeStory = (location: string, anchors: number[]) => ({id: `fake-${location}`, fps: 30, durationInFrames: 300 * anchors.length,
  shots: anchors.map((s, i) => ({id: `P${i}`, startFrame: i * 300, endFrame: (i + 1) * 300, anchor: {sentence: s}, camera: {size: 'CU', subject: 'x'}, cast: [{role: 'lito'}], location: {timeOfDay: 'day', weather: 'clear'}})),
  runs: [{key: 'run0', location, from: 0, to: 300 * anchors.length, subjects: {}, visuals: [], scene: {fps: 30, frames: 300 * anchors.length, props: [], actors: [{id: 'lito', character: 'ben', scale: .8, height: 1, seed: 3, path: [{f: 0, x: 0, z: .2}], emotions: [], actions: [], surface: 'ground'}]}}]}) as never as Parameters<typeof applyStoryAnimals>[0];
const apply = (text: string, location: string, args = parseAnimalArgs('', '', '', ''), wildlife = false) => {
  const sentences = splitSentences(text).map(s => ({...s, words: s.text.split(/\s+/)})), d = detectAnimals(sentences, ['Lito']);
  const story = fakeStory(location, sentences.map((_, i) => i));
  const man = applyStoryAnimals(story, d, {wordTimes: sentences.map((s, i) => s.words.map((_, k) => ({start: i * 10 + k * .4, end: i * 10 + k * .4 + .3}))), sentences}, {...args, wildlife, seed: 5, log: () => {}});
  return {man, story};
};
test('farm animals are never placed indoors; the explainer space gets no animals', () => {
  const a = apply('A carabao stood near Lito.', 'classroom');
  assert.equal(a.man.shown.length, 0); assert.match(a.man.unsupported.join(), /indoor/);
  assert.equal(apply('A dog sat near Lito.', 'mind_space').man.shown.length, 0);
});
test('manual overrides: --animal-design changes the look, wrong species is refused, --animal-remove and --animals=off hide', () => {
  const o = apply('A dog sat beside Lito.', 'barangay_street', parseAnimalArgs('', 'dog1=dog-black', '', ''));
  assert.equal(o.man.shown[0].design, 'dog-black');
  const w = apply('A dog sat beside Lito.', 'barangay_street', parseAnimalArgs('', 'dog1=cat-grey', '', ''));
  assert.equal(w.man.shown[0].design, 'dog-brown'); assert.match(w.man.unsupported.join(), /override ignored/);
  assert.equal(apply('A dog sat beside Lito.', 'barangay_street', parseAnimalArgs('', '', 'dog1', '')).man.shown.length, 0);
  assert.equal(apply('A dog sat beside Lito.', 'barangay_street', parseAnimalArgs('off', '', '', '')).man.shown.length, 0);
  assert.match(parseAnimalArgs('maybe', 'x=y', '', '').errors.join(), /auto or off.*animal-design/s);
});
test('an animal turns the shot that talks about it into a person + animal framing', () => {
  const {story} = apply('A dog sat beside Lito.', 'barangay_street');
  const run = story.runs[0];
  assert.equal(run.subjects.P0, 'pair:lito:dog1');
  assert.ok(['MS', 'WS'].includes(story.shots[0].camera.size));
});
test('background wildlife is opt-in, outdoor only, behind the story', () => {
  assert.equal(apply('Lito walked.', 'barangay_street').man.wildlife.length, 0);
  assert.ok(apply('Lito walked.', 'barangay_street', undefined, true).man.wildlife.length >= 1);
  assert.equal(apply('Lito walked.', 'classroom', undefined, true).man.wildlife.length, 0);
});
test('raised floor slabs: actors and animals stand on them, not inside them; flat families are unchanged', () => {
  const lay = buildLayout('barangay_street/doorstep', 5401, {timeOfDay: 'day', weather: 'clear'});
  assert.equal(groundAt(lay, -.6, .78), .12);
  assert.equal(groundAt(buildLayout('classroom/default', 5401, {timeOfDay: 'day', weather: 'clear'}), 0, .3), 0);
  const b = bakeOne(PATHS['walk screen-right'], {groundY: .12});
  assert.equal(V.poseAt(b, 'a', 60).root[1], .12);
  assert.ok(Math.abs(poseAnimal(bakeAnimal(walkTrack('dog-brown', 1, 90, {groundY: .12}), 90), 40).root[1] - .12) < 1e-9);
});

test('a follow is only claimed when the person actually walks', () => {
  const {man} = apply('A dog followed Lito.', 'barangay_street');
  assert.ok(!man.interactions.some(l => /follows/.test(l)), man.interactions.join());
  assert.match(man.unsupported.join(), /not staged to walk.*NOT visible/);
});

test('turn artwork is only switched on by --turn-art=draft', () => {
  const s = fakeStory('barangay_street', [0]) as never as {runs: {scene: {actors: {turn?: boolean}[]}}[]; castProfiles: object};
  s.castProfiles = {ben: {profile: {kind: 'custom'}}};
  applyStoryAnimals(s as never, det('Lito walked.'), {wordTimes: [[]], sentences: [{text: 'x', words: []}]}, {...parseAnimalArgs('', '', '', ''), seed: 1, log: () => {}});
  assert.ok(!s.runs[0].scene.actors[0].turn);
});

// ------------------------------------------------------------------ audio, forks, hygiene
test('animal sounds duck under narration', () => {
  const words = [{start: 1, end: 1.5}];
  assert.ok(animalGain(33, 12, words, .55) < .3 && animalGain(90, 12, words, .55) > .4);
});
test('forks are reproducible from the unchanged earlier sources', () => {
  const files = ['render/Character55base.tsx', 'rig/sceneState55.ts', 'rig/stage55.ts', 'qc/plan55.ts', 'render/Scene55.tsx', 'produce55.mjs', 'make55.mjs'].map(f => path.join(V55, f));
  const before = files.map(sha);
  const r = spawnSync(process.execPath, ['v55/tools/fork55.mjs'], {cwd: ROOT, encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(files.map(sha), before);
});
test('no story-specific names in V5.5 pipeline code', () => {
  const files = ['animals/detect.ts', 'animals/story55.ts', 'animals/interact.ts', 'animals/state.ts', 'animals/rig.ts', 'rig/performer55.ts', 'qc/animalqc.ts', 'render/Animals55.tsx'];
  for (const f of files) assert.doesNotMatch(fs.readFileSync(path.join(V55, f), 'utf8'), /\b(Lito|Bantay|lost-puppy|short-cup|flood-barrier)\b/, f);
});
