// Sky and weather: a painted sky all round, drifting clouds, stars and moon, birds, dust in the sun, rain.
import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {BackSide, DoubleSide, PMREMGenerator, EquirectangularReflectionMapping} from 'three';
import {paint} from './base.tsx';
import {Glow} from '../cards.tsx';
import {dice} from '../../lib/noise.ts';

export type Weather = 'clear' | 'morning' | 'night';
const SKIES: Record<Weather, {stops: [number, string][]; cloud: string; shade: string; clouds: number; stars: number}> = {
  clear: {stops: [[0, '#123A8C'], [.28, '#1F56BE'], [.4, '#3B7FD8'], [.465, '#8DBBE8'], [.5, '#F3CFA6'], [1, '#D9B48C']], cloud: '255,244,228', shade: '150,148,205', clouds: 34, stars: 0},
  morning: {stops: [[0, '#2458AE'], [.3, '#3E86D4'], [.43, '#83BCEA'], [.5, '#FFE0B4'], [1, '#E0C4A0']], cloud: '255,255,255', shade: '185,188,228', clouds: 26, stars: 0},
  night: {stops: [[0, '#040616'], [.3, '#0C1138'], [.43, '#252A66'], [.5, '#4E3D78'], [1, '#1A1430']], cloud: '110,112,170', shade: '40,38,90', clouds: 26, stars: 520},
};
/** The sky, painted once, on a great sphere round the town. */
export function Sky({weather, t}: {weather: Weather; t: number}) {
  const s = SKIES[weather];
  const map = paint('sky-' + weather, 2048, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    for (const [at, c] of s.stops) g.addColorStop(at, c);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = dice(weather.length * 17);
    for (let i = 0; i < s.stars; i++) {x.fillStyle = `rgba(255,248,230,${.25 + r() * .7})`; const d = .8 + r() * 1.8; x.fillRect(r() * w, r() * h * .44, d, d);}
    const puff = (px: number, py: number, rx: number, ry: number, rgb: string, a: number) => {
      const p = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      p.addColorStop(0, `rgba(${rgb},${a})`); p.addColorStop(.55, `rgba(${rgb},${a * .75})`); p.addColorStop(1, `rgba(${rgb},0)`);
      x.save(); x.translate(px, py); x.scale(rx, ry); x.fillStyle = p; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    };
    for (let i = 0; i < s.clouds; i++) {
      const cx = r() * w, cy = h * (.3 + r() * .16), size = 22 + r() * 52;
      for (let k = 0; k < 9; k++) puff(cx + (k - 4) * size * .34 + r() * 14, cy + size * .12, size * .5, size * .22, s.shade, .5);
      for (let k = 0; k < 9; k++) puff(cx + (k - 4) * size * .3 + r() * 18, cy - r() * size * .22, size * (.3 + r() * .3), size * (.18 + r() * .16), s.cloud, .8);
    }
  });
  const {gl, scene} = useThree();
  const mirror = React.useMemo(() => {const copy = map.clone(); copy.mapping = EquirectangularReflectionMapping; copy.needsUpdate = true; return new PMREMGenerator(gl).fromEquirectangular(copy).texture;}, [gl, map]);
  useLayoutEffect(() => {scene.environment = mirror; scene.environmentIntensity = .55;});
  return <>
    <mesh rotation={[0, t * .004, 0]} renderOrder={-10}><sphereGeometry args={[48, 48, 32]} /><meshBasicMaterial map={map} side={BackSide} fog={false} toneMapped={false} depthWrite={false} /></mesh>
    {weather === 'night' && <group position={[-9, 13, -38]}>
      <mesh><circleGeometry args={[1.3, 32]} /><meshBasicMaterial color="#FFF6D8" fog={false} toneMapped={false} /></mesh>
      <Glow at={[0, 0, .1]} size={9} color="#C8D0FF" strength={.5} />
    </group>}
  </>;
}
/** A few birds crossing the sky. */
export function Birds({t, at = [-3, 8, -12]}: {t: number; at?: [number, number, number]}) {
  return <group position={[at[0] + t * .45, at[1], at[2]]}>{[0, 1, 2, 3].map(i => {const flap = Math.sin(t * 9 + i * 2) * .55;
    return <group key={i} position={[i * .9 + Math.sin(i * 5) * .4, Math.sin(i * 3.1) * .6 + Math.sin(t * 2 + i) * .1, -i * .7]}>
      {[-1, 1].map(s => <mesh key={s} position={[s * .11, Math.abs(flap) * .06, 0]} rotation={[0, 0, s * flap]}><planeGeometry args={[.24, .045]} /><meshBasicMaterial color="#2B2440" side={DoubleSide} /></mesh>)}
    </group>;})}</group>;
}
/** Specks of dust and pollen that catch the low sun. */
export function Motes({t}: {t: number}) {
  const r = dice(9);
  return <>{Array.from({length: 46}, (_, i) => {const x = (r() - .5) * 9, y = .3 + r() * 3.6, z = -1 + r() * 7, k = r() * 6;
    return <Glow key={i} at={[x + Math.sin(t * .5 + k) * .3, y + Math.sin(t * .8 + k * 2) * .18, z]} size={.035 + r() * .04} color="#FFE2A8" strength={.55} />;})}</>;
}
/** Thin streaks of rain, falling. */
export function Rain({t}: {t: number}) {
  const r = dice(31);
  return <>{Array.from({length: 340}, (_, i) => {const x = (r() - .5) * 14, z = -5 + r() * 14, y = ((r() * 7 - t * (7 + r() * 2)) % 7 + 7) % 7;
    return <mesh key={i} position={[x, y, z]} rotation={[0, 0, .1]}><planeGeometry args={[.008, .26]} /><meshBasicMaterial color="#B9C8FF" transparent opacity={.42} depthWrite={false} /></mesh>;})}</>;
}
