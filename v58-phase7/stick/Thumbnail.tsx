// The cover picture: a big pile of money, a yellow arrow pointing at it, and the whole cast.
import React from 'react';
import {AbsoluteFill, Img, useVideoConfig} from 'remotion';
import {Stage, Camera, Light} from './StickScene';
import {Barangay} from './BarangaySet';
import {BlueSky} from './SceneryView';
import {noaSvg, NOA_DESIGN, PEOPLE} from './noa.ts';
import type {Who, Face} from './noa.ts';
import {poseFor} from './acting.ts';
import type {Gesture} from './acting.ts';
import {SPOTS} from './barangay.ts';

export const FONT = "Montserrat, 'Arial Black', Arial, sans-serif";
/** Where each person stands: middle of their feet on the 540 x 960 picture, and how tall their drawing is. Back row first. */
const CAST: {who: Who; x: number; feet: number; tall: number; face: Face; does: Gesture}[] = [
  {who: 'nena', x: 92, feet: 790, tall: 390, face: 'happy', does: 'idle'},
  {who: 'rico', x: 428, feet: 790, tall: 380, face: 'happy', does: 'point'},
  {who: 'liza', x: 270, feet: 760, tall: 370, face: 'worried', does: 'think'},
  {who: 'jun', x: 130, feet: 958, tall: 430, face: 'shocked', does: 'shrug'},
  {who: 'bea', x: 450, feet: 955, tall: 440, face: 'happy', does: 'jump'},
  {who: 'noa', x: 292, feet: 975, tall: 440, face: 'shocked', does: 'talk'},
];

export type Standing = {who: Who; x: number; feet: number; tall: number; face: Face; does: Gesture; prop?: string};
export function Person({p, k}: {p: Standing; k: number}) {
  const size = p.who === 'noa' ? 1 : PEOPLE[p.who].size;
  const tall = p.tall * size, wide = tall * 2 / 3;
  const svg = noaSvg({design: NOA_DESIGN, who: p.who, view: 'front', face: p.face, facing: 1, pose: poseFor(p.does, 'front', 1, .4), mouthOpen: p.face === 'shocked' ? .7 : 0, prop: p.prop});
  return <Img src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)}
    style={{position: 'absolute', left: (p.x - wide / 2) * k, top: (p.feet - tall * .937) * k, width: wide * k, height: tall * k, filter: `drop-shadow(0 0 ${3 * k}px #fff) drop-shadow(0 ${6 * k}px ${8 * k}px rgba(0,0,0,.45))`}} />;
}

/** A cartoon bundle of bills. */
export const Bills = ({x, y, turn, color}: {x: number; y: number; turn: number; color: string}) => <g transform={`translate(${x} ${y}) rotate(${turn})`}>
  {[14, 7, 0].map(d => <rect key={d} x={-80} y={-38 + d} width={160} height={76} rx={8} fill={color} stroke="#10240f" strokeWidth={5} />)}
  <rect x={-66} y={-26} width={132} height={52} rx={6} fill="none" stroke="#fff" strokeWidth={3} opacity={.8} />
  <circle r={22} fill="#fff" />
  <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#10240f">₱</text>
</g>;
export const Coin = ({x, y}: {x: number; y: number}) => <g transform={`translate(${x} ${y})`}>
  <circle r={26} fill="#FFC933" stroke="#6b4a00" strokeWidth={5} />
  <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#6b4a00">₱</text>
</g>;

export function Thumbnail() {
  const {width, height} = useVideoConfig(), k = width / 540;
  return <AbsoluteFill style={{background: '#000'}}>
    <div style={{filter: `blur(${3 * k}px) brightness(.8)`, transform: 'scale(1.03)'}}>
      <Stage time="sunny" width={width} height={height}>
        <Camera pos={[0, 2.35, 6.3]} look={[0, 1.35, -1.2]} fov={38} />
        <BlueSky />
        <Light time="sunny" x={0} z={0} />
        <group position={[-SPOTS.store.x, 0, 0]}><Barangay t={2} camX={SPOTS.store.x} hide={['noa', 'jun', 'liza', 'bea', 'nena', 'rico']} /></group>
      </Stage>
    </div>
    <svg viewBox="0 0 540 960" width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}>
      {/* glow behind the money */}
      <defs><radialGradient id="glow"><stop offset="0" stopColor="#fff7b0" stopOpacity={.95} /><stop offset="1" stopColor="#fff7b0" stopOpacity={0} /></radialGradient></defs>
      <ellipse cx={220} cy={365} rx={240} ry={150} fill="url(#glow)" />
      <Bills x={130} y={375} turn={-18} color="#3FA34D" />
      <Bills x={300} y={382} turn={15} color="#2F8FD0" />
      <Bills x={212} y={335} turn={-4} color="#E0A62B" />
      <Bills x={215} y={410} turn={3} color="#3FA34D" />
      <Coin x={70} y={438} /><Coin x={118} y={455} /><Coin x={325} y={450} /><Coin x={365} y={420} />
      {/* the yellow arrow, from the top right down to the money */}
      <path d="M 520 215 C 520 285 475 325 420 335 L 414 296 L 322 366 L 436 428 L 429 389 C 505 376 545 305 520 215 Z"
        fill="#FFE100" stroke="#111" strokeWidth={9} strokeLinejoin="round" />
    </svg>
    {CAST.map(p => <Person key={p.who} p={p} k={k} />)}
    <div style={{position: 'absolute', left: 0, right: 0, top: 36 * k, textAlign: 'center', fontFamily: FONT, fontWeight: 900, lineHeight: 1.02, paintOrder: 'stroke fill', textShadow: `0 ${7 * k}px 0 rgba(0,0,0,.5)`}}>
      <div style={{fontSize: 92 * k, color: '#FFE100', WebkitTextStroke: `${16 * k}px #111`, paintOrder: 'stroke fill'}}>MALIIT<br />LANG?</div>
    </div>
  </AbsoluteFill>;
}
