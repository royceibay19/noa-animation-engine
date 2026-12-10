// V5.8 Phase 7 tests: planner fixes (short action clauses, negated transfers), held-out + unseen integrity, tail-extension repair,
// owned-process-tree cleanup, the make-video-v58 launcher gates. Run from the project root:
//   node --no-warnings --test --test-timeout=900000 --experimental-strip-types v58-phase7/tests/
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn, spawnSync} from 'node:child_process';
import {timed, EN} from './fixtures6.mjs';
const {planStory} = await import('../tools/semantic6.mjs');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const DEBT = 'out/v57-escape-debt-tl-tl-20261130-103720';

test('PLANNER: "She buys bread, and the baker hands it to her" = two beats (money to the baker, bread back to her); the short clause is reported', () => {
  const p = planStory(timed(EN.text), EN.meta), h = p.events.filter(e => e.kind === 'handover');
  assert.equal(h.length, 2, h.map(e => e.phrase).join(' | '));
  assert.deepEqual([h[0].slots.agent, h[0].slots.target, h[0].slots.prop.visual], ['rosa', 'baker', 'billfan']);
  assert.deepEqual([h[1].slots.agent, h[1].slots.target, h[1].slots.prop?.noun], ['baker', 'rosa', 'bread'], '"it" = the bread, never the money');
  assert.ok(h[0].uncertain.some(u => /short clause .* kept as its own beat/.test(u)));
  assert.equal(p.assignedWords, p.wordCount, 'every word still in exactly one beat');
});

test('PLANNER: a negated transfer (EN "did not pay", TL "Hindi nagbayad") is a hesitation, not a hand-over; the positive sentence still is', () => {
  const en = planStory(timed('Mia did not pay the vendor. Later, Mia gives the money to the vendor.'), {lang: 'en', cast: [{role: 'mia', character: 'mia'}, {role: 'vendor', character: 'mang-tonyo'}]}).events;
  const tl = planStory(timed('Hindi nagbayad si Ana sa tindera. Kinabukasan, nagbayad si Ana sa tindera.'), {lang: 'tl', cast: [{role: 'ana', character: 'ana'}, {role: 'tindera', character: 'ate-joy'}]}).events;
  for (const ev of [en, tl]) {
    assert.equal(ev[0].kind, 'decision'); assert.ok(ev[0].uncertain.some(u => /negated transfer/.test(u)), 'reported');
    assert.equal(ev.at(-1).kind, 'handover');
  }
});

test('HELD-OUT INTEGRITY: Phase 7 rules change exactly one of 102 held-out beats (the disclosed negation case); aggregates unchanged', async () => {
  const P6 = 'out/v58-phase6-semantic-1796262168050/heldout-final-b00c0855.json'; if (!fs.existsSync(P6)) return;
  const {evaluate} = await import('../tools/heldout6.mjs'), now = evaluate(), old = JSON.parse(fs.readFileSync(P6, 'utf8'));
  const key = b => JSON.stringify([b.kind, b.agent, b.target, b.prop]), diff = [];
  old.rows.forEach((r, i) => r.beats.forEach((b, j) => {if (key(b) !== key(now.rows[i].beats[j] ?? {})) diff.push(r.name + '#' + j);}));
  assert.deepEqual(diff, ['unpaid-fee#5']);
  for (const k of ['phase6ContinuationRate', 'phase6MeaningfulWordCoverage', 'phase6RuleBackedWordCoverage', 'fallbackBeats', 'uncertainBeats', 'beats']) assert.equal(now.summary[k], old.summary[k], k);
  assert.ok(now.summary.everyWordOnce);
});

test('UNSEEN STORIES: the frozen plans are reproduced by the current rules (any later rule change must be disclosed by re-freezing)', () => {
  const dir = fs.readdirSync('out').filter(d => d.startsWith('v58-phase7-semantic-')).sort().at(-1); if (!dir) return;
  const frozen = fs.readdirSync(path.join('out', dir)).find(f => f.startsWith('unseen-plans-frozen-')), F = JSON.parse(fs.readFileSync(path.join('out', dir, frozen), 'utf8'));
  for (const [name, s] of Object.entries(F.stories)) {
    const p = planStory(timed(s.text), s.cast);
    assert.deepEqual(p.events.map(e => [e.kind + (e.sub ? ':' + e.sub : ''), e.slots.agent, e.slots.target, e.phrase]), s.beats.map(b => [b.kind, b.agent, b.target, b.phrase]), name);
    assert.equal(p.assignedWords, p.wordCount, name + ': every word once');
  }
});

test('REPAIR (tail extension): the debt work beat moves from -13 to within 5 frames by delaying the NEXT cut; no synced beat lost, no new physical defect, bounded trials', {skip: !fs.existsSync(DEBT)}, async () => {
  const {build4f} = await import('../tools/story4f.mjs'), {repairSync, MAX_TAIL_TRIALS, MAX_LEAD} = await import('../tools/repair6.mjs');
  const rep = await repairSync(o => build4f(DEBT, o), {}), b = rep.after.find(s => s.shot === 'V58B-04');
  assert.ok(Math.abs(b.errFrames) <= 5, JSON.stringify(b));
  const tail = rep.log.find(a => String(a.attempt).startsWith('tail'));
  assert.ok(tail && tail.accepted && tail.trials.length <= MAX_TAIL_TRIALS && tail.kept.nextCutLater <= MAX_LEAD);
  for (const t of tail.trials) if (t.newlyBroken.length) assert.equal(t.accepted, false, 'a trial that loses a synced beat is never accepted');
  const before = Object.fromEntries(rep.before.map(s => [s.shot, s.status]));
  for (const s of rep.after) if (before[s.shot] === 'synced') assert.equal(s.status, 'synced', s.shot + ' lost its sync');
  assert.ok(tail.trials.find(t => t.nextCutLater === tail.kept.nextCutLater).health <= tail.healthBefore);
});

test('PROCESS TREE: killOwnedTree stops only the descendants of the given process (grandchild); the parent and an unrelated sibling survive; pid-reuse guard', async () => {
  const {descendants, killOwnedTree} = await import('../tools/proc6.mjs');
  const A = spawn(process.execPath, ['-e', "require('child_process').spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});setInterval(()=>{},1000)"], {stdio: 'ignore'});
  const B = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], {stdio: 'ignore'});
  try {
    await new Promise(r => setTimeout(r, 1500));
    const d = descendants(A.pid); assert.equal(d.length, 1, 'A has one grandchild');
    const killed = killOwnedTree(A.pid); assert.deepEqual(killed.map(k => k.pid), [d[0].pid]);
    await new Promise(r => setTimeout(r, 500));
    const alive = p => {try {process.kill(p, 0); return true;} catch {return false;}};
    assert.equal(alive(d[0].pid), false); assert.equal(alive(A.pid), true); assert.equal(alive(B.pid), true);
  } finally {A.kill(); B.kill();}
  // a process whose (reused) parent pid is older than itself is a descendant; one created BEFORE the parent is not (stale ppid)
  const table = [{pid: 10, ppid: 1, created: 100n}, {pid: 11, ppid: 10, created: 150n}, {pid: 12, ppid: 10, created: 50n}, {pid: 13, ppid: 11, created: 160n}];
  assert.deepEqual(descendants(10, table).map(p => p.pid), [11, 13]);
});

// the launcher is called by its full quoted path, as from a shortcut / another folder (cmd /s /c ""<path>" args"); this also works where
// NoDefaultCurrentDirectoryInExePath is set (it is in the assistant's shell: a bare name in the current folder is not found there)
const EXE = path.resolve('make-video-v58.cmd');
const cmd = (args, cwd = undefined) => spawnSync('cmd.exe', ['/d', '/s', '/c', `""${EXE}" ${args}"`], {encoding: 'utf8', timeout: 300000, windowsHide: true, windowsVerbatimArguments: true, cwd});
const runDirs = () => fs.readdirSync('out').filter(d => /^v58-phase7-/.test(d) && !/^v58-phase7-(story|semantic)-/.test(d)).length;
test('LAUNCHER: --help 0; no arguments / bad --lang / missing value / unknown command / missing story 2; no WAV or unapproved WAV 6 with instructions and NO run folder; approve-voice without --yes changes nothing', () => {
  const n0 = runDirs(), reg0 = sha('v58-phase7/approvals/voices.json');
  assert.equal(cmd('--help').status, 0);
  for (const a of ['', '--story "out\\no such folder"', '--script', 'frobnicate', '--script "v58-phase6\\stories\\lola-ben-tl.txt" --wav "out\\v58-phase6-tlvoice-1796260331650\\narration.wav" --cast "v58-phase6\\stories\\lola-ben-tl.cast.json" --lang=xx']) assert.equal(cmd(a).status, 2, a);
  const noWav = cmd('--script "v58-phase6\\stories\\lola-ben-tl.txt" --cast "v58-phase6\\stories\\lola-ben-tl.cast.json" --lang=tl');
  assert.equal(noWav.status, 6); assert.match(noWav.stderr, /NO NARRATION[\s\S]*not part of production/i);
  const unapproved = cmd('--script "v58-phase6\\stories\\lola-ben-tl.txt" --wav "out\\v58-phase6-tlvoice-1796260331650\\narration.wav" --cast "v58-phase6\\stories\\lola-ben-tl.cast.json" --lang=tl');
  assert.equal(unapproved.status, 6); assert.match(unapproved.stderr, /VOICE NOT APPROVED[\s\S]*approve-voice[\s\S]*--test-voice[\s\S]*No other voice is substituted/);
  const ap = cmd('approve-voice --wav "out\\v58-phase6-tlvoice-1796260331650\\narration.wav" --lang=tl --by "test"');
  assert.equal(ap.status, 6); assert.equal(sha('v58-phase7/approvals/voices.json'), reg0, 'register unchanged without --yes');
  assert.equal(runDirs(), n0, 'no run folder for rejected inputs');
});

test('LAUNCHER: relative paths resolve from the caller folder (quoted, with spaces in the folder name of the caller)', () => {
  const r = cmd('--story "out\\no such folder"', path.resolve('v58-phase7'));
  assert.equal(r.status, 2); assert.match(r.stderr, /v58-phase7\\out\\no such folder/, 'resolved against the caller folder, not the project root');
});

test('NO HARDCODING: the Phase 7 launcher and new tools contain no beat / event ids or story names', () => {
  for (const f of ['v58-phase7/make7.mjs', 'v58-phase7/tools/proc6.mjs', 'v58-phase7/tools/repair6.mjs']) {
    const s = fs.readFileSync(f, 'utf8'); assert.ok(!/V58[BC]-\d|\bB\d{1,2}\b|lito|utang|escape-debt|lola|bridge/i.test(s.replace(/\/\/.*$/gm, '')), f);
  }
});
