// The 3D pieces of the balut video: drawings standing in the world, the camera, light, sky and props.
import React, {useEffect, useMemo} from 'react';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Color, SRGBColorSpace, LinearFilter, DoubleSide, AdditiveBlending, BackSide} from 'three';
import {Camera} from '../v58-phase7/stick/StickScene';
import {Box, Rod, ease, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {toonSvg, DAY} from './toon.ts';
import type {ToonProps} from './toon.ts';
import {pose} from './rig.ts';
import type {Key, How} from './rig.ts';

/** A flat drawing standing in the 3D world. `s` = its height; the picture is two thirds as wide. */
export function Card({svg, at, s, turn = 0, shadow = false, opacity = 1}: {svg: string; at: V; s: number; turn?: number; shadow?: boolean; opacity?: number}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800; c.height = 1200; return c;}, []);
  const map = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('drawing'), img = new Image();
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    img.onload = () => {if (done) return; const x = canvas.getContext('2d')!; x.clearRect(0, 0, 800, 1200); x.drawImage(img, 0, 0, 800, 1200); map.needsUpdate = true; finish();};
    img.onerror = () => cancelRender(new Error('could not draw'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg]);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={at} rotation={[0, 0, turn]} castShadow={shadow}><planeGeometry args={[s * 2 / 3, s]} />
    <meshBasicMaterial map={map} transparent alphaTest={opacity < 1 ? .02 : .4} opacity={opacity} side={DoubleSide} toneMapped={false} /></mesh>;
}

/** One of the characters, standing on the ground at `at`. `keys` say what he does when; `walk`, `sit` and `shake` add to it. */
export function Person({at, size = 1, t, hop = 0, tilt = 0, keys, walk, sit, shake, seed, face, arms, ...p}:
  ToonProps & How & {at: V; size?: number; t: number; hop?: number; tilt?: number; keys?: Key[]}) {
  const now = pose(keys ?? [{at: 0, face, arms}], t, {walk, sit, shake, seed});
  return <group position={at}>
    <mesh position={[0, .012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .45, 1]}><circleGeometry args={[.42, 32]} /><meshBasicMaterial color="#000" transparent opacity={.35} depthWrite={false} /></mesh>
    <Card svg={toonSvg({...p, pose: now})} at={[0, 1.02 * size + hop, 0]} s={2.13 * size} turn={tilt} shadow />
  </group>;
}

function dot() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}
/** A soft round glow that adds light to whatever is behind it. */
export function Glow({at, size, color, strength}: {at: V; size: number; color: string; strength: number}) {
  const map = useMemo(dot, []);
  return <sprite position={at} scale={size}><spriteMaterial map={map} color={color} transparent opacity={strength} depthWrite={false} blending={AdditiveBlending} /></sprite>;
}
/** Soft puffs: dust, steam, smoke. */
export function Cloud({at, size, color = '#ffffff', strength = .9}: {at: V; size: number; color?: string; strength?: number}) {
  const map = useMemo(dot, []);
  return <group position={at}>{[[0, 0, 1], [-.5, -.08, .75], [.52, -.06, .8], [.2, .2, .65], [-.2, .16, .6]].map(([x, y, s], i) =>
    <sprite key={i} position={[x * size, y * size, i * .01]} scale={[s * size * 1.2, s * size * .7, 1]}><spriteMaterial map={map} color={color} transparent opacity={strength} depthWrite={false} /></sprite>)}</group>;
}

/** The camera travels smoothly through [time, position, look-at] stops, and never quite stands still. */
export type Stop = [number, V, V];
export function Fly({t, stops}: {t: number; stops: Stop[]}) {
  let i = 0;
  while (i + 2 < stops.length && t >= stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1] ?? a, k = ease((t - a[0]) / Math.max(.001, b[0] - a[0]));
  const between = (p: V, q: V) => p.map((v, j) => mix(v, q[j], k)) as V;
  const pos = between(a[1], b[1]);
  return <Camera pos={[pos[0] + Math.sin(t * .7) * .035, pos[1] + Math.sin(t * .9) * .025, pos[2]]} look={between(a[2], b[2])} fov={38} />;
}

export type Mood = 'morning' | 'gold' | 'grey' | 'warm' | 'night';
const MOODS: Record<Mood, {top: string; low: string; sky: string; floor: string; fill: number; sun: string; power: number; from: V}> = {
  morning: {top: '#2F6FD6', low: '#CDEBFF', sky: '#FFF1DA', floor: '#9A6A44', fill: 1.25, sun: '#FFE2B0', power: 2.4, from: [-6, 7, 5]},
  gold: {top: '#4D6FB8', low: '#FFC777', sky: '#FFD9A8', floor: '#7A4A30', fill: .95, sun: '#FFA24A', power: 3, from: [-8, 3.2, 3]},
  grey: {top: '#34415F', low: '#9AA6BC', sky: '#B8C4E0', floor: '#4A3A30', fill: .9, sun: '#C8D4FF', power: 1.3, from: [5, 6, 4]},
  warm: {top: '#2A1A10', low: '#5A3A22', sky: '#FFE2B8', floor: '#5A3A22', fill: 1.1, sun: '#FFC77A', power: 1.8, from: [-4, 5, 5]},
  night: {top: '#070B22', low: '#2A3A70', sky: '#7F95D8', floor: '#1A1420', fill: .75, sun: '#9DB6FF', power: 1.1, from: [4, 6, 2]},
};
function Dome({top, low}: {top: string; low: string}) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); g.addColorStop(.38, top); g.addColorStop(.54, low); g.addColorStop(1, low);
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  }, [top, low]);
  return <mesh><sphereGeometry args={[55, 32, 32]} /><meshBasicMaterial map={map} side={BackSide} toneMapped={false} /></mesh>;
}
const blend = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
/** Sky and light for a time of day. `to` and `k` fade from one into another. */
export function Air({mood, to, k = 0, wide = 5}: {mood: Mood; to?: Mood; k?: number; wide?: number}) {
  const a = MOODS[mood], b = MOODS[to ?? mood];
  const {scene} = useThree();
  scene.background = new Color(blend(a.low, b.low, k));
  return <>
    <Dome top={blend(a.top, b.top, k)} low={blend(a.low, b.low, k)} />
    <hemisphereLight args={[blend(a.sky, b.sky, k), blend(a.floor, b.floor, k), mix(a.fill, b.fill, k)]} />
    <directionalLight position={a.from.map((v, i) => mix(v, b.from[i], k)) as V} intensity={mix(a.power, b.power, k)} color={blend(a.sun, b.sun, k)} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-wide} shadow-camera-right={wide} shadow-camera-top={wide} shadow-camera-bottom={-wide} shadow-camera-far={40} shadow-bias={-.0004} />
  </>;
}

export function Ground({color, y = 0}: {color: string; y?: number}) {
  return <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[40, 64]} /><meshStandardMaterial color={color} roughness={.95} /></mesh>;
}
export function Ball({at, scale, color, rough = .7}: {at: V; scale: V; color: string; rough?: number}) {
  return <mesh position={at} scale={scale} castShadow receiveShadow><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={color} roughness={rough} /></mesh>;
}
export function Basket({at, s = 1, eggs = 11}: {at: V; s?: number; eggs?: number}) {
  return <group position={at} scale={s}>
    <Rod at={[0, .16, 0]} r={.25} top={.33} h={.32} color="#8C5E28" />
    {[.06, .15, .24, .32].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[.255 + y * .25, .016, 8, 36]} /><meshStandardMaterial color="#B98A45" /></mesh>)}
    <Rod at={[0, .32, 0]} r={.31} h={.02} color="#C9A15A" />
    {Array.from({length: eggs}, (_, i) => {const a = i * 2.4, r = i ? .09 + (i % 3) * .065 : 0;
      return <Ball key={i} at={[Math.cos(a) * r, .37, Math.sin(a) * r]} scale={[.065, .085, .065]} color={i % 3 ? '#E9E4CF' : '#CFDBCB'} rough={.5} />;})}
  </group>;
}
/** A small house with a pointed roof. */
export function Hut({at, wall, roof, s = 1, lit = false, turn = 0}: {at: V; wall: string; roof: string; s?: number; lit?: boolean; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <Box at={[0, .45, 0]} size={[1.1, .9, .9]} color={wall} />
    <mesh position={[0, 1.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[.98, .65, 4]} /><meshStandardMaterial color={roof} roughness={.8} flatShading /></mesh>
    <Box at={[-.22, .3, .46]} size={[.26, .58, .03]} color="#4A2E1A" />
    <mesh position={[.24, .5, .465]}><planeGeometry args={[.3, .28]} /><meshBasicMaterial color={lit ? '#FFC45A' : '#5A7BA8'} toneMapped={false} /></mesh>
    {lit && <Glow at={[.24, .5, .55]} size={.9} color="#FF9E3D" strength={.7} />}
  </group>;
}
export function Palm({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Rod at={[0, .8, 0]} r={.09} top={.06} h={1.6} color="#7A5530" />
    {Array.from({length: 7}, (_, i) => <group key={i} position={[0, 1.6, 0]} rotation={[0, i * .9, 0]}>
      <mesh position={[.4, -.04, 0]} rotation={[0, 0, -.28]} scale={[.46, .035, .13]} castShadow><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={i % 2 ? '#3E8C3A' : '#57A546'} flatShading /></mesh>
    </group>)}
  </group>;
}
/** A lamp on a wooden stand; `on` from 0 to 1. */
export function Lamp({at, on, light = true}: {at: V; on: number; light?: boolean}) {
  return <group position={at}>
    <Rod at={[0, .5, 0]} r={.05} h={1} color="#33210F" />
    <Rod at={[0, .04, 0]} r={.2} h={.08} color="#33210F" />
    <Rod at={[0, 1.07, 0]} r={.12} top={.18} h={.17} color="#7A5320" />
    <mesh position={[0, 1.17, 0]}><sphereGeometry args={[.085, 24, 16]} /><meshBasicMaterial color={on > .1 ? '#FFF2C4' : '#4A3A2A'} toneMapped={false} /></mesh>
    {on > 0 && <Glow at={[0, 1.2, .1]} size={.75} color="#FFC060" strength={.9 * on} />}
    {light && <pointLight position={[0, 1.35, .3]} color="#FF9E3D" intensity={6 * on} distance={5} />}
  </group>;
}
/** The inside of the balut maker's wooden room. */
export function Room({window = '#243B7A'}: {window?: string}) {
  return <>
    {Array.from({length: 17}, (_, i) => <Box key={i} at={[-3.2 + i * .4, -.05, 0]} size={[.385, .1, 7]} color={i % 3 ? '#6E4A30' : '#7C5536'} />)}
    {Array.from({length: 18}, (_, i) => <Box key={i} at={[0, .12 + i * .25, -1.9]} size={[8, .235, .1]} color={i % 2 ? '#5B3E2C' : '#664632'} />)}
    <mesh position={[.72, 2.25, -1.82]}><planeGeometry args={[.72, .86]} /><meshBasicMaterial color={window} toneMapped={false} /></mesh>
    {[[.72, 2.69, .8, .07], [.72, 1.81, .8, .07], [.72, 2.25, .8, .04]].map(([x, y, w, h], i) => <Box key={i} at={[x, y, -1.79]} size={[w, h, .06]} color="#2E1E14" />)}
    {[.35, .72, 1.09].map(x => <Box key={x} at={[x, 2.25, -1.79]} size={[.05, .94, .06]} color="#2E1E14" />)}
    {[.98, 1.85].map(y => <Box key={y} at={[-.9, y, -1.6]} size={[1.5, .07, .5]} color="#3E2818" />)}
    <Basket at={[-1.25, 1.01, -1.6]} s={.75} /><Basket at={[-.65, 1.01, -1.6]} s={.75} /><Basket at={[-.95, 1.88, -1.6]} s={.75} />
  </>;
}
export {Box, Rod, DAY};
