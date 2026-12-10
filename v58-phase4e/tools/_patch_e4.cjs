const fs = require('fs');
const f = 'v58-phase4e/tools/envqc4e.mjs'; let s = fs.readFileSync(f, 'utf8');
const a = s.indexOf('/** Conservative world box swept'), b = s.indexOf('/** World box of a vehicle');
if (a < 0 || b < 0) throw Error('anchor');
s = s.slice(0, a) + `/** World box swept by an animated part over its whole motion: every corner of every primitive, rotated about the pivot through the
 *  full sway range [-amp, +amp] (spin: a full turn), in fine steps; union = axis-aligned box (conservative, the primitives' own rotation ignored). */
export function sweptBox(a) {
  const ax = a.axis === 'x' ? 0 : a.axis === 'y' ? 1 : 2, angs = a.kind === 'spin' ? Array.from({length: 36}, (_, i) => i / 36 * Math.PI * 2) : Array.from({length: 13}, (_, i) => -a.amp + 2 * a.amp * i / 12);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const q of a.prims) {const s = q.t === 'cyl' ? [q.s[0], q.s[1], q.s[0]] : q.s, rr = Math.max(...s) / 2;   // radius-padded corners cover the primitive's own rotation
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {const c = [q.p[0] + sx * rr, q.p[1] + sy * rr, q.p[2] + sz * rr];
      for (const t of angs) {const co = Math.cos(t), si = Math.sin(t), w = [...c];
        if (ax === 0) {w[1] = c[1] * co - c[2] * si; w[2] = c[1] * si + c[2] * co;} else if (ax === 1) {w[0] = c[0] * co + c[2] * si; w[2] = -c[0] * si + c[2] * co;} else {w[0] = c[0] * co - c[1] * si; w[1] = c[0] * si + c[1] * co;}
        for (let k = 0; k < 3; k++) {lo[k] = Math.min(lo[k], a.pivot[k] + w[k]); hi[k] = Math.max(hi[k], a.pivot[k] + w[k]);}}}}
  return {name: 'anim@' + a.pivot.map(x => +x.toFixed(2)).join(','), c: lo.map((v, k) => (v + hi[k]) / 2), s: lo.map((v, k) => hi[k] - v), decor: a.prims.every(q => q.glow && Math.max(...q.s) < .05)};
}
` + s.slice(b);
fs.writeFileSync(f, s); console.log('patched e4');
