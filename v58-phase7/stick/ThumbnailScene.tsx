// Cover picture taken from the loan shop scene: sky, shop and ground, 3D peso money, a white-and-yellow title
// with a thin black edge, and a small arrow from the title to the money.
import React, {useMemo} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {CanvasTexture, SRGBColorSpace} from 'three';
import {Stage, Camera, Light} from './StickScene';
import {Barangay} from './BarangaySet';
import {BlueSky, SkyThings} from './SceneryView';
import {Person, FONT} from './Thumbnail';
import type {Standing} from './Thumbnail';
import {SPOTS} from './barangay.ts';

const CAST: Standing[] = [
  {who: 'nena', x: 78, feet: 850, tall: 300, face: 'happy', does: 'idle'},
  {who: 'liza', x: 270, feet: 838, tall: 290, face: 'worried', does: 'think'},
  {who: 'rico', x: 450, feet: 850, tall: 295, face: 'happy', does: 'point'},
  {who: 'jun', x: 138, feet: 945, tall: 330, face: 'shocked', does: 'shrug'},
  {who: 'noa', x: 300, feet: 955, tall: 330, face: 'shocked', does: 'talk'},
  {who: 'bea', x: 448, feet: 942, tall: 340, face: 'happy', does: 'jump'},
];

/** The face of a bill or coin, painted on a canvas. */
function useFace(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  return useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    draw(canvas.getContext('2d')!);
    const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
}
const peso = (c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) => {
  c.fillStyle = color; c.font = `900 ${size}px "Arial Black", Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₱', x, y);
};

type Place = {at: [number, number, number]; turn: [number, number, number]};
/** A thick bundle of notes with a paper band round it. */
function Bundle({at, turn, color, dark, value}: Place & {color: string; dark: string; value: string}) {
  const face = useFace(512, 256, c => {
    c.fillStyle = color; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(20, 20, 472, 216);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(256, 128, 76, 0, 7); c.fill();
    peso(c, 256, 134, 112, dark);
    c.fillStyle = '#fff'; c.font = '900 52px "Arial Black", Arial'; c.textAlign = 'center';
    c.fillText(value, 100, 70); c.fillText(value, 412, 190);
  });
  return <group position={at} rotation={turn}>
    {/* the stack of notes: thin slabs, alternating shades, so the edge reads as many sheets */}
    {Array.from({length: 7}, (_, i) => <mesh key={i} position={[(i % 2) * 2 - 1, (i % 3) - 1, i * 6 - 18]}>
      <boxGeometry args={[180, 90, 5]} /><meshStandardMaterial color={i % 2 ? '#e9efdf' : color} />
    </mesh>)}
    <mesh position={[0, 0, 26]}><planeGeometry args={[180, 90]} /><meshStandardMaterial map={face} /></mesh>
    <mesh position={[48, 0, 5]}><boxGeometry args={[24, 94, 50]} /><meshStandardMaterial color="#fff3c4" /></mesh>
  </group>;
}
/** A thick gold coin. */
function Coin3D({at, turn}: Place) {
  const face = useFace(256, 256, c => {
    c.fillStyle = '#ffcb2e'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#b97f00'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.stroke();
    peso(c, 128, 136, 132, '#8a5d00');
  });
  return <group position={at} rotation={turn}>
    <mesh rotation={[0, 0, 0]}><cylinderGeometry args={[32, 32, 14, 40]} />
      <meshStandardMaterial attach="material-0" color="#d99a08" metalness={.35} roughness={.4} />
      <meshStandardMaterial attach="material-1" color="#ffcb2e" metalness={.35} roughness={.4} />
      <meshStandardMaterial attach="material-2" color="#d99a08" metalness={.35} roughness={.4} />
    </mesh>
    <mesh position={[0, 7.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[31, 40]} /><meshStandardMaterial map={face} /></mesh>
  </group>;
}

/** The money on its own clear 3D layer. Positions are in picture pixels (540 x 960). */
function Money() {
  const {width, height} = useVideoConfig();
  const p = (x: number, y: number, z = 0): [number, number, number] => [x - 270, 480 - y, z];
  const face = Math.PI / 2;   // turns a coin to face the viewer
  return <ThreeCanvas width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}
    camera={{fov: 30, near: 10, far: 6000, position: [0, 0, 480 / Math.tan(15 * Math.PI / 180)]}}>
    <ambientLight intensity={1.9} />
    <directionalLight position={[-400, 600, 700]} intensity={1.8} />
    {/* a little smaller and lower than drawn, so the shop sign stays readable above it */}
    <group position={[-5, -50, 0]} scale={.84}>
    <Bundle at={p(150, 462, -30)} turn={[-.45, .5, .26]} color="#2f8fd0" dark="#0d3d63" value="1000" />
    <Bundle at={p(325, 458, -40)} turn={[-.4, -.55, -.24]} color="#d9534a" dark="#6e1712" value="50" />
    <Bundle at={p(238, 428, 30)} turn={[-.6, .25, -.06]} color="#e6a823" dark="#6b4700" value="500" />
    <Bundle at={p(232, 500, 90)} turn={[-.65, -.3, .05]} color="#3fa34d" dark="#12421b" value="200" />
    <Coin3D at={p(104, 530, 90)} turn={[face - .35, 0, .45]} />
    <Coin3D at={p(150, 556, 130)} turn={[face + .25, 0, -.2]} />
    <Coin3D at={p(338, 538, 110)} turn={[face - .3, 0, -.5]} />
    <Coin3D at={p(376, 496, 70)} turn={[face + .2, 0, .3]} />
    <Coin3D at={p(76, 414, 110)} turn={[face - .6, 0, .8]} />
    </group>
  </ThreeCanvas>;
}

/** One line of the title: white on top, yellow along the bottom, thin black edge. */
function Line({text, y, size}: {text: string; y: number; size: number}) {
  const id = `ink-${y}`;
  return <>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y - size * .73} y2={y}>
      <stop offset=".70" stopColor="#ffffff" /><stop offset=".76" stopColor="#FFE100" />
    </linearGradient>
    <text x={270} y={y + 7} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={size} fill="#000" opacity={.4}>{text}</text>
    <text x={270} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={size} fill={`url(#${id})`}
      stroke="#000" strokeWidth={size * .1} strokeLinejoin="round" paintOrder="stroke fill">{text}</text>
  </>;
}

export function ThumbnailScene() {
  const {width, height} = useVideoConfig(), k = width / 540;
  const layer: React.CSSProperties = {position: 'absolute', left: 0, top: 0};
  return <AbsoluteFill style={{background: '#000'}}>
    <Stage time="sunny" width={width} height={height}>
      <Camera pos={[0, 2.1, 7.8]} look={[0, 1.93, -1.2]} fov={38} />
      <BlueSky />
      <SkyThings t={4} />
      <Light time="sunny" x={0} z={0} />
      <group position={[-SPOTS.booth.x, 0, 0]}><Barangay t={2} camX={SPOTS.booth.x} hide={['noa', 'jun', 'liza', 'bea', 'nena', 'rico']} /></group>
    </Stage>
    {/* soft shadows so the cast stands on the ground */}
    <svg viewBox="0 0 540 960" width={width} height={height} style={layer}>
      {CAST.map(p => <ellipse key={p.who} cx={p.x} cy={p.feet - 4} rx={p.tall * .17} ry={p.tall * .033} fill="#000" opacity={.3} />)}
    </svg>
    <Money />
    {CAST.map(p => <Person key={p.who} p={p} k={k} />)}
    <svg viewBox="0 0 540 960" width={width} height={height} style={layer}>
      <Line text="MALIIT" y={128} size={112} />
      <Line text="LANG?" y={240} size={112} />
      {/* small arrow: starts under the title and points at the money */}
      <path d="M 470 250 C 491 325 476 385 427 426 L 417 413 L 398 462 L 449 453 L 439 441 C 495 396 510 320 488 245 Z"
        fill="#FFE100" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
    </svg>
  </AbsoluteFill>;
}
