// The blue sky with clouds, birds and airplanes, and the vehicles with their riders.
import React, {createContext, useContext, useEffect, useLayoutEffect, useMemo} from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, DoubleSide, LinearFilter, SRGBColorSpace} from 'three';
import {Box, Wheel} from './PhStreet';
import {LogoSign} from './LogoSign';
import {bustSvg, NOA_DESIGN} from './noa.ts';
import {trafficAt, skyAt, VEHICLE_SIZE, ROAD_Z} from './scenery.ts';
import type {Rider as Passenger} from './scenery.ts';

type V = [number, number, number];
const Rod = ({p, r, h, c, rot}: {p: V; r: number; h: number; c: string; rot?: V}) =>
  <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r * .85, r, h, 10]} /><meshStandardMaterial color={c} roughness={.8} /></mesh>;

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
const SKIN = '#BA7A4E', INSIDE = '#2c3540';
/** True inside a vehicle driving left, which is drawn mirrored. */
const Mirrored = createContext(false);
/** Head and shoulders of a person, the same drawing as the characters on the street. */
function Bust({r, p, w = .5, side = false}: {r: Passenger; p: V; w?: number; side?: boolean}) {
  // mirrored back, so shirt numbers read correctly; a profile still looks where the vehicle is going
  const flip = useContext(Mirrored);
  const svg = bustSvg({design: NOA_DESIGN, who: r.who, shirt: r.shirt, view: side ? 'side' : 'front', face: 'happy', facing: flip ? -1 : 1});
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 520; c.height = 780; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('Drawing a passenger');
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    const img = new Image();
    img.onload = () => {if (done) return; const g = canvas.getContext('2d')!; g.clearRect(0, 0, 520, 780); g.drawImage(img, 0, 0, 520, 780); texture.needsUpdate = true; finish();};
    img.onerror = () => {if (done) return; finish(); cancelRender(new Error('Unable to draw a passenger'));};
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={p} scale={[flip ? -1 : 1, 1, 1]}><planeGeometry args={[w, w * 1.5]} /><meshBasicMaterial map={texture} transparent alphaTest={.35} side={DoubleSide} toneMapped={false} /></mesh>;
}
type Ride = {c: string; riders: Passenger[]; flip: boolean};
/** Open windows, so everyone inside can be seen. */
function Car({c, riders}: Ride) {
  return <group>
    <Box p={[0, .5, 0]} s={[2.1, .46, .76]} c={c} />
    <Box p={[-.2, .98, -.3]} s={[1.4, .62, .06]} c={INSIDE} />
    <Box p={[-.2, 1.4, 0]} s={[1.5, .1, .76]} c={c} />
    {[-.9, -.36, .2].map((x, i) => <Bust key={i} r={riders[2 - i]} p={[x + .09, 1.06, .1]} w={.54} side={i === 2} />)}
    {[-.92, .52].map(x => <Box key={x} p={[x, 1.03, .35]} s={[.08, .68, .05]} c={c} />)}
    <Box p={[1.04, .56, .24]} s={[.05, .14, .24]} c="#fff3b0" /><Box p={[-1.04, .56, .24]} s={[.05, .14, .24]} c="#c0392b" />
    <Box p={[0, .4, .39]} s={[2.0, .05, .02]} c="#d9dfe2" />
    <Wheel p={[-.64, .27, .42]} r={.27} /><Wheel p={[.66, .27, .42]} r={.27} />
  </group>;
}
/** A convertible: no roof at all. */
function Sports({c, riders}: Ride) {
  return <group>
    <Bust r={riders[1]} p={[-.46, .94, -.05]} w={.54} />
    <Bust r={riders[0]} p={[.08, .94, .05]} w={.56} side />
    <Box p={[0, .46, .02]} s={[2.2, .36, .8]} c={c} />
    <Box p={[.76, .67, 0]} s={[.72, .12, .76]} rot={[0, 0, -.16]} c={c} />
    <Box p={[-.86, .7, 0]} s={[.46, .14, .76]} c={c} />
    <Box p={[.48, .88, .3]} s={[.05, .44, .05]} rot={[0, 0, -.5]} c="#d9dfe2" />
    <Box p={[-1.06, .92, 0]} s={[.24, .06, .8]} c="#1d1d1d" /><Box p={[-1.02, .8, .2]} s={[.06, .2, .06]} c="#1d1d1d" />
    <Box p={[0, .47, .43]} s={[1.7, .07, .02]} c="#ffffff" />
    <Box p={[1.09, .5, .24]} s={[.05, .12, .22]} c="#fff3b0" />
    <Wheel p={[-.7, .27, .44]} r={.27} /><Wheel p={[.72, .27, .44]} r={.27} />
  </group>;
}
function Jeep({c, riders, flip}: Ride) {
  return <group>
    <Box p={[-.1, .58, 0]} s={[2.45, .56, .82]} c="#d9dfe2" />
    <Box p={[-.2, 1.18, -.34]} s={[2.2, .66, .06]} c={INSIDE} />
    <Box p={[-.2, 1.58, 0]} s={[2.4, .13, .92]} c="#f1c40f" />
    <Box p={[-.2, 1.69, 0]} s={[1.7, .09, .66]} c={c} />
    {riders.slice(1).map((r, i) => <Bust key={i} r={r} p={[-1.04 + i * .44, 1.24, .1 + i * .012]} w={.48} />)}
    <Bust r={riders[0]} p={[.78, 1.24, .17]} w={.5} side />
    {[-1.28, .54, .99].map(x => <Box key={x} p={[x, 1.18, .39]} s={[.07, .72, .05]} c={c} />)}
    <Box p={[1.33, .56, 0]} s={[.46, .46, .74]} c={c} />
    <Box p={[1.58, .56, 0]} s={[.07, .36, .6]} c="#c9d1d6" />
    <Box p={[1.45, .83, .22]} s={[.1, .08, .08]} c="#e9c46a" />
    <Box p={[-.1, .62, .02]} s={[2.47, .2, .85]} c={c} />
    <Box p={[-.1, .37, .02]} s={[2.47, .09, .86]} c="#2f77c4" />
    {/* flipped back when the jeepney drives left, so the letters are not mirrored */}
    <group position={[-.15, .62, .46]} scale={[flip ? -1 : 1, 1, 1]}><LogoSign p={[0, 0, 0]} w={1.55} h={.2} bg={c} fg={c === '#f4f4ee' ? '#1d3d6b' : undefined} text="CUBAO – QUIAPO" /></group>
    <Wheel p={[-.82, .28, .46]} r={.28} /><Wheel p={[1.0, .28, .46]} r={.28} />
  </group>;
}
const Leg = () => <group>
  <Rod p={[.02, .66, .14]} r={.04} h={.44} rot={[0, 0, 1.15]} c="#22304A" />
  <Rod p={[.24, .43, .14]} r={.032} h={.36} rot={[0, 0, .15]} c="#1c1818" />
  <Box p={[.3, .25, .14]} s={[.17, .07, .09]} c="#1d1d1d" />
</group>;
function Motorcycle({c, riders}: Ride) {
  return <group>
    <Wheel p={[-.56, .29, 0]} r={.29} /><Wheel p={[.62, .29, 0]} r={.29} />
    <Bust r={riders[0]} p={[-.04, 1.12, .02]} w={.66} side />
    <Box p={[0, .53, 0]} s={[.84, .28, .28]} c={c} />
    <Box p={[.5, .7, .08]} s={[.12, .56, .16]} rot={[0, 0, .35]} c={c} />
    <Box p={[.38, 1.0, .12]} s={[.2, .06, .08]} c="#222222" />
    <Box p={[-.2, .7, 0]} s={[.5, .1, .24]} c="#222222" />
    <Box p={[-.66, .92, -.02]} s={[.4, .4, .36]} c="#ff6b1a" />
    <Leg />
  </group>;
}
const Ring = ({x}: {x: number}) => <group position={[x, .35, 0]}>
  <mesh castShadow><torusGeometry args={[.33, .035, 10, 32]} /><meshStandardMaterial color="#1d1d1d" /></mesh>
  <Box p={[0, 0, 0]} s={[.63, .012, .012]} c="#9aa5ad" /><Box p={[0, 0, 0]} s={[.012, .63, .012]} c="#9aa5ad" />
  <Box p={[0, 0, 0]} s={[.63, .012, .012]} rot={[0, 0, .8]} c="#9aa5ad" /><Box p={[0, 0, 0]} s={[.63, .012, .012]} rot={[0, 0, -.8]} c="#9aa5ad" />
</group>;
function Bicycle({c, riders}: Ride) {
  return <group>
    <Ring x={-.52} /><Ring x={.52} />
    <Bust r={riders[0]} p={[-.08, 1.16, .02]} w={.64} side />
    <Rod p={[-.26, .54, 0]} r={.03} h={.65} rot={[0, 0, -.9]} c={c} /><Rod p={[.02, .6, 0]} r={.03} h={.6} rot={[0, 0, .35]} c={c} />
    <Rod p={[.22, .68, 0]} r={.03} h={.64} rot={[0, 0, 1.5]} c={c} /><Rod p={[.52, .62, 0]} r={.03} h={.6} c={c} />
    <Box p={[.5, .94, .08]} s={[.18, .05, .08]} c="#222222" />
    <Leg />
  </group>;
}
const SHAPES = {jeepney: Jeep, car: Car, sports: Sports, motorcycle: Motorcycle, bicycle: Bicycle};
/** The near road is in front of the sidewalk; the far one is behind the places. */
/** `farOnly`: leaves the near road empty, so nothing passes in front of people acting. */
export function Traffic({t, farOnly = false}: {t: number; farOnly?: boolean}) {
  return <group>{trafficAt(t).filter(v => !farOnly || !v.front).map(v => {
    const k = v.front ? VEHICLE_SIZE.front : VEHICLE_SIZE.back, Shape3d = SHAPES[v.kind];
    return <group key={v.id} position={[v.x, Math.abs(Math.sin(t * 17)) * .008, v.front ? ROAD_Z : -3.75]} scale={[v.dir * k, k, k]}>
      <Mirrored.Provider value={v.dir < 0}><Shape3d c={v.color} riders={v.riders} flip={v.dir < 0} /></Mirrored.Provider>
    </group>;
  })}</group>;
}
