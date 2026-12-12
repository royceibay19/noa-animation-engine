import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const studio = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = fs.readdirSync(studio, {recursive: true}).map(String).filter(f => /\.(ts|tsx|mjs)$/.test(f));

test('the studio borrows nothing from the older video folders', () => {
  assert.ok(files.length > 20, `only ${files.length} files`);
  for (const file of files) {
    const text = fs.readFileSync(path.join(studio, file), 'utf8');
    for (const [, spec] of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"](\.[^'"]+)['"]/g)) {
      const target = path.resolve(path.dirname(path.join(studio, file)), spec);
      assert.ok(!path.relative(studio, target).startsWith('..'), `${file} imports ${spec}`);
      assert.ok(['', '.ts', '.tsx', '.mjs'].some(e => fs.existsSync(target + e)), `${file}: ${spec} does not exist`);
    }
  }
});
