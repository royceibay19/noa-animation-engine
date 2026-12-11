// Fish balls in 3D (mottled golden, like the user's picture), the pan of oil, the sauces and Boyet's cart.
import React, {useMemo} from 'react';
import {CanvasTexture, DoubleSide, SRGBColorSpace} from 'three';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Board} from '../v58-bananacue/banana.tsx';
import {BananaLeaf} from '../v58-turon/turon.tsx';
import {LeafPlate} from '../v58-turon/food.tsx';

function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const skins: CanvasTexture[] = [];
/** Patches of lighter and darker gold, as on a freshly fried fish ball. */
function skin(seed: number) {
  return skins[seed] ??= canvas(256, 128, x => {
    let s = seed * 977 + 13;
    const r = () => {s = (s * 16807) % 2147483647; return s / 2147483647;};
    x.fillStyle = '#A87716'; x.fillRect(0, 0, 256, 128);
    const colors = ['#C99A2C', '#7A4E08', '#B8871C', '#D6B041', '#663D04', '#996A10'];
    for (let i = 0; i < 150; i++) {
      x.fillStyle = colors[i % colors.length]; x.globalAlpha = .55;
      x.beginPath(); x.ellipse(r() * 256, r() * 128, 5 + r() * 17, 4 + r() * 11, r() * 3, 0, 7); x.fill();
    }
  });
}
export function Ball({at, r = .06, seed = 1, turn = 0, glow = .12}: {at: V; r?: number; seed?: number; turn?: number; glow?: number}) {
  const map = skin(seed % 4);
  return <mesh position={at} rotation={[turn, turn * 1.7 + seed, 0]} castShadow receiveShadow><sphereGeometry args={[r, 32, 24]} />
    <meshStandardMaterial map={map} bumpMap={map} bumpScale={1.2} roughness={.55} envMapIntensity={.08} emissive="#ffffff" emissiveMap={map} emissiveIntensity={glow} /></mesh>;
}
/** A bamboo stick with three fish balls, lying along x. */
export function BallStick({at, turn = 0, scale = 1, seed = 0, glow}: {at: V; turn?: number; scale?: number; seed?: number; glow?: number}) {
  return <group position={at} rotation={[0, turn, 0]} scale={scale}>
    <Rod at={[.17, 0, 0]} r={.009} h={.66} color="#E9C98A" turn={[0, 0, Math.PI / 2]} />
    {[-.14, -.02, .1].map((x, i) => <Ball key={x} at={[x, 0, 0]} r={.065} seed={seed + i} glow={glow} />)}
  </group>;
}
/** The wide pan of oil with fish balls bobbing in it. */
export function Pan({t, at}: {t: number; at: V}) {
  return <group position={at}>
    <Rod at={[0, .03, 0]} r={.25} top={.33} h={.09} color="#2a2623" sides={48} />
    <mesh position={[0, .077, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.33, .02, 10, 56]} /><meshStandardMaterial color="#5a534c" metalness={.5} roughness={.35} /></mesh>
    <mesh position={[0, .08, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.31, 48]} /><meshStandardMaterial color="#E4B23A" roughness={.2} /></mesh>
    {Array.from({length: 17}, (_, i) => {
      const a = i * 2.4, d = .25 * Math.sqrt((i + .5) / 17);
      return <Ball key={i} at={[Math.cos(a) * d, .105 + Math.sin(t * 4 + i * 1.7) * .008, Math.sin(a) * d]} r={.052} seed={i} turn={t * .5 + i} />;
    })}
    {Array.from({length: 30}, (_, i) => {
      const u = (t * (1.2 + (i % 5) * .22) + i * .37) % 1, a = i * 2.39 + 1, d = .28 * (.5 + .5 * (((i * 29) % 30) / 30));
      return <mesh key={i} position={[Math.cos(a) * d, .088, Math.sin(a) * d]} scale={.004 + .016 * u}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#FFE9A0" roughness={.15} transparent opacity={.85} /></mesh>;
    })}
  </group>;
}

const label = (lines: string[], w: number, h: number, back: string, color: string, size: number) => canvas(w, h, x => {
  x.fillStyle = back; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#3a1c05'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${size}px Arial`;
  lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.12, w - 30));
});
function Sign({at, w, h, lines, back = '#FFE14D', color = '#B01812', size = 70, px = 512}: {at: V; w: number; h: number; lines: string[]; back?: string; color?: string; size?: number; px?: number}) {
  const map = useMemo(() => label(lines, px, Math.round(px * h / w), back, color, size), []);
  return <mesh position={at}><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} side={DoubleSide} toneMapped={false} /></mesh>;
}

/** A clear jar of sauce with its name on it. */
export function Sauce({at, color, name}: {at: V; color: string; name: string}) {
  return <group position={at}>
    <Rod at={[0, .095, 0]} r={.078} h={.17} color={color} sides={32} />
    <mesh position={[0, .115, 0]}><cylinderGeometry args={[.088, .088, .23, 32, 1, true]} /><meshStandardMaterial color="#e8f4ff" transparent opacity={.28} roughness={.1} /></mesh>
    <mesh position={[0, .235, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.088, .008, 8, 32]} /><meshStandardMaterial color="#dfe8ee" /></mesh>
    <Sign at={[0, .095, .095]} w={.15} h={.065} lines={[name]} back="#fff8e8" color="#3a1c05" size={64} px={256} />
  </group>;
}

/** Boyet's wooden cart: counter top, painted front with his sign, and two wheels. */
export function Cart({y = .94}: {y?: number}) {
  return <group>
    <Board at={[0, y - .06, .42]} width={2.2} depth={1.35} />
    <Box at={[0, (y - .12) / 2, 1.0]} size={[2.1, y - .12, .06]} color="#2F6DB0" />
    <Box at={[0, y - .14, 1.04]} size={[2.14, .05, .04]} color="#FFE14D" />
    <Sign at={[0, .67, 1.14]} w={1.06} h={.42} lines={['FISHBALL NI BOYET', '3 for ₱10']} size={52} />
    {[-.78, .78].map(x => <group key={x} position={[x, .34, 1.12]}>
      <mesh><torusGeometry args={[.19, .036, 12, 40]} /><meshStandardMaterial color="#1f1b19" roughness={.8} /></mesh>
      {[0, 1, 2, 3].map(i => <Box key={i} at={[0, 0, 0]} size={[.36, .018, .018]} color="#C9CED3" turn={[0, 0, i * Math.PI / 4]} />)}
      <mesh><sphereGeometry args={[.045, 16, 12]} /><meshStandardMaterial color="#C9CED3" /></mesh>
    </group>)}
  </group>;
}
/** Sticks of fish balls on a banana-leaf plate. */
export function StickPlate({at}: {at: V}) {
  return <group position={at}>
    <LeafPlate at={[0, 0, 0]} r={.27} turn={.2} />
    {[0, 1, 2, 3].map(i => <BallStick key={i} at={[-.05, .095, -.15 + i * .1]} turn={.18} scale={.7} seed={i} />)}
  </group>;
}
export {BananaLeaf};
