// Offices and the hacker's den: desks, computers, the printer, and all the small things that make a room lived in.
import React from 'react';
import {Card, Glow, Cloud} from '../../v58-balut/world.tsx';
import {dice} from '../../v58-balut/noise.ts';
import {RB, Cy, Orb, Ring, Art, words, INK} from './base.tsx';
import type {V, Draw} from './base.tsx';

const TAU = Math.PI * 2;

/** A wooden desk with a drawer unit and brass handles. Its top is at y = .78. */
export function Desk({at, w = 1.6, color = '#8A5A34'}: {at: V; w?: number; color?: string}) {
  return <group position={at}>
    <RB at={[0, .745, 0]} size={[w, .07, .62]} r={.022} color={color} rough={.45} />
    <RB at={[0, .7, 0]} size={[w - .1, .035, .54]} color="#4A2C18" />
    <RB at={[-w / 2 + .07, .35, 0]} size={[.08, .68, .52]} color={color} />
    <RB at={[w / 2 - .22, .35, 0]} size={[.36, .68, .52]} color={color} />
    {[.57, .37, .17].map(y => <group key={y}><RB at={[w / 2 - .22, y, .268]} size={[.3, .16, .02]} color={color} rough={.4} /><RB at={[w / 2 - .22, y + .02, .29]} size={[.11, .022, .022]} color="#E5B850" metal={.85} rough={.3} line={.003} /></group>)}
    <RB at={[-.14, .5, -.22]} size={[w - .55, .36, .03]} color="#6A4224" />
  </group>;
}
export type Screen = 'code' | 'order' | 'error' | 'mail' | 'cctv' | 'graph';
const screens: Record<Screen, (step: number) => Draw> = {
  code: step => (x, w, h) => {
    x.fillStyle = '#04140B'; x.fillRect(0, 0, w, h);
    const r = dice(step % 17 + 3);
    for (let i = 0; i < 13; i++) {x.fillStyle = r() < .25 ? '#D6FFE6' : '#45F08A'; x.fillRect(24 + Math.floor(r() * 4) * 22, 26 + i * (h - 50) / 13, 60 + r() * (w * .6), h * .025);}
  },
  order: () => (x, w, h) => {
    x.fillStyle = '#F4F6FB'; x.fillRect(0, 0, w, h); x.fillStyle = '#233A74'; x.fillRect(0, 0, w, h * .22);
    words(x, 'TRANSFER ORDER', w / 2, h * .11, h * .11, '#fff', w * .9);
    words(x, '$951,000,000', w / 2, h * .46, h * .2, '#12803A', w * .92);
    x.fillStyle = '#D9382C'; x.fillRect(w * .3, h * .66, w * .4, h * .2); words(x, 'SEND', w / 2, h * .765, h * .12, '#fff');
  },
  error: () => (x, w, h) => {x.fillStyle = '#B3150C'; x.fillRect(0, 0, w, h); words(x, 'ERROR', w / 2, h * .42, h * .32, '#fff', w * .86); words(x, 'PRINT FAILED', w / 2, h * .74, h * .14, '#FFD6D0', w * .86);},
  mail: () => (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#C9362C'; x.fillRect(0, 0, w, h * .2); words(x, 'INBOX (1)', w / 2, h * .1, h * .11, '#fff');
    words(x, 'Mag-a-apply po!', w / 2, h * .42, h * .12, INK, w * .9); x.fillStyle = '#2FA84F'; x.fillRect(w * .22, h * .62, w * .56, h * .22); words(x, 'BUKSAN CV', w / 2, h * .735, h * .11, '#fff', w * .5);
  },
  cctv: step => (x, w, h) => {
    x.fillStyle = '#18222C'; x.fillRect(0, 0, w, h); x.fillStyle = '#3A4A58'; x.fillRect(0, h * .62, w, h * .38);
    x.strokeStyle = '#7A8C9A'; x.lineWidth = 6; x.beginPath(); x.arc(w * .5, h * .42, h * .26, 0, TAU); x.stroke(); x.beginPath(); x.arc(w * .5, h * .42, h * .1, 0, TAU); x.stroke();
    words(x, 'CAM 04', w * .18, h * .12, h * .1, '#fff'); x.fillStyle = step % 2 ? '#FF3020' : '#701008'; x.beginPath(); x.arc(w * .86, h * .12, h * .045, 0, TAU); x.fill();
  },
  graph: step => (x, w, h) => {
    x.fillStyle = '#0A1630'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {const v = .2 + ((i * 7 + step) % 9) / 14; x.fillStyle = i % 2 ? '#38D0FF' : '#7C7CFF'; x.fillRect(w * (.07 + i * .1), h * (.9 - v * .8), w * .065, h * v * .8);}
  },
};
/** A monitor on a stand. `t` animates what is on it. Screen is .78 x .5 at s = 1, centred .4 above `at`. */
export function Monitor({at, kind, t = 0, s = 1, turn = 0, glow}: {at: V; kind: Screen; t?: number; s?: number; turn?: number; glow?: string}) {
  const step = kind === 'code' || kind === 'graph' ? Math.floor(t * 8) % 17 : kind === 'cctv' ? Math.floor(t * 2) % 2 : 0;
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <Cy at={[0, .015, 0]} r={.17} top={.14} h={.03} color="#2A2E38" metal={.4} rough={.4} />
    <RB at={[0, .12, -.03]} size={[.08, .2, .04]} color="#2A2E38" metal={.4} rough={.4} />
    <RB at={[0, .4, -.025]} size={[.86, .58, .06]} r={.025} color="#1A1D26" rough={.35} />
    <Art at={[0, .405, .008]} w={.78} h={.49} id={`scr-${kind}-${step}`} px={384} draw={screens[kind](step)} lit />
    <Orb at={[.34, .135, .01]} r={.011} color="#40FF80" glow="#20A050" line={0} />
    {glow && <Glow at={[0, .4, .16]} size={1.4} color={glow} strength={.22} />}
  </group>;
}
export function Keyboard({at, lit = '#E8EAF0'}: {at: V; lit?: string}) {
  return <group position={at}>
    <RB at={[0, .018, 0]} size={[.52, .034, .2]} color="#232733" />
    {Array.from({length: 40}, (_, i) => <RB key={i} at={[-.22 + (i % 10) * .049, .042, -.062 + Math.floor(i / 10) * .042]} size={[.038, .018, .032]} r={.005} color={i === 19 || i === 31 ? '#FF6A3A' : lit} line={0} />)}
    <Orb at={[.37, .03, .02]} r={.045} scale={[.8, .6, 1.2]} color="#232733" />
  </group>;
}
export function Tower({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <RB at={[0, .24, 0]} size={[.22, .48, .4]} color="#20242F" metal={.3} rough={.4} />
    {[.4, .35].map(y => <RB key={y} at={[0, y, .205]} size={[.16, .025, .01]} color="#0C0E14" line={0} />)}
    <Ring at={[0, .16, .206]} r={.06} thick={.01} color={Math.floor(t * 2) % 2 ? '#38E0FF' : '#B050FF'} glow={Math.floor(t * 2) % 2 ? '#18A0C0' : '#7020B0'} />
    <Orb at={[.06, .29, .205]} r={.012} color="#60FF90" glow="#30B060" line={0} />
  </group>;
}
/** A tall rack of servers with blinking lights. */
export function ServerRack({at, t, turn = 0}: {at: V; t: number; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <RB at={[0, .9, 0]} size={[.56, 1.8, .42]} color="#1C2130" metal={.4} rough={.4} />
    {Array.from({length: 9}, (_, i) => <group key={i} position={[0, .16 + i * .185, .215]}>
      <RB at={[0, 0, 0]} size={[.46, .14, .02]} color="#2E354A" />
      {[-.17, -.12, -.07].map((x, j) => <mesh key={j} position={[x, .02, .016]}><sphereGeometry args={[.012, 8, 6]} /><meshBasicMaterial color={Math.floor(t * (3 + j) + i * 2.3 + j) % 3 ? '#3DFF7A' : '#FFB020'} toneMapped={false} /></mesh>)}
      {[.02, .06, .1, .14, .18].map(x => <RB key={x} at={[x, -.01, .014]} size={[.018, .08, .006]} r={.002} color="#10131C" line={0} />)}
    </group>)}
  </group>;
}
/** A swivel office chair. */
export function Chair({at, color = '#A8322A', turn = 0}: {at: V; color?: string; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    {[0, 1, 2, 3, 4].map(i => <group key={i} rotation={[0, i * TAU / 5, 0]}><RB at={[.13, .07, 0]} size={[.27, .04, .05]} color="#24262E" /><Orb at={[.26, .035, 0]} r={.035} color="#15161C" /></group>)}
    <Cy at={[0, .26, 0]} r={.035} h={.36} color="#C8CED8" metal={.8} rough={.3} />
    <RB at={[0, .48, 0]} size={[.46, .09, .44]} r={.04} color={color} />
    <RB at={[0, .86, -.22]} size={[.46, .6, .09]} r={.045} color={color} />
    <RB at={[0, .62, -.24]} size={[.08, .22, .04]} color="#24262E" />
  </group>;
}
export function Cabinet({at, color = '#8E9CAE'}: {at: V; color?: string}) {
  return <group position={at}>
    <RB at={[0, .6, 0]} size={[.52, 1.2, .4]} color={color} metal={.35} rough={.45} />
    {[.2, .6, 1].map(y => <group key={y}><RB at={[0, y, .21]} size={[.44, .34, .02]} color={color} metal={.35} rough={.4} /><RB at={[0, y + .07, .23]} size={[.15, .03, .025]} color="#E8ECF2" metal={.8} rough={.3} line={.003} /><RB at={[0, y - .03, .223]} size={[.17, .07, .006]} color="#FFF8E4" line={.002} /></group>)}
  </group>;
}
/** The office printer. `shake` rattles it; its little screen shows ERROR when it is broken. */
export function Printer({at, shake = 0, t = 0}: {at: V; shake?: number; t?: number}) {
  const broken = shake > 0;
  return <group position={[at[0] + Math.sin(t * 55) * shake * .025, at[1] + Math.abs(Math.sin(t * 41)) * shake * .02, at[2]]} rotation={[0, 0, Math.sin(t * 47) * shake * .05]}>
    <RB at={[0, .09, 0]} size={[.76, .16, .5]} r={.03} color="#4A505E" />
    <RB at={[0, .25, 0]} size={[.72, .17, .46]} r={.05} color="#E6E2D6" rough={.4} />
    <RB at={[0, .36, -.05]} size={[.64, .06, .34]} r={.025} color="#C9C4B6" />
    <RB at={[0, .5, -.22]} size={[.46, .3, .025]} turn={[-.28, 0, 0]} color="#FBFBF6" line={.005} />
    <RB at={[0, .4, -.18]} size={[.52, .1, .035]} turn={[-.28, 0, 0]} color="#4A505E" />
    <RB at={[-.07, .115, .253]} size={[.46, .05, .02]} color="#14161C" line={.003} />
    <RB at={[-.07, .085, .31]} size={[.44, .016, .14]} turn={[.12, 0, 0]} color="#C9C4B6" />
    {/* control panel */}
    <RB at={[.2, .27, .235]} size={[.24, .11, .02]} color="#2A2E3A" />
    <Art at={[.165, .275, .247]} w={.13} h={.075} id={broken ? 'prn-bad' : 'prn-ok'} px={192} lit draw={(x, w, h) => {x.fillStyle = broken ? '#C8160C' : '#1D8CD8'; x.fillRect(0, 0, w, h); words(x, broken ? 'ERROR' : 'READY', w / 2, h / 2, h * .5, '#fff', w * .9);}} />
    {[[.265, .295, '#40E070'], [.265, .255, '#FFB020'], [.3, .275, broken ? '#FF2A1E' : '#8A3A34']].map(([x, y, c], i) => <Orb key={i} at={[x as number, y as number, .25]} r={.014} color={c as string} glow={c as string} line={.003} />)}
    {[-.24, -.2, -.16, -.12].map(x => <RB key={x} at={[x, .28, .234]} size={[.016, .08, .006]} r={.002} color="#9A968A" line={0} />)}
    <Cy at={[.4, .12, -.05]} r={.014} h={.16} turn={[0, 0, 1.2]} color="#1A1A20" line={0} />
  </group>;
}
export function Mug({at, t, s = 1}: {at: V; t: number; s?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .085, 0]} r={.068} top={.08} h={.17} color="#E8503A" rough={.25} />
    <Cy at={[0, .168, 0]} r={.066} h={.006} color="#4A2410" line={0} />
    <Ring at={[.092, .085, 0]} r={.044} thick={.016} color="#E8503A" rough={.25} />
    <Art at={[0, .082, .081]} w={.09} h={.07} id="mugmark" px={128} alpha draw={(x, w, h) => words(x, 'KAPE', w / 2, h / 2, h * .4, '#fff', w)} />
    {[0, 1, 2].map(i => {const u = (t * .55 + i / 3) % 1; return <Cloud key={i} at={[Math.sin(t * 2 + i * 2) * .04, .2 + u * .38, .02]} size={.05 + u * .1} strength={.65 * (1 - u)} />;})}
  </group>;
}
export function Clock({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <Cy at={[0, 0, 0]} r={.2} h={.05} turn={[Math.PI / 2, 0, 0]} color="#2A2E3A" />
    <Art at={[0, 0, .028]} w={.34} h={.34} id="clockface" px={192} alpha draw={(x, w) => {const c = w / 2; x.fillStyle = '#FFFDF4'; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill(); for (let i = 1; i <= 12; i++) words(x, String(i), c + Math.sin(i / 12 * TAU) * c * .76, c - Math.cos(i / 12 * TAU) * c * .76, w * .1, INK);}} />
    <group rotation={[0, 0, -t * .5]}><RB at={[0, .05, .038]} size={[.016, .11, .006]} r={.002} color={INK} line={0} /></group>
    <group rotation={[0, 0, -t * 3]}><RB at={[0, .065, .046]} size={[.009, .14, .005]} r={.002} color="#D9382C" line={0} /></group>
  </group>;
}
/** A shelf of binders. */
export function Binders({at, n = 7, seed = 1}: {at: V; n?: number; seed?: number}) {
  const r = dice(seed), colors = ['#C9453A', '#3A6AB0', '#E0A830', '#4A8A4A', '#8A5AA0'];
  return <group position={at}>
    <RB at={[0, -.02, 0]} size={[n * .095 + .1, .04, .22]} color="#8A6A48" />
    {Array.from({length: n}, (_, i) => {const h = .24 + r() * .08, x = (i - (n - 1) / 2) * .092, c = colors[Math.floor(r() * 5)];
      return <group key={i} position={[x, h / 2, 0]} rotation={[0, 0, i === n - 1 ? .2 : 0]}><RB at={[0, 0, 0]} size={[.075, h, .17]} r={.008} color={c} /><RB at={[0, h * .18, .088]} size={[.045, h * .3, .004]} color="#FFF8E4" line={.002} /></group>;})}
  </group>;
}
export function Poster({at, id, title, sub, color = '#FFD740', ink = INK, w = .5, h = .66}: {at: V; id: string; title: string; sub?: string; color?: string; ink?: string; w?: number; h?: number}) {
  return <group position={at}>
    <RB at={[0, 0, -.012]} size={[w + .05, h + .05, .02]} color="#2A2420" />
    <Art at={[0, 0, .004]} w={w} h={h} id={'poster' + id} px={384} draw={(x, W, H) => {x.fillStyle = color; x.fillRect(0, 0, W, H); words(x, title, W / 2, H * .38, H * .2, ink, W * .88); if (sub) words(x, sub, W / 2, H * .68, H * .09, ink, W * .86);}} />
  </group>;
}
export function Plant({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Cy at={[0, .13, 0]} r={.11} top={.15} h={.26} color="#C9663A" />
    <Cy at={[0, .27, 0]} r={.165} h={.04} color="#C9663A" />
    {Array.from({length: 11}, (_, i) => {const a = i * 2.4, lean = .35 + (i % 3) * .28;
      return <group key={i} position={[0, .28, 0]} rotation={[Math.cos(a) * lean, 0, Math.sin(a) * lean]}><Orb at={[0, .2 + (i % 4) * .04, 0]} r={.1} scale={[.55, 1.9, .16]} color={i % 2 ? '#3E9A48' : '#52B455'} line={.004} /></group>;})}
  </group>;
}
/** A window with a frame, bars of light behind it, and a sill. */
export function Window({at, w = .8, h = 1, sky = '#9AD4F6', blinds = false}: {at: V; w?: number; h?: number; sky?: string; blinds?: boolean}) {
  return <group position={at}>
    <mesh position={[0, 0, .005]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={sky} toneMapped={false} /></mesh>
    {[-w / 2, w / 2].map(x => <RB key={x} at={[x, 0, .03]} size={[.07, h + .07, .07]} color="#F2EEE2" />)}
    {[-h / 2, h / 2].map(y => <RB key={y} at={[0, y, .03]} size={[w + .07, .07, .07]} color="#F2EEE2" />)}
    <RB at={[0, 0, .025]} size={[.03, h, .03]} color="#F2EEE2" />
    {blinds ? Array.from({length: 7}, (_, i) => <RB key={i} at={[0, h * (.42 - i * .14), .06]} size={[w, .055, .02]} turn={[.35, 0, 0]} color="#2A3048" />) : <RB at={[0, 0, .025]} size={[w, .03, .03]} color="#F2EEE2" />}
    <RB at={[0, -h / 2 - .07, .09]} size={[w + .2, .05, .18]} color="#F2EEE2" />
  </group>;
}
export function CeilingLamp({at, color = '#FFE6A8', drop = .8, metal = '#C9A040'}: {at: V; color?: string; drop?: number; metal?: string}) {
  return <group position={at}>
    <Cy at={[0, drop / 2 + .08, 0]} r={.012} h={drop} color="#15181E" line={0} />
    <Cy at={[0, 0, 0]} r={.25} top={.07} h={.18} color={metal} metal={.7} rough={.3} />
    <mesh position={[0, -.1, 0]} scale={[1, .5, 1]}><sphereGeometry args={[.09, 20, 14]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    <Glow at={[0, -.12, .05]} size={.8} color={color} strength={.55} />
    <pointLight position={[0, -.2, .25]} color={color} intensity={3} distance={3.5} />
  </group>;
}
export function DeskLamp({at, color = '#2E8A6A'}: {at: V; color?: string}) {
  return <group position={at}>
    <Cy at={[0, .02, 0]} r={.11} top={.09} h={.04} color="#D9A93C" metal={.8} rough={.3} />
    <Cy at={[0, .2, 0]} r={.014} h={.34} color="#D9A93C" metal={.8} rough={.3} />
    <Cy at={[.06, .38, 0]} r={.13} top={.07} h={.12} turn={[0, 0, .35]} color={color} rough={.3} />
    <Glow at={[.08, .3, .05]} size={.55} color="#FFE0A0" strength={.7} />
    <pointLight position={[.1, .28, .15]} color="#FFD890" intensity={1.4} distance={1.8} />
  </group>;
}
export function Can({at, color = '#2AC0E0'}: {at: V; color?: string}) {
  return <group position={at}><Cy at={[0, .065, 0]} r={.038} h={.13} color={color} metal={.6} rough={.3} line={.004} /><Cy at={[0, .134, 0]} r={.032} h={.008} color="#D8DCE4" metal={.9} rough={.2} line={0} /></group>;
}
export function PizzaBox({at}: {at: V}) {
  return <group position={at} rotation={[0, .3, 0]}>
    <RB at={[0, .025, 0]} size={[.36, .05, .36]} color="#C9A070" />
    <Art at={[0, .052, 0]} w={.3} h={.3} turn={[-Math.PI / 2, 0, 0]} id="pizzalid" px={192} draw={(x, w) => {x.fillStyle = '#C9A070'; x.fillRect(0, 0, w, w); words(x, 'PIZZA', w / 2, w / 2, w * .24, '#A8281C', w * .9);}} />
  </group>;
}
/** A stack of loose paper. */
export function Papers({at, n = 8}: {at: V; n?: number}) {
  return <group position={at}>{Array.from({length: n}, (_, i) => <RB key={i} at={[Math.sin(i * 7) * .015, .006 + i * .011, Math.cos(i * 5) * .012]} size={[.22, .009, .29]} r={.001} turn={[0, Math.sin(i * 3) * .14, 0]} color="#F8F6EE" line={.002} />)}</group>;
}
export function Phone({at, t = 0}: {at: V; t?: number}) {
  return <group position={at}>
    <RB at={[0, .04, 0]} size={[.28, .08, .2]} r={.025} color="#B8281C" rough={.3} />
    <RB at={[0, .13 + Math.abs(Math.sin(t * 30)) * .004, -.01]} size={[.3, .055, .075]} r={.025} color="#B8281C" rough={.3} />
    {Array.from({length: 9}, (_, i) => <Orb key={i} at={[-.045 + (i % 3) * .045, .085, .035 + Math.floor(i / 3) * .03]} r={.012} color="#F4F0E4" line={.002} />)}
  </group>;
}
export function Donut({at}: {at: V}) {
  return <group position={at}>
    <Cy at={[0, .006, 0]} r={.13} h={.012} color="#F4F4F0" />
    <Ring at={[0, .045, 0]} r={.06} thick={.032} turn={[Math.PI / 2, 0, 0]} color="#D89A54" />
    <Ring at={[0, .064, 0]} r={.06} thick={.024} turn={[Math.PI / 2, 0, 0]} color="#F27AA8" rough={.3} />
  </group>;
}
/** A big red rubber stamp mark. */
export const Stamp = ({at, text, s, turn = -.2}: {at: V; text: string; s: number; turn?: number}) =>
  <Art at={at} w={s} h={s * .4} turn={[0, 0, turn]} id={'stamp' + text} px={512} lit alpha draw={(x, w, h) => {x.strokeStyle = '#E01C10'; x.lineWidth = h * .09; x.fillStyle = '#FFF2EE'; x.fillRect(8, 8, w - 16, h - 16); x.strokeRect(10, 10, w - 20, h - 20); words(x, text, w / 2, h / 2, h * .56, '#E01C10', w * .86);}} />;
export {Card};
