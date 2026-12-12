// The road kit: ground, crossing, roundabout, traffic light, posted signs and cars with a driver you can see.
import React from 'react';
import {Glow} from '../cards.tsx';
import {RB, Cy, Orb, Ring, Art, words, paint} from './base.tsx';
import type {V, Draw} from './base.tsx';
import {StopSign} from './city.tsx';
import {dice} from '../../lib/noise.ts';
export {RoadCar} from './cars.tsx';
import type {Lamp} from '../../lib/traffic.ts';

const ASPHALT = '#5B5A66', PAINT = '#F6F2E4', KERB = '#D9D2C2';
/** How wide each road is. */
export const WIDE = 3.2;
/** Speckles, patches and cracks on the road; square slabs on the pavement. */
const grit = () => paint('grit', 512, 512, (x, w, h) => {
  const r = dice(12);
  x.fillStyle = '#E4E4E4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {const v = 195 + Math.floor(r() * 60); x.fillStyle = `rgba(${v},${v},${v},.35)`; x.fillRect(r() * w, r() * h, 40 + r() * 120, 30 + r() * 90);}
  for (let i = 0; i < 5200; i++) {const v = r() < .5 ? 150 : 255; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(r() * w, r() * h, 2, 2);}
  x.strokeStyle = 'rgba(60,55,65,.45)'; x.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {let px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) {px += (r() - .5) * 46; py += (r() - .3) * 30; x.lineTo(px, py);} x.stroke();}
});
const slabs = () => paint('slabs', 512, 512, (x, w, h) => {
  const r = dice(19);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {const v = 222 + Math.floor(r() * 33); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 64, j * 64, 64, 64);}
  x.strokeStyle = 'rgba(90,75,70,.4)'; x.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke();}
  for (let i = 0; i < 2400; i++) {x.fillStyle = 'rgba(120,100,90,.18)'; x.fillRect(r() * w, r() * h, 2, 2);}
}, [9, 9]);
const Flat = ({at, size, color, map = null, rough = .95}: {at: V; size: [number, number]; color: string; map?: ReturnType<typeof grit> | null; rough?: number}) =>
  <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={size} /><meshStandardMaterial color={color} map={map} roughness={rough} metalness={rough < .5 ? .5 : 0} /></mesh>;

/** Two roads crossing at the middle, with pavements, kerbs, dashed lines and crossings. `round` puts a roundabout there. */
export function Roads({round = false, ground = '#BFA88C', wet = false}: {round?: boolean; ground?: string; wet?: boolean}) {
  const shine = wet ? .22 : .95;
  const half = WIDE / 2, edge = round ? 3 : half;
  const arms = [0, 1, 2, 3].map(i => i * Math.PI / 2);
  return <group>
    <Flat at={[0, 0, 0]} size={[90, 90]} color={ground} map={slabs()} />
    {Array.from({length: 17}, (_, i) => <group key={'a' + i}>
      <Flat at={[(i - 8) * WIDE, .004, 0]} size={[WIDE, WIDE]} color={ASPHALT} map={grit()} rough={shine} />
      {i !== 8 && <Flat at={[0, .006, (i - 8) * WIDE]} size={[WIDE, WIDE]} color={ASPHALT} map={grit()} rough={shine} />}
    </group>)}
    {arms.map(a => <group key={a} rotation={[0, a, 0]}>
      {[-1, 1].map(s => <RB key={s} at={[edge + 9, .05, s * (half + .08)]} size={[18, .09, .16]} color={KERB} line={.004} />)}
      {[-.07, .07].map(z => <Flat key={z} at={[edge + 9.6, .009, z]} size={[17, .06]} color="#F2C22E" />)}
      {Array.from({length: 4}, (_, i) => <Cy key={'m' + i} at={[edge + 2 + i * 3.7, .012, (i % 2 ? .8 : -.7)]} r={.24} h={.008} color="#3E3D48" metal={.6} rough={.4} line={0} />)}
      {Array.from({length: 6}, (_, i) => <Flat key={'z' + i} at={[edge + .65, .01, -half + .3 + i * .52]} size={[.85, .28]} color={PAINT} />)}
    </group>)}
    {round && <group>
      <mesh position={[0, .008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[3, 64]} /><meshStandardMaterial color={ASPHALT} map={grit()} roughness={shine} metalness={wet ? .5 : 0} /></mesh>
      <Ring at={[0, .05, 0]} r={3.02} thick={.04} turn={[Math.PI / 2, 0, 0]} color={KERB} />
      <Cy at={[0, .1, 0]} r={1.15} h={.2} sides={48} color={KERB} />
      <Cy at={[0, .22, 0]} r={1} h={.1} sides={48} color="#5FA84E" />
      {Array.from({length: 14}, (_, i) => <Orb key={i} at={[Math.cos(i * .45) * .75, .32, Math.sin(i * .45) * .75]} r={.11} color={['#E85A6A', '#F7C640', '#FFFFFF'][i % 3]} line={.004} />)}
    </group>}
  </group>;
}
const COLOURS: [Lamp, string][] = [['red', '#FF3B2E'], ['yellow', '#FFC21E'], ['green', '#2FE06A']];
/** A traffic light on its pole, about 3.2 tall. */
export function TrafficLight({at, lamp, turn = 0}: {at: V; lamp: Lamp; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <Cy at={[0, 1.15, 0]} r={.07} h={2.3} color="#3A4250" metal={.6} rough={.4} />
    <RB at={[0, 2.72, 0]} size={[.44, 1.1, .3]} r={.08} color="#222833" />
    {COLOURS.map(([name, c], i) => {const on = lamp === name, y = 3.05 - i * .33;
      return <group key={name} position={[0, y, .16]}>
        <mesh><sphereGeometry args={[.125, 24, 16]} /><meshBasicMaterial color={on ? c : '#3B3F49'} toneMapped={false} /></mesh>
        {on && <Glow at={[0, 0, .16]} size={1.1} color={c} strength={.85} />}
      </group>;})}
  </group>;
}
const signFace = (text: string, fill: string, ink: string): Draw => (x, w, h) => {
  x.fillStyle = fill; x.fillRect(0, 0, w, h); x.strokeStyle = ink; x.lineWidth = 14; x.strokeRect(14, 14, w - 28, h - 28);
  words(x, text, w / 2, h / 2, h * .36, ink, w * .84);
};
/** A sign on a post. 'STOP' gets the eight-sided plate. */
export function Sign({at, text, fill = '#F7D23C', ink = '#231A10', s = 1, turn = 0, lean = 0}: {at: V; text: string; fill?: string; ink?: string; s?: number; turn?: number; lean?: number}) {
  return <group position={at} rotation={[0, turn, lean]} scale={s}>
    <Cy at={[0, .85, -.06]} r={.045} h={1.7} color="#B8C0CC" metal={.8} rough={.3} />
    {text === 'STOP' ? <StopSign at={[0, 1.95, 0]} r={.46} word="STOP" />
      : <><RB at={[0, 1.95, 0]} size={[.95, .6, .06]} color={fill} /><Art at={[0, 1.95, .034]} w={.9} h={.55} id={'sign' + text + fill} draw={signFace(text, fill, ink)} /></>}
  </group>;
}
