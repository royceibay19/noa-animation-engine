import test from 'node:test';
import assert from 'node:assert/strict';
import {toonSvg, parts3d} from '../lib/toon.ts';
import {pose} from '../lib/rig.ts';

const NEW = ['tala', 'kenji', 'buboy', 'kikay', 'migo', 'ramon', 'lupita', 'kapitan', 'nanay', 'bunso', 'lolo', 'mateo', 'rosa', 'pepe', 'marino', 'kusinero', 'bosun'];

test('the new characters draw, and none is a copy of another or of the old cast', () => {
  const seen = new Set(['noa', 'nena', 'bata'].map(who => toonSvg({who})));
  for (const who of NEW) {
    const svg = toonSvg({who});
    assert.ok(!svg.includes('undefined'), who);
    assert.ok(!seen.has(svg), `${who} looks like somebody else`);
    seen.add(svg);
  }
});
test('every new character can act every face', () => {
  for (const who of NEW) for (const face of ['happy', 'shocked', 'laugh', 'think', 'smug'])
    assert.ok(!toonSvg({who, face}).includes('NaN'), `${who} ${face}`);
});
test('laughing and sweating faces have their drops', () => {
  for (const face of ['laugh', 'sweat']) assert.ok(toonSvg({who: 'migo', face}).includes('#9FDBF7'), face);
  assert.ok(!toonSvg({who: 'migo', face: 'happy'}).includes('#9FDBF7'));
});
test('the 3D face leaves the drops out of the drawing and lists them, to be built as real drops', () => {
  const laugh = parts3d('migo', pose([{at: 0, face: 'laugh'}], 9));
  assert.ok(!laugh.face.includes('#9FDBF7'), 'no flat drop to be cut in half by the round head');
  assert.equal(laugh.tears.length, 2);
  assert.equal(parts3d('migo', pose([{at: 0, face: 'sweat'}], 9)).tears.length, 3);
  assert.equal(parts3d('migo', pose([{at: 0, face: 'happy'}], 9)).tears.length, 0);
});
