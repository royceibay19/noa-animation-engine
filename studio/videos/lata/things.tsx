// Ang Lata ni Lola: the biscuit tin, the other props, and the four places (barangay hall, carinderia, street, rented room).
import React from 'react';
import {DoubleSide} from 'three';
import {RB, Cy, Orb, Ring, Lines, Art, words, paint} from '../../parts/props/base.tsx';
import type {V} from '../../parts/props/base.tsx';
import {Glow} from '../../parts/set.tsx';
import {planks, plaster, floorTiles, cobbles, striped, Turned} from '../../parts/places/kit3d.tsx';
import {House, Banderitas} from '../../parts/props/brgy.tsx';
import {Palm} from '../../parts/props/nature.tsx';
import {dice} from '../../lib/noise.ts';

const flatFloor = -Math.PI / 2;
/** The label wrapped round the tin: deep red, gold bands, rust. */
const label = () => paint('lata-label', 1024, 256, (x, w, h) => {
  x.fillStyle = '#B8322A'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#E8B84A'; x.fillRect(0, 14, w, 16); x.fillRect(0, h - 32, w, 16);
  for (const cx of [w * .0, w * .5, w]) {x.fillStyle = '#FFF3D6'; x.beginPath(); x.ellipse(cx, h / 2, 150, 72, 0, 0, 7); x.fill(); words(x, 'BISKWIT', cx, h / 2 - 10, 56, '#8A2018', 260); words(x, 'mula pa 1975', cx, h / 2 + 38, 24, '#8A2018', 220);}
  const r = dice(17);
  for (let i = 0; i < 150; i++) {x.fillStyle = `rgba(${110 + r() * 50},${55 + r() * 30},20,${.25 + r() * .55})`; x.beginPath(); x.ellipse(r() * w, r() < .6 ? (r() < .5 ? r() * 50 : h - r() * 50) : r() * h, 3 + r() * 16, 2 + r() * 9, r() * 3, 0, 7); x.fill();}
});
/** The tin. `open` 0 to 1 lifts the lid; `shine` lights it from inside. */
export function Lata({at, s = 1, open = 0, shine = 0, turn = 0}: {at: V; s?: number; open?: number; shine?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <mesh position={[0, .11, 0]} rotation={[0, Math.PI / 2, 0]} castShadow><cylinderGeometry args={[.17, .17, .22, 48, 1, true]} /><meshStandardMaterial map={label()} metalness={.45} roughness={.38} side={DoubleSide} /></mesh>
    <Cy at={[0, .006, 0]} r={.172} h={.012} color="#8A8E94" metal={.8} rough={.3} line={0} />
    <Ring at={[0, .22, 0]} r={.17} thick={.008} turn={[flatFloor, 0, 0]} color="#C8CCD4" metal={.85} rough={.25} />
    <group position={[open * .37, .232 - open * .2 + Math.sin(open * Math.PI) * .2, open * .04]} rotation={[0, 0, -Math.sin(open * Math.PI) * .8]}>
      <Cy at={[0, 0, 0]} r={.18} h={.036} color="#C8952E" metal={.6} rough={.32} />
      <Cy at={[0, .024, 0]} r={.12} h={.012} color="#B8322A" metal={.4} rough={.4} line={0} />
    </group>
    {shine > 0 && <><Glow at={[0, .26, .1]} size={.5 + shine * 1.5} color="#FFD66A" strength={.25 + shine * .3} /><pointLight position={[0, .34, .08]} color="#FFC85A" intensity={shine * 1.2} distance={3} /></>}
  </group>;
}
export const Spoon = ({at, turn = 0}: {at: V; turn?: number}) => <group position={at} rotation={[0, 0, turn]}>
  <RB at={[0, 0, 0]} size={[.26, .022, .014]} r={.006} color="#D8DCE4" metal={.9} rough={.2} line={.003} />
  <Orb at={[.15, 0, 0]} r={.04} scale={[1.25, .8, .35]} color="#D8DCE4" metal={.9} rough={.2} line={.003} />
</group>;
export const Bowl = ({at}: {at: V}) => <group position={at}>
  <Turned at={[0, 0, 0]} profile={[[.01, 0], [.07, 0], [.13, .08], [.14, .1], [.12, .09]]} color="#F4EEDF" rough={.25} />
  <Cy at={[0, .082, 0]} r={.115} h={.008} color="#F2D88A" rough={.5} line={0} />
</group>;
export const Candle = ({at, t}: {at: V; t: number}) => <group position={at}>
  <Cy at={[0, .09, 0]} r={.022} h={.18} color="#F4EEDF" rough={.6} />
  <mesh position={[0, .215 + Math.sin(t * 11) * .004, 0]} scale={[1, 2, 1]}><sphereGeometry args={[.018, 12, 10]} /><meshBasicMaterial color="#FFC22A" toneMapped={false} /></mesh>
  <Glow at={[0, .22, .04]} size={.9} color="#FF9A30" strength={.55 + Math.sin(t * 9) * .06} />
  <pointLight position={[0, .3, .15]} color="#FFA040" intensity={1.3} distance={3} />
</group>;
/** Lola's framed photo. */
export const Photo = ({at, s = 1}: {at: V; s?: number}) => <group position={at} scale={s}>
  <RB at={[0, 0, 0]} size={[.36, .44, .04]} color="#8A5424" map={planks(.3, .3)} />
  <Art at={[0, 0, .022]} w={.29} h={.37} id="lola-larawan" draw={(x, w, h) => {
    const oval = (cx: number, cy: number, rx: number, ry: number, c: string) => {x.fillStyle = c; x.beginPath(); x.ellipse(cx * w, cy * h, rx * w, ry * h, 0, 0, 7); x.fill();};
    x.fillStyle = '#E8D8B8'; x.fillRect(0, 0, w, h);
    oval(.5, 1.0, .42, .3, '#8E78B4'); oval(.5, .18, .17, .11, '#C9CCD4'); oval(.5, .46, .33, .27, '#C9CCD4'); oval(.5, .5, .28, .23, '#F4DCC0');
    x.strokeStyle = '#5A2A1A'; x.lineWidth = w * .022;
    for (const k of [.39, .61]) {x.beginPath(); x.arc(k * w, .47 * h, .095 * w, 0, 7); x.stroke(); oval(k, .47, .022, .018, '#2A1410');}
    x.beginPath(); x.arc(.5 * w, .56 * h, .11 * w, .25, 2.9); x.stroke();
  }} />
</group>;
/** Christian's turon cart: wooden wheels with spokes and a two-pole handle for pushing. */
const Wheel = ({at}: {at: V}) => <group position={at}>
  <Ring at={[0, 0, 0]} r={.19} thick={.032} color="#9A6430" />
  <Ring at={[0, 0, .012]} r={.216} thick={.012} color="#4A2C14" />
  {[0, 1, 2, 3].map(i => <group key={i} rotation={[0, 0, i * Math.PI / 4]}><RB at={[0, 0, 0]} size={[.36, .028, .03]} r={.006} color="#B87C3E" line={.003} /></group>)}
  <Cy at={[0, 0, .02]} r={.045} h={.06} turn={[Math.PI / 2, 0, 0]} color="#6A4018" />
</group>;
export function Kariton({at, turn = 0}: {at: V; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[0, .5, 0]} size={[.82, .3, .5]} r={.02} color="#B8783C" map={planks(1.5, .5)} />
    {[.4, .6].map(y => <RB key={y} at={[0, y, .256]} size={[.82, .024, .012]} r={.004} color="#6A4018" line={0} />)}
    <Art at={[0, .5, .268]} w={.66} h={.2} id="kariton-sign-25" px={660} lit draw={(x, w, h) => {x.fillStyle = '#FFF4D0'; x.fillRect(0, 0, w, h); words(x, 'TURON ₱25', w / 2, h / 2, h * .66, '#B8322A', w * .94);}} />
    <RB at={[0, .67, 0]} size={[.9, .04, .56]} color="#C8884A" map={planks(1, .5)} />
    {[.2, -.2].map(z => <RB key={z} at={[.6, .6, z]} size={[.42, .045, .045]} r={.015} color="#8A5424" map={planks(.4, .1)} />)}
    <Cy at={[.82, .6, 0]} r={.03} h={.5} turn={[Math.PI / 2, 0, 0]} color="#8A5424" />
    <RB at={[.34, .18, .2]} size={[.05, .36, .05]} color="#8A5424" />
    <Wheel at={[-.24, .22, .31]} /><Wheel at={[-.24, .22, -.31]} /><Wheel at={[.24, .22, -.31]} /><Wheel at={[.24, .22, .31]} />
    {Array.from({length: 9}, (_, i) => <Cy key={i} at={[-.3 + (i % 5) * .15, .715 + Math.floor(i / 5) * .055, i < 5 ? .06 : -.02]} r={.032} h={.13} turn={[0, 0, Math.PI / 2]} color={i % 2 ? '#C8802A' : '#D89A3A'} rough={.35} />)}
  </group>;
}
/** A phone filling the frame: Ate Riza's crying video. */
export function Phone({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <RB at={[0, 0, 0]} size={[.6, 1.08, .05]} r={.05} color="#17151C" />
    <Art at={[0, 0, .027]} w={.54} h={1.0} id="riza-video" px={540} lit draw={(x, w, h) => {
      const oval = (cx: number, cy: number, rx: number, ry: number, c: string) => {x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();};
      x.fillStyle = '#C8A8E0'; x.fillRect(0, 0, w, h);
      oval(w / 2, h * .82, w * .4, h * .22, '#C01E3C'); for (let i = -4; i <= 4; i++) oval(w / 2 + i * w * .045, h * .655 - i * i * h * .0016, w * .022, h * .012, '#FBF6EA'); oval(w / 2, h * .44, w * .4, h * .24, '#4A2414'); oval(w / 2, h * .46, w * .3, h * .17, '#FFF0DC');
      x.strokeStyle = '#2A1410'; x.lineWidth = 9; x.lineCap = 'round';
      for (const k of [-1, 1]) {x.beginPath(); x.arc(w / 2 + k * w * .11, h * .445, w * .055, .3, 2.8); x.stroke(); oval(w / 2 + k * w * .13, h * .50, w * .022, h * .022, '#59C2FF');}
      oval(w / 2, h * .555, w * .07, h * .022, '#6A1A14');
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, w, h * .1); words(x, 'riza_official', w / 2, h * .05, h * .034, '#fff', w * .9);
      words(x, 'Miss na miss kita Lola 😭', w / 2, h * .7, h * .036, '#fff', w * .92);
      x.fillStyle = '#fff'; x.fillRect(0, h * .9, w, h * .1); words(x, '♥ 2,431     TAKE 3', w / 2, h * .95, h * .034, '#D4327A', w * .9);
    }} />
  </group>;
}
/** A sheet of paper in the captain's hand. */
export const Letter = ({at, turn = 0}: {at: V; turn?: number}) => <group position={at} rotation={[0, turn, 0]}>
  <Art at={[0, 0, 0]} w={.3} h={.4} id="sulat" lit draw={(x, w, h) => {x.fillStyle = '#FFF8E6'; x.fillRect(0, 0, w, h); words(x, 'SULAT NI LOLA', w / 2, h * .12, h * .085, '#3A2418', w * .9); x.fillStyle = '#8A7A6A'; for (let i = 0; i < 9; i++) x.fillRect(w * .1, h * (.24 + i * .075), w * (i % 3 === 2 ? .5 : .8), h * .018);}} />
</group>;

/** A table with a plain cloth; top at .72. */
export const Table = ({at, w = 1.4, color = '#2F6E5E'}: {at: V; w?: number; color?: string}) => <group position={at}>
  <RB at={[0, .7, 0]} size={[w, .06, .6]} color="#C8884A" map={planks(1.5, .6)} />
  <RB at={[0, .53, .29]} size={[w, .3, .02]} r={.004} color={color} line={0} />
  {[-w / 2 + .08, w / 2 - .08].map(x => [-.22, .22].map(z => <RB key={`${x}${z}`} at={[x, .34, z]} size={[.06, .68, .06]} color="#7A4418" />))}
</group>;

const Floor = ({color, map, size = 8}: {color: string; map: ReturnType<typeof floorTiles>; size?: number}) =>
  <mesh position={[0, 0, 0]} rotation={[flatFloor, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={color} map={map} roughness={.55} /></mesh>;
/** A capiz window: a dark wood frame, a lattice of pale shell panes, light coming through. */
const Window = ({at, sky = '#FFD9A0'}: {at: V; sky?: string}) => <group position={at}>
  <mesh><planeGeometry args={[.8, .9]} /><meshBasicMaterial color={sky} toneMapped={false} /></mesh>
  {[-.4, -.2, 0, .2, .4].map(x => <RB key={x} at={[x, 0, .03]} size={[Math.abs(x) === .4 || x === 0 ? .06 : .022, .96, .05]} color="#4A2814" line={0} />)}
  {[-.45, -.27, -.09, .09, .27, .45].map(y => <RB key={y} at={[0, y, .03]} size={[.86, Math.abs(y) === .45 ? .06 : .022, .05]} color="#4A2814" line={0} />)}
</group>;
/** Thin dark seams that turn a plank wall into upright boards. */
const Seams = ({z, y = 1.8, h = 3.6}: {z: number; y?: number; h?: number}) => <>{Array.from({length: 15}, (_, i) => <RB key={i} at={[-2.8 + i * .4, y, z]} size={[.018, h, .012]} r={.004} color="#3A1E0E" line={0} />)}</>;

/** A white monobloc chair. */
const Chair = ({at, turn = 0, color = '#EDEAE2'}: {at: V; turn?: number; color?: string}) => <group position={at} rotation={[0, turn, 0]}>
  <RB at={[0, .4, 0]} size={[.36, .05, .34]} r={.02} color={color} />
  <RB at={[0, .66, -.16]} size={[.36, .3, .04]} r={.03} color={color} />
  {[-.15, .15].map(x => [-.14, .14].map(z => <RB key={`${x}${z}`} at={[x, .2, z]} size={[.045, .4, .045]} r={.012} color={color} />))}
</group>;
const flat = (x: CanvasRenderingContext2D, c: string, a: number, b: number, w: number, h: number) => {x.fillStyle = c; x.fillRect(a, b, w, h);};
const disc = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string) => {x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();};
const Clock = ({at}: {at: V}) => <Art at={at} w={.34} h={.34} id="orasan" px={340} lit alpha draw={(x, w) => {
  const c = w / 2; disc(x, c, c, c, '#2A2420'); disc(x, c, c, c * .86, '#FBF8EE');
  for (let i = 1; i <= 12; i++) words(x, String(i), c + Math.sin(i * Math.PI / 6) * c * .66, c - Math.cos(i * Math.PI / 6) * c * .66, w * .09, '#2A2420', w * .2);
  x.strokeStyle = '#2A2420'; x.lineCap = 'round'; x.lineWidth = w * .045; x.beginPath(); x.moveTo(c, c); x.lineTo(c - c * .34, c - c * .2); x.stroke(); x.lineWidth = w * .028; x.beginPath(); x.moveTo(c, c); x.lineTo(c, c - c * .58); x.stroke(); disc(x, c, c, w * .035, '#B8322A');
}} />;
/** The barangay's own seal: rice stalks, a house and the sun (made up for this story). */
const Seal = ({at}: {at: V}) => <Art at={at} w={.5} h={.5} id="selyo" px={500} lit alpha draw={(x, w) => {
  const c = w / 2; disc(x, c, c, c, '#E8B84A'); disc(x, c, c, c * .94, '#1C4A8A'); disc(x, c, c, c * .66, '#FFF4D0');
  disc(x, c, c * .78, c * .16, '#F2A81E');
  x.fillStyle = '#B8322A'; x.beginPath(); x.moveTo(c * .66, c * 1.12); x.lineTo(c, c * .82); x.lineTo(c * 1.34, c * 1.12); x.fill();
  flat(x, '#8A5424', c * .76, c * 1.12, c * .48, c * .3);
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) {x.fillStyle = '#3E8A3A'; x.beginPath(); x.ellipse(c + k * c * (.48 - i * .025), c * (1.3 - i * .14), c * .05, c * .1, k * .7, 0, 7); x.fill();}
  words(x, 'BARANGAY', c, c * .2, w * .085, '#FFF4D0', w * .6); words(x, 'SAN ROQUE', c, c * 1.8, w * .085, '#FFF4D0', w * .62);
}} />;
/** The Philippine flag hanging from a pole beside the wall. */
const Flag = ({at}: {at: V}) => <group position={at}>
  <Cy at={[0, 1.15, 0]} r={.016} h={2.3} color="#D8B04A" metal={.7} rough={.3} />
  <Orb at={[0, 2.33, 0]} r={.04} color="#F2C14E" metal={.8} rough={.25} />
  <Cy at={[0, .03, 0]} r={.14} h={.06} color="#6A4018" />
  <Art at={[.3, 1.99, .01]} w={.58} h={.36} id="bandila" px={580} lit draw={(x, w, h) => {
    flat(x, '#0038A8', 0, 0, w, h / 2); flat(x, '#CE1126', 0, h / 2, w, h / 2);
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(0, 0); x.lineTo(h * .86, h / 2); x.lineTo(0, h); x.fill();
    x.strokeStyle = '#FCD116'; x.lineWidth = h * .028; const sx = h * .3, sy = h / 2;
    for (let i = 0; i < 8; i++) {const a = i * Math.PI / 4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * h * .17, sy + Math.sin(a) * h * .17); x.stroke();}
    disc(x, sx, sy, h * .085, '#FCD116');
    for (const [a, b] of [[.07, .1], [.07, .9], [.72, .5]]) disc(x, a * h, b * h, h * .035, '#FCD116');
  }} />
</group>;
/** The office: desk with computer and printer, filing cabinet, landline, calendar, bulletin board, chairs. */
const Office = () => <>
  <group position={[-.86, 0, -1.16]}>
    <RB at={[0, .72, 0]} size={[.86, .05, .42]} color="#9A5E2C" map={planks(1, .4)} />
    {[-.38, .38].map(x => <RB key={x} at={[x, .36, 0]} size={[.05, .7, .38]} color="#7A4418" />)}
    <RB at={[-.14, 1.06, -.08]} size={[.42, .3, .04]} color="#26272E" />
    <Art at={[-.14, 1.06, -.056]} w={.37} h={.25} id="computer" px={370} lit draw={(x, w, h) => {flat(x, '#BFE0F4', 0, 0, w, h); flat(x, '#1C4A8A', 0, 0, w, h * .16); words(x, 'RECORDS', w / 2, h * .08, h * .1, '#FFFFFF', w * .8); for (let i = 0; i < 6; i++) flat(x, '#5A7A9A', w * .08, h * (.26 + i * .11), w * (i % 2 ? .6 : .82), h * .04);}} />
    <RB at={[-.14, .83, -.1]} size={[.06, .16, .04]} color="#26272E" />
    <RB at={[-.14, .76, .1]} size={[.34, .022, .13]} color="#D8DCE4" />
    <RB at={[.27, .83, 0]} size={[.28, .16, .26]} color="#E8E8E4" />
    <RB at={[.27, .93, -.06]} size={[.2, .1, .02]} color="#FFFFFF" line={.003} />
    <RB at={[.27, .8, .135]} size={[.2, .025, .01]} color="#3A3C44" line={0} />
  </group>
  <group position={[.98, 0, -1.2]}>
    <RB at={[0, .66, 0]} size={[.44, 1.32, .4]} color="#8D96A0" metal={.5} rough={.45} />
    {[.22, .55, .88, 1.18].map(y => <group key={y}><RB at={[0, y, .205]} size={[.38, .27, .012]} r={.004} color="#A8B0BA" line={.003} /><RB at={[0, y + .06, .218]} size={[.13, .03, .012]} r={.004} color="#3A3C44" line={0} /></group>)}
  </group>
  <group position={[.6, 0, -1.14]}>
    <RB at={[0, .72, 0]} size={[.4, .045, .34]} color="#9A5E2C" map={planks(.5, .4)} />
    <RB at={[0, .36, 0]} size={[.05, .7, .05]} color="#7A4418" />
    <RB at={[0, .79, 0]} size={[.26, .09, .2]} r={.03} color="#B8322A" />
    <Art at={[0, .79, .102]} w={.12} h={.07} id="telepono" px={240} draw={(x, w, h) => {flat(x, '#B8322A', 0, 0, w, h); for (let i = 0; i < 9; i++) disc(x, w * (.25 + (i % 3) * .25), h * (.22 + Math.floor(i / 3) * .28), h * .09, '#FFF4D0');}} />
    <RB at={[0, .88, 0]} size={[.3, .045, .06]} r={.022} color="#8A2018" />
    {[-.12, .12].map(x => <Orb key={x} at={[x, .865, 0]} r={.04} color="#8A2018" />)}
  </group>
  <Art at={[-.78, 1.66, -1.42]} w={.68} h={.56} id="kalendaryo" px={680} lit draw={(x, w, h) => {
    flat(x, '#8D96A0', 0, 0, w, h); flat(x, '#FFFFFF', w * .03, h * .035, w * .94, h * .93);
    words(x, 'DISYEMBRE', w / 2, h * .13, h * .1, '#1C4A8A', w * .8);
    for (let i = 0; i < 35; i++) {const a = w * (.07 + (i % 7) * .124), b = h * (.24 + Math.floor(i / 7) * .14); x.strokeStyle = '#B8BCC4'; x.lineWidth = 3; x.strokeRect(a, b, w * .12, h * .13); if (i < 31) words(x, String(i + 1), a + w * .06, b + h * .065, h * .065, i % 7 === 0 ? '#B8322A' : '#2A2420', w * .1);}
  }} />
  <Art at={[.8, 1.72, -1.42]} w={.7} h={.52} id="paskilan" px={700} lit draw={(x, w, h) => {
    flat(x, '#7A4418', 0, 0, w, h); flat(x, '#C8965A', w * .04, h * .05, w * .92, h * .9);
    words(x, 'PASKILAN', w / 2, h * .14, h * .11, '#3A2418', w * .8);
    ['#FFF8E6', '#FFE98A', '#BFE0F4', '#FFD0D8'].forEach((c, i) => {const a = w * (.09 + (i % 2) * .43), b = h * (.25 + Math.floor(i / 2) * .34); flat(x, c, a, b, w * .38, h * .29); for (let l = 0; l < 4; l++) flat(x, '#8A7A6A', a + w * .04, b + h * (.07 + l * .05), w * .3, h * .016); disc(x, a + w * .19, b + h * .02, h * .02, '#B8322A');});
  }} />
  <Seal at={[0, 2.42, -1.42]} />
  <Clock at={[.72, 2.3, -1.42]} />
  <Flag at={[-1.1, .28, -1.0]} />
  <Chair at={[-1.12, 0, -.45]} turn={.7} /><Chair at={[1.14, 0, -.45]} turn={-.7} />
</>;
export function Hall({t}: {t: number}) {
  return <Lines.Provider value={false}>
    <Floor color="#D8C4A8" map={floorTiles(8)} />
    <RB at={[0, 1.8, -1.5]} size={[6, 3.6, .1]} r={.004} color="#8A9A70" map={plaster(3, 2)} rough={.8} line={0} />
    <RB at={[0, .55, -1.43]} size={[6, 1.1, .06]} r={.004} color="#4A5A40" map={plaster(3, 1)} line={0} />
    <Art at={[0, 2.88, -1.43]} w={2.0} h={.3} id="hall-name" px={900} lit draw={(x, w, h) => {x.fillStyle = '#163A63'; x.fillRect(0, 0, w, h); words(x, 'BARANGAY HALL', w / 2, h / 2, h * .66, '#FFE27A', w * .94);}} />
    {[-1.85, 1.85].map(x => <Window key={x} at={[x, 1.65, -1.43]} />)}
    <Office />
    <Banderitas a={[-2, 3.5, -1.2]} b={[2, 3.5, -1.2]} t={t} />
  </Lines.Provider>;
}
const ULAM: [string, string, string][] = [['#6A3418', '#B8702A', 'ADOBO'], ['#C8402A', '#F2A81E', 'MENUDO'], ['#E8B83A', '#4E9A3A', 'PANCIT'], ['#F4F0E4', '#E0DCCC', 'KANIN']];
/** The display case with the day's cooked dishes. */
const Estante = ({at}: {at: V}) => <group position={at}>
  <RB at={[0, .42, 0]} size={[1.16, .84, .42]} color="#3E8A7E" map={planks(1.5, 1)} />
  {ULAM.map(([sauce, bits], i) => <group key={i} position={[-.42 + i * .28, .86, .02]}>
    <RB at={[0, 0, 0]} size={[.25, .06, .28]} r={.012} color="#C8CCD4" metal={.8} rough={.3} />
    <Orb at={[0, .035, 0]} r={.1} scale={[1.1, .5, 1.15]} color={sauce} rough={.35} line={0} />
    {[0, 1, 2, 3, 4].map(k => <Orb key={k} at={[Math.cos(k * 2.4) * .06, .08, Math.sin(k * 2.4) * .06]} r={.028} color={bits} rough={.4} line={0} />)}
  </group>)}
  {[-.57, -.28, 0, .28, .57].map(x => <RB key={x} at={[x, 1.02, .2]} size={[.022, .34, .022]} r={.004} color="#D8DCE4" metal={.8} line={0} />)}
  <RB at={[0, 1.2, .02]} size={[1.18, .035, .42]} color="#D8DCE4" metal={.7} rough={.3} />
  <Art at={[0, .6, .212]} w={1.0} h={.16} id="ulam-presyo" px={1000} lit draw={(x, w, h) => {flat(x, '#FFF4D0', 0, 0, w, h); words(x, 'LUTONG ULAM  •  KANIN  •  SABAW', w / 2, h / 2, h * .5, '#B8322A', w * .95);}} />
</group>;
/** A bunch of bananas hanging from a string: two curved hands round a green stem. */
const Saging = ({at}: {at: V}) => <group position={at}>
  <Cy at={[0, .24, 0]} r={.008} h={.34} color="#8A6A3A" line={0} />
  <Art at={[0, -.08, 0]} w={.36} h={.42} id="saging" px={360} alpha draw={(x, w, h) => {
    x.lineJoin = 'round'; x.lineCap = 'round';
    const one = (cx: number, cy: number, dx: number, fill: string) => {
      x.beginPath(); x.moveTo(cx, cy); x.bezierCurveTo(cx + dx * 1.5, cy + h * .06, cx + dx * 1.7, cy + h * .26, cx + dx * .9, cy + h * .36);
      x.bezierCurveTo(cx + dx * .8, cy + h * .24, cx + dx * .5, cy + h * .12, cx - w * .03, cy + h * .05); x.closePath();
      x.fillStyle = fill; x.fill(); x.strokeStyle = '#3A2408'; x.lineWidth = w * .022; x.stroke();
      x.fillStyle = '#4A3010'; x.beginPath(); x.arc(cx + dx * .92, cy + h * .355, w * .022, 0, 7); x.fill();
    };
    for (const [y, c] of [[.34, '#F2BE18'], [.12, '#FFD92E']] as [number, string][]) for (const d of [-.26, .26, -.15, .15, .05]) one(w * (.5 + d * .25), h * y, w * d, c);
    x.fillStyle = '#6A8A28'; x.strokeStyle = '#3A2408'; x.lineWidth = w * .022; x.beginPath(); x.roundRect(w * .44, h * .02, w * .12, h * .16, w * .04); x.fill(); x.stroke();
  }} />
</group>;
/** Sachets and snack packs on strings, the way every tindahan hangs them. */
const Paninda = ({at, seed}: {at: V; seed: number}) => <group position={at}>
  {[0, 1, 2, 3, 4].map(c => [0, 1, 2, 3].map(r => <RB key={`${c}${r}`} at={[c * .11 - .22, -r * .14, (c % 2) * .01]} size={[.085, .12, .014]} r={.006}
    color={['#D8323A', '#2A8ACA', '#F2C14E', '#3E9A4A', '#8A4AA8', '#F4EEDF'][(seed + c * 2 + r) % 6]} rough={.3} line={.003} />))}
  <RB at={[0, .08, 0]} size={[.6, .018, .02]} r={.004} color="#4A2814" line={0} />
</group>;
/** Jars and cans on a shelf. */
const Shelf = ({at, seed}: {at: V; seed: number}) => <group position={at}>
  <RB at={[0, 0, 0]} size={[.72, .04, .2]} color="#9A5E2C" map={planks(1, .2)} line={0} />
  {[0, 1, 2, 3, 4].map(i => <group key={i} position={[-.28 + i * .14, .1, .02]}>
    <Cy at={[0, 0, 0]} r={.052} h={.16} color={['#B8322A', '#E8E4D8', '#2A6A9A', '#C8802A', '#4E8A3A'][(seed + i) % 5]} metal={.4} rough={.35} />
    <Cy at={[0, .09, 0]} r={.04} h={.022} color="#C8CCD4" metal={.8} rough={.25} line={0} />
  </group>)}
</group>;
export function Carinderia({t, night = false}: {t: number; night?: boolean}) {
  return <Lines.Provider value={false}>
    <Floor color="#C8A890" map={floorTiles(8)} />
    <RB at={[0, 1.8, -1.5]} size={[6, 3.6, .1]} r={.004} color="#8A6A4A" map={planks(3, 3)} rough={.8} line={0} />
    <Seams z={-1.44} />
    <Art at={[0, 2.62, -1.42]} w={2.1} h={.36} id="karinderya-name" px={900} lit={!night} draw={(x, w, h) => {x.fillStyle = '#B8322A'; x.fillRect(0, 0, w, h); words(x, 'KARINDERYA NI LOLA PILAR', w / 2, h / 2, h * .56, '#FFF4D0', w * .94);}} />
    <Window at={[-1.75, 1.65, -1.43]} sky={night ? '#2A3A6A' : '#FFD9A0'} />
    <Shelf at={[-.72, 1.88, -1.36]} seed={0} /><Shelf at={[.72, 1.88, -1.36]} seed={2} /><Shelf at={[-.72, 1.55, -1.36]} seed={3} />
    <Paninda at={[0, 2.22, -1.22]} seed={1} /><Paninda at={[-1.0, 2.3, -1.1]} seed={4} />
    <Saging at={[.46, 2.0, -1.0]} /><Saging at={[-.42, 1.98, -1.0]} />
    <Estante at={[-.18, 0, -1.12]} />
    {/* pans on the wall */}
    {[[.62, 1.5, .11], [.9, 1.45, .14], [1.2, 1.52, .1]].map(([x, y, r]) => <group key={x} position={[x, y, -1.4]}>
      <Cy at={[0, 0, 0]} r={r} h={.035} turn={[Math.PI / 2, 0, 0]} color="#3A3C44" metal={.7} rough={.35} />
      <RB at={[0, r + .09, 0]} size={[.035, .18, .02]} r={.008} color="#26201C" />
    </group>)}
    {/* the stove and its pots */}
    <RB at={[.88, .4, -.98]} size={[.8, .8, .44]} color="#8D96A0" metal={.5} rough={.4} />
    {[.68, 1.08].map((x, i) => <group key={x}>
      <Turned at={[x, .8, -.98]} profile={[[.01, 0], [.14, 0], [.19, .08], [.19, .18], [.15, .2]]} color="#B8BCC4" rough={.22} />
      <Orb at={[x, .99, -.98]} r={.15} scale={[1, .35, 1]} color="#D0D4DC" metal={.8} rough={.25} line={0} />
      <Orb at={[x, 1.05, -.98]} r={.022} color="#26201C" line={0} />
      {[0, 1, 2].map(k => {const u = (t * .45 + k / 3 + i * .2) % 1; return <mesh key={k} position={[x + Math.sin(u * 7) * .05, 1.1 + u * .5, -.95]}><sphereGeometry args={[.035 + u * .055, 10, 8]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={.22 * (1 - u)} depthWrite={false} /></mesh>;})}
    </group>)}
    <Cy at={[0, 3.1, -.3]} r={.008} h={.6} color="#2A2420" line={0} />
    <Orb at={[0, 2.8, -.3]} r={.07} color="#FFF2B0" glow="#FFD060" line={0} />
    <Glow at={[0, 2.7, -.2]} size={night ? 2.6 : 1.4} color="#FFB84A" strength={night ? .5 : .25} />
  </Lines.Provider>;
}
/** A customer's chair and small table with a plate of rice and ulam. */
export const Kainan = ({at, side}: {at: V; side: number}) => <group position={at}>
  <Lines.Provider value={false}>
    <Chair at={[0, 0, -.12]} color="#C8362E" />
    <RB at={[-side * .06, .6, .2]} size={[.42, .04, .3]} color="#C8884A" map={planks(.5, .3)} />
    <RB at={[-side * .06, .3, .2]} size={[.05, .58, .05]} color="#7A4418" />
    <Cy at={[-side * .06, .63, .22]} r={.11} h={.016} color="#F4F0E6" rough={.3} />
    <Orb at={[-side * .1, .655, .22]} r={.055} scale={[1, .6, 1]} color="#FBF8EE" line={0} />
    <Orb at={[-side * .0, .65, .23]} r={.042} scale={[1, .55, 1]} color="#8A4418" line={0} />
    <Cy at={[side * .08, .67, .18]} r={.035} h={.09} color="#BFE0F4" rough={.15} />
  </Lines.Provider>
</group>;
/** The corner where the carinderia stood: `closed` pulls the shutter down. */
export function Corner({t, closed = false}: {t: number; closed?: boolean}) {
  return <Lines.Provider value={false}>
    <Floor color="#9A8A7A" map={cobbles(14)} size={20} />
    <House at={[0, 0, -2.6]} w={3} floors={2} wall="#E8A860" roof="#A8442E" seed={4} shop={closed ? undefined : 'KARINDERYA'} />
    {closed && <group position={[0, 0, -1.5]}>
      <RB at={[0, .72, 0]} size={[2.7, 1.2, .06]} color="#8D96A0" metal={.6} rough={.4} />
      {Array.from({length: 9}, (_, i) => <RB key={i} at={[0, .2 + i * .13, .035]} size={[2.66, .018, .012]} r={.004} color="#5A626C" line={0} />)}
      <Art at={[-.25, 1.16, .05]} w={1.1} h={.3} id="sarado" px={750} lit draw={(x, w, h) => {x.fillStyle = '#FFF4D0'; x.fillRect(0, 0, w, h); words(x, 'SARADO NA', w / 2, h / 2, h * .62, '#B8322A', w * .94);}} />
    </group>}
    <House at={[-3.2, 0, -2.4]} turn={.35} w={2.2} floors={1} wall="#8CBCC8" roof="#5A7A9A" seed={3} />
    <House at={[3.2, 0, -2.4]} turn={-.35} w={2.2} floors={1} wall="#A8C888" roof="#8A5A3A" seed={5} />
    {[-2.6, 2.7].map(x => <Palm key={x} at={[x, 0, -3.8]} s={1} />)}
    {/* an electric post and its wires, as on every street */}
    <Cy at={[-1.25, 1.9, -1.35]} r={.055} h={3.8} color="#8A8478" />
    <RB at={[-1.25, 3.1, -1.35]} size={[.5, .05, .05]} color="#4A4038" />
    {[2.98, 3.12, 2.72].map((y, i) => <group key={y} position={[0, y, -1.32]} rotation={[0, 0, i === 2 ? -.04 : .025 * (i ? -1 : 1)]}><RB at={[0, 0, 0]} size={[5.4, .008, .008]} r={.003} color="#1C1A18" line={0} /></group>)}
    <RB at={[1.35, .36, -1.2]} size={[.36, .72, .36]} color="#2A6A9A" />
    <RB at={[1.35, .75, -1.2]} size={[.4, .06, .4]} color="#E8E4D8" />
    <Banderitas a={[-2.4, 2.9, -1]} b={[2.4, 2.9, -1]} t={t} />
  </Lines.Provider>;
}
export function RentedRoom() {
  return <Lines.Provider value={false}>
    <Floor color="#8A7260" map={planks(5, 5) as ReturnType<typeof floorTiles>} />
    <RB at={[0, 1.8, -1.4]} size={[4.4, 3.6, .1]} r={.004} color="#5E6A50" map={plaster(2, 2)} line={0} />
    <Window at={[-1.05, 1.7, -1.33]} sky="#2A3A6A" />
    <RB at={[.35, 1.02, -1.22]} size={[1.1, .05, .32]} color="#9A5E2C" map={planks(1, .3)} line={0} />
    <group position={[1.45, 0, -1.0]}>
      <RB at={[0, .85, 0]} size={[.7, 1.7, .45]} color="#6A4020" map={planks(.6, 1.5)} />
      {[-.17, .17].map(x => <Orb key={x} at={[x * .35, .9, .24]} r={.025} color="#E8AE45" metal={.8} rough={.3} line={0} />)}
    </group>
    {/* a washing line, a wall calendar, an electric fan and a one-burner stove */}
    <RB at={[.55, 2.3, -1.3]} size={[1.3, .008, .008]} r={.003} color="#1C1A18" line={0} />
    {[[.2, '#C8D4E0'], [.55, '#9A968A'], [.9, '#B8323A']].map(([x, c]) => <RB key={String(x)} at={[x as number, 2.08, -1.29]} size={[.24, .4, .015]} r={.02} color={c as string} />)}
    <Art at={[-.42, 1.9, -1.34]} w={.3} h={.42} id="kwarto-kalendaryo" px={300} draw={(x, w, h) => {flat(x, '#FBF8EE', 0, 0, w, h); flat(x, '#B8322A', 0, 0, w, h * .3); words(x, 'DISYEMBRE', w / 2, h * .15, h * .09, '#FFFFFF', w * .9); for (let i = 0; i < 31; i++) words(x, String(i + 1), w * (.1 + (i % 7) * .133), h * (.42 + Math.floor(i / 7) * .12), h * .06, '#2A2420', w * .12);}} />
    <group position={[.98, 0, -.75]}>
      <Cy at={[0, .03, 0]} r={.17} h={.05} color="#3E8A7E" />
      <Cy at={[0, .5, 0]} r={.022} h={.94} color="#D8DCE4" metal={.7} />
      {[.1, .2, .27].map(r => <Ring key={r} at={[0, 1.02, .07]} r={r} thick={.006} color="#D8DCE4" metal={.8} />)}
      {[0, 1, 2].map(i => <group key={i} position={[0, 1.02, .04]} rotation={[0, 0, i * 2.09]}><Orb at={[0, .12, 0]} r={.09} scale={[.6, 1.2, .1]} color="#5AA8D8" line={0} /></group>)}
      <Orb at={[0, 1.02, .08]} r={.045} color="#2A6A9A" />
    </group>
    <RB at={[-.8, .3, -1.1]} size={[.44, .6, .34]} color="#8A5424" map={planks(.5, .7)} />
    <RB at={[-.8, .63, -1.1]} size={[.4, .06, .28]} color="#3A3C44" metal={.6} />
    <Turned at={[-.8, .66, -1.1]} profile={[[.01, 0], [.09, 0], [.13, .06], [.13, .13], [.1, .15]]} color="#B8BCC4" rough={.25} />
    <group position={[-1.5, 0, -.55]}>
      <RB at={[0, .22, 0]} size={[.7, .14, 1.4]} color="#7A4418" map={planks(.5, 1)} />
      <RB at={[0, .34, 0]} size={[.66, .12, 1.34]} r={.05} color="#C8D4E0" map={striped('#8AA0C0', '#E4E8F0', 8)} line={0} />
      <RB at={[0, .45, -.5]} size={[.5, .12, .28]} r={.06} color="#F4EEDF" />
    </group>
  </Lines.Provider>;
}
