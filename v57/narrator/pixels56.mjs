// V5.6 pixel visibility check: sampled narrated frames are rendered from the REAL composition (captions, banners,
// CTA and inset included) twice - with the narrator and with narratorOff - and compared inside his face region.
// The narrator counts as visible when at least 35% of that region changes (by more than 40 / 765 summed RGB levels).
// Frames where Noa is the story actor are not sampled here (he is part of the V5.5 picture; geometric check only).
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const SCALE = .25, W = 270, H = 480, ASPECT = 1080 / 1920;
const rgbOf = file => new Uint8Array(spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 1 << 26}).stdout);
export const VISIBLE_SHARE = .35, DIFF_LEVEL = 40;

export function faceShare(A, B, x, y, r, inset = false) {
  const rx = (inset ? r / ASPECT : r / ASPECT * .8) * W, ry = (inset ? r : r * .8) * H, cx = x * W, cy = y * H;
  let n = 0, d = 0;
  for (let py = Math.max(0, Math.floor(cy - ry)); py < Math.min(H, Math.ceil(cy + ry)); py++) for (let px = Math.max(0, Math.floor(cx - rx)); px < Math.min(W, Math.ceil(cx + rx)); px++) {
    if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 > 1) continue;
    const i = (py * W + px) * 3; n++;
    if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > DIFF_LEVEL) d++;
  }
  return n ? d / n : 0;
}

export async function pixelVisibility({serveUrl, comp, compOff, props, renderStill, CHROME, dir, nq, hook}) {
  const findings = [], samples = [];
  const byShot = new Map();
  for (const fr of nq.frames) if (fr.visible && fr.mode !== 'actor') {const l = byShot.get(fr.shot) ?? []; l.push(fr); byShot.set(fr.shot, l);}
  const picks = [];
  for (const [, l] of byShot) for (const u of [.2, .5, .85]) picks.push(l[Math.min(l.length - 1, Math.floor(l.length * u))]);
  const uniq = [...new Map(picks.map(p => [p.f, p])).values()];
  for (const p of uniq) {
    const vf = p.f + hook.offset, a = path.join(dir, `narr-on-f${p.f}.png`), b = path.join(dir, `narr-off-f${p.f}.png`);
    await renderStill({composition: comp, serveUrl, frame: vf, output: a, inputProps: props, browserExecutable: CHROME, scale: SCALE});
    await renderStill({composition: compOff, serveUrl, frame: vf, output: b, inputProps: {...props, narratorOff: true}, browserExecutable: CHROME, scale: SCALE});   // a composition selected WITH narratorOff (Remotion renders the props fixed at selection)
    const share = faceShare(rgbOf(a), rgbOf(b), p.x, p.y, p.r, p.mode === 'inset');
    fs.rmSync(b, {force: true});
    samples.push({f: p.f, videoFrame: vf, shot: p.shot, mode: p.mode, share: +share.toFixed(3), visible: share >= VISIBLE_SHARE, still: path.basename(a)});
  }
  const vis = samples.filter(s => s.visible).length;
  for (const s of samples.filter(s => !s.visible)) findings.push({level: 'warning', check: 'narrator-pixels', at: s.shot, detail: `story f${s.f} (${s.mode}): only ${Math.round(s.share * 100)}% of the narrator's face region differs from the frame without him`});
  findings.push({level: 'info', check: 'narrator-pixels', at: 'story', detail: `${vis}/${samples.length} sampled rendered frames show the narrator's face (>= ${VISIBLE_SHARE * 100}% of the face region changed; min ${samples.length ? Math.min(...samples.map(s => s.share)).toFixed(2) : '-'})`});
  return {findings, samples, summary: {samples: samples.length, visible: vis, minShare: samples.length ? Math.min(...samples.map(s => s.share)) : null}};
}
