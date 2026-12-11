// Aling Nena for the turon video: older, with black-and-white hair and a yellow flowered blouse.
// Her arms are drawn on top of the picture so they can reach over the table and really hold things.
import React from 'react';
import {PerspectiveCamera, Vector3} from 'three';
import {NoaPanel} from '../v58-phase7/stick/StickScene';
import {noaSvg, NOA_DESIGN, PEOPLE} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';

export type V = [number, number, number];
export type Cam = {pos: V; look: V};
const INK = '#1C1818', SKIN = '#BA7A4E', BLOUSE = '#F2C94C', SIZE = PEOPLE.nena.size;

const flower = (x: number, y: number, r: number, c: string) =>
  [0, 1, 2, 3, 4].map(k => `<circle cx="${x + Math.cos(k * 1.257) * r}" cy="${y + Math.sin(k * 1.257) * r}" r="${r * .8}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="#FFF3B0"/>`;
const BLOOMS = [[170, 272, '#E2536B'], [232, 262, '#4C84C4'], [156, 322, '#4C84C4'], [244, 318, '#E2536B'], [200, 252, '#7BA65A']] as const;
/** Salt-and-pepper hair: many thin white and grey strands through the dark curls. */
const GREY = ['M114 92 Q128 74 148 72', 'M92 152 Q96 132 114 124', 'M94 188 Q104 172 122 170', 'M152 56 Q170 42 192 46', 'M214 46 Q232 40 250 52', 'M268 68 Q288 78 294 98', 'M290 144 Q304 156 306 176', 'M284 208 Q296 214 298 224', 'M150 84 Q180 70 212 72', 'M104 208 Q108 222 120 228']
  .map(d => [[0, 0, '#E4E1DB', 3.5], [3, 9, '#B5B0A9', 3], [-4, 17, '#D5D1CA', 2.5]].map(([dx, dy, c, w]) =>
    `<path d="${d}" transform="translate(${dx},${dy}) " fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('')).join('');
const AGE = '<path d="M150 178 Q144 188 150 197 M250 178 Q256 188 250 197 M178 106 Q200 101 222 106" fill="none" stroke="#7A4526" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>';

/** Where a point of her drawing (400 x 600) sits in the 3D world. */
export const onNena = (at: V, x: number, y: number): V => [at[0] + (x / 400 - .5) * 1.6 * SIZE, at[1] + (1.05 + (.5 - y / 600) * 2.4) * SIZE, at[2]];

export function Nena({at, t}: {at: V; t: number}) {
  const pose = poseFor('idle', 'front', 1, t);
  const tucked = {root: {x: 200, y: 300}, ctrl: {x: 200, y: 300}, joint: {x: 200, y: 300}, end: {x: 200, y: 300}};   // hidden behind her body
  const grow = PEOPLE.nena.head, head = `translate(200,215) scale(${grow}) translate(-200,-215)`;
  const svg = noaSvg({design: NOA_DESIGN, who: 'nena', shirt: BLOUSE, view: 'front', face: 'happy', pose: {...pose, arms: {L: tucked, R: tucked}, handFront: {L: false, R: false}}})
    .replaceAll('#2B1A12', '#4B4644')
    .replace(/<\/svg>$/, `<g transform="translate(${pose.xf.dx},${pose.xf.dy})">${BLOOMS.map(([x, y, c]) => flower(x, y, 8, c)).join('')}<g transform="${head}">${GREY}${AGE}</g></g></svg>`);
  return <group position={at} scale={SIZE}><NoaPanel svg={svg} /></group>;
}

/** The screen position of a world point, for a 540 x 960 picture. */
export function onScreen(cam: Cam, p: V): [number, number] {
  const c = new PerspectiveCamera(38, 540 / 960, .1, 100);
  c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld();
  const v = new Vector3(...p).project(c);
  return [(v.x + 1) * 270, (1 - v.y) * 480];
}

/** A cartoon hand: wrist at 0,0, fingers pointing down the +y axis. `flip` puts the thumb on the other side. */
function Hand({flip}: {flip: 1 | -1}) {
  const parts = (stroke: boolean) => {
    const o = stroke ? {stroke: INK, strokeWidth: 9, fill: INK} : {fill: SKIN};
    return <>
      <ellipse cx={0} cy={18} rx={22} ry={24} {...o} />
      {[-15, -5, 5, 15].map((x, i) => <rect key={x} x={x - 5.2} y={22} width={10.4} height={[27, 33, 32, 24][flip > 0 ? i : 3 - i]} rx={5.2} {...o} />)}
      <rect x={-5.5} y={0} width={11} height={30} rx={5.5} transform={`translate(${flip * 19},8) rotate(${-flip * 38})`} {...o} />
    </>;
  };
  return <g>{parts(true)}{parts(false)}
    {[-10, 0, 10].map(x => <path key={x} d={`M${x} 34 V46`} stroke="#8A5230" strokeWidth={2.5} strokeLinecap="round" />)}
    <ellipse cx={-6} cy={10} rx={7} ry={9} fill="#D39A6C" opacity={.7} />
  </g>;
}

type P2 = [number, number];
/** One arm from her shoulder, through the elbow, to the wrist. `tongs` = she holds kitchen tongs in it. */
export function Arm({shoulder, elbow, wrist, flip, point, tongs}: {shoulder: P2; elbow: P2; wrist: P2; flip: 1 | -1; point: number; tongs?: P2}) {
  const sleeveEnd: P2 = [shoulder[0] + (elbow[0] - shoulder[0]) * .62, shoulder[1] + (elbow[1] - shoulder[1]) * .62];
  const bare = `M${sleeveEnd} L${elbow} L${wrist}`, sleeve = `M${shoulder} L${sleeveEnd}`;
  const line = (d: string, w: number, c: string) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
  const mid: P2 = [(shoulder[0] + sleeveEnd[0]) / 2, (shoulder[1] + sleeveEnd[1]) / 2];
  const blade = (k: number) => `M${wrist[0]} ${wrist[1] + 14} Q${(wrist[0] + tongs![0]) / 2 + k * 1.6} ${(wrist[1] + tongs![1]) / 2 + 12} ${tongs![0] + k * .5} ${tongs![1]}`;
  return <g>
    {line(bare, 37, INK)}{line(bare, 27, SKIN)}
    {line(sleeve, 50, INK)}{line(sleeve, 40, BLOUSE)}
    <g transform={`translate(${mid})`}>{[0, 1, 2, 3, 4].map(k => <circle key={k} cx={Math.cos(k * 1.257) * 8} cy={Math.sin(k * 1.257) * 8} r={6} fill="#E2536B" />)}<circle r={4.5} fill="#FFF3B0" /></g>
    {tongs && [-9, 9].map(k => <React.Fragment key={k}>{line(blade(k), 13, INK)}{line(blade(k), 7, '#D5DBE0')}</React.Fragment>)}
    <g transform={`translate(${wrist}) rotate(${point})`}><Hand flip={flip} /></g>
  </g>;
}
