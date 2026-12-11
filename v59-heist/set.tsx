// The 3D sets of the heist video: a different light for every place, and the things that stand in them.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Color, SRGBColorSpace, RepeatWrapping, AdditiveBlending, DoubleSide} from 'three';
import {Card, Glow, Cloud} from '../v58-balut/world.tsx';
import {Block, Pole} from '../v58-balut/props.tsx';
import {toonSvg} from './toon.ts';
import type {ToonProps} from './toon.ts';
import {pose} from '../v58-balut/rig.ts';
import type {Key, How} from '../v58-balut/rig.ts';
import type {V} from '../v58-bananacue/kit.tsx';
import {dice} from '../v58-balut/noise.ts';
import {bill} from './art.ts';

export {Card, Glow, Cloud, Block, Pole};

/** One of the characters, standing on the floor at `at`, with a soft shadow under the feet. */
export function Person({at, size = 1, t, hop = 0, tilt = 0, keys, walk, sit, shake, seed, face, arms, ...p}:
  ToonProps & How & {at: V; size?: number; t: number; hop?: number; tilt?: number; keys?: Key[]}) {
  const now = pose(keys ?? [{at: 0, face, arms}], t, {walk, sit, shake, seed});
  return <group position={at}>
    <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .45, 1]}><circleGeometry args={[.44, 32]} /><meshBasicMaterial color="#000" transparent opacity={.42} depthWrite={false} /></mesh>
    <Card svg={toonSvg({...p, pose: now})} at={[0, 1.02 * size + hop, 0]} s={2.13 * size} turn={tilt} shadow />
  </group>;
}

export type Lighting = {back: string; fill: [string, string, number]; sun: [string, number, V]; rim?: [string, number]; haze?: [number, number]};
/** Background colour, soft light from all around, one hard light that casts shadows, and a light from behind. */
export function Light({back, fill, sun, rim = ['#cfe0ff', .8], haze = [9, 30]}: Lighting) {
  const {scene} = useThree();
  scene.background = new Color(back);
  return <>
    <fog attach="fog" args={[back, ...haze]} />
    <hemisphereLight args={fill} />
    <directionalLight color={sun[0]} intensity={sun[1]} position={sun[2]} castShadow shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-far={40} shadow-bias={-.0004} shadow-normalBias={.02} />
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

/** A bundle of banknotes with a paper band. */
export function Cash({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <Block at={[0, 0, 0]} size={[.28, .09, .15]} color="#5FB35A" glow="#0C2A0C" />
    <Block at={[0, .047, 0]} size={[.22, .006, .11]} color="#BFE8AE" glow="#1A3014" />
    <Block at={[0, 0, 0]} size={[.07, .096, .156]} color="#F4E9C8" />
  </group>;
}
/** A heap of bundles, stacked like a pyramid. `k` (0 to 1) is how much of it is still there. */
export function Pile({at, w = 4, high = 4, k = 1, s = 1}: {at: V; w?: number; high?: number; k?: number; s?: number}) {
  const spots: V[] = [];
  for (let y = 0; y < high; y++) for (let i = 0; i < w - y; i++) for (let z = 0; z < 2; z++) spots.push([(i - (w - y - 1) / 2) * .3, .05 + y * .095, z * .17 - .08]);
  return <group position={at} scale={s}>{spots.slice(0, Math.round(spots.length * k)).map((p, i) => <Cash key={i} at={p} turn={Math.sin(i * 9) * .14} />)}</group>;
}
/** Loose bills drifting down (or flying up) through the picture. */
export function Bills({t, n = 14, at, spread = [1.6, 2.4, .8], speed = .5, up = false, s = .26}: {t: number; n?: number; at: V; spread?: V; speed?: number; up?: boolean; s?: number}) {
  return <>{Array.from({length: n}, (_, i) => {
    const u = (t * speed * (.8 + (i % 3) * .2) + i * .618) % 1, v = up ? u : 1 - u;
    return <Card key={i} svg={bill} at={[at[0] + Math.sin(i * 7.7) * spread[0] / 2 + Math.sin(t * 2 + i) * .09, at[1] + v * spread[1], at[2] + Math.cos(i * 3.1) * spread[2] / 2]} s={s} turn={Math.sin(t * 3 + i) * .7} />;
  })}</>;
}

/** The round steel door of a vault. `open` swings it aside. */
export function VaultDoor({at, s = 1, open = 0, spin = 0}: {at: V; s?: number; open?: number; spin?: number}) {
  const steel = {metalness: .55, roughness: .35};
  return <group position={at} scale={s}>
    <mesh><torusGeometry args={[1.08, .16, 16, 64]} /><meshStandardMaterial color="#B9C0CC" {...steel} /></mesh>
    <mesh position={[0, 0, -.12]}><circleGeometry args={[1.05, 64]} /><meshStandardMaterial color="#120D06" /></mesh>
    <group position={[-1.05, 0, .06]} rotation={[0, -open * 2.1, 0]}><group position={[1.05, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.98, .98, .2, 64]} /><meshStandardMaterial color="#D8A83E" {...steel} /></mesh>
      <mesh position={[0, 0, .11]}><torusGeometry args={[.76, .04, 12, 64]} /><meshStandardMaterial color="#F4D27A" {...steel} /></mesh>
      {Array.from({length: 16}, (_, i) => <mesh key={i} position={[Math.cos(i / 16 * 6.283) * .88, Math.sin(i / 16 * 6.283) * .88, .13]}><sphereGeometry args={[.045, 12, 10]} /><meshStandardMaterial color="#F8E3A8" {...steel} /></mesh>)}
      <group position={[0, 0, .2]} rotation={[0, 0, spin]}>
        <mesh><torusGeometry args={[.36, .045, 12, 40]} /><meshStandardMaterial color="#E4E8EE" {...steel} /></mesh>
        {[0, 1.047, 2.094].map(a => <mesh key={a} rotation={[0, 0, a]}><boxGeometry args={[.86, .06, .06]} /><meshStandardMaterial color="#E4E8EE" {...steel} /></mesh>)}
      </group>
    </group></group>
  </group>;
}

export function Tower({at, w, h, seed, wall = '#2A3354', lit = '#FFD478', dark = '#141A30', share = .45, glow = .9}: {at: V; w: number; h: number; seed: number; wall?: string; lit?: string; dark?: string; share?: number; glow?: number}) {
  const map = useMemo(() => windows(seed, wall, lit, dark, share), [seed, wall, lit, dark, share]);
  return <mesh position={[at[0], at[1] + h / 2, at[2]]} castShadow receiveShadow><boxGeometry args={[w, h, w * .7]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={glow * .5} roughness={.7} /></mesh>;
}

export function Desk({at, w = 1.6, color = '#7A5232'}: {at: V; w?: number; color?: string}) {
  return <group position={at}>
    <Block at={[0, .74, 0]} size={[w, .07, .6]} color={color} />
    {[-1, 1].map(s => <Block key={s} at={[s * (w / 2 - .06), .36, 0]} size={[.08, .72, .54]} color={color} />)}
    <Block at={[0, .5, .26]} size={[w - .2, .4, .03]} color={color} />
  </group>;
}
/** A monitor on a stand showing a drawing. */
export function Monitor({at, svg, s = 1, glow = '#5CFFA0'}: {at: V; svg: string; s?: number; glow?: string}) {
  return <group position={at} scale={s}>
    <Pole at={[0, .06, -.05]} r={.03} h={.14} color="#22252e" />
    <Block at={[0, .01, -.02]} size={[.3, .025, .18]} color="#22252e" />
    <Block at={[0, .35, -.04]} size={[.86, .6, .05]} color="#14161d" />
    <Card svg={svg} at={[0, .35, .01]} s={1.28} />
    <Glow at={[0, .35, .15]} size={1.5} color={glow} strength={.28} />
  </group>;
}
export function Printer({at, shake = 0, t = 0}: {at: V; shake?: number; t?: number}) {
  return <group position={[at[0] + Math.sin(t * 55) * shake * .025, at[1] + Math.abs(Math.sin(t * 41)) * shake * .02, at[2]]} rotation={[0, 0, Math.sin(t * 47) * shake * .05]}>
    <Block at={[0, .17, 0]} size={[.72, .32, .46]} color="#D9D6CC" />
    <Block at={[0, .35, -.04]} size={[.62, .06, .36]} color="#8A8A92" />
    <Block at={[0, .47, -.2]} size={[.5, .28, .03]} color="#F4F4F4" turn={[-.25, 0, 0]} />
    <Block at={[0, .1, .235]} size={[.5, .04, .02]} color="#33353c" />
    <mesh position={[.24, .26, .235]}><sphereGeometry args={[.028, 12, 10]} /><meshBasicMaterial color={shake > 0 ? '#FF2A1E' : '#3DFF6A'} toneMapped={false} /></mesh>
  </group>;
}
export function Mug({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <Pole at={[0, .08, 0]} r={.07} top={.08} h={.16} color="#E8503A" />
    <mesh position={[.09, .08, 0]}><torusGeometry args={[.045, .015, 8, 20]} /><meshStandardMaterial color="#E8503A" /></mesh>
    {[0, 1, 2].map(i => {const u = (t * .55 + i / 3) % 1; return <Cloud key={i} at={[Math.sin(t * 2 + i * 2) * .04, .2 + u * .38, .02]} size={.05 + u * .1} strength={.65 * (1 - u)} />;})}
  </group>;
}
/** A round table for a casino, with a wheel that turns and stacks of chips. */
export function Wheel({at, t, s = 1}: {at: V; t: number; s?: number}) {
  return <group position={at} scale={s} rotation={[0, t * 2.4, 0]}>
    <Pole at={[0, 0, 0]} r={.46} h={.07} color="#6A3A1A" sides={48} />
    {Array.from({length: 18}, (_, i) => <mesh key={i} position={[0, .042, 0]} rotation={[-Math.PI / 2, 0, i / 18 * 6.283]}><circleGeometry args={[.4, 3, 0, 6.283 / 18]} /><meshStandardMaterial color={i % 2 ? '#C8201C' : '#17171C'} /></mesh>)}
    <Pole at={[0, .08, 0]} r={.12} top={.04} h={.1} color="#F2C14E" metal={.7} rough={.3} />
    <mesh position={[.33, .08, 0]}><sphereGeometry args={[.035, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
  </group>;
}
export function Chips({at, n, color}: {at: V; n: number; color: string}) {
  return <group position={at}>{Array.from({length: n}, (_, i) => <Pole key={i} at={[Math.sin(i * 5) * .006, .018 + i * .028, 0]} r={.075} h={.022} color={i % 3 === 2 ? '#F4F1E8' : color} sides={24} />)}</group>;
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
