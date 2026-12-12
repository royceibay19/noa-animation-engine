// The small 3D basics every part uses: points, easing, camera, steam, boxes and heaps.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, PerspectiveCamera} from 'three';

export type V = [number, number, number];
export const clamp = (u: number) => Math.max(0, Math.min(1, u));
export const ease = (u: number) => {const v = clamp(u); return v * v * (3 - 2 * v);};
/** 0 before `from`, 1 after `from + length`, smooth in between. */
export const ramp = (t: number, from: number, length = .4) => ease((t - from) / length);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export function Camera({pos, look, fov, before}: {pos: [number, number, number]; look: [number, number, number]; fov: number; before?: {pos: [number, number, number]; look: [number, number, number]}}) {
  const {camera} = useThree(); const c = camera as PerspectiveCamera;
  c.position.set(...pos); if (c.fov !== fov) {c.fov = fov; c.updateProjectionMatrix();}
  c.lookAt(...look); c.updateMatrixWorld();
  c.userData.focus = Math.hypot(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]); c.userData.before = before; return null;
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
/** A heap of sugar with grains on it. */
export function Heap({at, r, color, grain}: {at: V; r: number; color: string; grain: string}) {
  return <group position={at}>
    <mesh position={[0, r * .3, 0]} castShadow><coneGeometry args={[r, r * .6, 40]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
    {Array.from({length: 90}, (_, i) => {const u = ((i * 37) % 90) / 90, a = i * 2.4, d = r * u;
      return <mesh key={i} position={[Math.cos(a) * d, r * .6 * (1 - u) + .006, Math.sin(a) * d]} rotation={[i, i * 2, i * 3]}><boxGeometry args={[r * .07, r * .07, r * .07]} /><meshStandardMaterial color={i % 3 ? color : grain} roughness={.5} /></mesh>;})}
  </group>;
}
