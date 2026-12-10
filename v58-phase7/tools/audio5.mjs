// V5.8 Phase 5 post-render audio verification: decoded audio presence / duration in both previews, the narration-only preview follows
// the approved narration (envelope correlation; AAC is lossy so samples cannot be byte-equal), the mix carries the narration BIT-EXACT
// (mix.wav - foley-bus.wav == narration samples, no clipping), approved source hash unchanged, no blank video frames.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {safeExec as execFileSync} from './proc6.mjs';
import {readWav} from './narr5.mjs';

const decode = f => {const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vn', '-ac', '1', '-ar', '44100', '-f', 's16le', '-'], {maxBuffer: 1 << 30}); const x = new Float32Array(b.length / 2); for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(i * 2) / 32768; return x;};
const env = (x, hop = 441) => {const n = Math.floor(x.length / hop), e = new Float64Array(n); for (let i = 0; i < n; i++) {let s = 0; for (let k = 0; k < hop; k++) s += x[i * hop + k] ** 2; e[i] = Math.sqrt(s / hop);} return e;};
const corr = (a, b) => {const n = Math.min(a.length, b.length); let ma = 0, mb = 0; for (let i = 0; i < n; i++) {ma += a[i]; mb += b[i];} ma /= n; mb /= n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) {sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2;} return sab / Math.sqrt(saa * sbb);};
/** best lag (in 10 ms hops, -10..10) of b against a */
/** sample-level offset of b against a (ms, positive = b late), cross-correlation over 5..15 s */
const sampleLag = (a, b) => {let best = [0, -Infinity]; for (let L = -4000; L <= 4000; L++) {let c = 0; for (let i = 44100 * 5; i < 44100 * 15; i += 3) c += a[i] * (b[i + L] ?? 0); if (c > best[1]) best = [L, c];} return best[0] / 44.1;};
const lagOf = (a, b) => {let best = {lag: 0, c: -2}; for (let L = -10; L <= 10; L++) {const aa = L >= 0 ? a.slice(L) : a, bb = L >= 0 ? b : b.slice(-L), c = corr(aa, bb); if (c > best.c) best = {lag: L, c};} return best;};

export function verifyAudio(dir, narrationPath, frames, mixed, want = 'b5bd946b0155', hashPath = narrationPath, files = null) {   // Phase 7: files = {narration, mix} (explicit mp4 names)
  const out = [], add = (name, pass, detail) => out.push({name, pass, detail}), src = readWav(narrationPath), es = env(src.x);
  const h = crypto.createHash('sha256').update(fs.readFileSync(hashPath)).digest('hex');   /* Phase 6: hash of the SOURCE file even when the comparison uses a 44.1 kHz working copy */
  add('[5 audio] narration source unchanged after rendering (sha256 recorded for this story)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));
  for (const [name, file] of files ? [['narration-only', files.narration], ...(mixed ? [['mixed', files.mix]] : [])] : (P => [['narration-only', P + '.mp4'], ...(mixed ? [['mixed', P + '-mix.mp4']] : [])])(fs.existsSync(path.join(dir, 'preview-6.mp4')) ? 'preview-6' : 'preview-5')   /* Phase 6 file names */) {
    const f = path.join(dir, file), x = decode(f), e = env(x), lg = lagOf(es, e), ms = sampleLag(src.x, x), dur = x.length / 44100, rms = 20 * Math.log10(Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length) + 1e-12);
    const vf = +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f]).toString().trim();
    add(`[5 audio] ${name} preview: decoded audio present, duration covers the narration, ${frames} video frames, narration matches the approved file with <= 5 ms offset (sample cross-correlation)`,
      rms > -45 && dur >= src.duration - .01 && dur - src.duration < .15 && vf === frames && lg.c > .97 && Math.abs(ms) <= 5,
      `${file}: audio ${dur.toFixed(3)} s (narration ${src.duration.toFixed(3)} s), mean ${rms.toFixed(1)} dBFS, ${vf} video frames, envelope correlation ${lg.c.toFixed(4)}; sample-level offset ${ms.toFixed(1)} ms (positive = late)`);
  }
  if (mixed) {
    const m = readWav(path.join(dir, 'mix.wav')), fb = readWav(path.join(dir, 'foley-bus.wav')); let diff = 0, clip = 0;
    for (let i = 0; i < m.x.length; i++) {const nq = i < src.x.length ? Math.round(src.x[i] * 32768) : 0, mq = Math.round(m.x[i] * 32768), fq = Math.round(fb.x[i] * 32768); if (mq - fq !== nq) diff++; if (Math.abs(mq) >= 32767 && Math.abs(nq) < 32767) clip++;}   /* Phase 6: clipping CREATED by the mix (full-scale samples already in the source narration are not the mixer's) */
    add('[5 audio] narration priority: the mix carries the approved narration sample-for-sample (mix - effects bus == narration), unscaled, with no clipped sample', diff === 0 && clip === 0, `${m.x.length} samples, ${diff} differ, ${clip} clipped`);
  }
  const fq = JSON.parse(fs.readFileSync(path.join(dir, 'frame-qc-5.json'), 'utf8')), blank = (Array.isArray(fq) ? fq : fq.frames ?? []).filter(q => q.blank || q.pass === false);
  add('[5 audio/video] no blank frames among the sampled frames (frame-qc-5.json)', !blank.length, (Array.isArray(fq) ? fq.length : (fq.frames ?? []).length) + ' sampled frames checked, ' + blank.length + ' blank');
  return out;
}
