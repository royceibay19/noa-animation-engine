// The people of Ang Huling Handaan: their locked drawings come through unchanged, and tears and hugs only add to them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {draw} from '../videos/handaan/cast.ts';
import {layers} from '../videos/handaan/acting.ts';
import {ARMS, pose} from '../lib/rig.ts';
import {CAST_HANDAAN, FACES} from '../cinematic/names.ts';

const at = (who, key, t, more = {}) => layers({who, t, keys: [{at: 0, ...key}], light: 'day', ...more});
test('without tears or a hug it is exactly the locked drawing', () => {
  for (const who of CAST_HANDAAN) for (const face of ['happy', 'sad', 'shocked', 'laugh', 'think']) for (const sit of [false, true])
    assert.deepEqual(at(who, {face, arms: 'lap'}, 1.2, {sit}), {back: draw(who, pose([{at: 0, face, arms: 'lap'}], 1.2, {sit}), 'day')}, `${who} ${face}`);
});
test('every face and pose can be drawn, silent and speaking, in every light', () => {
  for (const who of CAST_HANDAAN) for (const face of FACES) for (const arms of Object.keys(ARMS)) for (const talk of [undefined, .6]) for (const light of ['day', 'night']) {
    const {back, front} = at(who, {face, arms}, 1.6, {talk, light});
    for (const svg of [back, front ?? back]) {assert.ok(!/NaN|undefined/.test(svg), `${who} ${face} ${arms}`); assert.equal(svg.split('<g').length, svg.split('</g>').length); assert.ok(svg.endsWith('</svg>'));}
    assert.equal(!!front, arms === 'embrace');
  }
});
test('tears are whole drops: one for grief, one on each cheek for joy, and none before they begin', () => {
  const drops = (...a) => at(...a).back.split('#9FDFFF').length - 1;
  assert.equal(drops('lolaHanda', {face: 'tear'}, 0), 0);
  assert.equal(drops('lolaHanda', {face: 'tear'}, 1.6), 1);
  assert.equal(drops('apo', {face: 'weep'}, 1.6), 2);
  assert.equal(drops('lola', {face: 'sad'}, 1.6), 0);
});
