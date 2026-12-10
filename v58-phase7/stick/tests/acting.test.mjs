import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildShow, actAt, poseFor} from '../acting.ts';
import {noaSvg} from '../noa.ts';

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const script = JSON.parse(read('../stories/hulog-acted.json'));
const show = buildShow(script);
const lines = show.scenes.flatMap(s => s.lines.map(l => ({...l, scene: s})));
const times = Array.from({length: Math.floor(show.seconds * 30)}, (_, f) => f / 30);
const NAMES = {nena: 'ALING NENA', jun: 'JUN', bea: 'BEA', noa: 'NOA', rico: 'RICO', liza: 'LIZA'};

test('the words are exactly the script you approved', () => {
  const doc = read('../../../docs/superpowers/specs/2026-12-10-noa-barangay-acting-design.md').replace(/\r/g, '');
  const part = doc.slice(doc.indexOf('**Scene 4'), doc.indexOf('**Scene 6'));
  const approved = [...part.matchAll(/^- (.+?): (.+)$/gm)].map(m => `${m[1]}: ${m[2].replace(/[“”]/g, '"')}`);
  assert.deepEqual(lines.map(l => `${NAMES[l.who]}: ${l.text}`), approved);
});

test('only the one speaking moves their mouth', () => {
  let opened = new Set();
  for (const t of times) {
    const a = actAt(show, t), talking = a.actors.filter(p => p.mouthOpen > 0).map(p => p.who);
    assert.ok(talking.every(w => w === a.speaker), `${talking} at ${t.toFixed(2)}s while ${a.speaker} speaks`);
    talking.forEach(w => opened.add(w));
  }
  assert.deepEqual([...opened].sort(), ['bea', 'jun', 'nena', 'noa', 'rico']);
});

test('people turn to whoever they are talking to, and Noa talks to the viewer', () => {
  for (const l of lines) {
    const a = actAt(show, (l.start + l.end) / 2), me = a.actors.find(p => p.who === l.who);
    if (l.to === 'camera') {assert.equal(me.view, 'front', l.text); continue;}
    const other = a.actors.find(p => p.who === l.to);
    assert.equal(me.view, 'side', l.text);
    assert.equal(me.facing, Math.sign(other.x - me.x), `${l.who} faces away from ${l.to}`);
    assert.notEqual(l.to, 'noa', 'nobody in the story talks to Noa');
  }
});

test('people walk in, facing the way they go, then stand still', () => {
  const at = t => actAt(show, t).actors.find(p => p.who === 'jun');
  const a = at(.4), b = at(.7);
  assert.ok(b.x > a.x + .1, 'Jun is not walking');
  assert.equal(a.view, 'side'); assert.equal(a.facing, 1);
  assert.notDeepEqual(a.pose.legs, b.pose.legs);
  const first = show.scenes[0].lines[0];
  assert.equal(at(first.start + .2).x, at(first.start + 1).x);
});

test('Noa only comes in when it is time to explain', () => {
  const noa = show.scenes[0].lines.find(l => l.who === 'noa');
  assert.ok(!actAt(show, show.scenes[0].lines[2].start).actors.some(p => p.who === 'noa'));
  const p = actAt(show, noa.start + .3).actors.find(p => p.who === 'noa');
  assert.ok(Math.abs(p.x - .65) < .01, 'Noa is still walking while talking');
});

test('each gesture moves the arms differently', () => {
  const kinds = ['idle', 'talk', 'show', 'give', 'point', 'think', 'shrug', 'jump', 'tap'];
  const drawn = kinds.map(k => noaSvg({design: 'b', view: 'side', face: 'neutral', who: 'jun', pose: poseFor(k, 'side', 1, .3)}));
  assert.equal(new Set(drawn).size, kinds.length);
  for (const s of drawn) assert.doesNotMatch(s, /NaN|undefined/);
});

test('what someone holds is drawn in their hand, and Jun keeps the phone', () => {
  const [offer, accept, shoes] = show.scenes[0].lines;
  assert.equal(actAt(show, offer.start + .5).actors.find(p => p.who === 'nena').prop, 'phone');
  assert.equal(actAt(show, shoes.start + .5).actors.find(p => p.who === 'jun').prop, 'phone');
  const plain = noaSvg({design: 'b', view: 'side', face: 'neutral', who: 'jun'});
  for (const prop of ['phone', 'shoe']) assert.notEqual(noaSvg({design: 'b', view: 'side', face: 'neutral', who: 'jun', prop}), plain);
});

test('a mouth also moves when seen from the side', () => {
  for (const who of ['jun', 'rico', 'bea']) assert.notEqual(noaSvg({design: 'b', view: 'side', face: 'happy', who, mouthOpen: .8}), noaSvg({design: 'b', view: 'side', face: 'happy', who}));
});

test('the camera has the speaker in the picture', () => {
  for (const l of lines) {
    const a = actAt(show, l.start + .6), me = a.actors.find(p => p.who === l.who), c = a.camera;
    if (Array.isArray(l.shot)) continue;   // looking at the thing being talked about
    const halfWidth = (c.pos[2] - me.z) * Math.tan(19 * Math.PI / 180) * 9 / 16;
    assert.ok(Math.abs(me.x - c.look[0]) < halfWidth - .1, `${l.who} is off screen: ${l.text}`);
  }
});

test('the camera moves fast but never jumps inside a scene', () => {
  for (const s of show.scenes) {
    let last = actAt(show, s.from + .5).camera;
    for (let t = s.from + .5; t < s.to - .01; t += 1 / 600) {
      const c = actAt(show, t).camera;
      for (const i of [0, 1, 2]) assert.ok(Math.abs(c.pos[i] - last.pos[i]) < .2 && Math.abs(c.look[i] - last.look[i]) < .2, `jumps at ${t.toFixed(2)}s`);
      last = c;
    }
  }
});

test('captions say who is talking and follow the line', () => {
  for (const l of lines) {
    const a = actAt(show, l.start + .35);
    assert.equal(a.name, NAMES[l.who]);
    assert.ok(a.caption && l.text.includes(a.caption.text.replace(/\n/g, ' ')), `${a.caption?.text} for ${l.text}`);
  }
});

test('no one stands on top of anyone else', () => {
  for (const l of lines) {
    const here = actAt(show, l.start + .5).actors;
    for (const p of here) for (const q of here) if (p.who < q.who) assert.ok(Math.abs(p.x - q.x) > .4 || Math.abs(p.z - q.z) > .5, `${p.who} and ${q.who}`);
  }
});

test('the TV is held up when it is offered, and Nena lets go of the shoe once Bea has it', () => {
  const [, , , shoes, kaya, tv] = show.scenes[0].lines;
  const nena = t => actAt(show, t).actors.find(p => p.who === 'nena').prop;
  assert.equal(nena(shoes.start + .5), 'shoe');
  assert.equal(nena(kaya.end + .1), null);
  assert.equal(nena(tv.start + .5), 'tv');
  assert.notEqual(noaSvg({design: 'b', view: 'side', face: 'happy', who: 'nena', prop: 'tv'}), noaSvg({design: 'b', view: 'side', face: 'happy', who: 'nena'}));
});
