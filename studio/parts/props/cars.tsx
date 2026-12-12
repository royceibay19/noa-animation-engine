// A glossy car with real glass and a driver at the wheel, and the same car seen from the driver's seat.
import React, {useMemo} from 'react';
import {Shape, ExtrudeGeometry} from 'three';
import {Card, Glow} from '../cards.tsx';
import {RB, Cy, Orb, Ring, Art, words, paint} from './base.tsx';
import type {V} from './base.tsx';
import {toonShapes} from '../../lib/toon.ts';
import type {ToonProps} from '../../lib/toon.ts';

/** Head, body and hands only: the legs are under the dashboard. */
const wheelInHands = `<path d="M118 318 Q200 262 282 318" fill="none" stroke="#1B1A20" stroke-width="17" stroke-linecap="round"/><path d="M118 318 Q200 262 282 318" fill="none" stroke="#4A4854" stroke-width="5" stroke-linecap="round"/>`;
const seated = (p: ToonProps) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600"><defs><clipPath id="up"><rect x="0" y="0" width="400" height="446"/></clipPath></defs><g clip-path="url(#up)">${toonShapes({arms: 'drive', ...p})}</g>${wheelInHands}</svg>`;
const extrude = (s: Shape, depth: number, bevel: number) => {const g = new ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20}); g.translate(0, 0, -depth / 2); return g;};
/** A soft dark patch, for the shade right under a car. */
const blob = () => paint('blob', 256, 128, (x, w, h) => {
  x.save(); x.translate(w / 2, h / 2); x.scale(w / 2, h / 2);
  const g = x.createRadialGradient(0, 0, .2, 0, 0, 1); g.addColorStop(0, 'rgba(10,6,16,.95)'); g.addColorStop(.7, 'rgba(10,6,16,.5)'); g.addColorStop(1, 'rgba(10,6,16,0)');
  x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
});
function shapes() {
  const body = new Shape();                         // side view of the lower body, with wheel arches
  body.moveTo(-1.45, .42); body.lineTo(-1.3, .34); body.absarc(-.9, .34, .4, Math.PI, 0, true); body.lineTo(.5, .34); body.absarc(.9, .34, .4, Math.PI, 0, true);
  body.lineTo(1.42, .4); body.quadraticCurveTo(1.52, .5, 1.48, .72); body.quadraticCurveTo(1.4, .86, .78, .97); body.lineTo(-1.18, 1.0); body.quadraticCurveTo(-1.46, .96, -1.48, .7); body.closePath();
  const glass = new Shape();
  glass.moveTo(-1.02, .98); glass.lineTo(.82, .96); glass.quadraticCurveTo(.56, 1.5, .28, 1.76); glass.lineTo(-.66, 1.78); glass.quadraticCurveTo(-.94, 1.5, -1.02, .98);
  const roof = new Shape();
  roof.moveTo(-.7, 1.74); roof.quadraticCurveTo(-.2, 1.9, .32, 1.72); roof.lineTo(.26, 1.79); roof.quadraticCurveTo(-.2, 1.96, -.66, 1.81); roof.closePath();
  return {body: extrude(body, 1.24, .09), glass: extrude(glass, 1.08, .06), roof: extrude(roof, 1.14, .07)};
}
export function Wheel({at, roll}: {at: V; roll: number}) {
  const side = at[2] > 0 ? 1 : -1;
  return <group position={at} rotation={[0, 0, -roll]}>
    <Cy at={[0, 0, 0]} r={.34} h={.24} turn={[Math.PI / 2, 0, 0]} color="#141519" rough={.85} />
    <Cy at={[0, 0, side * .125]} r={.22} h={.02} turn={[Math.PI / 2, 0, 0]} color="#B9C0CC" metal={.95} rough={.2} line={0} />
    {[0, 1, 2, 3, 4].map(i => <RB key={i} at={[0, 0, side * .14]} size={[.4, .045, .012]} turn={[0, 0, i * Math.PI / 5]} color="#EDF1F6" metal={.95} rough={.15} line={0} />)}
    <Cy at={[0, 0, side * .15]} r={.055} h={.03} turn={[Math.PI / 2, 0, 0]} color="#3A3F4A" metal={.8} line={0} />
  </group>;
}
/** A car about 3 long facing +x, then turned by `heading`. The driver always faces the camera side.
 *  `gone` is how far it has driven, so the wheels turn with it. */
export function RoadCar({at, color = '#C8262E', heading = 0, gone = 0, driver, brake = false, plate = 'NOA 123'}: {at: V; color?: string; heading?: number; gone?: number; driver?: ToonProps; brake?: boolean; plate?: string}) {
  const g = useMemo(shapes, []), roll = gone / .34;
  const paintwork = <meshStandardMaterial color={color} roughness={.14} metalness={.45} envMapIntensity={1.6} />;
  return <group position={at} rotation={[0, heading, 0]}>
    <mesh geometry={g.body} castShadow receiveShadow>{paintwork}</mesh>
    <mesh position={[0, .016, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.7, 2.1]} /><meshBasicMaterial map={blob()} transparent opacity={.75} depthWrite={false} /></mesh>
    <RB at={[0, .4, 0]} size={[2.5, .12, 1.45]} color="#1C1D24" line={0} />
    <RB at={[-.15, .99, 0]} size={[1.75, .03, 1.12]} color="#23242C" line={0} />
    <group position={[-.16, 0, 0]}>{driver && <group position={[0, 1.04, 0]} rotation={[0, -heading, 0]}><Card svg={seated(driver)} at={[0, 0, 0]} s={1.72} /></group>}</group>
    <mesh geometry={g.glass} renderOrder={3}><meshStandardMaterial color="#9CD0F4" roughness={.04} metalness={.6} transparent opacity={.17} depthWrite={false} envMapIntensity={2.4} /></mesh>
    <mesh geometry={g.roof} castShadow>{paintwork}</mesh>
    {[-.66, .66].map(z => <group key={z}>
      <RB at={[.56, 1.36, z]} size={[.08, .96, .06]} turn={[0, 0, .6]} color={color} rough={.15} metal={.45} />
      <RB at={[-.86, 1.38, z]} size={[.14, .84, .06]} turn={[0, 0, -.42]} color={color} rough={.15} metal={.45} />
      <RB at={[.66, 1.06, z * 1.14]} size={[.13, .12, .14]} r={.05} color={color} rough={.15} metal={.45} />
      <RB at={[-.1, .66, z * 1.075]} size={[1.0, .05, .02]} r={.01} color="#2A2C34" metal={.7} rough={.25} line={0} />
      <RB at={[-.34, .84, z * 1.08]} size={[.17, .035, .02]} color="#D8DCE4" metal={.9} rough={.2} line={0} />
      <RB at={[-.06, .7, z * 1.075]} size={[.012, .5, .012]} color="#00000088" line={0} />
    </group>)}
    {[-.9, .9].map(x => [-.64, .64].map(z => <Wheel key={x + ',' + z} at={[x, .34, z]} roll={roll} />))}
    <RB at={[1.5, .5, 0]} size={[.14, .18, 1.3]} r={.06} color="#2A2C34" />
    <RB at={[-1.5, .52, 0]} size={[.14, .2, 1.3]} r={.06} color="#2A2C34" />
    <RB at={[1.54, .68, 0]} size={[.03, .14, .52]} color="#17181E" line={0} />
    <Art at={[1.578, .5, 0]} turn={[0, Math.PI / 2, 0]} w={.34} h={.12} id={'plate' + plate} px={256} draw={(x, w, h) => {x.fillStyle = '#F4F4EC'; x.fillRect(0, 0, w, h); words(x, plate, w / 2, h / 2, h * .66, '#20242E', w * .9);}} />
    {[-.44, .44].map(z => <group key={z}>
      <RB at={[1.5, .73, z]} size={[.05, .13, .26]} r={.02} color="#FFF6CC" glow="#C8A840" />
      <Glow at={[1.6, .73, z]} size={.55} color="#FFE9A0" strength={.4} />
      <mesh position={[-1.51, .76, z]}><boxGeometry args={[.04, .13, .28]} /><meshBasicMaterial color={brake ? '#FF2A1A' : '#9A2018'} toneMapped={false} /></mesh>
      {brake && <Glow at={[-1.6, .76, z]} size={.9} color="#FF3A20" strength={.9} />}
    </group>)}
  </group>;
}
/** The inside of a car, seen by the driver, who looks towards -z. `at` is on the floor below the dashboard; the eye is about (0, 1.53, .76) from it. */
export function Cockpit({at, t, color = '#C8262E'}: {at: V; t: number; color?: string}) {
  const skin = '#FFF2E4', shake = Math.sin(t * 21) * .002;
  return <group position={at}><group position={[0, shake, 0]}>
    <RB at={[0, .93, -.3]} size={[1.5, .3, .46]} r={.11} color="#24242E" rough={.55} />
    <RB at={[0, 1.085, -.36]} size={[1.46, .05, .36]} r={.02} color="#383846" />
    <RB at={[0, .99, -.062]} size={[1.4, .012, .012]} color={color} line={0} />
    <Art at={[0, 1.035, -.055]} w={.34} h={.11} id="gauges" px={512} lit draw={(x, w, h) => {
      x.fillStyle = '#0E1220'; x.fillRect(0, 0, w, h);
      for (const [cx, v] of [[.2, '40'], [.8, '2']] as const) {x.strokeStyle = '#4ADCE8'; x.lineWidth = 9; x.beginPath(); x.arc(w * cx, h * .62, h * .46, Math.PI * .85, Math.PI * 2.15); x.stroke(); words(x, v, w * cx, h * .6, h * .34, '#E8F8FF');}
      words(x, '5:47', w / 2, h * .4, h * .3, '#FFD890');
    }} />
    <group position={[0, .93, .06]} rotation={[-.38, 0, Math.sin(t * 1.7) * .03]}>
      <Ring at={[0, 0, 0]} r={.235} thick={.031} color="#17171D" />
      {[0, Math.PI, -Math.PI / 2].map(a => <RB key={a} at={[Math.cos(a) * .11, Math.sin(a) * .11, -.012]} size={[.21, .045, .025]} turn={[0, 0, a]} color="#2E2E38" line={.004} />)}
      <Cy at={[0, 0, 0]} r={.065} h={.04} turn={[Math.PI / 2, 0, 0]} color="#3A3A46" metal={.4} />
      <Cy at={[0, 0, .024]} r={.026} h={.012} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.95} rough={.2} line={0} />
      {[-1, 1].map(s => <group key={s} position={[s * .2, .12, .02]}>
        <Cy at={[s * .05, -.19, .07]} r={.02} h={.36} turn={[.35, 0, s * .28]} color="#4A2A1C" />
        <Orb at={[0, 0, 0]} r={.052} color={skin} />
        <Orb at={[-s * .035, .028, .012]} r={.022} color={skin} line={.004} />
      </group>)}
    </group>
    {[-.56, .56].map(x => <RB key={x} at={[x, 1.6, -.3]} size={[.09, 1.15, .1]} turn={[.28, 0, x > 0 ? .1 : -.1]} color="#1D1C25" />)}
    <RB at={[0, 2.14, -.2]} size={[1.4, .16, .4]} r={.05} color="#201F29" />
    <RB at={[.2, 2.02, -.42]} size={[.2, .08, .04]} r={.03} color="#15161C" />
    <RB at={[.2, 2.02, -.396]} size={[.17, .055, .008]} color="#9CC8E8" metal={.9} rough={.08} line={0} />
    <group position={[.2, 1.98, -.4]} rotation={[0, 0, Math.sin(t * 2.6) * .28]}>
      <RB at={[0, -.08, 0]} size={[.005, .15, .005]} color="#222" line={0} />
      <RB at={[0, -.185, 0]} size={[.07, .07, .03]} r={.02} color="#E8413A" />
    </group>
    <RB at={[0, .9, -1.0]} size={[1.34, .12, .84]} r={.06} color={color} rough={.14} metal={.45} />
    {[-.28, .3].map(x => <Cy key={x} at={[x, 1.14, -.55]} r={.008} h={.44} turn={[0, 0, 1.36]} color="#15161C" line={0} />)}
  </group></group>;
}
