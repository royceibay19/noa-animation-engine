import test from 'node:test';
import assert from 'node:assert/strict';
import {noaSvg, bustSvg, PEOPLE, WHO, VIEWS} from '../noa.ts';

const draw = (who, view = 'front') => noaSvg({design: 'b', view, face: 'neutral', who});
const attr = (svg, name) => svg.match(new RegExp(`data-${name}="([^"]+)"`))?.[1];
const CAST = ['noa', 'jun', 'liza', 'bea', 'nena', 'rico'];

test('everyone wears clothes below the shirt and something on their feet', () => {
  for (const who of WHO) for (const view of VIEWS) {
    assert.ok(attr(draw(who, view), 'bottom'), `${who} ${view} bottom`);
    assert.ok(attr(draw(who, view), 'feet'), `${who} ${view} feet`);
  }
  const all = WHO.map(w => draw(w));
  assert.deepEqual([...new Set(all.map(s => attr(s, 'bottom')))].sort(), ['diaper', 'pants', 'shorts', 'skirt']);
  assert.ok(all.some(s => attr(s, 'feet') === 'tsinelas'));
  assert.ok(new Set(Object.values(PEOPLE).map(p => p.top)).size >= 4, 'tee, daster, jersey, sando, polo');
});

test('each story character has their own hairstyle', () => {
  assert.equal(new Set(CAST.map(w => attr(draw(w), 'hair'))).size, CAST.length);
});

test('faces have a nose and arms end in hands with thumbs', () => {
  for (const who of WHO) {
    assert.match(draw(who), /data-nose/, who);
    assert.ok((draw(who).match(/data-thumb/g) ?? []).length >= 2, who);
  }
});

test('heads and bodies are shaded to look round', () => {
  for (const who of WHO) for (const view of VIEWS) assert.ok((draw(who, view).match(/url\(#vol\)/g) ?? []).length >= 2, `${who} ${view}`);
});

test('a bust is the head and shoulders only, for people seen through a window', () => {
  const s = bustSvg({design: 'b', view: 'front', face: 'happy', who: 'man'});
  assert.match(s, /viewBox="70 0 260 390"/);
  assert.doesNotMatch(s, /NaN|undefined/);
});

test('no NaN or undefined in anyone', () => {
  for (const who of WHO) for (const view of VIEWS) assert.doesNotMatch(draw(who, view), /NaN|undefined/, `${who} ${view}`);
});

test('there is an in-between angle: the face looks partly to one side', () => {
  for (const who of ['noa', 'liza', 'jun', 'rico']) {
    const draw = turn => noaSvg({design: 'b', who, view: 'front', face: 'neutral', turn});
    assert.equal(draw(0), noaSvg({design: 'b', who, view: 'front', face: 'neutral'}), `${who}: turn 0 is the plain front`);
    assert.notEqual(draw(1), draw(0));
    assert.notEqual(draw(1), draw(-1));
    assert.match(draw(1), /data-turn="1"/);
  }
});
