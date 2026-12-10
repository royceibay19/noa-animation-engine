// V5.3 verification (fork of v52/verify52.mjs): every previous test suite (M1, M3-M7, V5.1, V5.2) + the V5.3 suite, type
// checks (M3-M7, V5.1, V5.2, V5.3), the V5.3 baseline hashes (whole project incl. V5.2, all outputs and histories, V4 voice
// profile, the V4 and V5.2 backups) and the V4 git state.
//   node v53/verify53.mjs     Writes only v53/verify/verify.json (earlier verify scripts are NOT run: they rewrite their own verify.json).
// Note: the V5.2 suite creates and removes a temporary v52/drafts/test-drafting-topic-xyz/ folder (no file changes).
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'), V4 = path.resolve(ROOT, '..', 'noa-engine');
const TSC = path.join(V4, 'node_modules', 'typescript', 'bin', 'tsc');
const out = {suites: [], tsc: [], baseline: null, v4: null};
const run = (args, cwd) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8', maxBuffer: 1 << 26});
for (const [name, cwd, args] of [['M1', ROOT, ['--test', 'tests/']], ['M3', path.join(ROOT, 'm3'), ['--test', 'tests/m3.test.ts']], ['M4', path.join(ROOT, 'm4'), ['--test', 'tests/m4.test.ts']],
  ['M5', path.join(ROOT, 'm5'), ['--test', 'tests/m5.test.ts']], ['M6', path.join(ROOT, 'm6'), ['--test', 'tests/m6.test.ts']], ['M7', path.join(ROOT, 'm7'), ['--test', 'tests/m7.test.ts']],
  ['V5.1', path.join(ROOT, 'v51'), ['--test', 'tests/v51.test.ts']], ['V5.2', path.join(ROOT, 'v52'), ['--test', 'tests/v52.test.ts']], ['V5.3', HERE, ['--test', 'tests/v53.test.ts']]]) {
  const t = Date.now(), r = run(args, cwd), txt = r.stdout + r.stderr;
  const pass = +(txt.match(/ℹ pass (\d+)/) ?? [])[1], fail = +(txt.match(/ℹ fail (\d+)/) ?? [])[1];
  out.suites.push({name, pass, fail, seconds: +((Date.now() - t) / 1000).toFixed(1), failures: fail ? txt.split('\n').filter(l => /^✖/.test(l)).slice(0, 10) : []});
  console.log(`${name}: ${pass} pass, ${fail} fail (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
for (const d of ['m3', 'm4', 'm5', 'm6', 'm7', 'v51', 'v52', 'v53']) {
  const r = run([TSC, '-p', 'tsconfig.json'], path.join(ROOT, d));
  out.tsc.push({dir: d, ok: r.status === 0}); console.log(`tsc ${d}: ${r.status === 0 ? 'ok' : 'FAILED\n' + r.stdout.slice(0, 600)}`);
}
const h = run([path.join(HERE, 'tools', 'hashcheck.mjs')], ROOT);
out.baseline = {ok: h.status === 0, detail: h.stdout.trim()}; console.log(h.stdout.trim());
const g = spawnSync('git', ['status', '--porcelain'], {cwd: V4, encoding: 'utf8'}).stdout.trim().split('\n').filter(Boolean);
const tag = spawnSync('git', ['describe', '--tags', '--exact-match'], {cwd: V4, encoding: 'utf8'}).stdout.trim();
out.v4 = {status: g, tag};
console.log(`V4: tag ${tag || '(not at a tag)'}; git status: ${g.join(' | ') || 'clean'}`);
fs.writeFileSync(path.join(HERE, 'verify', 'verify.json'), JSON.stringify(out, null, 2));
const ok = out.suites.every(s => !s.fail && s.pass > 0) && out.tsc.every(t => t.ok) && out.baseline.ok && tag === 'v4.2.1' && g.every(l => /^\?\? .*\.txt$/.test(l));
console.log(ok ? 'VERIFY OK' : 'VERIFY FAILED'); process.exit(ok ? 0 : 1);
