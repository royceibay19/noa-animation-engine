// The 3D sets of the heist video: a different light for every place, and the things that stand in them.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Color, SRGBColorSpace, RepeatWrapping, AdditiveBlending, DoubleSide} from 'three';
import {Card, Glow, Cloud} from './cards.tsx';
import {Pole} from './props/nature.tsx';
import {RB, Shine} from './props/base.tsx';
import {toonSvg} from '../lib/toon.ts';
import type {ToonProps} from '../lib/toon.ts';
import {pose} from '../lib/rig.ts';
import type {Key, How} from '../lib/rig.ts';
import type {V} from './base3d.tsx';
import {dice} from '../lib/noise.ts';
import {probeColour} from '../lib/probe.ts';
import {bill} from '../lib/art.ts';

export {Card, Glow, Cloud, Pole};
export {Cash, Pile} from './props/vault.tsx';
/** A box with soft edges and an ink outline. */
export const Block = ({at, size, color, turn, glow, metal, rough}: {at: V; size: V; color: string; turn?: V; glow?: string; metal?: number; rough?: number}) =>
  <RB at={at} size={size} color={color} turn={turn} glow={glow} metal={metal} rough={rough} r={Math.min(.025, Math.min(...size) * .3)} line={Math.max(...size) > 4 ? 0 : .006} />;

/** One of the characters, standing on the floor at `at`, with a soft shadow under the feet. */
export function Person({at, size = 1, t, hop = 0, tilt = 0, keys, walk, sit, shake, seed, face, arms, ...p}:
  ToonProps & How & {at: V; size?: number; t: number; hop?: number; tilt?: number; keys?: Key[]}) {
  const now = pose(keys ?? [{at: 0, face, arms}], t, {walk, sit, shake, seed});
  // hookcheck.mjs paints the head in a marker colour to find out whether a face is in the picture
  const probe = probeColour(), svg = toonSvg({...p, pose: now});
  const drawn = probe ? svg.replace('</svg>', `<ellipse cx="200" cy="178" rx="108" ry="102" fill="${probe}"/></svg>`) : svg;
  return <group position={at}>
    <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .45, 1]}><circleGeometry args={[.44, 32]} /><meshBasicMaterial color="#000" transparent opacity={.42} depthWrite={false} /></mesh>
    <Card svg={drawn} at={[0, 1.02 * size + hop, 0]} s={2.13 * size} turn={tilt} shadow />
  </group>;
}

export type Lighting = {back: string; fill: [string, string, number]; sun: [string, number, V]; rim?: [string, number]; haze?: [number, number]};
/** Background colour, soft light from all around, one hard light that casts shadows, and a light from behind. */
export function Light({back, fill, sun, rim = ['#cfe0ff', .8], haze = [9, 30], shine = .3, reach = 6, shadow = 1}: Lighting & {shine?: number; reach?: number; /** 0 (no shadows) to 1 */ shadow?: number}) {
  const {scene} = useThree();
  scene.background = new Color(back);
  return <>
    <Shine amount={shine} />
    <fog attach="fog" args={[back, ...haze]} />
    <hemisphereLight args={fill} />
    <directionalLight color={sun[0]} intensity={sun[1]} position={sun[2]} castShadow shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-far={40} shadow-bias={-.0004} shadow-normalBias={.02} shadow-intensity={shadow} />
    <directionalLight color={rim[0]} intensity={rim[1]} position={[3.5, 3, -6]} />
  </>;
}

const cache = new Map<string, CanvasTexture>();
function painted(key: string, w: number, h: number, repeat: [number, number], draw: (x: CanvasRenderingContext2D) => void) {
  const found = cache.get(key);
  if (found) return found;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat);
  cache.set(key, t);
  return t;
}
/** Blocks in rows, for walls. */
const blocks = (rx: number, ry: number) => painted(`blocks${rx},${ry}`, 256, 256, [rx, ry], x => {
  const r = dice(5);
  x.fillStyle = '#b9b9b9'; x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) {
    const v = 225 + Math.floor(r() * 30); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 128 + (row % 2) * 64 + 3, row * 64 + 3, 122, 58);
  }
});
/** Square floor tiles. */
const tiles = (n: number) => painted(`tiles${n}`, 256, 256, [n, n], x => {
  const r = dice(8);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {const v = 205 + Math.floor(r() * 40) - ((i + j) % 2) * 28; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 64, j * 64, 64, 64);}
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke();}
});
/** Rows of windows, some of them lit. */
const windows = (seed: number, wall: string, lit: string, dark: string, share: number) => painted(`win${seed}${wall}${lit}${share}`, 256, 512, [1, 1], x => {
  const r = dice(seed);
  x.fillStyle = wall; x.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 10; row++) for (let i = 0; i < 5; i++) {x.fillStyle = r() < share ? lit : dark; x.fillRect(14 + i * 48, 16 + row * 50, 32, 32);}
});

export function Floor({color, plain = false, n = 22, shine = .8}: {color: string; plain?: boolean; n?: number; shine?: number}) {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color={color} map={plain ? null : tiles(n)} roughness={shine} /></mesh>;
}
export function Wall({at, size, color, turn, smooth = false}: {at: V; size: [number, number]; color: string; turn?: V; smooth?: boolean}) {
  return <mesh position={at} rotation={turn} receiveShadow castShadow><boxGeometry args={[size[0], size[1], .12]} /><meshStandardMaterial color={color} map={smooth ? null : blocks(size[0] / 1.4, size[1] / 1.4)} roughness={.9} /></mesh>;
}
/** A room: floor, back wall in two colours and two side walls. */
export function Room({floor, wall, low, z = -2.4, wide = 5, smooth = false}: {floor: string; wall: string; low: string; z?: number; wide?: number; smooth?: boolean}) {
  return <>
    <Floor color={floor} />
    <Wall at={[0, 3, z]} size={[wide, 6]} color={wall} smooth={smooth} />
    <Wall at={[0, .5, z + .05]} size={[wide, 1]} color={low} smooth={smooth} />
    <Block at={[0, 1.02, z + .13]} size={[wide, .05, .03]} color="#20242c" />
    <Block at={[0, .05, z + .14]} size={[wide, .1, .04]} color="#2a2420" />
    {[-1, 1].map(s => <Wall key={s} at={[s * wide / 2, 3, z + 3]} size={[6, 6]} color={wall} smooth={smooth} turn={[0, Math.PI / 2, 0]} />)}
  </>;
}

const fadeTex = () => painted('shaft', 64, 256, [1, 1], x => {
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  const s = x.createLinearGradient(0, 0, 64, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.3, 'rgba(0,0,0,0)'); s.addColorStop(.7, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, 64, 256);
});
/** A slanted beam of light falling through the air. */
export function Shaft({at, tilt = .45, w = .6, h = 4, color = '#ffffff', strength = .28}: {at: V; tilt?: number; w?: number; h?: number; color?: string; strength?: number}) {
  return <mesh position={at} rotation={[0, 0, tilt]}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={fadeTex()} color={color} transparent opacity={strength} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} /></mesh>;
}

/** Loose bills drifting down (or flying up) through the picture. */
export function Bills({t, n = 14, at, spread = [1.6, 2.4, .8], speed = .5, up = false, s = .26}: {t: number; n?: number; at: V; spread?: V; speed?: number; up?: boolean; s?: number}) {
  return <>{Array.from({length: n}, (_, i) => {
    const u = (t * speed * (.8 + (i % 3) * .2) + i * .618) % 1, v = up ? u : 1 - u;
    return <Card key={i} svg={bill} at={[at[0] + Math.sin(i * 7.7) * spread[0] / 2 + Math.sin(t * 2 + i) * .09, at[1] + v * spread[1], at[2] + Math.cos(i * 3.1) * spread[2] / 2]} s={s} turn={Math.sin(t * 3 + i) * .7} />;
  })}</>;
}

/** A paper lantern that sways. */
export function Lantern({at, t, seed = 0}: {at: V; t: number; seed?: number}) {
  return <group position={at} rotation={[0, 0, Math.sin(t * 2 + seed) * .12]}>
    <Pole at={[0, .26, 0]} r={.006} h={.28} color="#F2C14E" />
    <mesh scale={[1, .82, 1]}><sphereGeometry args={[.17, 24, 18]} /><meshStandardMaterial color="#E8301E" emissive="#B81408" emissiveIntensity={.8} /></mesh>
    {[.13, -.13].map(y => <Pole key={y} at={[0, y, 0]} r={.08} h={.04} color="#F2C14E" />)}
    <Pole at={[0, -.22, 0]} r={.02} top={.005} h={.14} color="#F2C14E" />
    <Glow at={[0, 0, .15]} size={.8} color="#FF7A2A" strength={.5} />
  </group>;
}
/** Sparks bursting from a point at time `at`. */
export function Sparks({t, at, from, color = '#FFD54A', n = 26, reach = .8}: {t: number; at: number; from: V; color?: string; n?: number; reach?: number}) {
  const u = (t - at) / .9;
  if (u < 0 || u > 1) return null;
  return <>{Array.from({length: n}, (_, i) => {const a = i * 2.4, r = reach * (.5 + (i % 4) * .18) * (1 - (1 - u) ** 3);
    return <mesh key={i} position={[from[0] + Math.cos(a) * r, from[1] + Math.sin(a) * r - u * u * .3, from[2]]}><sphereGeometry args={[.022 * (1 - u) + .004, 8, 6]} /><meshBasicMaterial color={i % 3 ? color : '#ffffff'} toneMapped={false} /></mesh>;})}</>;
}
/** Chips of stone and dust thrown up when something hits. */
export function Debris({t, at, from, color = '#8A8078', n = 20}: {t: number; at: number; from: V; color?: string; n?: number}) {
  const u = t - at;
  if (u < 0 || u > 1.1) return null;
  return <>{Array.from({length: n}, (_, i) => {const a = i * 2.4, v = .5 + (i % 5) * .22;
    return <mesh key={i} position={[from[0] + Math.cos(a) * v * u, Math.max(.03, from[1] + (1.1 + (i % 3) * .5) * u - 2.6 * u * u), from[2] + Math.sin(a) * v * u * .6]} rotation={[u * 7 + i, u * 5, 0]} scale={.025 + (i % 4) * .012} castShadow>
      <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} flatShading /></mesh>;})}
    {[-.3, 0, .3].map((x, i) => <Cloud key={i} at={[from[0] + x * (1 + u), from[1] + .1 + u * .15, from[2] + .1]} size={.25 + u * .6} color="#CFC6BA" strength={.7 * Math.max(0, 1 - u)} />)}
  </>;
}
