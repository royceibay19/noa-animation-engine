// Special things: the 3D map, calendars, the casino, the money belt, the phone and fireworks gear.
import React from 'react';
import {Shape, ExtrudeGeometry, CatmullRomCurve3, Vector3, TubeGeometry} from 'three';
import {Glow} from '../../v58-balut/world.tsx';
import {RB, Cy, Orb, Ring, Art, words, Mat, INK} from './base.tsx';
import type {V, Draw} from './base.tsx';
import {Cash} from './vault.tsx';

const TAU = Math.PI * 2;

function Land({points, color, h = .09}: {points: [number, number][]; color: string; h?: number}) {
  const geo = React.useMemo(() => {const p = new Shape(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return new ExtrudeGeometry(p, {depth: h, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 2});}, [points, h]);
  return <mesh geometry={geo} castShadow receiveShadow><Mat color={color} rough={.7} /></mesh>;
}
const ASIA: [number, number][] = [[-.82, .78], [-.2, .86], [.02, .6], [-.14, .4], [-.3, .38], [-.34, .12], [-.44, .24], [-.52, -.2], [-.66, .1], [-.82, .16]];
const BANGLA: [number, number][] = [[-.47, .5], [-.33, .52], [-.3, .38], [-.34, .32], [-.46, .36]];
const LUZON: [number, number][] = [[.36, .2], [.5, .27], [.56, .06], [.48, -.04], [.55, -.16], [.45, -.14], [.43, -.02], [.37, .04]];
const VISAYAS: [number, number][] = [[.5, -.24], [.62, -.22], [.66, -.34], [.55, -.38]];
const PALAWAN: [number, number][] = [[.22, -.38], [.28, -.35], [.4, -.18], [.44, -.2], [.32, -.38]];
const MINDANAO: [number, number][] = [[.5, -.46], [.7, -.42], [.76, -.62], [.62, -.72], [.58, -.58], [.47, -.56]];
export const DHAKA: V = [-.39, .43, .14];
export const MANILA: V = [.46, .04, .14];
/** Where the flying money is on its arc from Dhaka to Manila (k = 0 to 1). */
export const onRoute = (k: number): V => [DHAKA[0] + (MANILA[0] - DHAKA[0]) * k, DHAKA[1] + (MANILA[1] - DHAKA[1]) * k + Math.sin(k * Math.PI) * .42, .16 + Math.sin(k * Math.PI) * .3];

/** A raised map of South-East Asia in a wooden frame, with name tags. Lies flat to the camera. */
export function MapBoard({at, k}: {at: V; k: number}) {
  const route = React.useMemo(() => new CatmullRomCurve3(Array.from({length: 24}, (_, i) => new Vector3(...onRoute(i / 23)))), []);
  const tube = React.useMemo(() => new TubeGeometry(route, 64, .016, 8), [route]);
  tube.setDrawRange(0, Math.round(Math.max(0, Math.min(1, k)) * 64) * 8 * 6);
  const tag = (pos: V, text: string, w: number) => <group position={pos}>
    <RB at={[0, 0, 0]} size={[w, .13, .04]} color="#FFFDF2" />
    <Art at={[0, 0, .022]} w={w - .04} h={.1} id={'tag' + text} px={384} draw={(x, W, H) => {x.fillStyle = '#FFFDF2'; x.fillRect(0, 0, W, H); words(x, text, W / 2, H / 2, H * .78, INK, W * .94);}} />
  </group>;
  return <group position={at}>
    <RB at={[0, 0, -.08]} size={[1.86, 2, .1]} color="#8A5A30" />
    <RB at={[0, 0, -.025]} size={[1.7, 1.84, .03]} color="#3F9ED8" rough={.35} />
    {Array.from({length: 26}, (_, i) => <Ring key={i} at={[-.7 + (i * .53) % 1.4, -.82 + (i * .37) % 1.64, -.008]} r={.04} thick={.006} arc={Math.PI} color="#BFE6FA" />)}
    <Land points={ASIA} color="#A8C860" h={.06} />
    <Land points={BANGLA} color="#F2992E" />
    {[LUZON, VISAYAS, PALAWAN, MINDANAO].map((p, i) => <Land key={i} points={p} color="#FFD42E" />)}
    <mesh geometry={tube}><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>
    {tag([-.38, .77, .2], 'BANGLADESH', .64)}
    {tag([.42, -.84, .12], 'PILIPINAS', .56)}
    {k >= 1 && <group position={MANILA}><Cy at={[0, .1, 0]} r={.006} top={.05} h={.18} color="#D7261A" /><Orb at={[0, .23, 0]} r={.085} color="#E8301E" rough={.25} /></group>}
  </group>;
}
/** A tear-off wall calendar with metal rings. `s` = 1 is .72 wide. */
export function Calendar({at, top, big, small, band = '#C9362C', turn = 0, s = 1}: {at: V; top: string; big: string; small: string; band?: string; turn?: number; s?: number}) {
  const page: Draw = (x, w, h) => {
    x.fillStyle = '#FFFCF2'; x.fillRect(0, 0, w, h); x.fillStyle = band; x.fillRect(0, 0, w, h * .28);
    words(x, top, w / 2, h * .15, h * .15, '#fff', w * .86); words(x, big, w / 2, h * .55, h * .27, INK, w * .88); words(x, small, w / 2, h * .8, h * .1, '#5A6070', w * .86);
    x.strokeStyle = '#D8D2C0'; x.lineWidth = 3; for (const y of [.7, .9]) {x.beginPath(); x.moveTo(w * .08, h * y); x.lineTo(w * .92, h * y); x.stroke();}
  };
  return <group position={at} rotation={[0, 0, turn]} scale={s}>
    {[.03, .015].map((o, i) => <RB key={i} at={[o, -o, -.03 - i * .012]} size={[.72, .66, .012]} r={.004} color="#EDE8D8" />)}
    <RB at={[0, 0, 0]} size={[.72, .66, .035]} r={.012} color="#FFFCF2" />
    <Art at={[0, 0, .019]} w={.69} h={.63} id={`cal${top}${big}`} draw={page} />
    {[-.2, .2].map(x => <group key={x}><Ring at={[x, .33, .015]} r={.05} thick={.014} turn={[0, Math.PI / 2, 0]} color="#C8CED8" metal={.9} rough={.25} /></group>)}
  </group>;
}
/** The money conveyor: frame, rollers, a moving belt and bundles riding on it toward the right. */
export function Conveyor({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <RB at={[0, .47, 0]} size={[3.2, .1, .46]} color="#2A2E38" metal={.3} rough={.5} />
    {[-.26, .26].map(z => <RB key={z} at={[0, .52, z]} size={[3.24, .09, .045]} color="#F2B21E" metal={.5} rough={.35} />)}
    {Array.from({length: 16}, (_, i) => <RB key={i} at={[-1.5 + ((i * .2 + t * .75) % 3.1), .525, 0]} size={[.03, .008, .42]} r={.002} color="#5A6070" line={0} />)}
    {[-1.4, -.5, .4, 1.3].map(x => <group key={x}><RB at={[x, .22, 0]} size={[.09, .44, .36]} color="#6A7484" metal={.7} rough={.35} /><Cy at={[x, .42, .27]} r={.065} h={.05} turn={[Math.PI / 2, 0, 0]} color="#C8CED8" metal={.9} rough={.25} /><RB at={[x + Math.cos(t * 6) * .025, .42 + Math.sin(t * 6) * .025, .3]} size={[.018, .018, .01]} color={INK} line={0} /></group>)}
    {Array.from({length: 8}, (_, i) => <Cash key={i} at={[-1.55 + ((t * .75 + i * .39) % 3.1), .58, 0]} turn={Math.sin(i * 4) * .3} />)}
  </group>;
}
/** A spinning red alarm light. */
export function Beacon({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <Cy at={[0, .03, 0]} r={.09} h={.06} color="#2A2E38" />
    <Orb at={[0, .09, 0]} r={.075} scale={[1, 1.2, 1]} color="#FF2418" glow="#C01008" />
    <Glow at={[Math.cos(t * 9) * .1, .1, .1]} size={.7 + Math.sin(t * 9) * .3} color="#FF3020" strength={.8} />
  </group>;
}
const felt: Draw = (x, w, h) => {
  x.fillStyle = '#137A44'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#F4E8B0'; x.lineWidth = 5;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {x.fillStyle = (i + j) % 2 ? '#B8221C' : '#17171C'; x.fillRect(40 + i * 72, 40 + j * 66, 72, 66); x.strokeRect(40 + i * 72, 40 + j * 66, 72, 66); words(x, String(i * 3 + j + 1), 76 + i * 72, 73 + j * 66, 30, '#fff');}
};
/** The roulette table: padded rim, printed felt, a pedestal. Top is at y = .67. */
export function CasinoTable({at}: {at: V}) {
  return <group position={at}>
    <Cy at={[0, .62, 0]} r={.92} h={.09} sides={64} color="#137A44" rough={.95} />
    <Ring at={[0, .665, 0]} r={.94} thick={.062} turn={[Math.PI / 2, 0, 0]} color="#6A2A14" rough={.35} />
    <Ring at={[0, .62, 0]} r={.985} thick={.018} turn={[Math.PI / 2, 0, 0]} color="#E5B850" metal={.85} rough={.3} />
    <Art at={[.24, .667, -.04]} w={.7} h={.4} turn={[-Math.PI / 2, 0, 0]} id="felt" draw={felt} />
    <Cy at={[0, .31, 0]} r={.17} top={.11} h={.56} color="#4A2410" /><Cy at={[0, .04, 0]} r={.42} top={.3} h={.08} color="#E5B850" metal={.85} rough={.3} />
  </group>;
}
export function Roulette({at, t, s = 1}: {at: V; t: number; s?: number}) {
  const face: Draw = (x, w) => {const c = w / 2; for (let i = 0; i < 36; i++) {x.beginPath(); x.moveTo(c, c); x.arc(c, c, c, i / 36 * TAU, (i + 1) / 36 * TAU); x.fillStyle = i === 0 ? '#128A44' : i % 2 ? '#C8201C' : '#17171C'; x.fill(); x.save(); x.translate(c, c); x.rotate((i + .5) / 36 * TAU + Math.PI / 2); words(x, String(i), 0, -c * .86, w * .042, '#fff'); x.restore();}
    for (const [r, col] of [[.72, '#E5B850'], [.68, '#6A3A1A'], [.3, '#E5B850'], [.26, '#8A4A22']] as const) {x.beginPath(); x.arc(c, c, c * r, 0, TAU); x.fillStyle = col; x.fill();}};
  return <group position={at} scale={s}>
    <Cy at={[0, .02, 0]} r={.5} top={.52} h={.07} sides={64} color="#6A3A1A" rough={.3} />
    <Ring at={[0, .062, 0]} r={.49} thick={.028} turn={[Math.PI / 2, 0, 0]} color="#E5B850" metal={.85} rough={.3} />
    <group rotation={[0, t * 2.6, 0]}>
      <Art at={[0, .068, 0]} w={.92} h={.92} turn={[-Math.PI / 2, 0, 0]} id="wheelface" px={768} alpha draw={face} />
      <Cy at={[0, .12, 0]} r={.1} top={.025} h={.1} color="#E5B850" metal={.9} rough={.25} />
      {[0, Math.PI / 2].map(a => <Cy key={a} at={[0, .17, 0]} r={.012} h={.28} turn={[Math.PI / 2, 0, a]} color="#E5B850" metal={.9} rough={.25} line={.003} />)}
    </group>
    <Orb at={[Math.cos(-t * 6) * .39, .1, Math.sin(-t * 6) * .39]} r={.033} color="#fff" rough={.15} />
  </group>;
}
export function Chips({at, n, color}: {at: V; n: number; color: string}) {
  return <group position={at}>{Array.from({length: n}, (_, i) => <group key={i} position={[Math.sin(i * 5) * .008, .016 + i * .029, 0]}>
    <Cy at={[0, 0, 0]} r={.072} h={.025} color={color} line={.004} />
    {[0, 1, 2, 3].map(j => <RB key={j} at={[Math.cos(j * TAU / 4 + i) * .068, 0, Math.sin(j * TAU / 4 + i) * .068]} size={[.024, .027, .024]} r={.004} color="#F8F4E8" line={0} />)}
  </group>)}</group>;
}
export function Cards({at, turn = 0}: {at: V; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>{[['A♠', INK], ['K♥', '#C8201C'], ['Q♦', '#C8201C']].map(([c, ink], i) => <group key={c} position={[i * .085 - .085, i * .004, i * .012]} rotation={[0, (i - 1) * -.22, 0]}>
    <RB at={[0, .005, 0]} size={[.12, .006, .17]} r={.002} color="#fff" line={.004} />
    <Art at={[0, .01, 0]} w={.11} h={.16} turn={[-Math.PI / 2, 0, 0]} id={'card' + c} px={128} draw={(x, w, h) => {x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); words(x, c, w / 2, h / 2, w * .5, ink);}} />
  </group>)}</group>;
}
export function SlotMachine({at, t, color = '#C8201C', turn = 0}: {at: V; t: number; color?: string; turn?: number}) {
  const step = Math.floor(t * 7) % 4;
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[0, .55, 0]} size={[.5, 1.1, .34]} r={.06} color={color} metal={.35} rough={.3} />
    <RB at={[0, 1.2, 0]} size={[.44, .22, .3]} r={.1} color="#E5B850" metal={.85} rough={.3} />
    <Art at={[0, 1.2, .156]} w={.34} h={.14} id="jackpot" lit draw={(x, w, h) => {x.fillStyle = '#2A0A3A'; x.fillRect(0, 0, w, h); words(x, 'JACKPOT', w / 2, h / 2, h * .62, '#FFE048', w * .92);}} />
    <RB at={[0, .82, .172]} size={[.42, .26, .02]} color="#E5B850" metal={.85} rough={.3} />
    <Art at={[0, .82, .186]} w={.37} h={.21} id={'reels' + step} px={256} lit draw={(x, w, h) => {x.fillStyle = '#FFFDF4'; x.fillRect(0, 0, w, h); [0, 1, 2].forEach(i => words(x, ['7', '$', '★', '♦'][(step + i * (step % 2 + 1)) % 4], w * (.18 + i * .32), h / 2, h * .66, ['#D7261A', '#12803A', '#E8A010', '#2A5AD0'][(step + i) % 4]));}} />
    <RB at={[0, .55, .18]} size={[.4, .08, .07]} color="#C8CED8" metal={.9} rough={.25} />
    <Cy at={[.29, .85, 0]} r={.018} h={.3} color="#C8CED8" metal={.9} rough={.25} /><Orb at={[.29, 1.02, 0]} r={.05} color="#FF3828" />
  </group>;
}
export function Chandelier({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <Cy at={[0, .35, 0]} r={.012} h={.7} color="#E5B850" metal={.85} rough={.3} line={0} />
    {[[.36, 0], [.22, .14]].map(([r, y]) => <Ring key={r} at={[0, y, 0]} r={r} thick={.018} turn={[Math.PI / 2, 0, 0]} color="#E5B850" metal={.85} rough={.3} />)}
    {Array.from({length: 10}, (_, i) => {const a = i / 10 * TAU; return <group key={i} position={[Math.cos(a) * .36, 0, Math.sin(a) * .36]}>
      <mesh position={[0, .07, 0]}><sphereGeometry args={[.032, 10, 8]} /><meshBasicMaterial color="#FFF0B0" toneMapped={false} /></mesh>
      <Orb at={[0, -.08 - Math.sin(t * 3 + i) * .008, 0]} r={.022} scale={[1, 2, 1]} color="#DDF2FF" metal={.7} rough={.1} line={0} />
    </group>;})}
    <Glow at={[0, .05, .2]} size={1.3} color="#FFD880" strength={.6} />
  </group>;
}
/** A heavy velvet curtain. */
export function Curtain({at, w = .6, h = 2.8, color = '#8A1030'}: {at: V; w?: number; h?: number; color?: string}) {
  const n = Math.round(w / .1);
  return <group position={at}>{Array.from({length: n}, (_, i) => <Cy key={i} at={[(i - (n - 1) / 2) * .1, h / 2, i % 2 * .04]} r={.065} h={h} sides={14} color={color} rough={.95} line={.004} />)}
    <RB at={[0, h + .03, .04]} size={[w + .12, .14, .18]} color="#E5B850" metal={.85} rough={.3} /></group>;
}
/** A fat law book. */
export function LawBook({at, turn = 0}: {at: V; turn?: number}) {
  return <group position={at} rotation={[0, 0, turn]}>
    <RB at={[0, 0, 0]} size={[.5, .64, .14]} r={.02} color="#7A1E1E" />
    <RB at={[.025, 0, 0]} size={[.49, .6, .1]} r={.006} color="#F6EFD8" />
    <RB at={[-.005, 0, .075]} size={[.49, .64, .02]} r={.008} color="#7A1E1E" />
    <RB at={[-.005, 0, -.075]} size={[.49, .64, .02]} r={.008} color="#7A1E1E" />
    <Art at={[0, 0, .087]} w={.42} h={.54} id="lawbook" alpha draw={(x, w, h) => {x.strokeStyle = '#E8C055'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24); words(x, 'BATAS', w / 2, h * .38, h * .15, '#FFD770', w * .8); words(x, '⚖', w / 2, h * .66, h * .24, '#FFD770');}} />
  </group>;
}
/** A modern phone, 1.1 tall at s = 1. */
export function Smartphone({at, id, draw, s = 1, turn = 0}: {at: V; id: string; draw: Draw; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, 0, turn]}>
    <RB at={[0, 0, 0]} size={[.6, 1.14, .08]} r={.07} color="#20242F" metal={.5} rough={.25} />
    <Art at={[0, -.005, .042]} w={.53} h={1.02} id={id} draw={draw} lit />
    <RB at={[0, .525, .046]} size={[.16, .04, .008]} r={.018} color="#0A0B10" line={0} />
    {[.2, .05].map(y => <RB key={y} at={[.31, y, 0]} size={[.016, .12, .035]} color="#3A4050" metal={.6} rough={.3} line={.002} />)}
  </group>;
}
export const scamScreen: Draw = (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#F4F8FF'); g.addColorStop(1, '#D8E4FA'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  words(x, 'PANALO KA!', w / 2, h * .16, w * .13, '#C9362C', w * .88); words(x, '₱50,000', w / 2, h * .28, w * .17, '#12803A', w * .88);
  x.fillStyle = '#fff'; x.fillRect(w * .08, h * .38, w * .84, h * .09); words(x, 'click-dito.xyz', w / 2, h * .425, w * .09, '#1D55C9', w * .76);
  x.fillStyle = '#FFD52E'; x.beginPath(); x.moveTo(w / 2, h * .54); x.lineTo(w * .8, h * .8); x.lineTo(w * .2, h * .8); x.closePath(); x.fill(); x.lineWidth = 12; x.strokeStyle = INK; x.stroke();
  words(x, '!', w / 2, h * .72, w * .24, INK);
};
export const mailScreen = (pressed: boolean): Draw => (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#C9362C'; x.fillRect(0, 0, w, h * .15);
  words(x, 'NEW EMAIL', w / 2, h * .09, w * .12, '#fff', w * .86);
  words(x, 'Mag-a-apply po!', w / 2, h * .24, w * .1, INK, w * .9);
  x.fillStyle = '#E8D2B8'; x.beginPath(); x.arc(w / 2, h * .39, w * .15, 0, TAU); x.fill();
  x.fillStyle = '#3A2A20'; x.beginPath(); x.arc(w / 2, h * .37, w * .15, Math.PI, TAU); x.fill();
  x.fillStyle = INK; for (const o of [-.05, .05]) {x.beginPath(); x.arc(w * (.5 + o), h * .395, w * .017, 0, TAU); x.fill();}
  x.fillStyle = '#B8BCC8'; for (const y of [.52, .57, .62]) x.fillRect(w * .15, h * y, w * .7, h * .018);
  x.fillStyle = pressed ? '#0E4A22' : '#2FA84F'; x.fillRect(w * .12, h * .7, w * .76, h * .13); words(x, 'BUKSAN CV', w / 2, h * .768, w * .11, '#fff', w * .66);
};
/** A string of red firecrackers. */
export function Firecrackers({at, t, n = 9}: {at: V; t: number; n?: number}) {
  return <group position={at} rotation={[0, 0, Math.sin(t * 2.4 + at[0] * 5) * .08]}>
    <Cy at={[0, -n * .045, 0]} r={.006} h={n * .09 + .1} color="#E5B850" line={0} />
    {Array.from({length: n}, (_, i) => <Cy key={i} at={[(i % 2 ? .045 : -.045), -i * .09, 0]} r={.027} h={.11} turn={[0, 0, i % 2 ? -.8 : .8]} color="#D7261A" line={.004} />)}
  </group>;
}
