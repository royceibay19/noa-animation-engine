// Three more cover pictures to choose from. Each has money, a yellow arrow and all six characters.
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {Person, Bills, Coin, FONT} from './Thumbnail';
import type {Standing} from './Thumbnail';

const useK = () => useVideoConfig().width / 540;
const Flat = ({children}: {children: React.ReactNode}) => {
  const {width, height} = useVideoConfig();
  return <svg viewBox="0 0 540 960" width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}>{children}</svg>;
};
const Arrow = ({d}: {d: string}) => <path d={d} fill="#FFE100" stroke="#111" strokeWidth={9} strokeLinejoin="round" />;
/** A fat straight arrow pointing down, with its tip at (x, y). */
const down = (x: number, y: number, s = 1) => `M ${x - 34 * s} ${y - 150 * s} L ${x + 34 * s} ${y - 150 * s} L ${x + 34 * s} ${y - 70 * s} L ${x + 78 * s} ${y - 70 * s} L ${x} ${y} L ${x - 78 * s} ${y - 70 * s} L ${x - 34 * s} ${y - 70 * s} Z`;
const Words = ({top, size, color = '#fff', children}: {top: number; size: number; color?: string; children: React.ReactNode}) => {
  const k = useK();
  return <div style={{position: 'absolute', left: 0, right: 0, top: top * k, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: size * k, lineHeight: 1.02,
    color, WebkitTextStroke: `${size * k * .17}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${6 * k}px 0 rgba(0,0,0,.5)`}}>{children}</div>;
};
const People = ({list}: {list: Standing[]}) => {const k = useK(); return <>{list.map((p, i) => <Person key={i} p={p} k={k} />)}</>;};

/** 1: Jun's shocked face, huge, on a red burst. */
export function ChoiceSahod() {
  const rays = Array.from({length: 20}, (_, i) => {
    const a = i * Math.PI / 10, b = a + Math.PI / 20, at = (r: number) => `${270 + Math.cos(r) * 900} ${520 + Math.sin(r) * 900}`;
    return <path key={i} d={`M 270 520 L ${at(a)} L ${at(b)} Z`} fill="#F0452B" />;
  });
  return <AbsoluteFill style={{background: '#B8150F'}}>
    <Flat>
      {rays}
      <Bills x={118} y={330} turn={-16} color="#3FA34D" />
      <Bills x={150} y={370} turn={8} color="#E0A62B" />
      <Coin x={62} y={415} /><Coin x={238} y={405} />
      <Arrow d="M 520 225 C 515 300 465 340 400 335 L 402 296 L 272 352 L 390 430 L 392 390 C 490 398 548 325 520 225 Z" />
    </Flat>
    <People list={[{who: 'jun', x: 290, feet: 1250, tall: 900, face: 'shocked', does: 'shrug'}]} />
    <People list={[
      {who: 'liza', x: 60, feet: 962, tall: 300, face: 'worried', does: 'think'},
      {who: 'bea', x: 165, feet: 975, tall: 330, face: 'happy', does: 'jump'},
      {who: 'noa', x: 275, feet: 978, tall: 290, face: 'shocked', does: 'talk'},
      {who: 'nena', x: 385, feet: 970, tall: 300, face: 'happy', does: 'idle'},
      {who: 'rico', x: 480, feet: 962, tall: 290, face: 'happy', does: 'idle'},
    ]} />
    <Words top={30} size={78} color="#FFE100">UBOS ANG<br />SAHOD?!</Words>
  </AbsoluteFill>;
}

/** 2: before and after, split in two. */
export function ChoiceKulang() {
  return <AbsoluteFill style={{background: '#000'}}>
    <Flat>
      <rect width={540} height={480} fill="#39B54A" />
      <rect y={480} width={540} height={480} fill="#2B2150" />
      <rect y={474} width={540} height={12} fill="#fff" />
      <Bills x={410} y={250} turn={-12} color="#2F8FD0" />
      <Bills x={420} y={300} turn={9} color="#E0A62B" />
      <Bills x={400} y={345} turn={-3} color="#3FA34D" />
      <Coin x={320} y={385} /><Coin x={488} y={390} />
    </Flat>
    <People list={[
      {who: 'liza', x: 190, feet: 472, tall: 290, face: 'happy', does: 'idle'},
      {who: 'jun', x: 85, feet: 480, tall: 330, face: 'happy', does: 'jump'},
      {who: 'bea', x: 262, feet: 478, tall: 300, face: 'happy', does: 'jump'},
      {who: 'nena', x: 335, feet: 945, tall: 330, face: 'happy', does: 'idle'},
      {who: 'rico', x: 470, feet: 945, tall: 330, face: 'happy', does: 'point'},
      {who: 'jun', x: 100, feet: 962, tall: 370, face: 'sad', does: 'think'},
      {who: 'noa', x: 228, feet: 968, tall: 330, face: 'shocked', does: 'shrug'},
    ]} />
    <Flat><Arrow d={down(452, 530, .85)} /></Flat>
    <Words top={20} size={86}>₱15,000</Words>
    <Words top={112} size={36}>ANG SAHOD...</Words>
    <Words top={538} size={66} color="#FF5A4D">KULANG PA?!</Words>
  </AbsoluteFill>;
}

/** 3: the online loan on a giant phone. */
export function ChoicePindot() {
  const k = useK();
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 42%, #8B4BE0 0%, #2A0F55 75%)'}}>
    <Flat>
      <rect x={140} y={232} width={260} height={440} rx={36} fill="#111" />
      <rect x={154} y={252} width={232} height={400} rx={20} fill="#F4F1FF" />
      <rect x={228} y={262} width={84} height={14} rx={7} fill="#111" />
      <Bills x={270} y={380} turn={-8} color="#3FA34D" />
      <Bills x={270} y={425} turn={6} color="#E0A62B" />
      <Coin x={190} y={470} /><Coin x={352} y={465} />
      <rect x={180} y={535} width={180} height={64} rx={32} fill="#FF3B30" stroke="#111" strokeWidth={6} />
      <text x={270} y={578} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">PINDOT!</text>
    </Flat>
    <People list={[
      {who: 'liza', x: 72, feet: 640, tall: 320, face: 'worried', does: 'think'},
      {who: 'rico', x: 470, feet: 645, tall: 320, face: 'happy', does: 'idle'},
      {who: 'nena', x: 62, feet: 955, tall: 330, face: 'happy', does: 'idle'},
      {who: 'jun', x: 190, feet: 970, tall: 370, face: 'shocked', does: 'shrug'},
      {who: 'noa', x: 345, feet: 972, tall: 340, face: 'shocked', does: 'talk'},
      {who: 'bea', x: 478, feet: 960, tall: 360, face: 'happy', does: 'jump'},
    ]} />
    <Flat><Arrow d="M 535 470 C 540 540 495 590 435 590 L 436 626 L 352 568 L 440 512 L 438 548 C 482 548 505 520 495 470 Z" /></Flat>
    <Words top={36} size={58} color="#FFE100">ISANG<br />PINDOT LANG</Words>
    <div style={{position: 'absolute', left: 0, right: 0, top: 172 * k, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 30 * k, color: '#fff'}}>...tapos utang na!</div>
  </AbsoluteFill>;
}
