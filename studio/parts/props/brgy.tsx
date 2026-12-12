// The barangay: houses with tin roofs, grilles and balconies, a sari-sari store, tricycle, jeepney, fiesta flags and wires.
import React, {useMemo} from 'react';
import {Shape, ExtrudeGeometry, QuadraticBezierCurve3, Vector3, TubeGeometry, DoubleSide} from 'three';
import {RB, Cy, Orb, Ring, Art, paint, words} from './base.tsx';
import type {V, Draw} from './base.tsx';
import {dice} from '../../lib/noise.ts';

/** Painted wall: grain, faint blocks and rain stains, tinted by the wall colour. */
const plaster = () => paint('plaster', 512, 512, (x, w, h) => {
  const r = dice(4);
  x.fillStyle = '#F2F2F2'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {const v = 205 + Math.floor(r() * 50); x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4);}
  x.strokeStyle = 'rgba(120,110,110,.16)'; x.lineWidth = 2;
  for (let y = 0; y <= h; y += 64) {x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let i = (y / 64 % 2) * 64; i < w; i += 128) {x.beginPath(); x.moveTo(i, y); x.lineTo(i, y + 64); x.stroke();}}
  for (let i = 0; i < 26; i++) {const g = x.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, 'rgba(70,55,60,.22)'); g.addColorStop(1, 'rgba(70,55,60,0)'); x.save(); x.translate(r() * w, r() * h); x.fillStyle = g; x.fillRect(0, 0, 3 + r() * 9, 40 + r() * 50); x.restore();}
});
/** Corrugated tin, with a little rust. */
const tin = () => paint('tin', 512, 128, (x, w, h) => {
  const r = dice(6);
  for (let i = 0; i < w; i += 16) {const g = x.createLinearGradient(i, 0, i + 16, 0); g.addColorStop(0, '#8E8E8E'); g.addColorStop(.45, '#FFFFFF'); g.addColorStop(1, '#8E8E8E'); x.fillStyle = g; x.fillRect(i, 0, 16, h);}
  for (let i = 0; i < 70; i++) {x.fillStyle = `rgba(140,70,30,${.12 + r() * .22})`; x.fillRect(r() * w, r() * h, 4 + r() * 14, 6 + r() * 26);}
}, [2, 1]);
const sachets = (seed: number): Draw => (x, w, h) => {
  const r = dice(seed), colours = ['#E8413A', '#F7B92B', '#2FA45C', '#2F7CD8', '#F06AA8', '#FFF3D0', '#8A5AC8'];
  x.fillStyle = '#4A2E1E'; x.fillRect(0, 0, w, h);
  for (let row = 0; row < 4; row++) {
    x.fillStyle = '#C89A5C'; x.fillRect(0, row * h / 4 + h / 4 - 8, w, 8);
    for (let i = 6; i < w - 20; i += 26) {x.fillStyle = colours[Math.floor(r() * 7)]; const t = h / 4 * (.45 + r() * .4); x.fillRect(i, row * h / 4 + h / 4 - 8 - t, 20, t); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(i + 3, row * h / 4 + h / 4 - 8 - t * .7, 14, t * .2);}
  }
};
const WHITE = '#F4EEDF', DARK = '#3A2C2A';
function Window({at, night, lit, grille}: {at: V; night: boolean; lit: boolean; grille: boolean}) {
  return <group position={at}>
    <RB at={[0, 0, 0]} size={[.66, .74, .06]} color={WHITE} line={.008} />
    <RB at={[0, 0, .022]} size={[.54, .62, .04]} r={.004} color={night && lit ? '#FFCE6E' : '#274A72'} glow={night && lit ? '#B07418' : '#000000'} rough={.08} metal={night ? 0 : .7} line={0} />
    <RB at={[0, 0, .048]} size={[.03, .62, .012]} color={WHITE} line={0} />
    <RB at={[0, .06, .048]} size={[.54, .03, .012]} color={WHITE} line={0} />
    {grille && [-.18, -.06, .06, .18].map(x => <RB key={x} at={[x, 0, .075]} size={[.016, .66, .016]} color={DARK} line={0} />)}
    <RB at={[0, -.41, .05]} size={[.76, .07, .14]} color="#D8CFBC" line={.004} />
    <RB at={[0, .45, .1]} size={[.8, .035, .26]} turn={[.35, 0, 0]} color="#8A5C48" line={.004} />
  </group>;
}
export type HouseProps = {at: V; turn?: number; w?: number; floors?: number; wall: string; roof: string; seed: number; shop?: string; night?: boolean};
/** A barangay house facing +z. Each floor is 1.45 high and 2 deep. */
export function House({at, turn = 0, w = 3, floors = 2, wall, roof, seed, shop, night = false}: HouseProps) {
  const r = dice(seed), H = 1.45, top = floors * H + .12, d = 2, n = Math.max(2, Math.floor((w - .3) / .9));
  const gable = useMemo(() => {const s = new Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, .62); s.closePath(); const g = new ExtrudeGeometry(s, {depth: w - .02, bevelEnabled: false}); g.translate(0, 0, -(w - .02) / 2); return g;}, [w]);
  const balcony = floors > 1 && seed % 3 !== 1;
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[0, .09, 0]} size={[w + .08, .18, d + .08]} color="#9A9089" />
    <RB at={[0, top / 2 + .06, 0]} size={[w, top - .12, d]} r={.012} color={wall} rough={.85} map={plaster()} />
    {Array.from({length: floors}, (_, f) => <group key={f}>
      <RB at={[0, (f + 1) * H + .1, .02]} size={[w + .07, .09, d + .08]} color={WHITE} />
      {(f > 0 || !shop) && Array.from({length: n}, (_, i) => (f === 0 && i === 0) ? null :
        <Window key={i} at={[(i - (n - 1) / 2) * (w / n), f * H + .84, d / 2 + .02]} night={night} lit={r() < .6} grille={f === 0 || r() < .4} />)}
    </group>)}
    {!shop && <group position={[-(n - 1) / 2 * (w / n), 0, d / 2]}>
      <RB at={[0, .62, .02]} size={[.62, 1.02, .05]} color={['#6B3F2A', '#2F6E5E', '#2D4C7A'][seed % 3]} />
      {[.82, .4].map(y => <RB key={y} at={[0, y, .055]} size={[.42, .3, .014]} color="#00000033" line={0} />)}
      <Orb at={[.2, .6, .07]} r={.028} color="#E5C060" metal={.9} rough={.2} line={.003} />
      <RB at={[0, .09, .18]} size={[.86, .12, .34]} color="#A89E94" />
    </group>}
    {shop && <group position={[0, 0, d / 2]}>
      <RB at={[0, .72, .012]} size={[w - .3, 1.08, .03]} color={DARK} />
      <Art at={[0, .8, .033]} w={w - .5} h={.8} id={'goods' + seed} px={512} draw={sachets(seed)} lit={night} />
      {Array.from({length: Math.floor((w - .5) / .2) + 1}, (_, i) => <RB key={i} at={[-(w - .5) / 2 + i * .2, .8, .07]} size={[.014, .82, .014]} color="#C8CDD4" metal={.8} rough={.25} line={0} />)}
      <RB at={[0, .36, .14]} size={[w - .36, .08, .26]} color="#B47C44" />
      {Array.from({length: 9}, (_, i) => <RB key={i} at={[(i - 4) * w * .108, 1.38, .3]} size={[w * .106, .03, .62]} turn={[.42, 0, 0]} color={i % 2 ? WHITE : '#C8362E'} line={.003} />)}
      <RB at={[0, 1.66, .1]} size={[w * .82, .34, .06]} color="#163A63" />
      <Art at={[0, 1.66, .135]} w={w * .76} h={.27} id={'name' + shop + w} px={640} lit draw={(x, W, h) => {x.fillStyle = '#163A63'; x.fillRect(0, 0, W, h); words(x, shop, W / 2, h / 2, h * .74, '#FFE27A', W * .94);}} />
      {[-1, -.55].map((k, i) => <group key={k} position={[k * (w / 2 - .42), 0, .34]}>{[0, 1].map(j => (j === 0 || i === 0) && <RB key={j} at={[0, .14 + j * .24, 0]} size={[.36, .22, .3]} color={['#D83A2E', '#F2B42A'][(i + j) % 2]} />)}</group>)}
    </group>}
    {balcony && <group position={[0, H + .14, d / 2]}>
      <RB at={[0, 0, .24]} size={[w - .1, .08, .5]} color="#CFC6B4" />
      <RB at={[0, .48, .47]} size={[w - .1, .05, .05]} color={DARK} line={0} />
      {Array.from({length: Math.floor(w / .17)}, (_, i) => <RB key={i} at={[-w / 2 + .12 + i * .17, .25, .47]} size={[.022, .46, .022]} color={DARK} line={0} />)}
      {[0, 1, 2].map(i => <RB key={'c' + i} at={[-w * .22 + i * .34, .34, .52]} size={[.26, .3 + r() * .14, .02]} color={['#F4F0EC', '#4A86C8', '#E86A8A', '#F2C040'][Math.floor(r() * 4)]} line={.004} />)}
    </group>}
    <group position={[0, top + .02, 0]}>
      <mesh geometry={gable} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow><meshStandardMaterial color={wall} roughness={.85} /></mesh>
      {[-1, 1].map(s => <RB key={s} at={[0, .33, s * (d / 4 + .09)]} size={[w + .3, .05, d / 2 + .46]} turn={[s * .545, 0, 0]} color={roof} map={tin()} rough={.45} metal={.35} />)}
      <Cy at={[0, .66, 0]} r={.05} h={w + .32} turn={[0, 0, Math.PI / 2]} color={roof} metal={.5} />
    </group>
    <Cy at={[w / 2 + .03, top / 2, d / 2 - .1]} r={.035} h={top} color="#8D96A0" metal={.6} />
    <RB at={[w / 2 - .34, H * (floors - 1) + .34, d / 2 + .12]} size={[.4, .26, .2]} color="#DCE0E2" />
    {[-1, 1].map(s => <group key={s} position={[s * (w / 2 - .14), 0, d / 2 + .46]}>
      <Cy at={[0, .12, 0]} r={.1} top={.14} h={.24} color="#B8643A" />
      {[0, 1, 2, 3].map(i => <Orb key={i} at={[Math.sin(i * 2.3) * .09, .32 + i * .05, Math.cos(i * 2.3) * .06]} r={.09} color={i % 2 ? '#3E9A48' : '#57B455'} line={.004} />)}
      {seed % 2 === 0 && <Orb at={[.02, .5, .06]} r={.035} color="#E8486A" line={.003} />}
    </group>)}
  </group>;
}
/** Motorcycle with a sidecar, facing +x. */
export function Tricycle({at, turn = 0, color = '#1F6FD0'}: {at: V; turn?: number; color?: string}) {
  const wheel = (p: V) => <group position={p}><Ring at={[0, 0, 0]} r={.2} thick={.06} color="#17181E" /><Cy at={[0, 0, 0]} r={.07} h={.06} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.9} rough={.2} line={0} /></group>;
  return <group position={at} rotation={[0, turn, 0]}>
    {wheel([.62, .26, -.3])}{wheel([-.5, .26, -.3])}{wheel([-.2, .26, .62])}
    <RB at={[.06, .5, -.3]} size={[.78, .22, .2]} r={.1} color={color} rough={.2} metal={.3} />
    <RB at={[-.2, .66, -.3]} size={[.5, .1, .2]} color="#1B1A1E" />
    <Cy at={[.55, .62, -.3]} r={.03} h={.66} turn={[0, 0, .45]} color="#C8CDD4" metal={.9} rough={.2} />
    <Cy at={[.4, .95, -.3]} r={.022} h={.5} turn={[Math.PI / 2, 0, 0]} color="#25282F" />
    <Orb at={[.62, .78, -.3]} r={.09} color="#FFF2C0" glow="#8A7020" />
    <RB at={[-.14, .56, .3]} size={[1.08, .46, .62]} r={.16} color={color} rough={.2} metal={.3} />
    <RB at={[-.14, .58, .615]} size={[.92, .09, .02]} color="#FFD23E" line={0} />
    {[-.6, .34].map(x => <RB key={x} at={[x, 1.08, .58]} size={[.05, .62, .05]} color="#C8CDD4" metal={.8} rough={.25} />)}
    <RB at={[-.14, 1.42, .3]} size={[1.2, .09, .72]} r={.04} color={color} rough={.2} />
    <RB at={[-.14, 1.49, .3]} size={[1.0, .05, .58]} color="#F4EEDF" />
  </group>;
}
/** A parked jeepney, facing +x. About 4 long. */
export function Jeepney({at, turn = 0, color = '#C8362E', sign = 'PALENGKE - KANTO'}: {at: V; turn?: number; color?: string; sign?: string}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[-.45, .82, 0]} size={[2.8, .72, 1.4]} r={.12} color={color} rough={.22} metal={.3} />
    <RB at={[1.4, .72, 0]} size={[1.0, .5, 1.1]} r={.16} color="#C9CFD8" metal={.85} rough={.22} />
    <RB at={[1.92, .7, 0]} size={[.08, .36, .82]} color="#8C939E" metal={.9} rough={.2} />
    {[-.24, -.08, .08, .24].map(z => <RB key={z} at={[1.97, .7, z]} size={[.02, .3, .05]} color="#3A3F48" line={0} />)}
    {[-.42, .42].map(z => <Orb key={z} at={[1.93, .84, z]} r={.09} color="#FFF4C8" glow="#806820" />)}
    <RB at={[-.55, 1.5, 0]} size={[2.6, .66, 1.34]} r={.03} color="#24405E" rough={.1} metal={.6} line={0} />
    {[-1.8, -1.2, -.6, 0, .6].map(x => [-.69, .69].map(z => <RB key={x + ',' + z} at={[x, 1.5, z]} size={[.09, .68, .05]} color="#E6E9EE" metal={.7} rough={.25} />))}
    <RB at={[-.5, 1.92, 0]} size={[2.95, .2, 1.5]} r={.09} color="#F0EAD8" rough={.3} />
    <RB at={[.6, 2.13, 0]} size={[.08, .22, 1.0]} color="#163A63" />
    <Art at={[.65, 2.13, 0]} turn={[0, Math.PI / 2, 0]} w={.94} h={.19} id={'jeepsign' + sign} px={512} lit draw={(x, w, h) => {x.fillStyle = '#163A63'; x.fillRect(0, 0, w, h); words(x, sign, w / 2, h / 2, h * .72, '#FFE27A', w * .94);}} />
    {[-1, 1].map(z => <group key={z}>
      <RB at={[-.45, .92, z * .71]} size={[2.7, .11, .015]} color="#FFD23E" line={0} />
      <RB at={[-.45, .76, z * .71]} size={[2.7, .08, .015]} color="#2FA45C" line={0} />
      <RB at={[-.45, .62, z * .71]} size={[2.7, .08, .015]} color="#F4F0E4" line={0} />
    </group>)}
    {[[-1.3, .66], [-1.3, -.66], [1.35, .6], [1.35, -.6]].map(([x, z], i) => <group key={i} position={[x, .36, z]}>
      <Cy at={[0, 0, 0]} r={.36} h={.24} turn={[Math.PI / 2, 0, 0]} color="#17181E" />
      <Cy at={[0, 0, z > 0 ? .13 : -.13]} r={.18} h={.02} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.95} rough={.18} line={0} />
    </group>)}
  </group>;
}
/** A string of fiesta flags from `a` to `b`, sagging and fluttering. */
export function Banderitas({a, b, t, n = 22}: {a: V; b: V; t: number; n?: number}) {
  const colours = ['#E8413A', '#F7B92B', '#2FA45C', '#2F7CD8', '#F06AA8', '#FFFFFF'];
  const flag = useMemo(() => {const s = new Shape(); s.moveTo(-.11, 0); s.lineTo(.11, 0); s.lineTo(0, -.26); s.closePath(); return s;}, []);
  const at = (u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * .42, a[2] + (b[2] - a[2]) * u];
  const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  return <group>
    <Wire a={a} b={b} sag={.42} />
    {Array.from({length: n}, (_, i) => <mesh key={i} position={at((i + .5) / n)} rotation={[Math.sin(t * 3.2 + i * .9) * .35, turn, 0]} castShadow><shapeGeometry args={[flag]} /><meshStandardMaterial color={colours[i % 6]} side={DoubleSide} roughness={.6} /></mesh>)}
  </group>;
}
/** A sagging wire. */
export function Wire({a, b, sag = .25}: {a: V; b: V; sag?: number}) {
  const geo = useMemo(() => new TubeGeometry(new QuadraticBezierCurve3(new Vector3(...a), new Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2), new Vector3(...b)), 30, .011, 5), [...a, ...b, sag]);
  return <mesh geometry={geo}><meshBasicMaterial color="#231C28" /></mesh>;
}
/** A wooden electric post with cross arms, insulators and a transformer. */
export function Post({at, box = false}: {at: V; box?: boolean}) {
  return <group position={at}>
    <Cy at={[0, 2.4, 0]} r={.09} top={.07} h={4.8} color="#6E5844" rough={.95} />
    {[4.62, 4.3].map(y => <group key={y}><RB at={[0, y, 0]} size={[1.1, .08, .08]} color="#5A4636" />{[-.48, -.24, .24, .48].map(x => <Cy key={x} at={[x, y + .09, 0]} r={.03} h={.09} color="#BFD8D0" rough={.2} line={.003} />)}</group>)}
    {box && <Cy at={[.19, 3.7, 0]} r={.17} h={.46} color="#9AA2AA" metal={.6} rough={.35} />}
  </group>;
}
/** An orange road cone. */
export const Cone = ({at}: {at: V}) => <group position={at}>
  <RB at={[0, .025, 0]} size={[.34, .05, .34]} color="#2A2A30" />
  <Cy at={[0, .29, 0]} r={.13} top={.03} h={.5} color="#F2681E" rough={.4} />
  <Cy at={[0, .29, 0]} r={.087} top={.067} h={.1} color="#F4F4F0" line={0} />
</group>;
