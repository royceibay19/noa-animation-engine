// Flat drawings standing in the 3D world, soft glows, and the flying camera.
import React, {useEffect, useMemo} from 'react';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide, AdditiveBlending} from 'three';
import {Camera, ease, mix} from './base3d.tsx';
import type {V} from './base3d.tsx';
import {FOV} from '../lib/frame.ts';

/** A flat drawing standing in the 3D world. `s` = its height; the picture is two thirds as wide. */
export function Card({svg, at, s, turn = 0, shadow = false, opacity = 1, tint, detail = 1}: {svg: string; at: V; s: number; turn?: number; shadow?: boolean; opacity?: number; /** The colour of the light on it. */ tint?: string; /** 2: drawn with twice the dots, for close-ups. */ detail?: number}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800 * detail; c.height = 1200 * detail; return c;}, [detail]);
  const map = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('drawing'), img = new Image();
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    img.onload = () => {if (done) return; const x = canvas.getContext('2d')!; x.clearRect(0, 0, canvas.width, canvas.height); x.drawImage(img, 0, 0, canvas.width, canvas.height); map.needsUpdate = true; finish();};
    img.onerror = () => cancelRender(new Error('could not draw'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, map]);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={at} rotation={[0, 0, turn]} castShadow={shadow}><planeGeometry args={[s * 2 / 3, s]} />
    <meshBasicMaterial map={map} color={tint} transparent alphaTest={opacity < 1 ? .02 : .4} opacity={opacity} side={DoubleSide} toneMapped={false} /></mesh>;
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
export function flyAt(t: number, stops: Stop[], sway = 1) {
  let i = 0;
  while (i + 2 < stops.length && t >= stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1] ?? a, k = ease((t - a[0]) / Math.max(.001, b[0] - a[0]));
  const between = (p: V, q: V) => p.map((v, j) => mix(v, q[j], k)) as V;
  const pos = between(a[1], b[1]);
  return {pos: [pos[0] + Math.sin(t * .7) * .035 * sway, pos[1] + Math.sin(t * .9) * .025 * sway, pos[2]] as V, look: between(a[2], b[2])};
}
export function Fly({t, stops, sway}: {t: number; stops: Stop[]; sway?: number}) {
  return <Camera {...flyAt(t, stops, sway)} fov={FOV} />;
}
