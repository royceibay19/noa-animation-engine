import test from 'node:test';
import assert from 'node:assert/strict';
import {onScreen, FOV, ASPECT} from '../frame.ts';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => a.map(v => v / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Where a point shows on screen: -1 to 1 across and up. */
function seen(pos, look, p) {
  const f = unit(sub(look, pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, pos);
  const h = Math.tan(FOV * Math.PI / 360) * dot(d, f);
  return [dot(d, r) / (h * ASPECT), dot(d, u) / h];
}
const CAMERAS = [[[0, 1.55, 4.3], [0, 1.15, 0]], [[1.2, 12, 10], [0, .2, -6.5]], [[-1.2, 1.9, 5], [0, 1.15, 0]]];

test('a sign lands where asked, whatever the camera is doing', () => {
  for (const [pos, look] of CAMERAS) {
    const [x, y] = seen(pos, look, onScreen(pos, look, 0, .62, .7).at);
    assert.ok(Math.abs(x) < 1e-6 && Math.abs(y - .62) < 1e-6, `${x} ${y}`);
  }
});
test('its width is the asked share of the screen, so it is never cut off', () => {
  for (const [pos, look] of CAMERAS) {
    const {at, width, turn} = onScreen(pos, look, 0, .62, .7);
    const right = [Math.cos(turn[1]), 0, -Math.sin(turn[1])];
    const edge = at.map((v, i) => v + right[i] * width / 2);
    assert.ok(Math.abs(seen(pos, look, edge)[0] - .7) < 1e-6);
  }
});

test('the words on a sign fit inside its board', async () => {
  const {sign} = await import('../art.ts');
  for (const text of ['PATEROS', '2019', '2 NA LANG', '1 LINGGO', 'MAINIT', 'PENOY']) {
    const size = Number(sign(text).match(/font-size="(\d+)"/)[1]);
    assert.ok(size * text.length * .74 <= 340, `${text} at ${size}`);
  }
});
