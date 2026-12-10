import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Windows treats "Scenery" and "scenery" as the same name, so `./Scenery` would silently load scenery.ts.
test('no two source files differ only by capital letters', () => {
  const names = fs.readdirSync(new URL('..', import.meta.url)).filter(f => /\.(ts|tsx)$/.test(f)).map(f => f.replace(/\.tsx?$/, '').toLowerCase());
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
