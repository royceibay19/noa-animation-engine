// M7 verification: every previous test suite, type checks, preserved-file hashes (baseline taken before M7 work),
// V4 git state and the approved voice files.   node m7/verify.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'), V4 = path.resolve(ROOT, '..', 'noa-engine');
const TSC = path.join(V4, 'node_modules', 'typescript', 'bin', 'tsc');
const out = {suites: [], tsc: [], preserved: null, v4: null};
const run = (args, cwd) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8', maxBuffer: 1 << 26});
for (const [name, cwd, args] of [['M1', ROOT, ['--test', 'tests/']], ['M3', path.join(ROOT, 'm3'), ['--test', 'tests/m3.test.ts']], ['M4', path.join(ROOT, 'm4'), ['--test', 'tests/m4.test.ts']],
  ['M5', path.join(ROOT, 'm5'), ['--test', 'tests/m5.test.ts']], ['M6', path.join(ROOT, 'm6'), ['--test', 'tests/m6.test.ts']], ['M7', path.join(ROOT, 'm7'), ['--test', 'tests/m7.test.ts']]]) {
  const t = Date.now(), r = run(args, cwd), txt = r.stdout + r.stderr;
  const pass = +(txt.match(/ℹ pass (\d+)/) ?? [])[1], fail = +(txt.match(/ℹ fail (\d+)/) ?? [])[1];
  out.suites.push({name, pass, fail, seconds: +((Date.now() - t) / 1000).toFixed(1)}); console.log(`${name}: ${pass} pass, ${fail} fail`);
}
for (const d of ['m3', 'm4', 'm5', 'm6', 'm7']) {
  const r = run([TSC, '-p', 'tsconfig.json'], path.join(ROOT, d));
  out.tsc.push({dir: d, ok: r.status === 0}); console.log(`tsc ${d}: ${r.status === 0 ? 'ok' : 'FAILED\n' + r.stdout.slice(0, 600)}`);
}
const base = fs.readFileSync(path.join(HERE, 'verify', 'baseline-sha256.txt'), 'utf8').trim().split('\n');
const changed = [];
for (const line of base) {
  const m = line.match(/^([0-9a-f]{64}) \*?(.+)$/); if (!m) continue;
  const rel = m[2], f = /^(noa-permanent|public\/noa-110)/.test(rel) ? path.join(V4, rel) : path.join(ROOT, rel);
  if (!fs.existsSync(f) || crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== m[1]) changed.push(rel);
}
out.preserved = {files: base.length, changed};
console.log(`preserved files: ${base.length - changed.length}/${base.length} unchanged${changed.length ? ' CHANGED: ' + changed.join(', ') : ''}`);
const g = spawnSync('git', ['status', '--porcelain'], {cwd: V4, encoding: 'utf8'}).stdout.trim().split('\n').filter(Boolean);
const head = spawnSync('git', ['describe', '--tags', '--exact-match'], {cwd: V4, encoding: 'utf8'}).stdout.trim();
out.v4 = {status: g, tag: head};
console.log(`V4: tag ${head || '(not at a tag)'}; git status: ${g.join(' | ') || 'clean'}`);
fs.writeFileSync(path.join(HERE, 'verify', 'verify.json'), JSON.stringify(out, null, 2));
const ok = out.suites.every(s => !s.fail && s.pass > 0) && out.tsc.every(t => t.ok) && !changed.length && g.every(l => /^\?\? .*\.txt$/.test(l));
console.log(ok ? 'VERIFY OK' : 'VERIFY FAILED'); process.exit(ok ? 0 : 1);
