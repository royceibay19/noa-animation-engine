// V5.8 Phase 6 - SAFE SUBPROCESS CALLS for ffmpeg / ffprobe (drop-in for child_process.execFileSync).
// Why: FFmpeg 9.1's native AAC encoder SPINS FOREVER (100% CPU, 0-byte output) on a MONO input at -b:a 192k when the signal is a
// hard-gated tone with EXACT digital silence between bursts (reproduced 2026-12-03: the Phase 6 offset test ran 72 min; 128k / 96k,
// stereo, -q:a, the same signal with -60 dB dither, a plain sine and the approved narration all finish in < 1 s). The pipeline encodes
// the narration and the mix exactly that way (mono, aac 192k), so a narration with digital-silence gaps could hang a render with no end.
//   - every call gets a TIMEOUT (default scaled: 300 s ffmpeg / 120 s ffprobe; callers may pass a larger one) -> a hang becomes an error
//     (the launcher turns it into FAILED.json + a nonzero exit, never a stuck run);
//   - stdin is never inherited (stdio[0] = 'ignore') and ffmpeg always gets -nostdin;
//   - an AAC encode that times out is retried ONCE at 128 kbps (proven to finish on the hang signal); the retry is recorded in
//     `aacFallbacks` and printed; a second timeout is an error. Output arguments are otherwise unchanged (same files, same codecs).
import {execFileSync} from 'node:child_process';

export const TIMEOUT = {ffmpeg: 300000, ffprobe: 120000, powershell: 60000}, AAC_FALLBACK = '128k';
export const aacFallbacks = [];

const timedOut = e => e && (e.code === 'ETIMEDOUT' || e.signal === 'SIGTERM');
const fixArgs = (cmd, args) => cmd === 'ffmpeg' && !args.includes('-nostdin') ? ['-nostdin', ...args] : args;
const fixOpts = (cmd, o = {}) => {
  const st = o.stdio === undefined ? ['pipe', 'pipe', 'pipe'] : typeof o.stdio === 'string' ? [o.stdio, o.stdio, o.stdio] : [...o.stdio];
  st[0] = 'ignore';
  return {...o, stdio: st, windowsHide: true, timeout: o.timeout ?? TIMEOUT[cmd] ?? 300000, killSignal: 'SIGKILL'};
};

/** execFileSync with stdin ignored, -nostdin for ffmpeg, a hard timeout and a one-time AAC bitrate fallback on an encoder hang */
export function safeExec(cmd, args = [], opts = {}) {
  const a = fixArgs(cmd, args), o = fixOpts(cmd, opts);
  try {return execFileSync(cmd, a, o);}
  catch (e) {
    if (e && (e.code === 'ETIMEDOUT' || e.signal === 'SIGKILL') ) {
      const i = a.indexOf('-b:a');
      if (cmd === 'ffmpeg' && a.includes('aac') && i >= 0 && a[i + 1] !== AAC_FALLBACK) {
        const b = [...a]; b[i + 1] = AAC_FALLBACK; const out = b[b.length - 1];
        aacFallbacks.push({out, from: a[i + 1], to: AAC_FALLBACK, timeoutMs: o.timeout});
        console.log(`WARN ffmpeg AAC encode timed out after ${o.timeout / 1000} s (known FFmpeg AAC hang on mono digital-silence gaps at ${a[i + 1]}); retrying once at ${AAC_FALLBACK}: ${out}`);
        try {return execFileSync(cmd, b, o);}
        catch (e2) {throw new Error(`ffmpeg AAC encode timed out twice (${a[i + 1]}, then ${AAC_FALLBACK}) after ${o.timeout / 1000} s each: ${out}`);}
      }
      throw new Error(`${cmd} timed out after ${o.timeout / 1000} s (killed): ${a.slice(0, 14).join(' ')}`);
    }
    throw e;
  }
}
export {timedOut};

/** Phase 7: set finite timeouts for the workload (full-HD decodes take longer); returns the previous values */
export function setTimeouts(t) {const old = {...TIMEOUT}; Object.assign(TIMEOUT, t); return old;}

// ---- Phase 7: OWNED process trees only (Remotion's Chrome renderers, ffmpeg children). Windows: one CIM query for pid / parent /
// creation time; a process counts as a descendant only if it was created AFTER its parent (guards against Windows pid reuse, where a
// stale ParentProcessId can point at a reused number). Never touches anything outside the given root's tree.
const procTable = () => {
  const ps = "Get-CimInstance Win32_Process | ForEach-Object { '' + $_.ProcessId + ' ' + $_.ParentProcessId + ' ' + $_.CreationDate.ToFileTimeUtc() + ' ' + $_.WorkingSetSize + ' ' + $_.Name }";
  const out = execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], {stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000, windowsHide: true, maxBuffer: 1 << 24}).toString();
  return out.split(/\r?\n/).map(l => l.trim().split(' ')).filter(x => x.length >= 5).map(([p, pp, t, ws, ...n]) => ({pid: +p, ppid: +pp, created: BigInt(t), ws: +ws, name: n.join(' ')}));
};
/** every live descendant of rootPid (children, grandchildren, ...), never rootPid itself */
export function descendants(rootPid = process.pid, table = procTable()) {
  const by = new Map(table.map(p => [p.pid, p])), root = by.get(rootPid), res = [], q = [root].filter(Boolean);
  while (q.length) {const x = q.shift(); for (const c of table) if (c.ppid === x.pid && c.pid !== rootPid && c.created >= x.created && !res.includes(c)) {res.push(c); q.push(c);}}
  return res;
}
/** working-set total of the owned tree (Chrome renderer tabs etc.) */
export function treeStats(rootPid = process.pid) {const d = descendants(rootPid); return {count: d.length, workingSetMB: Math.round(d.reduce((a, p) => a + p.ws, 0) / 2 ** 20), names: [...new Set(d.map(p => p.name))]};}
/** terminate ONLY the descendants of rootPid (deepest first); returns the killed pids. The root itself is never killed here. */
export function killOwnedTree(rootPid = process.pid) {
  const d = descendants(rootPid).reverse(), killed = [];
  for (const p of d) {try {process.kill(p.pid, 'SIGKILL'); killed.push({pid: p.pid, name: p.name});} catch {}}
  return killed;
}
