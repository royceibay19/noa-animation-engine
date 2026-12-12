// Hand-painted textures made in code: wood, bamboo, thatch, weave, earth, leaves, eggs and cloudy skies.
// The surface textures are painted light and almost grey, so each object can tint them its own colour.
import {CanvasTexture, SRGBColorSpace, RepeatWrapping, EquirectangularReflectionMapping} from 'three';
import {fbm, noise, dice} from './noise.ts';

const cache = new Map<string, CanvasTexture>();
function paint(key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number, rnd: () => number) => void) {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h, dice(key.length * 7919 + key.charCodeAt(0)));
    t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
}
/** The same picture repeated a different number of times. */
export function tiled(base: CanvasTexture, x: number, y: number) {
  const key = `${base.uuid}:${x}:${y}`;
  let t = cache.get(key);
  if (!t) {t = base.clone(); t.repeat.set(x, y); t.needsUpdate = true; cache.set(key, t);}
  return t;
}
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
/** A soft mottled wash, the base of every hand-painted surface. */
function wash(x: CanvasRenderingContext2D, w: number, h: number, base: number, amount: number, cells: number) {
  const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = Math.max(0, Math.min(255, base + (fbm(i / w, j / h, cells, 4) - .5) * amount));
    const k = (j * w + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}
const stroke = (x: CanvasRenderingContext2D, pts: [number, number][], color: string, width: number) => {
  x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'round'; x.beginPath();
  pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
};

/** Planks running across, with grain, knots, seams and nail heads. */
export const wood = () => paint('wood', 512, 512, (x, w, h, r) => {
  wash(x, w, h, 218, 55, 6);
  for (let p = 0; p < 4; p++) {
    const top = p * h / 4;
    x.fillStyle = grey(r() > .5 ? 255 : 120, .12); x.fillRect(0, top, w, h / 4);
    for (let g = 0; g < 16; g++) {
      const y = top + 6 + r() * (h / 4 - 12), phase = r() * 9;
      stroke(x, Array.from({length: 33}, (_, i) => [i * 16, y + Math.sin(i * .35 + phase) * 3] as [number, number]), grey(r() > .7 ? 250 : 120, .45), 1 + r() * 2);
    }
    const kx = r() * w, ky = top + 30 + r() * 70;
    for (let k = 4; k > 0; k--) {x.strokeStyle = grey(90, .5); x.lineWidth = 2; x.beginPath(); x.ellipse(kx, ky, k * 9, k * 3.5, 0, 0, 7); x.stroke();}
    const seam = r() * w;
    stroke(x, [[0, top + 2], [w, top + 2]], grey(60, .95), 6);
    stroke(x, [[0, top + 7], [w, top + 7]], grey(255, .5), 2);
    stroke(x, [[seam, top], [seam, top + h / 4]], grey(60, .9), 5);
    for (const dx of [-14, 14]) for (const dy of [22, 104]) {x.fillStyle = grey(55); x.beginPath(); x.arc(seam + dx, top + dy, 4, 0, 7); x.fill();}
  }
});
/** Upright bamboo poles with their joints. */
export const bamboo = () => paint('bamboo', 512, 512, (x, w, h, r) => {
  for (let p = 0; p < 12; p++) {
    const left = p * w / 12, pw = w / 12, g = x.createLinearGradient(left, 0, left + pw, 0);
    g.addColorStop(0, grey(105)); g.addColorStop(.35, grey(248)); g.addColorStop(.7, grey(205)); g.addColorStop(1, grey(95));
    x.fillStyle = g; x.fillRect(left, 0, pw, h);
    for (let j = r() * 120; j < h; j += 130 + r() * 60) {
      stroke(x, [[left + 2, j], [left + pw - 2, j]], grey(80, .9), 7);
      stroke(x, [[left + 3, j - 6], [left + pw - 3, j - 6]], grey(255, .6), 3);
    }
    for (let k = 0; k < 14; k++) {const sx = left + 5 + r() * (pw - 10), sy = r() * h; stroke(x, [[sx, sy], [sx, sy + 10 + r() * 40]], grey(120, .35), 1.5);}
  }
});
/** Layers of dried palm leaves for roofs. */
export const thatch = () => paint('thatch', 512, 512, (x, w, h, r) => {
  wash(x, w, h, 190, 60, 8);
  for (let row = 0; row < 7; row++) {
    const top = row * h / 7;
    for (let i = 0; i < 260; i++) {
      const sx = r() * w, len = 50 + r() * 45, lean = (r() - .5) * 22;
      stroke(x, [[sx, top + r() * 14], [sx + lean, top + len]], grey([120, 170, 215, 250][Math.floor(r() * 4)], .85), 2 + r() * 3);
    }
    stroke(x, [[0, top + 3], [w, top + 3]], grey(70, .65), 9);
  }
});
/** Woven strips, for baskets and walls. */
export const weave = () => paint('weave', 256, 256, (x, w, h) => {
  x.fillStyle = grey(95); x.fillRect(0, 0, w, h);
  const n = 8, s = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const flat = (i + j) % 2 === 0;
    const g = flat ? x.createLinearGradient(0, j * s, 0, (j + 1) * s) : x.createLinearGradient(i * s, 0, (i + 1) * s, 0);
    g.addColorStop(0, grey(120)); g.addColorStop(.5, grey(250)); g.addColorStop(1, grey(120));
    x.fillStyle = g;
    if (flat) x.fillRect(i * s - 3, j * s + 3, s + 6, s - 6); else x.fillRect(i * s + 3, j * s - 3, s - 6, s + 6);
  }
});
/** Trodden earth: ripples, pebbles, cracks and bits of straw. */
export const earth = () => paint('earth', 512, 512, (x, w, h, r) => {
  wash(x, w, h, 208, 105, 5);
  for (let i = 0; i < 90; i++) {
    const cx = r() * w, cy = r() * h, len = 20 + r() * 70;
    stroke(x, [[cx, cy], [cx + len * .5, cy + 4 + r() * 6], [cx + len, cy]], grey(135, .35), 3 + r() * 3);
    stroke(x, [[cx, cy - 4], [cx + len * .5, cy + r() * 5], [cx + len, cy - 4]], grey(255, .3), 2);
  }
  for (let i = 0; i < 260; i++) {
    const cx = r() * w, cy = r() * h, s = 1.5 + r() * r() * 9;
    x.fillStyle = grey(90, .55); x.beginPath(); x.ellipse(cx + 2, cy + 2, s, s * .65, 0, 0, 7); x.fill();
    x.fillStyle = grey(170 + r() * 80); x.beginPath(); x.ellipse(cx, cy, s, s * .65, 0, 0, 7); x.fill();
  }
  for (let i = 0; i < 90; i++) {const cx = r() * w, cy = r() * h, a = r() * 7; stroke(x, [[cx, cy], [cx + Math.cos(a) * 18, cy + Math.sin(a) * 18]], grey(250, .7), 1.5);}
});
/** Short grass seen from above. */
export const meadow = () => paint('meadow', 512, 512, (x, w, h, r) => {
  wash(x, w, h, 195, 110, 7);
  for (let i = 0; i < 2600; i++) {const cx = r() * w, cy = r() * h; stroke(x, [[cx, cy], [cx + (r() - .5) * 7, cy - 5 - r() * 10]], grey(r() > .5 ? 250 : 120, .6), 1.8);}
});
/** Coarse cloth for rice sacks. */
export const sackcloth = () => paint('sack', 256, 256, (x, w, h, r) => {
  wash(x, w, h, 215, 50, 5);
  for (let i = 0; i < w; i += 6) {stroke(x, [[i, 0], [i, h]], grey(130, .3), 1.5); stroke(x, [[0, i], [w, i]], grey(255, .3), 1.5);}
  for (let i = 0; i < 60; i++) {x.fillStyle = grey(110, .4); x.fillRect(r() * w, r() * h, 3, 3);}
});
/** Speckled duck-egg shell. */
export const shell = () => paint('shell', 256, 256, (x, w, h, r) => {
  wash(x, w, h, 244, 20, 6);
  for (let i = 0; i < 170; i++) {x.fillStyle = grey(140 + r() * 60, .55); x.beginPath(); x.arc(r() * w, r() * h, .6 + r() * 1.8, 0, 7); x.fill();}
});
/** One long leaf with its ribs, on a clear background (palms and banana plants). */
export const leaf = (split: boolean) => paint(split ? 'palmleaf' : 'bananaleaf', 512, 192, (x, w, h, r) => {
  x.clearRect(0, 0, w, h);
  const half = (u: number) => Math.sin(Math.PI * Math.min(1, u * .94 + .03)) * h * .47;
  if (split) {
    for (let i = 0; i < 38; i++) {
      const u = i / 38, bx = u * w;
      for (const side of [-1, 1]) {
        x.fillStyle = grey(150 + r() * 100);
        x.beginPath(); x.moveTo(bx, h / 2); x.lineTo(bx + 48, h / 2 + side * half(u) * (.8 + r() * .25)); x.lineTo(bx + 15, h / 2); x.fill();
      }
    }
  } else {
    x.fillStyle = grey(210); x.beginPath(); x.moveTo(0, h / 2);
    for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, h / 2 - half(i / 40) * (1 - (i % 11 === 7 ? .35 : 0)));
    for (let i = 40; i >= 0; i--) x.lineTo(i / 40 * w, h / 2 + half(i / 40) * (1 - (i % 13 === 5 ? .35 : 0)));
    x.fill();
    for (let i = 1; i < 26; i++) for (const side of [-1, 1]) stroke(x, [[i * 20, h / 2], [i * 20 + 34, h / 2 + side * half(i / 26) * .85]], grey(i % 2 ? 160 : 245, .8), 3);
  }
  stroke(x, [[0, h / 2], [w * .96, h / 2]], grey(250), 7);
});

/** Small ripples on still water. */
export const ripples = () => paint('ripples', 256, 256, (x, w, h, r) => {
  wash(x, w, h, 128, 40, 6);
  for (let i = 0; i < 70; i++) {const cx = r() * w, cy = r() * h, len = 14 + r() * 40; stroke(x, [[cx, cy], [cx + len / 2, cy + 3], [cx + len, cy]], grey(r() > .5 ? 210 : 60, .5), 2.5);}
});

export type SkyName = 'morning' | 'gold' | 'grey' | 'warm' | 'night';
const SKIES: Record<SkyName, {top: number[]; low: number[]; cloud: number[]; shade: number[]; cover: number}> = {
  morning: {top: [14, 80, 202], low: [140, 203, 250], cloud: [255, 250, 240], shade: [118, 138, 196], cover: .52},
  gold: {top: [76, 98, 170], low: [255, 190, 104], cloud: [255, 236, 200], shade: [190, 112, 112], cover: .47},
  grey: {top: [52, 64, 94], low: [160, 172, 194], cloud: [206, 212, 226], shade: [76, 84, 110], cover: .4},
  warm: {top: [52, 36, 26], low: [118, 80, 50], cloud: [170, 126, 84], shade: [58, 38, 28], cover: .55},
  night: {top: [6, 10, 30], low: [52, 72, 130], cloud: [104, 124, 182], shade: [20, 28, 62], cover: .49},
};
/** A whole sky wrapped round the world, with big painted clouds. */
export function sky(name: SkyName) {
  const t = paint('sky-' + name, 1536, 768, (x, w, h) => {
    const s = SKIES[name], img = x.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const up = Math.max(0, (h / 2 - j) / (h / 2));          // 0 at the horizon, 1 overhead
      const g = Math.min(1, up * 4.6);
      for (let i = 0; i < w; i++) {
        const u = i / w, v = j / h;
        const swirl = noise(u * 24, v * 30, 24) * .035;
        const n = fbm(u + swirl, v * 3.4 + swirl, 9, 5);
        const under = fbm(u + swirl, v * 3.4 + swirl + .045, 9, 5);
        const body = Math.min(1, Math.max(0, (n - s.cover) * 11)) * Math.min(1, up * 14);
        const lit = Math.min(1, Math.max(0, .55 + (n - under) * 12));
        const k = (j * w + i) * 4;
        for (let c = 0; c < 3; c++) {
          const air = s.low[c] + (s.top[c] - s.low[c]) * g;
          const cloud = s.shade[c] + (s.cloud[c] - s.shade[c]) * lit;
          img.data[k + c] = air + (cloud - air) * body * .96;
        }
        img.data[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
  });
  t.mapping = EquirectangularReflectionMapping;
  return t;
}
