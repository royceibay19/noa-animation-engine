// Two sample pictures of the new look, for approval before the whole video is built:
// "Candle" = the reveal moment at night, "Faces" = the characters and their expressions.
import React, {useEffect, useMemo} from 'react';
import {AbsoluteFill, delayRender, continueRender, cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide, AdditiveBlending} from 'three';
import {Camera, Sky} from '../v58-phase7/stick/StickScene';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {toonSvg, toonShapes, NIGHT} from './toon.ts';
import type {Face, Who, Arms} from './toon.ts';

/** A flat drawing standing in the 3D world. */
function Card({svg, at, size, glow = false}: {svg: string; at: V; size: [number, number]; glow?: boolean}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; return c;}, []);
  const map = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('drawing'), img = new Image();
    img.onload = () => {const x = canvas.getContext('2d')!; x.clearRect(0, 0, 1200, 1800); x.drawImage(img, 0, 0, 1200, 1800); map.needsUpdate = true; continueRender(handle);};
    img.onerror = () => cancelRender(new Error('could not draw'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }, [svg]);
  return <mesh position={at} castShadow={!glow}><planeGeometry args={size} /><meshBasicMaterial map={map} transparent alphaTest={glow ? 0 : .5} side={DoubleSide} toneMapped={false} /></mesh>;
}

/** A soft round glow that adds light to whatever is behind it. */
function Glow({at, size, color, strength}: {at: V; size: number; color: string; strength: number}) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  }, []);
  return <sprite position={at} scale={size}><spriteMaterial map={map} color={color} transparent opacity={strength} depthWrite={false} blending={AdditiveBlending} /></sprite>;
}

/** The egg held to the light: glowing shell, veins like tree branches, and the dark shadow inside. */
const EGG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">
<defs><radialGradient id="e" cx=".5" cy=".58" r=".62"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".45" stop-color="#FFB53A"/><stop offset="1" stop-color="#B8480C"/></radialGradient></defs>
<path d="M200 40 C310 40 380 240 380 350 C380 480 300 560 200 560 C100 560 20 480 20 350 C20 240 90 40 200 40 Z" fill="url(#e)" stroke="#241612" stroke-width="12"/>
<g fill="none" stroke="#8E1B0E" stroke-linecap="round" opacity=".9">
<path d="M210 350 C190 290 150 270 130 200 M160 262 C120 260 100 230 72 230 M142 222 C150 190 135 160 142 132 M120 250 C100 280 78 290 60 320" stroke-width="9"/>
<path d="M230 340 C260 290 250 230 290 190 M258 262 C300 262 320 240 345 245 M268 218 C250 180 262 150 245 120 M300 262 C310 300 340 320 352 355" stroke-width="8"/>
<path d="M170 400 C130 410 110 450 80 455 M125 428 C130 460 115 485 125 510 M245 410 C280 430 285 470 325 485 M276 450 C260 485 270 505 255 530" stroke-width="7"/>
</g>
<path d="M205 305 C275 295 300 365 262 410 C235 445 165 445 150 395 C135 345 160 312 205 305 Z" fill="#3A1206" opacity=".9"/>
<circle cx="238" cy="345" r="17" fill="#150502"/>
<path d="M92 190 Q112 120 165 88" fill="none" stroke="#FFF6D8" stroke-width="16" stroke-linecap="round" opacity=".75"/>
</svg>`;

function Basket({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Rod at={[0, .16, 0]} r={.25} top={.33} h={.32} color="#8C5E28" />
    {[.06, .15, .24, .32].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[.255 + y * .25, .016, 8, 36]} /><meshStandardMaterial color="#B98A45" /></mesh>)}
    <Rod at={[0, .32, 0]} r={.31} h={.02} color="#C9A15A" />
    {Array.from({length: 11}, (_, i) => {const a = i * 2.4, r = i ? .09 + (i % 3) * .065 : 0;
      return <mesh key={i} position={[Math.cos(a) * r, .37, Math.sin(a) * r]} scale={[.065, .085, .065]} rotation={[.5 * Math.sin(i), 0, .6 * Math.cos(i)]} castShadow><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color={i % 3 ? '#E9E4CF' : '#CFDBCB'} roughness={.55} /></mesh>;})}
  </group>;
}

function Room() {
  return <>
    <Sky color="#0E1430" />
    <hemisphereLight args={['#7F95D8', '#1A1420', .75]} />
    {/* moonlight from the window */}
    <directionalLight position={[3, 4, 1]} intensity={1.1} color="#9DB6FF" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-.0004} />
    {/* the one lamp */}
    <pointLight position={[-.5, 1.3, .75]} color="#FF9E3D" intensity={9} distance={6} castShadow shadow-bias={-.003} />
    {/* floor planks */}
    {Array.from({length: 17}, (_, i) => <Box key={i} at={[-3.2 + i * .4, -.05, 0]} size={[.385, .1, 7]} color={i % 3 ? '#6E4A30' : '#7C5536'} />)}
    {/* back wall of planks, with a window */}
    {Array.from({length: 15}, (_, i) => <Box key={i} at={[0, .12 + i * .25, -1.9]} size={[7, .235, .1]} color={i % 2 ? '#5B3E2C' : '#664632'} />)}
    <Box at={[.72, 2.25, -1.83]} size={[.72, .86, .04]} color="#243B7A" />
    <mesh position={[.84, 2.42, -1.79]}><circleGeometry args={[.15, 40]} /><meshBasicMaterial color="#F4F7FF" toneMapped={false} /></mesh>
    <Glow at={[.84, 2.42, -1.74]} size={.95} color="#9DB6FF" strength={.65} />
    {[[.72, 2.69, .8, .07], [.72, 1.81, .8, .07], [.72, 2.25, .8, .04]].map(([x, y, w, h], i) => <Box key={i} at={[x, y, -1.79]} size={[w, h, .06]} color="#2E1E14" />)}
    {[.35, .72, 1.09].map(x => <Box key={x} at={[x, 2.25, -1.79]} size={[.05, .94, .06]} color="#2E1E14" />)}
    {/* shelves of baskets */}
    {[.98, 1.85].map(y => <Box key={y} at={[-.9, y, -1.6]} size={[1.5, .07, .5]} color="#3E2818" />)}
    <Basket at={[-1.25, 1.01, -1.6]} s={.75} /><Basket at={[-.65, 1.01, -1.6]} s={.75} /><Basket at={[-.95, 1.88, -1.6]} s={.75} />
    <Basket at={[.82, 0, .15]} /><Basket at={[1.02, 0, -.7]} s={1.15} />
  </>;
}

const caption = (text: string, top = '70%') => <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
  fontWeight: 900, fontSize: 38, color: '#fff', WebkitTextStroke: '9px #000', paintOrder: 'stroke fill'}}>{text}</div>;

export function Candle() {
  return <AbsoluteFill style={{background: '#000'}}>
    <ThreeCanvas width={540} height={960} shadows camera={{fov: 38, near: .1, far: 60, position: [0, 1.6, 4.4]}}>
      <Camera pos={[0, 1.75, 4.35]} look={[0, 1.22, 0]} fov={38} />
      <Room />
      <Card svg={toonSvg({face: 'smug', arms: 'holdUp', light: NIGHT})} at={[.22, 1.02, 0]} size={[1.42, 2.13]} />
      <mesh position={[.22, .012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .45, 1]}><circleGeometry args={[.42, 32]} /><meshBasicMaterial color="#000" transparent opacity={.45} depthWrite={false} /></mesh>
      {/* the lamp on its stand, and the egg above it */}
      <Rod at={[-.5, .5, .35]} r={.05} h={1} color="#33210F" />
      <Rod at={[-.5, .04, .35]} r={.22} h={.08} color="#33210F" />
      <Rod at={[-.5, 1.07, .35]} r={.13} top={.19} h={.18} color="#7A5320" />
      <mesh position={[-.5, 1.17, .35]}><sphereGeometry args={[.09, 24, 16]} /><meshBasicMaterial color="#FFF2C4" toneMapped={false} /></mesh>
      <Glow at={[-.5, 1.52, .15]} size={1.75} color="#FF9A2E" strength={.8} />
      <Card svg={EGG} at={[-.5, 1.52, .4]} size={[.46, .69]} glow />
      <Glow at={[-.5, 1.2, .5]} size={.55} color="#FFD27A" strength={.9} />
    </ThreeCanvas>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 62% at 42% 46%, transparent 45%, rgba(5,6,20,.72) 100%)'}} />
    {caption('ang loob!')}
  </AbsoluteFill>;
}

const SHOW: [Who, Face, Arms, string][] = [
  ['magbabalut', 'happy', 'rest', 'Masaya'], ['magbabalut', 'think', 'chin', 'Nag-iisip'],
  ['magbabalut', 'smug', 'hips', 'Alam ko'], ['suki', 'shocked', 'cheer', 'Gulat!'],
  ['suki', 'sweat', 'rest', 'Kinakabahan'], ['bata', 'laugh', 'cheer', 'Tawa'],
];
export function Faces() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D6BC4"/><stop offset=".6" stop-color="#F4C58A"/><stop offset="1" stop-color="#B5703F"/></linearGradient></defs>
<rect width="540" height="960" fill="url(#sky)"/>
${SHOW.map(([who, face, arms, name], i) => {
    const x = 20 + (i % 2) * 260, y = 20 + Math.floor(i / 2) * 308;
    return `<rect x="${x}" y="${y}" width="240" height="294" rx="20" fill="#fff" opacity=".2"/><g transform="translate(${x + 40},${y + 14}) scale(.4)">${toonShapes({who, face, arms})}</g>`
      + `<text x="${x + 120}" y="${y + 280}" text-anchor="middle" font-family="Arial Black, Arial" font-size="24" fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke">${name}</text>`;
  }).join('')}</svg>`;
  return <AbsoluteFill dangerouslySetInnerHTML={{__html: svg}} />;
}
