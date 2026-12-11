// Aling Nena for the turon video: older, with black-and-white hair and a yellow flowered blouse.
// Her arms are drawn on top of the picture so they can reach over the table and really hold things.
import React from 'react';
import {NoaPanel} from '../v58-phase7/stick/StickScene';
import {noaSvg, NOA_DESIGN, PEOPLE} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import type {Limb, P2, V} from './arm.ts';

const INK = '#1C1818', SKIN = '#BA7A4E', BLOUSE = '#F2C94C', SIZE = PEOPLE.nena.size;

const flower = (x: number, y: number, r: number, c: string) =>
  [0, 1, 2, 3, 4].map(k => `<circle cx="${x + Math.cos(k * 1.257) * r}" cy="${y + Math.sin(k * 1.257) * r}" r="${r * .8}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="#FFF3B0"/>`;
const BLOOMS = [[170, 272, '#E2536B'], [232, 262, '#4C84C4'], [156, 322, '#4C84C4'], [244, 318, '#E2536B'], [200, 252, '#7BA65A']] as const;
/** Salt-and-pepper hair: many thin white and grey strands through the dark curls. */
const GREY = ['M114 92 Q128 74 148 72', 'M92 152 Q96 132 114 124', 'M94 188 Q104 172 122 170', 'M152 56 Q170 42 192 46', 'M214 46 Q232 40 250 52', 'M268 68 Q288 78 294 98', 'M290 144 Q304 156 306 176', 'M284 208 Q296 214 298 224', 'M150 84 Q180 70 212 72', 'M104 208 Q108 222 120 228']
  .map(d => [[0, 0, '#E4E1DB', 3.5], [3, 9, '#B5B0A9', 3], [-4, 17, '#D5D1CA', 2.5]].map(([dx, dy, c, w]) =>
    `<path d="${d}" transform="translate(${dx},${dy}) " fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('')).join('');
const AGE = '<path d="M150 178 Q144 188 150 197 M250 178 Q256 188 250 197 M178 106 Q200 101 222 106" fill="none" stroke="#7A4526" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>';

/** Her drawing with the grey hair, the flowers on her blouse and the lines of age. */
export function nenaSvg(pose: ReturnType<typeof poseFor>) {
  const grow = PEOPLE.nena.head, head = `translate(200,215) scale(${grow}) translate(-200,-215)`;
  return noaSvg({design: NOA_DESIGN, who: 'nena', shirt: BLOUSE, view: 'front', face: 'happy', pose})
    .replaceAll('#2B1A12', '#4B4644')
    .replace(/<\/svg>$/, `<g transform="translate(${pose.xf.dx},${pose.xf.dy})">${BLOOMS.map(([x, y, c]) => flower(x, y, 8, c)).join('')}<g transform="${head}">${GREY}${AGE}</g></g></svg>`);
}

export function Nena({at, t}: {at: V; t: number}) {
  const pose = poseFor('idle', 'front', 1, t);
  const tucked = {root: {x: 200, y: 300}, ctrl: {x: 200, y: 300}, joint: {x: 200, y: 300}, end: {x: 200, y: 300}};   // hidden behind her body
  const svg = nenaSvg({...pose, arms: {L: tucked, R: tucked}, handFront: {L: false, R: false}});
  return <group position={at} scale={SIZE}><NoaPanel svg={svg} /></group>;
}

/** A cartoon hand: wrist at 0,0, fingers pointing down the +y axis. `flip` puts the thumb on the other side. */
function Hand({flip}: {flip: 1 | -1}) {
  const parts = (stroke: boolean) => {
    const o = stroke ? {stroke: INK, strokeWidth: 9, fill: INK} : {fill: SKIN};
    return <>
      <ellipse cx={0} cy={15} rx={18} ry={19} {...o} />
      {[-12.5, -4, 4.5, 13].map((x, i) => <rect key={x} x={x - 4.3} y={18} width={8.6} height={[22, 27, 26, 19][flip > 0 ? i : 3 - i]} rx={4.3} {...o} />)}
      <rect x={-4.6} y={0} width={9.2} height={24} rx={4.6} transform={`translate(${flip * 15},7) rotate(${-flip * 38})`} {...o} />
    </>;
  };
  return <g>{parts(true)}{parts(false)}
    {[-8.3, .2, 8.7].map(x => <path key={x} d={`M${x} 28 V37`} stroke="#8A5230" strokeWidth={2.2} strokeLinecap="round" />)}
    <ellipse cx={-5} cy={8} rx={6} ry={7} fill="#D39A6C" opacity={.7} />
  </g>;
}

/** A limb piece that is thicker at one end: a circle at each end joined by straight sides. */
function taper(a: P2, b: P2, ra: number, rb: number) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
  return `M${a[0] + nx * ra} ${a[1] + ny * ra} L${b[0] + nx * rb} ${b[1] + ny * rb} A${rb} ${rb} 0 0 0 ${b[0] - nx * rb} ${b[1] - ny * rb} L${a[0] - nx * ra} ${a[1] - ny * ra} A${ra} ${ra} 0 0 0 ${a[0] + nx * ra} ${a[1] + ny * ra} Z`;
}

/** One arm: upper arm from the shoulder to the elbow, forearm getting thinner to the wrist, short sleeve on top. */
export function Arm({shoulder, elbow, wrist, flip, point, tongs}: Limb) {
  const along = (k: number): P2 => [shoulder[0] + (elbow[0] - shoulder[0]) * k, shoulder[1] + (elbow[1] - shoulder[1]) * k];
  const skin = [taper(shoulder, elbow, 17, 14), taper(elbow, wrist, 14, 9)];
  const sleeve = taper(shoulder, along(.58), 23, 19), angle = Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]) * 180 / Math.PI;
  const mid = along(.3);
  const blade = (k: number) => `M${wrist[0]} ${wrist[1] + 16} Q${(wrist[0] + tongs![0]) / 2 + k * 1.6} ${(wrist[1] + tongs![1]) / 2 + 10} ${tongs![0] + k * .4} ${tongs![1]}`;
  const line = (d: string, w: number, c: string) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />;
  return <g>
    {skin.map(d => <path key={d} d={d} fill={INK} stroke={INK} strokeWidth={10} strokeLinejoin="round" />)}
    {skin.map(d => <path key={d} d={d} fill={SKIN} />)}
    {/* the crease on the inside of the elbow */}
    <circle cx={elbow[0]} cy={elbow[1]} r={4} fill="#8A5230" opacity={.35} />
    <path d={sleeve} fill={BLOUSE} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <g transform={`translate(${along(.58)}) rotate(${angle})`}><path d="M-4 -17 Q2 0 -4 17" fill="none" stroke="#C99A1E" strokeWidth={4} strokeLinecap="round" /></g>
    <g transform={`translate(${mid})`}>{[0, 1, 2, 3, 4].map(k => <circle key={k} cx={Math.cos(k * 1.257) * 6.5} cy={Math.sin(k * 1.257) * 6.5} r={5} fill="#E2536B" />)}<circle r={3.8} fill="#FFF3B0" /></g>
    {tongs && [-8, 8].map(k => <React.Fragment key={k}>{line(blade(k), 12, INK)}{line(blade(k), 6, '#D5DBE0')}</React.Fragment>)}
    <g transform={`translate(${wrist}) rotate(${point})`}><Hand flip={flip} /></g>
  </g>;
}
