// Bamboo, coconut and mango trees; the blue sky with clouds, birds and airplanes; and the vehicles.
import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, DoubleSide, Shape, SRGBColorSpace} from 'three';
import {Box, Ball, Wheel, Jeepney} from './PhStreet';
import {TREES, trafficAt, skyAt} from './scenery.ts';
import type {Tree, Vehicle} from './scenery.ts';

type V = [number, number, number];
const Rod = ({p, r, h, c, rot}: {p: V; r: number; h: number; c: string; rot?: V}) =>
  <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r * .85, r, h, 10]} /><meshStandardMaterial color={c} roughness={.8} /></mesh>;

// ---------------------------------------------------------------- trees
function Coconut({t}: {t: number}) {
  const frond = useMemo(() => {const s = new Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.55, .3, 1.25, 0); s.quadraticCurveTo(.55, -.14, 0, 0); return s;}, []);
  return <group>
    {Array.from({length: 9}, (_, i) => <Rod key={i} p={[Math.pow(i / 9, 2) * .42, .22 + i * .43, 0]} r={.13 - i * .006} h={.46} rot={[0, 0, -i * .022]} c={i % 2 ? '#8a6a45' : '#9c7b52'} />)}
    <group position={[.42, 4.0, 0]} rotation={[0, 0, Math.sin(t * 1.4) * .04]}>
      {[10, 52, 100, 128, 172, 215, -30, 75].map((deg, i) => <group key={deg} rotation={[0, (i % 3 - 1) * .45, deg * Math.PI / 180]}>
        <mesh rotation={[(i % 2 ? .35 : -.35), 0, 0]} castShadow><shapeGeometry args={[frond]} /><meshStandardMaterial color={i % 2 ? '#2f9e3f' : '#47b84e'} side={DoubleSide} /></mesh>
      </group>)}
      {[[-.13, -.1], [.12, -.13], [0, -.2]].map(([x, y], i) => <Ball key={i} p={[x, y, .1]} r={.12} c={i === 2 ? '#8bab2f' : '#6f9a2a'} />)}
    </group>
  </group>;
}

function Mango({t}: {t: number}) {
  const leaves: [number, number, number, number][] = [[0, 2.55, 0, .62], [-.48, 2.25, .08, .46], [.48, 2.3, -.05, .48], [-.2, 3.0, .05, .44], [.28, 2.95, .12, .4], [0, 2.1, .25, .42]];
  return <group>
    <Rod p={[0, .85, 0]} r={.17} h={1.7} c="#6e4a2c" />
    <Rod p={[-.24, 1.85, 0]} r={.08} h={.8} rot={[0, 0, .6]} c="#6e4a2c" />
    <Rod p={[.24, 1.85, 0]} r={.08} h={.8} rot={[0, 0, -.6]} c="#6e4a2c" />
    <group position={[Math.sin(t * 1.1) * .015, 0, 0]}>
      {leaves.map(([x, y, z, r], i) => <Ball key={i} p={[x, y, z]} r={r} c={['#2e7d32', '#388e3c', '#43a047'][i % 3]} />)}
      {[[-.55, 2.0, .5], [.2, 1.82, .6], [.6, 2.12, .38], [-.12, 2.4, .65], [.35, 2.75, .5]].map(([x, y, z], i) =>
        <mesh key={i} position={[x, y, z]} scale={[.8, 1.2, .8]} castShadow><sphereGeometry args={[.09, 12, 10]} /><meshStandardMaterial color={i % 2 ? '#ffb300' : '#cddc39'} /></mesh>)}
    </group>
  </group>;
}

function Bamboo({t}: {t: number}) {
  return <group>{[[-.3, 3.1, .08], [-.17, 3.8, .02], [-.03, 3.35, -.04], [.12, 4.05, -.1], [.25, 2.8, -.16], [.05, 2.4, .07]].map(([x, h, lean], i) =>
    <group key={i} position={[x, 0, (i % 3) * .08]} rotation={[0, 0, lean + Math.sin(t * 1.7 + i) * .018]}>
      <Rod p={[0, h / 2, 0]} r={.045} h={h} c={i % 2 ? '#8bb53a' : '#a4c74a'} />
      {Array.from({length: Math.floor(h / .45)}, (_, k) => <Rod key={k} p={[0, .45 * (k + 1), 0]} r={.056} h={.035} c="#5d7a26" />)}
      {[0, 1, 2, 3, 4].map(k => <mesh key={k} position={[(k % 2 ? 1 : -1) * .17, h - k * .26, .03]} rotation={[0, 0, (k % 2 ? -1 : 1) * .5]} scale={[1, .24, .35]} castShadow>
        <sphereGeometry args={[.2, 10, 8]} /><meshStandardMaterial color={k % 2 ? '#4c9a2a' : '#6bb52f'} /></mesh>)}
    </group>)}</group>;
}

const KIND: Record<Tree['kind'], (p: {t: number}) => React.JSX.Element> = {coconut: Coconut, mango: Mango, bamboo: Bamboo};
export function Trees({t, camX}: {t: number; camX: number}) {
  return <group>{TREES.filter(q => Math.abs(q.x - camX) < 8).map((q, i) => {
    const Shape3d = KIND[q.kind];
    return <group key={`${q.x} ${q.z}`} position={[q.x, 0, q.z]} scale={q.size}><Shape3d t={t + i} /></group>;
  })}</group>;
}

// ---------------------------------------------------------------- sky
/** Deep blue at the top fading to pale at the roofs. */
export function BlueSky() {
  const {scene} = useThree();
  useLayoutEffect(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 512;
    const g = c.getContext('2d')!, fade = g.createLinearGradient(0, 0, 0, 512);
    fade.addColorStop(0, '#1f7fe0'); fade.addColorStop(.35, '#52adf2'); fade.addColorStop(.75, '#c8ecff');
    g.fillStyle = fade; g.fillRect(0, 0, 4, 512);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; scene.background = t;
    return () => t.dispose();
  }, [scene]);
  return null;
}
const Flat = ({p, s, c, rot, o = 1}: {p: V; s: V; c: string; rot?: V; o?: number}) =>
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><meshBasicMaterial color={c} transparent={o < 1} opacity={o} toneMapped={false} /></mesh>;
const Puff = ({p, r}: {p: V; r: number}) => <mesh position={p} scale={[1, .72, .35]}><sphereGeometry args={[r, 20, 14]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>;

/** Drawn far behind everything; positions are measured from the middle of the picture. */
export function SkyThings({t}: {t: number}) {
  const sky = skyAt(t);
  return <group position={[0, 0, -12]}>
    {sky.clouds.map((c, i) => <group key={i} position={[c.x, c.y, -.8]} scale={c.size}>
      <Puff p={[0, 0, 0]} r={.5} /><Puff p={[-.48, -.1, .05]} r={.33} /><Puff p={[.5, -.08, .08]} r={.36} /><Puff p={[.18, .22, -.05]} r={.32} />
    </group>)}
    {sky.birds.map((b, i) => <group key={i} position={[b.x, b.y, .5]}>
      {[-1, 1].map(side => <group key={side} rotation={[0, 0, side * (.25 + b.flap * .45)]}><Flat p={[side * .11, 0, 0]} s={[.22, .035, .02]} c="#1f2a36" /></group>)}
      <Flat p={[0, 0, 0]} s={[.07, .07, .03]} c="#1f2a36" />
    </group>)}
    {sky.planes.map(p => <group key={p.id} position={[p.x, p.y, .8]} scale={[p.dir * .85, .85, .85]} rotation={[0, 0, p.dir * .05]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[.13, .95, 6, 14]} /><meshBasicMaterial color="#f4f7fa" toneMapped={false} /></mesh>
      <Flat p={[-.08, -.13, .15]} s={[.28, .06, .5]} c="#c9d4de" rot={[.5, .5, 0]} />
      <Flat p={[-.52, .22, 0]} s={[.17, .36, .05]} c="#d62828" rot={[0, 0, .45]} />
      <Flat p={[.03, .02, .14]} s={[.72, .05, .01]} c="#1d70d6" />
      {[-.25, -.1, .05, .2, .35].map(x => <Flat key={x} p={[x, .07, .14]} s={[.06, .05, .01]} c="#334455" />)}
      <Flat p={[-1.6, 0, -.1]} s={[1.7, .035, .01]} c="#ffffff" o={.55} />
    </group>)}
  </group>;
}

// ---------------------------------------------------------------- vehicles (drawn facing right)
const SKIN = '#BA7A4E', GLASS = '#bfe6f7';
function Car({c}: {c: string}) {
  return <group>
    <Box p={[0, .48, 0]} s={[1.7, .38, .7]} c={c} />
    <Box p={[-.12, .84, 0]} s={[.95, .36, .66]} c={c} />
    {[-.34, .12].map(x => <Box key={x} p={[x, .85, .34]} s={[.36, .25, .02]} c={GLASS} />)}
    <Box p={[.84, .52, .2]} s={[.04, .12, .2]} c="#fff3b0" /><Box p={[-.84, .52, .2]} s={[.04, .12, .2]} c="#c0392b" />
    <Wheel p={[-.52, .22, .36]} r={.22} /><Wheel p={[.52, .22, .36]} r={.22} />
  </group>;
}
function Sports({c}: {c: string}) {
  return <group>
    <Box p={[0, .4, 0]} s={[1.9, .26, .74]} c={c} />
    <Box p={[.62, .54, 0]} s={[.7, .1, .7]} rot={[0, 0, -.17]} c={c} />
    <Box p={[-.2, .66, 0]} s={[.72, .26, .64]} c={c} />
    <Box p={[.2, .66, 0]} s={[.36, .22, .6]} rot={[0, 0, -.55]} c={GLASS} />
    <Box p={[-.25, .67, .33]} s={[.45, .17, .02]} c={GLASS} />
    <Box p={[-.88, .72, 0]} s={[.2, .05, .76]} c="#222222" /><Box p={[-.84, .6, 0]} s={[.06, .18, .5]} c="#222222" />
    <Box p={[0, .4, .38]} s={[1.5, .06, .02]} c="#ffffff" />
    <Wheel p={[-.6, .22, .39]} r={.22} /><Wheel p={[.6, .22, .39]} r={.22} />
  </group>;
}
function Rider({c, x, y}: {c: string; x: number; y: number}) {
  return <group position={[x, y, 0]}>
    <Box p={[0, .3, 0]} s={[.24, .42, .24]} rot={[0, 0, -.3]} c={c} />
    <Ball p={[.14, .66, 0]} r={.17} c={SKIN} />
    <Ball p={[.12, .73, 0]} r={.16} c="#33415c" />
    <Rod p={[.24, .34, .1]} r={.035} h={.38} rot={[0, 0, 1.1]} c={SKIN} />
    <Rod p={[.1, -.04, .12]} r={.04} h={.4} rot={[0, 0, .8]} c="#2b1a12" /><Rod p={[.25, -.28, .12]} r={.035} h={.3} c="#2b1a12" />
  </group>;
}
function Motorcycle({c}: {c: string}) {
  return <group>
    <Wheel p={[-.48, .24, 0]} r={.24} /><Wheel p={[.52, .24, 0]} r={.24} />
    <Box p={[0, .46, 0]} s={[.72, .22, .24]} c={c} />
    <Box p={[.43, .6, 0]} s={[.1, .46, .16]} rot={[0, 0, .35]} c={c} />
    <Box p={[-.36, .56, 0]} s={[.36, .09, .2]} c="#222222" />
    <Rider c="#2a9d4b" x={-.14} y={.55} />
    <Box p={[-.58, .85, 0]} s={[.34, .34, .32]} c="#ff6b1a" />
  </group>;
}
const Ring = ({x}: {x: number}) => <group position={[x, .3, 0]}>
  <mesh castShadow><torusGeometry args={[.28, .028, 10, 30]} /><meshStandardMaterial color="#1d1d1d" /></mesh>
  <Box p={[0, 0, 0]} s={[.54, .01, .01]} c="#9aa5ad" /><Box p={[0, 0, 0]} s={[.01, .54, .01]} c="#9aa5ad" />
</group>;
function Bicycle({c}: {c: string}) {
  return <group>
    <Ring x={-.45} /><Ring x={.45} />
    <Rod p={[-.22, .46, 0]} r={.025} h={.55} rot={[0, 0, -.9]} c={c} /><Rod p={[.02, .5, 0]} r={.025} h={.5} rot={[0, 0, .35]} c={c} />
    <Rod p={[.2, .58, 0]} r={.025} h={.55} rot={[0, 0, 1.5]} c={c} /><Rod p={[.45, .52, 0]} r={.025} h={.5} c={c} />
    <Rider c={c} x={-.12} y={.66} />
  </group>;
}
function Body({v}: {v: Vehicle}) {
  if (v.kind === 'jeepney') return <Jeepney x={0} z={0} c={v.color} flip={v.dir < 0} />;
  const Shape3d = {car: Car, sports: Sports, motorcycle: Motorcycle, bicycle: Bicycle}[v.kind];
  return <Shape3d c={v.color} />;
}
/** The near lane is in front of the characters' sidewalk (smaller, so nobody is hidden); the far lane is behind the places. */
export function Traffic({t}: {t: number}) {
  return <group>{trafficAt(t).map(v => <group key={v.id} position={[v.x, Math.abs(Math.sin(t * 17)) * .008, v.front ? 1.0 : -3.75]} scale={[(v.dir) * (v.front ? .6 : .9), v.front ? .6 : .9, v.front ? .6 : .9]}>
    <Body v={v} />
  </group>)}</group>;
}
