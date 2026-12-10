// Shared pieces for the six scenes: the approved Noa V1.7 drawing on a panel, camera moves, food and steam.
import React, {useMemo} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CanvasTexture} from 'three';
import {Noa2D} from '../../noa-engine/src/characters/noa/Noa2D';   // read only: the official Noa V1.7
import type {CastProfile} from '../../noa-engine/src/characters/noa/Noa2D';
import {Camera, NoaPanel} from '../v58-phase7/stick/StickScene';

export type V = [number, number, number];
export const clamp = (u: number) => Math.max(0, Math.min(1, u));
export const ease = (u: number) => {const v = clamp(u); return v * v * (3 - 2 * v);};
/** 0 before `from`, 1 after `from + length`, smooth in between. */
export const ramp = (t: number, from: number, length = .4) => ease((t - from) / length);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The camera travels smoothly through [time, position, look-at] points. */
export function Move({t, keys}: {t: number; keys: [number, V, V][]}) {
  let i = 0;
  while (i + 2 < keys.length && t >= keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1] ?? keys[i]], k = ease((t - a[0]) / Math.max(.001, b[0] - a[0]));
  const between = (p: V, q: V) => p.map((v, j) => mix(v, q[j], k)) as V;
  return <Camera pos={between(a[1], b[1])} look={between(a[2], b[2])} fov={38} />;
}

type NoaProps = React.ComponentProps<typeof Noa2D>;
/** The drawing as text, with anything he holds drawn on top (drawing space is 400 x 600). */
export const drawing = (p: NoaProps, extra = '') => renderToStaticMarkup(<Noa2D {...p} />)
  .replace('width="100%" height="100%"', 'width="800" height="1200"').replace(/<\/svg>$/, extra + '</svg>');
export function Figure({at, svg, scale = 1, tilt = 0}: {at: V; svg: string; scale?: number; tilt?: number}) {
  return <group position={at} scale={scale} rotation={[0, 0, tilt]}><NoaPanel svg={svg} /></group>;
}
export function Noa({at, t, extra, scale, ...p}: NoaProps & {at: V; t: number; extra?: string; scale?: number}) {
  return <Figure at={at} scale={scale} svg={drawing({frame: Math.round(t * 30), fps: 30, ...p}, extra)} />;
}
export const person = (name: string, shirt: string, hair: CastProfile['hair'] = 'short', skin = '#B98058'): CastProfile =>
  ({name, skin, hairColor: '#262323', shirt, trimColor: shirt, hair, head: 'round', eyes: 'round', glasses: false, height: .94});
/** A woven salakot, drawn over the head. */
export const SALAKOT = '<path d="M60 84 Q200 -46 340 84 Q200 112 60 84 Z" fill="#C99A4B" stroke="#1C1818" stroke-width="7" stroke-linejoin="round"/><path d="M200 22 L120 88 M200 22 L200 96 M200 22 L280 88" stroke="#8A6428" stroke-width="4"/><circle cx="200" cy="22" r="9" fill="#8A6428"/>';

/** A skewer of caramelised saba, from the hand at (x, y) toward (tx, ty). `left` = how many bananas are not eaten yet. */
export function skewer(x: number, y: number, tx: number, ty: number, left = 2): string {
  const a = Math.atan2(ty - y, tx - x) * 180 / Math.PI, len = Math.hypot(tx - x, ty - y);
  const banana = (d: number) => `<ellipse cx="${d}" cy="0" rx="30" ry="19" fill="#C8700A" stroke="#1C1818" stroke-width="5"/><path d="M${d - 18} -8 Q${d} -14 ${d + 16} -7" stroke="#FFD56B" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${x},${y}) rotate(${a})"><path d="M-22 0 H${len}" stroke="#C9A66B" stroke-width="8" stroke-linecap="round"/>${left > 1 ? banana(len - 8) : ''}${left > 0 ? banana(len - 62) : ''}</g>`;
}

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
/** Soft puffs that rise and fade: steam, smoke, dust. */
export function Puffs({t, at, n = 14, spread = .4, rise = 1.2, size = .35, color = '#ffffff', strength = .5, speed = .4}: {t: number; at: V; n?: number; spread?: number; rise?: number; size?: number; color?: string; strength?: number; speed?: number}) {
  const map = useMemo(softDot, []);
  return <group position={at}>{Array.from({length: n}, (_, i) => {
    const u = (t * speed + i / n) % 1, x = Math.sin(i * 7.3) * spread * .5 + Math.sin(t + i) * .05;
    return <sprite key={i} position={[x, u * rise, Math.cos(i * 4.1) * spread * .4]} scale={size * (.5 + u)}>
      <spriteMaterial map={map} color={color} transparent opacity={strength * Math.sin(Math.PI * u)} depthWrite={false} /></sprite>;
  })}</group>;
}

export function Box({at, size, color, turn}: {at: V; size: V; color: string; turn?: V}) {
  return <mesh position={at} rotation={turn} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.85} /></mesh>;
}
export function Rod({at, r, h, color, turn, top, sides = 24}: {at: V; r: number; h: number; color: string; turn?: V; top?: number; sides?: number}) {
  return <mesh position={at} rotation={turn} castShadow receiveShadow><cylinderGeometry args={[top ?? r, r, h, sides]} /><meshStandardMaterial color={color} roughness={.75} /></mesh>;
}
export function Ground({color, y = 0}: {color: string; y?: number}) {
  return <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color={color} roughness={1} /></mesh>;
}
/** A heap of sugar with grains on it. */
export function Heap({at, r, color, grain}: {at: V; r: number; color: string; grain: string}) {
  return <group position={at}>
    <mesh position={[0, r * .3, 0]} castShadow><coneGeometry args={[r, r * .6, 40]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
    {Array.from({length: 90}, (_, i) => {const u = ((i * 37) % 90) / 90, a = i * 2.4, d = r * u;
      return <mesh key={i} position={[Math.cos(a) * d, r * .6 * (1 - u) + .006, Math.sin(a) * d]} rotation={[i, i * 2, i * 3]}><boxGeometry args={[r * .07, r * .07, r * .07]} /><meshStandardMaterial color={i % 3 ? color : grain} roughness={.5} /></mesh>;})}
  </group>;
}
