// Things that move and grow: leafy trees, falling leaves, background traffic, walkers, dust, skid marks and shock marks.
import React, {useLayoutEffect, useRef} from 'react';
import {InstancedMesh, Object3D, Color, DoubleSide} from 'three';
import {Cy, Art, words} from './base.tsx';
import type {V} from './base.tsx';
import {Glow, Cloud} from '../cards.tsx';
import {Person} from '../set.tsx';
import {RoadCar} from './cars.tsx';
import {dice} from '../../lib/noise.ts';
import type {Light} from '../../lib/toon.ts';

/** A tree with hundreds of separate leaves that sway. About 2.6 tall at s = 1. */
export function LeafTree({at, s = 1, seed = 1, t = 0, n = 620}: {at: V; s?: number; seed?: number; t?: number; n?: number}) {
  const leaves = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = leaves.current!, r = dice(seed), o = new Object3D(), c = new Color();
    const clumps = [[0, 1.95, 0, .52], [-.48, 1.7, .1, .36], [.48, 1.72, -.05, .38], [.12, 2.32, .05, .34], [-.22, 2.2, -.18, .3]];
    for (let i = 0; i < n; i++) {
      const [x, y, z, size] = clumps[i % clumps.length], a = r() * 6.283, b = Math.acos(2 * r() - 1), d = size * (.55 + r() * .5);
      o.position.set(x + d * Math.sin(b) * Math.cos(a), y + d * Math.cos(b) * .8, z + d * Math.sin(b) * Math.sin(a));
      o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.setScalar(.7 + r() * .7); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(['#2E7D32', '#43A047', '#5DB84A', '#8BC34A', '#2A6A34'][Math.floor(r() * 5)]));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
  }, [seed, n]);
  return <group position={at} scale={s}>
    <Cy at={[0, .75, 0]} r={.11} top={.07} h={1.5} color="#6E4A30" rough={.95} line={0} />
    {[[-.22, 1.45, .55], [.24, 1.5, -.55], [.02, 1.75, .1]].map(([x, y, a], i) => <Cy key={i} at={[x, y, 0]} r={.05} top={.03} h={.62} turn={[0, 0, a]} color="#6E4A30" rough={.95} line={0} />)}
    <instancedMesh ref={leaves} args={[undefined, undefined, n]} castShadow receiveShadow rotation={[0, 0, Math.sin(t * 1.4 + seed) * .012]}>
      <circleGeometry args={[.085, 6]} /><meshStandardMaterial side={DoubleSide} roughness={.8} />
    </instancedMesh>
  </group>;
}
/** Dry leaves tumbling past the lens. */
export function FallingLeaves({t}: {t: number}) {
  const r = dice(23);
  return <>{Array.from({length: 22}, (_, i) => {
    const x0 = (r() - .5) * 11, z = -2 + r() * 8, speed = .45 + r() * .5, k = r() * 6, y = ((r() * 5 - t * speed) % 5 + 5) % 5;
    return <mesh key={i} position={[((x0 + t * .5 + Math.sin(t * 1.7 + k) * .35 + 6) % 12) - 6, y, z]} rotation={[t * 2 + k, t * 1.4 + k, k]} castShadow>
      <circleGeometry args={[.055, 5]} /><meshStandardMaterial color={['#E8A23C', '#C8642A', '#B8C444'][i % 3]} side={DoubleSide} /></mesh>;
  })}</>;
}
/** Cars coming and going on the far road, so the town is never still. */
export function Traffic({t}: {t: number}) {
  const cars: [number, number, number, string][] = [[.8, 2.3, 0, '#E8A020'], [.8, 2.3, 12, '#3A66C8'], [-.8, -2.6, 5, '#8A4AB8'], [-.8, -2.6, 17, '#E8EDF2']];
  return <>{cars.map(([x, speed, from, color], i) => {
    const u = (((from + t * Math.abs(speed)) % 22) + 22) % 22, z = speed > 0 ? -30 + u : -8 - u;
    return <RoadCar key={i} at={[x, 0, z]} color={color} heading={speed > 0 ? -Math.PI / 2 : Math.PI / 2} gone={t * Math.abs(speed)} plate={'TRB ' + (i + 2)} />;
  })}</>;
}
/** Neighbours walking along the pavements. */
export function Walkers({t, light}: {t: number; light?: Light}) {
  // extras only, so nobody from the story is ever seen twice; each keeps to the far pavement
  const folk = [['amo', -2.15, 0, -.55], ['empleyado', 2.2, 3, .7], ['hacker', 2.1, 8, -.45], ['dealer', -2.2, 9, .4]] as const;
  return <>{folk.map(([who, x, from, v], i) => <Person key={who} who={who} at={[x, 0, -16 + (((from + v * t) % 11) + 11) % 11]} size={.78} t={t + i} walk={t * 2 + i} face="happy" light={light} />)}</>;
}
/** A burst of dust that swells and fades, starting at `from`. */
export function Dust({at, t, from, size = 1, color = '#E8D8C0'}: {at: V; t: number; from: number; size?: number; color?: string}) {
  const u = (t - from) / .8;
  if (u <= 0 || u >= 1) return null;
  return <>{[-1, -.45, .1, .6, 1].map((x, i) => <Cloud key={i} at={[at[0] + x * size * (.25 + u * .6), at[1] + .12 + u * (.2 + (i % 3) * .14), at[2] + (i % 2) * .15]} size={size * (.22 + u * .42)} color={color} strength={(1 - u) * .75} />)}</>;
}
/** Black tyre marks on the road from `x0` to `x1`. */
export function Skid({x0, x1, z}: {x0: number; x1: number; z: number}) {
  const long = x1 - x0;
  if (long <= .05) return null;
  return <>{[-.55, .55].map(o => <mesh key={o} position={[x0 + long / 2, .014, z + o]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[long, .15]} /><meshBasicMaterial color="#14121A" transparent opacity={.6} depthWrite={false} /></mesh>)}</>;
}
/** A yellow "!" that pops up over somebody's head at `from`. */
export function Shock({at, t, from, mark = '!'}: {at: V; t: number; from: number; mark?: string}) {
  const u = t - from;
  if (u < 0 || u > 1.3) return null;
  const s = u < .12 ? u / .12 * 1.35 : u < .24 ? 1.35 - (u - .12) * 2.9 : 1;
  return <group position={at} scale={s} rotation={[0, 0, Math.sin(u * 30) * .06]}>
    <Art at={[0, 0, 0]} w={.5} h={.7} id={'shock' + mark} px={256} alpha lit draw={(x, w, h) => {words(x, mark, w / 2 + 6, h / 2 + 6, h * .92, '#2A1408'); words(x, mark, w / 2, h / 2, h * .9, '#FFD92E');}} />
    <Glow at={[0, 0, -.05]} size={.9} color="#FFC020" strength={.5} />
  </group>;
}
