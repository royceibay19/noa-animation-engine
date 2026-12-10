// V5.4 verification: every previous test suite (M1, M3-M7, V5.1, V5.2, V5.3) + the V5.4 suite, type checks (M3-M7,
// V5.1-V5.4), the V5.4 baseline hashes recorded BEFORE V5.4 work (whole project incl. all outputs / histories /
// approvals / the nine approved character profiles, V4 voice files, the V4 / V5.2 / V5.3 backups), the V5.3.1 backup
// and the V4 git state.   node v54/verify54.mjs   (writes only v54/verify/verify.json)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'), PARENT = path.resolve(ROOT, '..'), V4 = path.join(PARENT, 'noa-engine');
const TSC = path.join(V4, 'node_modules', 'typescript', 'bin', 'tsc');
const out = {suites: [], tsc: [], baseline: null, backup: null, v4: null};
const run = (args, cwd) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8', maxBuffer: 1 << 26});
for (const [name, cwd, args] of [['M1', ROOT, ['--test', 'tests/']], ['M3', path.join(ROOT, 'm3'), ['--test', 'tests/m3.test.ts']], ['M4', path.join(ROOT, 'm4'), ['--test', 'tests/m4.test.ts']],
  ['M5', path.join(ROOT, 'm5'), ['--test', 'tests/m5.test.ts']], ['M6', path.join(ROOT, 'm6'), ['--test', 'tests/m6.test.ts']], ['M7', path.join(ROOT, 'm7'), ['--test', 'tests/m7.test.ts']],
  ['V5.1', path.join(ROOT, 'v51'), ['--test', 'tests/v51.test.ts']], ['V5.2', path.join(ROOT, 'v52'), ['--test', 'tests/v52.test.ts']], ['V5.3', path.join(ROOT, 'v53'), ['--test', 'tests/v53.test.ts']],
  ['V5.4', HERE, ['--test', 'tests/v54.test.ts']]]) {
  const t = Date.now(), r = run(args, cwd), txt = r.stdout + r.stderr;
  const pass = +(txt.match(/ℹ pass (\d+)/) ?? [])[1], fail = +(txt.match(/ℹ fail (\d+)/) ?? [])[1];
  out.suites.push({name, pass, fail, seconds: +((Date.now() - t) / 1000).toFixed(1), failures: fail ? txt.split('\n').filter(l => /^✖/.test(l)).slice(0, 10) : []});
  console.log(`${name}: ${pass} pass, ${fail} fail (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
for (const d of ['m3', 'm4', 'm5', 'm6', 'm7', 'v51', 'v52', 'v53', 'v54']) {
  const r = run([TSC, '-p', 'tsconfig.json'], path.join(ROOT, d));
  out.tsc.push({dir: d, ok: r.status === 0}); console.log(`tsc ${d}: ${r.status === 0 ? 'ok' : 'FAILED\n' + r.stdout.slice(0, 600)}`);
}
// baseline (recorded before any V5.4 file was written)
const changed = [], missing = []; let n = 0;
for (const [file, dir] of [['baseline-project-sha256.txt', ROOT], ['baseline-v4-sha256.txt', V4], ['baseline-backups-sha256.txt', PARENT]]) {
  for (const line of fs.readFileSync(path.join(HERE, 'verify', file), 'utf8').split('\n')) {
    const m = line.match(/^([0-9a-f]{64}) \*?(.+)$/); if (!m) continue; n++;
    const f = path.join(dir, m[2].replace(/^\.\//, ''));
    if (!fs.existsSync(f)) {missing.push(m[2]); continue;}
    if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== m[1]) changed.push(m[2]);
  }
}
out.baseline = {files: n, changed, missing, ok: !changed.length && !missing.length};
console.log(`baseline: ${n - changed.length - missing.length}/${n} files unchanged${changed.length ? '; CHANGED: ' + changed.join(', ') : ''}${missing.length ? '; MISSING: ' + missing.join(', ') : ''}`);
// V5.3.1 backup still intact
const B = path.join(PARENT, 'noa-v531-backup-20261130'), bad = [];
let bn = 0;
for (const line of fs.readFileSync(path.join(B, 'SOURCE.sha256'), 'utf8').split('\n')) {
  const m = line.match(/^([0-9a-f]{64}) \*?(.+)$/); if (!m) continue; bn++;
  const f = path.join(B, 'noa-v5-storyboard', m[2].replace(/^\.\//, ''));
  if (!fs.existsSync(f) || crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== m[1]) bad.push(m[2]);
}
out.backup = {files: bn, bad, ok: !bad.length}; console.log(`V5.3.1 backup: ${bn - bad.length}/${bn} files verified`);
const g = spawnSync('git', ['status', '--porcelain'], {cwd: V4, encoding: 'utf8'}).stdout.trim().split('\n').filter(Boolean);
const tag = spawnSync('git', ['describe', '--tags', '--exact-match'], {cwd: V4, encoding: 'utf8'}).stdout.trim();
out.v4 = {status: g, tag};
console.log(`V4: tag ${tag || '(not at a tag)'}; git status: ${g.join(' | ') || 'clean'}`);
fs.mkdirSync(path.join(HERE, 'verify'), {recursive: true});
fs.writeFileSync(path.join(HERE, 'verify', 'verify.json'), JSON.stringify(out, null, 2));
const ok = out.suites.every(s => !s.fail && s.pass > 0) && out.tsc.every(t => t.ok) && out.baseline.ok && out.backup.ok && tag === 'v4.2.1' && g.every(l => /^\?\? .*\.txt$/.test(l));
console.log(ok ? 'VERIFY OK' : 'VERIFY FAILED'); process.exit(ok ? 0 : 1);
