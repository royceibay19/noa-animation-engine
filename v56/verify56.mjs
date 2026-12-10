// V5.6 verification: every previous suite (M1, M3-M7, V5.1-V5.5) + the V5.6 suite, type checks (M3-M7, V5.1-V5.6),
// the V5.6 baseline hashes recorded BEFORE V5.6 work (whole project incl. all older versions, outputs, histories,
// approvals and character profiles; V4 voice files; every earlier backup / freeze), the V5.5 backup, and the V4 git state.
//   node v56/verify56.mjs        (writes only v56/verify/verify.json)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'), PARENT = path.resolve(ROOT, '..'), V4 = path.join(PARENT, 'noa-engine');
const TSC = path.join(V4, 'node_modules', 'typescript', 'bin', 'tsc');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const out = {suites: [], tsc: [], baseline: null, backup: null, v4: null};
const run = (args, cwd) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8', maxBuffer: 1 << 26});
for (const [name, cwd, args] of [['M1', ROOT, ['--test', 'tests/']], ['M3', path.join(ROOT, 'm3'), ['--test', 'tests/m3.test.ts']], ['M4', path.join(ROOT, 'm4'), ['--test', 'tests/m4.test.ts']],
  ['M5', path.join(ROOT, 'm5'), ['--test', 'tests/m5.test.ts']], ['M6', path.join(ROOT, 'm6'), ['--test', 'tests/m6.test.ts']], ['M7', path.join(ROOT, 'm7'), ['--test', 'tests/m7.test.ts']],
  ['V5.1', path.join(ROOT, 'v51'), ['--test', 'tests/v51.test.ts']], ['V5.2', path.join(ROOT, 'v52'), ['--test', 'tests/v52.test.ts']], ['V5.3', path.join(ROOT, 'v53'), ['--test', 'tests/v53.test.ts']],
  ['V5.4', path.join(ROOT, 'v54'), ['--test', 'tests/v54.test.ts']], ['V5.5', path.join(ROOT, 'v55'), ['--test', 'tests/v55.test.ts', 'tests/v55-seq.test.ts']], ['V5.6', HERE, ['--test', 'tests/v56.test.ts']]]) {
  const t = Date.now(), r = run(args, cwd), txt = r.stdout + r.stderr;
  const pass = +(txt.match(/ℹ pass (\d+)/) ?? [])[1], fail = +(txt.match(/ℹ fail (\d+)/) ?? [])[1];
  out.suites.push({name, pass, fail, seconds: +((Date.now() - t) / 1000).toFixed(1), failures: fail ? txt.split('\n').filter(l => /^✖/.test(l)).slice(0, 10) : []});
  console.log(`${name}: ${pass} pass, ${fail} fail (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
for (const d of ['m3', 'm4', 'm5', 'm6', 'm7', 'v51', 'v52', 'v53', 'v54', 'v55', 'v56']) {
  const r = run([TSC, '-p', 'tsconfig.json'], path.join(ROOT, d));
  out.tsc.push({dir: d, ok: r.status === 0}); console.log(`tsc ${d}: ${r.status === 0 ? 'ok' : 'FAILED\n' + r.stdout.slice(0, 600)}`);
}
const check = (file, dir) => {
  const changed = [], missing = []; let n = 0;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.trim().match(/^([0-9a-f]{64}) [ *]?(.+)$/); if (!m) continue; n++;
    const f = path.join(dir, m[2].replace(/^\.\//, ''));
    if (!fs.existsSync(f)) missing.push(m[2]); else if (sha(f) !== m[1]) changed.push(m[2]);
  }
  return {files: n, changed, missing, ok: n > 0 && !changed.length && !missing.length};
};
const parts = [['baseline-project-sha256.txt', ROOT], ['baseline-v4-sha256.txt', V4], ['baseline-backups-sha256.txt', PARENT]].map(([f, d]) => check(path.join(HERE, 'verify', f), d));
out.baseline = {files: parts.reduce((a, p) => a + p.files, 0), changed: parts.flatMap(p => p.changed), missing: parts.flatMap(p => p.missing), ok: parts.every(p => p.ok)};
console.log(`baseline: ${out.baseline.files - out.baseline.changed.length - out.baseline.missing.length}/${out.baseline.files} files unchanged${out.baseline.changed.length ? '; CHANGED: ' + out.baseline.changed.join(', ') : ''}${out.baseline.missing.length ? '; MISSING: ' + out.baseline.missing.join(', ') : ''}`);
const B = path.join(PARENT, 'noa-v55-backup-20261130');
out.backup = check(path.join(B, 'SOURCE.sha256'), path.join(B, 'noa-v5-storyboard'));
console.log(`V5.5 backup: ${out.backup.files - out.backup.changed.length - out.backup.missing.length}/${out.backup.files} files verified`);
const g = spawnSync('git', ['status', '--porcelain'], {cwd: V4, encoding: 'utf8'}).stdout.trim().split('\n').filter(Boolean);
const tag = spawnSync('git', ['describe', '--tags', '--exact-match'], {cwd: V4, encoding: 'utf8'}).stdout.trim();
out.v4 = {status: g, tag};
console.log(`V4: tag ${tag || '(not at a tag)'}; git status: ${g.join(' | ') || 'clean'}`);
fs.writeFileSync(path.join(HERE, 'verify', 'verify.json'), JSON.stringify(out, null, 2));
const ok = out.suites.every(s => !s.fail && s.pass > 0) && out.tsc.every(t => t.ok) && out.baseline.ok && out.backup.ok && tag === 'v4.2.1' && g.every(l => /^\?\? .*\.txt$/.test(l));
console.log(ok ? 'VERIFY OK' : 'VERIFY FAILED'); process.exit(ok ? 0 : 1);
