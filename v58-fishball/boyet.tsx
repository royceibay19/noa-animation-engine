// Boyet, Aling Nena's son: a young fish ball vendor with a red bandana tied around his forehead.
import React from 'react';
import {NoaPanel} from '../v58-phase7/stick/StickScene';
import {noaSvg, NOA_DESIGN, PEOPLE} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import type {Limb, P2, V} from '../v58-turon/arm.ts';
import {HIM, SIZE} from './arms.ts';

const INK = '#1C1818', SKIN = '#BA7A4E', SHIRT = '#2E9E8F', RED = '#D7261E';

const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff"/>`;
/** The bandana: a band across the forehead, a knot at one side and two loose tails. */
const BANDANA = `<path d="M298 100 Q338 104 348 142 Q326 134 316 142 Q310 120 294 114 Z" fill="${RED}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
  + `<path d="M298 96 Q342 82 356 106 Q334 108 328 120 Q316 104 298 108 Z" fill="#B81D17" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
  + `<path d="M101 98 Q200 62 299 98 L300 120 Q200 90 100 120 Z" fill="${RED}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`
  + `<ellipse cx="299" cy="106" rx="12" ry="15" fill="${RED}" stroke="${INK}" stroke-width="6"/>`
  + [dot(132, 101), dot(165, 91), dot(200, 87), dot(235, 91), dot(268, 101)].join('')
  + `<path d="M118 102 Q200 74 282 102" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/>`;

export function boyetSvg(pose: ReturnType<typeof poseFor>, face: 'happy' | 'shocked' | 'neutral' = 'happy', mouthOpen = 0) {
  const grow = PEOPLE.jun.head, head = `translate(200,215) scale(${grow}) translate(-200,-215)`;
  return noaSvg({design: NOA_DESIGN, who: 'jun', shirt: SHIRT, view: 'front', face, pose, mouthOpen})
    .replace(/<\/svg>$/, `<g transform="translate(${pose.xf.dx},${pose.xf.dy})"><g transform="rotate(${pose.headTilt ?? 0},200,215)"><g transform="${head}">${BANDANA}</g></g></g></svg>`);
}

/** Boyet standing behind the cart; his arms are drawn separately so they can reach over it. */
export function Boyet({t}: {t: number}) {
  const pose = poseFor('idle', 'front', 1, t);
  const tucked = {root: {x: 200, y: 300}, ctrl: {x: 200, y: 300}, joint: {x: 200, y: 300}, end: {x: 200, y: 300}};
  return <group position={HIM as V} scale={SIZE}><NoaPanel svg={boyetSvg({...pose, arms: {L: tucked, R: tucked}, handFront: {L: false, R: false}})} /></group>;
}

function Hand({flip}: {flip: 1 | -1}) {
  const parts = (stroke: boolean) => {
    const o = stroke ? {stroke: INK, strokeWidth: 9, fill: INK} : {fill: SKIN};
    return <>
      <ellipse cx={0} cy={15} rx={18} ry={19} {...o} />
      {[-12.5, -4, 4.5, 13].map((x, i) => <rect key={x} x={x - 4.3} y={18} width={8.6} height={[20, 24, 23, 18][flip > 0 ? i : 3 - i]} rx={4.3} {...o} />)}
      <rect x={-4.6} y={0} width={9.2} height={24} rx={4.6} transform={`translate(${flip * 15},7) rotate(${-flip * 38})`} {...o} />
    </>;
  };
  return <g>{parts(true)}{parts(false)}<ellipse cx={-5} cy={8} rx={6} ry={7} fill="#D39A6C" opacity={.7} /></g>;
}
function taper(a: P2, b: P2, ra: number, rb: number) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
  return `M${a[0] + nx * ra} ${a[1] + ny * ra} L${b[0] + nx * rb} ${b[1] + ny * rb} A${rb} ${rb} 0 0 0 ${b[0] - nx * rb} ${b[1] - ny * rb} L${a[0] - nx * ra} ${a[1] - ny * ra} A${ra} ${ra} 0 0 0 ${a[0] + nx * ra} ${a[1] + ny * ra} Z`;
}

/** A stick of three fish balls, drawn like the user's picture. The stick starts at 0,0 and goes up the -y axis. */
export function Stick() {
  return <g>
    <path d="M0 34 L0 -120" stroke={INK} strokeWidth={10} strokeLinecap="round" />
    <path d="M0 34 L0 -120" stroke="#E9C98A" strokeWidth={5} strokeLinecap="round" />
    {[-48, -83, -118].map((y, i) => <g key={y} transform={`translate(0,${y}) rotate(${i * 70})`}>
      <circle r={20} fill={['#CFA23A', '#D6AB40', '#C4942F'][i]} stroke="#7A5410" strokeWidth={3} />
      {[[-8, -7, 8, '#E8C862'], [7, 4, 7, '#A87C22'], [-4, 9, 6, '#DDBA4E'], [9, -9, 5, '#EBD074'], [-12, 4, 4, '#B4862A']].map(([x, cy, r, c]) =>
        <ellipse key={`${x}`} cx={x as number} cy={cy as number} rx={r as number} ry={(r as number) * .75} fill={c as string} opacity={.9} />)}
    </g>)}
  </g>;
}
/** The wire strainer he stirs the pan with. */
function Strainer() {
  return <g>
    <path d="M0 16 L-2 52" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M0 16 L-2 52" stroke="#C7CDD3" strokeWidth={6} strokeLinecap="round" />
    <g transform="translate(-10,-30)"><ellipse cx={8} cy={100} rx={34} ry={20} fill="#9AA3AB" fillOpacity={.35} stroke={INK} strokeWidth={9} />
    <ellipse cx={8} cy={100} rx={34} ry={20} fill="none" stroke="#C7CDD3" strokeWidth={4} />
    <path d="M-20 92 L34 110 M-24 104 L22 118 M-6 84 L38 98 M-16 114 L-4 84 M6 118 L18 82 M26 114 L34 90" stroke="#E4E8EC" strokeWidth={2} /></g>
  </g>;
}

export function Arm({shoulder, elbow, wrist, flip, point, hold}: Limb & {hold: 'stick' | 'strainer'}) {
  const along = (k: number): P2 => [shoulder[0] + (elbow[0] - shoulder[0]) * k, shoulder[1] + (elbow[1] - shoulder[1]) * k];
  const skin = [taper(shoulder, elbow, 16, 13.5), taper(elbow, wrist, 13.5, 9)];
  const angle = Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]) * 180 / Math.PI;
  return <g>
    {skin.map(d => <path key={d} d={d} fill={INK} stroke={INK} strokeWidth={10} strokeLinejoin="round" />)}
    {skin.map(d => <path key={d} d={d} fill={SKIN} />)}
    <circle cx={elbow[0]} cy={elbow[1]} r={4} fill="#8A5230" opacity={.35} />
    <path d={taper(shoulder, along(.55), 22, 18)} fill={SHIRT} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <g transform={`translate(${along(.55)}) rotate(${angle})`}><path d="M-4 -16 Q2 0 -4 16" fill="none" stroke="#1F6E64" strokeWidth={4} strokeLinecap="round" /></g>
    {hold === 'strainer' && <g transform={`translate(${wrist}) rotate(-8)`}><Strainer /></g>}
    {hold === 'stick' && <g transform={`translate(${wrist[0] + 20},${wrist[1] - 6}) rotate(14)`}><Stick /></g>}
    <g transform={`translate(${wrist}) rotate(${point})`}><Hand flip={flip} /></g>
  </g>;
}
