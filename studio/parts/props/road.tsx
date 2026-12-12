// The road kit: ground, crossing, roundabout, traffic light, posted signs and cars with a driver you can see.
import React from 'react';
import {Card, Glow} from '../cards.tsx';
import {RB, Cy, Orb, Ring, Art, words} from './base.tsx';
import type {V, Draw} from './base.tsx';
import {StopSign} from './city.tsx';
import {toonSvg} from '../../lib/toon.ts';
import type {ToonProps} from '../../lib/toon.ts';
import type {Lamp} from '../../lib/traffic.ts';

const ASPHALT = '#565A68', PAINT = '#F6F2E4', KERB = '#D9D2C2';
/** How wide each road is. */
export const WIDE = 3.2;
const Flat = ({at, size, color}: {at: V; size: [number, number]; color: string}) =>
  <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={size} /><meshStandardMaterial color={color} roughness={.95} /></mesh>;

/** Two roads crossing at the middle, with pavements, kerbs, dashed lines and crossings. `round` puts a roundabout there. */
export function Roads({round = false, ground = '#CDBB98'}: {round?: boolean; ground?: string}) {
  const half = WIDE / 2, edge = round ? 3 : half;
  const arms = [0, 1, 2, 3].map(i => i * Math.PI / 2);
  return <group>
    <Flat at={[0, 0, 0]} size={[90, 90]} color={ground} />
    <Flat at={[0, .004, 0]} size={[60, WIDE]} color={ASPHALT} />
    <Flat at={[0, .006, 0]} size={[WIDE, 60]} color={ASPHALT} />
    {arms.map(a => <group key={a} rotation={[0, a, 0]}>
      {[-1, 1].map(s => <RB key={s} at={[edge + 9, .05, s * (half + .08)]} size={[18, .09, .16]} color={KERB} line={.004} />)}
      {Array.from({length: 12}, (_, i) => <Flat key={i} at={[edge + 1.6 + i * 1.1, .009, 0]} size={[.55, .08]} color="#F4CF4E" />)}
      {Array.from({length: 6}, (_, i) => <Flat key={'z' + i} at={[edge + .65, .01, -half + .3 + i * .52]} size={[.85, .28]} color={PAINT} />)}
    </group>)}
    {round && <group>
      <mesh position={[0, .008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[3, 64]} /><meshStandardMaterial color={ASPHALT} roughness={.95} /></mesh>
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
const Wheel = ({at, roll}: {at: V; roll: number}) => <group position={at} rotation={[0, 0, -roll]}>
  <Cy at={[0, 0, 0]} r={.3} h={.2} turn={[Math.PI / 2, 0, 0]} color="#17181E" />
  <Cy at={[0, 0, .11]} r={.15} h={.02} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.9} rough={.25} line={0} />
  <RB at={[0, 0, .125]} size={[.26, .045, .01]} color="#8A929E" line={0} />
</group>;
/** An open-windowed car about 2.7 long, facing +x, then turned by `heading`. The driver always faces the camera side.
 *  `gone` is how far it has driven, so the wheels turn with it. */
export function RoadCar({at, color = '#C8362E', heading = 0, gone = 0, driver, brake = false}: {at: V; color?: string; heading?: number; gone?: number; driver?: ToonProps; brake?: boolean}) {
  const roll = gone / .3, paintwork = {color, rough: .28, metal: .15};
  return <group position={at} rotation={[0, heading, 0]}>
    <RB at={[0, .58, 0]} size={[2.7, .55, 1.3]} r={.2} {...paintwork} />
    <RB at={[-.2, 1.74, 0]} size={[1.5, .12, 1.2]} r={.06} {...paintwork} />
    {[-.6, .6].map(z => <group key={z}>
      <RB at={[-.9, 1.27, z]} size={[.12, .9, .07]} {...paintwork} />
      <RB at={[.55, 1.27, z]} size={[.08, .98, .07]} turn={[0, 0, .42]} {...paintwork} />
    </group>)}
    <group position={[-.2, 0, 0]}>{driver && <group position={[0, .82, 0]} rotation={[0, -heading, 0]}><Card svg={toonSvg(driver)} at={[0, 0, 0]} s={1.7} /></group>}</group>
    {[-.85, .85].map(x => [-.62, .62].map(z => <Wheel key={x + ',' + z} at={[x, .3, z]} roll={roll} />))}
    {[-.45, .45].map(z => <group key={z}>
      <Orb at={[1.33, .62, z]} r={.09} color="#FFF4C0" glow="#B09030" line={.004} />
      <mesh position={[-1.36, .66, z]}><boxGeometry args={[.04, .14, .24]} /><meshBasicMaterial color={brake ? '#FF2A1A' : '#8A2018'} toneMapped={false} /></mesh>
      {brake && <Glow at={[-1.45, .66, z]} size={.7} color="#FF3A20" strength={.8} />}
    </group>)}
  </group>;
}
