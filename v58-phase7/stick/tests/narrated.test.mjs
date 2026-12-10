import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildStory, storyAt, cues} from '../narrated.ts';

const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const speech = read('../stories/noa-kuwento-ni-jun.speech.json');
const story = buildStory(read('../stories/kuwento-ni-jun.json'), speech);
const beats = story.scenes.flatMap(s => s.beats.map(b => ({...b, scene: s})));
const times = Array.from({length: Math.floor(story.seconds * 30)}, (_, f) => f / 30);
/** When Noa says these words (the n-th time). */
const said = (phrase, n = 0) => {
  const plain = s => s.toLowerCase().replace(/[^a-z0-9ñ]+/g, ''), want = phrase.split(' ').map(plain), W = speech.words;
  const found = W.map((_, i) => i).filter(i => want.every((w, k) => W[i + k] && plain(W[i + k].text) === w));
  assert.ok(found.length > n, `Noa never says "${phrase}"`);
  return W[found[n]].start;
};
const cardText = t => JSON.stringify(storyAt(story, t).card ?? '');

test('the video lasts as long as the recording and never goes long without something new', () => {
  assert.ok(story.seconds >= speech.duration && story.seconds < speech.duration + 2);
  for (let i = 1; i < beats.length; i++) {
    assert.ok(beats[i].start > beats[i - 1].start, `"${beats[i].at}" is out of order`);
    assert.ok(beats[i].start - beats[i - 1].start < 7, `nothing new for a long time before "${beats[i].at}"`);
  }
});

test('every amount of money appears on screen while Noa says it', () => {
  for (const [words, shown, n] of [['labinlimang libong', '15,000'], ["Isang libo't limandaan", '1,500'], ['Anim na raan', '600'], ["libo't dalawandaan", '1,200'],
    ['Dalawang libo', '2,000'], ["Limang libo't tatlong", '5,300'], ['walong daan', '800'], ["Limang libo't tatlong", '5,300', 1], ["animnapu't tatlong", '63,600']])
    assert.ok(cardText(said(words, n) + 1.1).includes(shown), `₱${shown} is not shown when she says "${words}": ${cardText(said(words, n) + 1.1)}`);
});

test('whoever she names is on screen', () => {
  const names = {Jun: 'jun', Liza: 'liza', Bea: 'bea', Nena: 'nena', Rico: 'rico'};
  for (const w of speech.words) {
    const who = names[w.text.replace(/[^A-Za-z]/g, '')];
    if (who) assert.ok(storyAt(story, w.start + .5).actors.some(a => a.who === who), `${who} is missing at ${w.start.toFixed(1)}s`);
  }
});

test('the things she talks about are in someone’s hands', () => {
  const held = t => storyAt(story, t).actors.map(a => a.prop);
  assert.ok(held(said('bagong cellphone') + .8).includes('phone'));
  assert.ok(held(said('ang sapatos') + .8).includes('shoe'));
  assert.ok(held(said('May TV pa') + .8).includes('tv'));
});

test('Noa moves her mouth when she tells it; a character only when she is quoting them', () => {
  for (const t of times) {
    const a = storyAt(story, t), open = a.actors.filter(p => p.mouthOpen > 0).map(p => p.who);
    assert.ok(open.length <= 1, `${open} at ${t.toFixed(1)}s`);
  }
  const mouths = t => times.filter(x => x > t && x < t + 1).flatMap(x => storyAt(story, x).actors.filter(p => p.mouthOpen > 0).map(p => p.who));
  assert.ok(mouths(said('Boss')).includes('rico'));
  assert.ok(mouths(said('Napansin mo') + .8).includes('noa'));
});

test('the camera keeps its subject in the picture and never jumps inside a scene', () => {
  for (const s of story.scenes) {
    for (const b of s.beats) if (b.cam?.on) {
      const a = storyAt(story, b.start + .9), me = a.actors.find(p => p.who === b.cam.on);
      assert.ok(me, `${b.cam.on} not there at "${b.at}"`);
      assert.ok(Math.abs(me.x - a.camera.look[0]) < .45, `${b.cam.on} off centre at "${b.at}"`);
    }
    let last = storyAt(story, s.from + .5).camera;
    for (let t = s.from + .5; t < s.to - .01; t += 1 / 300) {
      const c = storyAt(story, t).camera;
      for (const i of [0, 1, 2]) assert.ok(Math.abs(c.pos[i] - last.pos[i]) < .4 && Math.abs(c.look[i] - last.look[i]) < .4, `jumps at ${t.toFixed(2)}s`);
      last = c;
    }
  }
});

test('captions follow her words', () => {
  const a = storyAt(story, said('Napansin mo') + .2);
  assert.match(a.caption.text, /Napansin/);
});

test('there is a sound cue for every new card and every new place', () => {
  const all = cues(story);
  assert.equal(all.filter(c => c.kind === 'whoosh').length, story.scenes.length - 1);
  assert.ok(all.filter(c => c.kind === 'pop').length >= 15);
  assert.ok(all.every(c => c.at >= 0 && c.at < story.seconds));
});

const offCentre = (t, who) => {const a = storyAt(story, t), p = a.actors.find(p => p.who === who); return p ? Math.abs(p.x - a.camera.look[0]) : Infinity;};

test('when she says a name, the camera slides over to that person', () => {
  const names = {Jun: 'jun', Liza: 'liza', Bea: 'bea', Nena: 'nena', Rico: 'rico'};
  for (const w of speech.words) {
    const who = names[w.text.replace(/[^A-Za-z]/g, '')];
    if (who) assert.ok(offCentre(w.start + .4, who) < .35, `camera is not on ${who} at ${w.start.toFixed(1)}s (off by ${offCentre(w.start + .4, who).toFixed(2)} m)`);
  }
});

test('the camera follows someone while they walk in', () => {
  for (const b of beats) if (b.cam?.on) for (const after of [.55, .75, .9]) {
    const t = b.start + after, next = beats.find(x => x.start > b.start);
    if (t < Math.min(b.scene.to, next?.start ?? story.seconds)) assert.ok(offCentre(t, b.cam.on) < .35, `${b.cam.on} drifts out at ${t.toFixed(1)}s ("${b.at}")`);
  }
});

test('the slide to a new person is smooth: it is still on the way a quarter second in', () => {
  const t = said('Sabi ni Liza') + .3;   // she says "Liza" here
  const word = speech.words.find(w => w.start >= t - .35 && /Liza/.test(w.text));
  const from = storyAt(story, word.start - .17).camera.look[0], mid = storyAt(story, word.start + .1).camera.look[0], to = storyAt(story, word.start + .4).camera.look[0];
  assert.ok(Math.abs(to - from) > .3, 'the camera did not move');
  assert.ok(Math.abs(mid - from) > .08 && Math.abs(to - mid) > .08, `jumps instead of sliding: ${from.toFixed(2)} ${mid.toFixed(2)} ${to.toFixed(2)}`);
});

test('when two people are talking it stays wider, so the partner is still partly in view', () => {
  const liza = speech.words.find(w => w.start > 11 && /Liza/.test(w.text)), rico = speech.words.find(w => /Rico/.test(w.text));
  for (const w of [liza, rico]) {const c = storyAt(story, w.start + .6).camera; assert.ok(Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2]) > 3.8, `too close at ${w.start.toFixed(1)}s`);}
});

const viewOf = (t, who) => storyAt(story, t).actors.find(p => p.who === who)?.view;

test('when the camera zooms in on someone they face the front, and go back to side view after', () => {
  const liza = speech.words.find(w => w.start > 11 && /Liza/.test(w.text));
  assert.equal(viewOf(liza.start - .4, 'liza'), 'side', 'before the zoom');
  assert.equal(viewOf(liza.start + .5, 'liza'), 'front', 'while zoomed in on her');
  assert.equal(viewOf(liza.start + .5, 'jun'), 'side', 'the one not zoomed on stays sideways');
  const after = beats.find(b => b.start > liza.start && b.cam?.two);
  assert.equal(viewOf(after.start + .5, 'liza'), 'side', 'after the camera pulls back');
});

test('nobody walks facing the front', () => {
  for (const t of times) {
    const a = storyAt(story, t), b = storyAt(story, t + 1 / 30);
    for (const p of a.actors) {
      const q = b.actors.find(q => q.who === p.who);
      if (q && a.place === b.place && Math.abs(q.x - p.x) > .01) assert.equal(p.view, 'side', `${p.who} slides along facing front at ${t.toFixed(2)}s`);
    }
  }
});

const lizaName = () => speech.words.find(w => w.start > 11 && /Liza/.test(w.text));

test('the camera swings round to her front while she stays where she is', () => {
  const t0 = lizaName().start - .4, t1 = lizaName().start + .8;
  const before = storyAt(story, t0), zoomed = storyAt(story, t1);
  const her = m => m.actors.find(p => p.who === 'liza');
  assert.deepEqual([her(zoomed).x, her(zoomed).z, her(zoomed).facing], [her(before).x, her(before).z, her(before).facing], 'she moved');
  assert.ok(Math.abs(before.camera.yaw) < .05, 'starts straight on, seeing her side');
  assert.ok(zoomed.camera.yaw * her(zoomed).facing > .55, `does not come round to the side she faces: ${zoomed.camera.yaw}`);
  assert.ok((zoomed.camera.pos[0] - zoomed.camera.look[0]) * her(zoomed).facing > 1.5, 'the camera itself has not travelled');
});

test('her drawing goes from side, through an in-between angle, to the front as the camera arrives', () => {
  const start = lizaName().start - .15, seen = Array.from({length: 30}, (_, i) => storyAt(story, start + i / 30).actors.find(p => p.who === 'liza'));
  assert.equal(seen[0].view, 'side');
  assert.ok(seen.some(p => p.view === 'front' && Math.abs(p.turn) > .4), 'no in-between angle');
  assert.ok(seen.at(-1).view === 'front' && Math.abs(seen.at(-1).turn) < .1, 'does not end facing front');
  const turns = seen.filter(p => p.view === 'front').map(p => Math.abs(p.turn));
  for (let i = 1; i < turns.length; i++) assert.ok(turns[i - 1] - turns[i] < .3 && turns[i] <= turns[i - 1] + 1e-6, `jumps: ${turns.map(v => v.toFixed(2))}`);
});

test('after swinging round, nobody else is standing in front of the person it zoomed in on', () => {
  const halfWidth = Math.tan(19 * Math.PI / 180) * 9 / 16;
  for (const b of beats) if (b.cam?.on) {
    const next = beats.find(x => x.start > b.start), t = b.start + .85;
    if (t >= Math.min(b.scene.to, next?.start ?? story.seconds)) continue;
    const a = storyAt(story, t), me = a.actors.find(p => p.who === b.cam.on), c = a.camera;
    const towards = [Math.sin(c.yaw), Math.cos(c.yaw)], right = [Math.cos(c.yaw), -Math.sin(c.yaw)], far = Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2]);
    for (const o of a.actors) {
      const d = [o.x - me.x, o.z - me.z], closer = d[0] * towards[0] + d[1] * towards[1];
      if (o === me || closer < .2 || o.view !== 'side' && me.view !== 'front') continue;
      const aside = Math.abs(d[0] * right[0] + d[1] * right[1]) / ((far - closer) * halfWidth);
      assert.ok(aside > .85, `${o.who} covers ${me.who} at ${t.toFixed(1)}s (${aside.toFixed(2)})`);
    }
  }
});
