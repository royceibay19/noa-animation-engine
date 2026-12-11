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
import {sky, tiled} from './tex.ts';
import {FOV} from './frame.ts';
import {Hut, Palm, Basket, Lamp, Room, Ground} from './props.tsx';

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
export function flyAt(t: number, stops: Stop[]) {
  let i = 0;
  while (i + 2 < stops.length && t >= stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1] ?? a, k = ease((t - a[0]) / Math.max(.001, b[0] - a[0]));
  const between = (p: V, q: V) => p.map((v, j) => mix(v, q[j], k)) as V;
  const pos = between(a[1], b[1]);
  return {pos: [pos[0] + Math.sin(t * .7) * .035, pos[1] + Math.sin(t * .9) * .025, pos[2]] as V, look: between(a[2], b[2])};
}
export function Fly({t, stops}: {t: number; stops: Stop[]}) {
  return <Camera {...flyAt(t, stops)} fov={FOV} />;
}

export type Mood = 'morning' | 'gold' | 'grey' | 'warm' | 'night';
const MOODS: Record<Mood, {haze: string; sky: string; floor: string; fill: number; sun: string; power: number; from: V; rim: string; back: number}> = {
  morning: {haze: '#C4E2F8', sky: '#CFE6FF', floor: '#9A6A44', fill: 1.05, sun: '#FFDDA6', power: 2.9, from: [-6, 5.2, 4], rim: '#BFE0FF', back: 1.2},
  gold: {haze: '#F2B878', sky: '#C9C4F0', floor: '#7A4A30', fill: .75, sun: '#FF9A3C', power: 3.7, from: [-8, 2.7, 2.6], rim: '#FFD9A0', back: 1.6},
  grey: {haze: '#98A4BC', sky: '#B8C4E0', floor: '#4A3A30', fill: .9, sun: '#C8D4FF', power: 1.5, from: [5, 6, 4], rim: '#E0E8FF', back: .8},
  warm: {haze: '#5A3A24', sky: '#FFE2B8', floor: '#5A3A22', fill: .85, sun: '#FFB862', power: 2.3, from: [-4, 4, 5], rim: '#9DC0FF', back: .9},
  night: {haze: '#26345F', sky: '#6F86D0', floor: '#1A1420', fill: .68, sun: '#8FAEFF', power: 1.35, from: [4, 5, 2.5], rim: '#A8C4FF', back: 1.7},
};
function Dome({name, opacity = 1, order}: {name: Mood; opacity?: number; order: number}) {
  return <mesh renderOrder={order}><sphereGeometry args={[55, 48, 32]} />
    <meshBasicMaterial map={tiled(sky(name), 2, 1)} side={BackSide} toneMapped={false} fog={false} transparent={opacity < 1} opacity={opacity} depthWrite={false} /></mesh>;
}
const blend = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString();
/** Painted sky, haze and light for a time of day. `to` and `k` fade from one into another. */
export function Air({mood, to, k = 0, wide = 5}: {mood: Mood; to?: Mood; k?: number; wide?: number}) {
  const a = MOODS[mood], b = MOODS[to ?? mood], haze = blend(a.haze, b.haze, k);
  const {scene} = useThree();
  scene.background = new Color(haze);
  return <>
    <fog attach="fog" args={[haze, wide * 1.7, wide * 7.5]} />
    <Dome name={mood} order={-3} />
    {to && k > 0 && <Dome name={to} opacity={k} order={-2} />}
    <hemisphereLight args={[blend(a.sky, b.sky, k), blend(a.floor, b.floor, k), mix(a.fill, b.fill, k)]} />
    <directionalLight position={a.from.map((v, i) => mix(v, b.from[i], k)) as V} intensity={mix(a.power, b.power, k)} color={blend(a.sun, b.sun, k)} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-wide} shadow-camera-right={wide} shadow-camera-top={wide} shadow-camera-bottom={-wide} shadow-camera-far={40} shadow-bias={-.0004} shadow-normalBias={.02} />
    {/* light from behind, so everything gets a bright edge */}
    <directionalLight position={[3.5, 3, -6]} intensity={mix(a.back, b.back, k)} color={blend(a.rim, b.rim, k)} />
  </>;
}

export function Ball({at, scale, color, rough = .7}: {at: V; scale: V; color: string; rough?: number}) {
  return <mesh position={at} scale={scale} castShadow receiveShadow><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={color} roughness={rough} /></mesh>;
}
export {Hut, Palm, Basket, Lamp, Room, Ground};
export {Box, Rod, DAY};
