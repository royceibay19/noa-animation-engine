// Baseline check (V5.3): every file that existed before V5.3 work (V4 voice/profile, M0-M7, V5.1, V5.2, all outputs and
// histories, the V4 and V5.2 backups) must be byte-identical.   node v53/tools/hashcheck.mjs   (exit 1 on any change)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const V53 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V53, '..'), PARENT = path.resolve(ROOT, '..'), V4 = path.join(PARENT, 'noa-engine');
const changed = [], missing = []; let n = 0;
for (const [file, dir] of [['baseline-project-sha256.txt', ROOT], ['baseline-v4-sha256.txt', V4], ['baseline-backups-sha256.txt', PARENT]]) {
  for (const line of fs.readFileSync(path.join(V53, 'verify', file), 'utf8').split('\n')) {
    const m = line.match(/^([0-9a-f]{64}) \*?(.+)$/); if (!m) continue; n++;
    const f = path.join(dir, m[2].replace(/^\.\//, ''));
    if (!fs.existsSync(f)) {missing.push(m[2]); continue;}
    if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== m[1]) changed.push(m[2]);
  }
}
console.log(`baseline: ${n - changed.length - missing.length}/${n} files unchanged${changed.length ? '; CHANGED: ' + changed.join(', ') : ''}${missing.length ? '; MISSING: ' + missing.join(', ') : ''}`);
process.exit(changed.length || missing.length ? 1 : 0);
