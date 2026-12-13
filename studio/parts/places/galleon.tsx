// A storybook galleon: a fat curved hull with brass bands and glowing portholes, a raised cabin, lanterns, pennants, huge billowing sails; and a rolling sea.
import React, {useMemo} from 'react';
import {DoubleSide} from 'three';
import {RB, Cy, Orb, Ring, Lines, paint} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {Glow} from '../set.tsx';
import {planks, Rope, Turned, surface} from './kit3d.tsx';
import {dice} from '../../lib/noise.ts';

// drawn facing +x: stern at -2.3, bow at 2.3; the main deck is near y = 1
export const STERN = -2.3, BOW = 2.3;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Half width of the hull at u (0 stern, 1 bow): wide and round. */
const beam = (u: number) => .9 * Math.pow(Math.sin(Math.PI * (.22 + u * .77)), .6);
/** Height of the deck edge: high at the stern, curling up at the bow. */
const sheer = (u: number) => 1 + .42 * Math.pow(1 - u, 2.4) + .5 * Math.pow(u, 3.2);
const keel = (u: number) => .1 + .75 * Math.pow(u, 4) + .42 * Math.pow(1 - u, 4);
/** Height of the planking people stand on, at x along the ship. */
export const deck = (x: number) => sheer((x - STERN) / (BOW - STERN)) - .08;
/** A point on the hull: u along the ship, v from the left rail (0) under the keel to the right rail (1). */
function hull(u: number, v: number, out = 1): V {
  const a = Math.PI * v, c = Math.cos(a), s = Math.sin(a);
  return [lerp(STERN, BOW, u), sheer(u) - (sheer(u) - keel(u)) * Math.pow(s, .8), Math.sign(c) * Math.pow(Math.abs(c), .5) * beam(u) * out];
}
const along = (v: number, out = 1.03): V[] => Array.from({length: 24}, (_, i) => hull(i / 23, v, out));
const BRASS = {color: '#9C7A38', metal: .55, rough: .55};

/** Old sailcloth: yellowed, stained and patched; the big sails carry a faded red cross. */
const cloth = (cross: boolean) => paint(`oldsail${cross}`, 512, 512, (x, w, h) => {
  const r = dice(cross ? 41 : 42);
  x.fillStyle = '#CDB88C'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(96,68,36,${.12 + r() * .18})`); g.addColorStop(1, 'rgba(96,68,36,0)');
    x.save(); x.translate(r() * w, r() * h); x.scale(20 + r() * 60, 14 + r() * 40); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();}
  for (let i = 0; i < 2200; i++) {x.fillStyle = `rgba(80,56,30,${r() * .18})`; x.fillRect(r() * w, r() * h, 3 + r() * 9, 2);}
  if (cross) {x.strokeStyle = 'rgba(128,36,28,.72)'; x.lineWidth = 42; x.lineCap = 'round'; x.beginPath(); x.moveTo(120, 100); x.lineTo(392, 410); x.moveTo(392, 100); x.lineTo(120, 410); x.stroke();}
  x.strokeStyle = 'rgba(100,76,44,.55)'; x.lineWidth = 3; for (let i = 64; i < w; i += 64) {x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke();}
  for (let i = 0; i < 5; i++) {const px = 40 + r() * 400, py = 60 + r() * 380, pw = 34 + r() * 44, ph = 28 + r() * 36;
    x.fillStyle = ['#B89C6C', '#DCCBA0', '#A88C62'][i % 3]; x.fillRect(px, py, pw, ph); x.setLineDash([7, 5]); x.strokeStyle = '#6A5030'; x.strokeRect(px, py, pw, ph); x.setLineDash([]);}
  x.lineWidth = 18; x.strokeStyle = 'rgba(120,92,52,.6)'; x.strokeRect(9, 9, w - 18, h - 18);
});
/** A square sail, puffed out like a pillow, its foot scalloped. */
function Sail({at, w, h, puff, cross = false}: {at: V; w: number; h: number; puff: number; cross?: boolean}) {
  const g = useMemo(() => surface(28, 22, (u, v) => {
    const belly = Math.sin(Math.PI * (.08 + v * .8)) * (.35 + .65 * Math.sin(Math.PI * u));
    const foot = v * v * Math.abs(Math.sin(u * Math.PI * 3)) * h * .1;
    return [belly * w * .42, -v * h + foot, (u - .5) * w * (1 - .1 * v + .1 * Math.sin(Math.PI * v))];
  }), [w, h]);
  return <group position={at}>
    <mesh geometry={g} scale={[puff, 1, 1]} castShadow receiveShadow><meshStandardMaterial map={cloth(cross)} roughness={.95} side={DoubleSide} emissive="#3A2C16" emissiveIntensity={.3} /></mesh>
    <Cy at={[0, .02, 0]} r={.042} h={w * 1.12} turn={[Math.PI / 2, 0, 0]} color="#4E3018" line={0} />
    {[-1, 1].map(k => <group key={k}><Orb at={[0, .02, k * w * .57]} r={.06} {...BRASS} line={0} />
      <Rope points={[[0, -h, k * w * .45], [-.2, -h - .18, k * w * .28]]} r={.007} /></group>)}
  </group>;
}
/** A forked pennant that ripples. */
function Pennant({at, t, len = .55}: {at: V; t: number; len?: number}) {
  return <mesh position={at} geometry={surface(18, 4, (u, v) => {
    const half = .11 * (1 - u * .55), fork = u * u * Math.max(0, .5 - Math.abs(v - .5)) * len * .45;
    return [-u * len + fork, (.5 - v) * half * 2 + Math.sin(u * 7 - t * 8) * .04 * u, Math.sin(u * 9 - t * 9) * .08 * u];
  })}><meshStandardMaterial color="#8A3024" side={DoubleSide} roughness={.9} emissive="#30100C" emissiveIntensity={.3} /></mesh>;
}
function Mast({x, top, sails, t}: {x: number; top: number; sails: {y: number; w: number; h: number; cross?: boolean}[]; t: number}) {
  return <group position={[x, 0, 0]}>
    <Cy at={[0, (top + .9) / 2, 0]} r={.065} top={.035} h={top - .9} color="#5C3C22" rough={.6} line={0} />
    {sails.map((s, i) => <Sail key={i} at={[.08, s.y, 0]} w={s.w} h={s.h} cross={s.cross} puff={1 + Math.sin(t * 2.4 + i + x * 3) * .07} />)}
    <Turned at={[0, top - .28, 0]} profile={[[.06, 0], [.15, .02], [.17, .15], [.185, .17], [.15, .18]]} color="#66421E" />
    <Ring at={[0, top - .12, 0]} r={.175} thick={.018} turn={[Math.PI / 2, 0, 0]} {...BRASS} />
    <Orb at={[0, top + .04, 0]} r={.055} {...BRASS} line={0} />
    <Pennant at={[0, top + .16, 0]} t={t + x} />
  </group>;
}
function Lantern({at, t, s = 1}: {at: V; t: number; s?: number}) {
  return <group position={at} scale={s} rotation={[0, 0, Math.sin(t * 2.2 + at[0]) * .12]}>
    <Cy at={[0, -.04, 0]} r={.006} h={.08} color="#2A2420" line={0} />
    <Turned at={[0, -.26, 0]} profile={[[.02, 0], [.07, .02], [.085, .1], [.06, .17]]} color="#FFDF8A" rough={.2} />
    <Turned at={[0, -.1, 0]} profile={[[.09, 0], [.05, .045], [.008, .06]]} color="#3A3030" metal={.6} />
    <Glow at={[0, -.17, .1]} size={.62} color="#FFC050" strength={.6} />
  </group>;
}
function Porthole({at, turn = 0, r = .085}: {at: V; turn?: number; r?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <Cy at={[0, 0, 0]} r={r} h={.06} turn={[Math.PI / 2, 0, 0]} color="#5A341C" line={0} />
    <Orb at={[0, 0, .02]} r={r * .68} scale={[1, 1, .4]} color="#FFD875" glow="#C07A18" line={0} />
    <Ring at={[0, 0, .035]} r={r * .8} thick={r * .2} {...BRASS} />
  </group>;
}
/** The raised cabin at the stern, with windows and a curled roof. */
function Cabin({y}: {y: number}) {
  const roof = useMemo(() => surface(16, 12, (u, v) => {
    const x = (u - .5) * .86, z = (v - .5) * .98;
    return [x, .2 * Math.cos(z * Math.PI * .96) + .12 * Math.pow(Math.abs(x) * 2.2, 3), z];
  }), []);
  return <group position={[-1.72, y, 0]} scale={[1.2, 1.15, 1.2]}>
    <RB at={[0, .24, 0]} size={[.66, .52, .82]} r={.09} color="#7A4C28" map={planks(1, 1)} line={0} />
    <RB at={[0, .02, 0]} size={[.74, .09, .9]} r={.04} {...BRASS} line={0} />
    <mesh geometry={roof} position={[0, .46, 0]} castShadow receiveShadow><meshStandardMaterial color="#4A3020" map={planks(2, 2)} side={DoubleSide} roughness={.55} /></mesh>
    <Rope points={[[-.43, .6, -.49], [-.2, .53, -.49], [.2, .53, -.49], [.43, .6, -.49]]} r={.028} color="#9C7A38" />
    <Rope points={[[-.43, .6, .49], [-.2, .53, .49], [.2, .53, .49], [.43, .6, .49]]} r={.028} color="#9C7A38" />
    {[-.17, .17].map(x => <Porthole key={x} at={[x, .25, .42]} />)}
    {[-.2, .2].map(z => <Porthole key={z} at={[.34, .25, z]} turn={Math.PI / 2} r={.075} />)}
  </group>;
}
export function Galleon({t, at = [0, 0, 0], turn = 0, children}: {t: number; at?: V; turn?: number; children?: React.ReactNode}) {
  const hullG = useMemo(() => surface(56, 32, (u, v) => hull(u, v)), []);
  const deckG = useMemo(() => surface(56, 2, (u, v) => {const [x, y, z] = hull(u, 0); return [x, y - .08, lerp(z, -z, v)];}), []);
  const transom = useMemo(() => surface(24, 8, (u, v) => {const [x, y, z] = hull(0, u); return [x, lerp(sheer(0) - .02, y, v), z * v]; }), []);
  const stem = useMemo(() => surface(24, 8, (u, v) => {const [x, y, z] = hull(1, u); return [x, lerp(sheer(1) - .02, y, v), z * v]; }), []);
  const roll = Math.sin(t * 1.9) * .025, lift = Math.sin(t * 1.5) * .035;
  return <Lines.Provider value={false}><group position={[at[0], at[1] + lift, at[2]]} rotation={[roll, turn, 0]}>
    {[hullG, transom, stem].map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial color="#6E4628" map={planks(3, 3)} roughness={.8} side={DoubleSide} /></mesh>)}
    <mesh geometry={deckG} receiveShadow><meshStandardMaterial color="#A88058" map={planks(5, 1)} roughness={.8} side={DoubleSide} /></mesh>
    {[0, 1].map(k => <group key={k} scale={[1, 1, k ? -1 : 1]}>
      <Rope points={along(0, 1)} r={.065} color="#3C2412" rough={.8} />
      <Rope points={along(.12)} r={.045} color="#9C7A38" rough={.55} />
      <Rope points={along(.25)} r={.055} color="#3A2414" rough={.85} />
      <Rope points={along(.36)} r={.03} color="#2A180C" />
      {Array.from({length: 22}, (_, i) => {const [x, y, z] = hull(.24 + i * .032, 0, .97); return <Turned key={i} at={[x, y - .04, z]} profile={[[.022, 0], [.036, .05], [.018, .11], [.028, .17]]} color="#6A4424" />;})}
      <Rope points={Array.from({length: 16}, (_, i) => {const [x, y, z] = hull(.24 + i * .0448, 0, .97); return [x, y + .14, z] as V;})} r={.028} color="#4A2C16" />
    </group>)}
    {Array.from({length: 9}, (_, i) => .14 + i * .09).map(u => {const [x, y, z] = hull(u, .185, 1.04), [x2, , z2] = hull(u + .02, .185, 1.04);
      return <group key={u} position={[x, y, z]} rotation={[0, -Math.atan2(z2 - z, x2 - x), 0]}>
        <RB at={[0, 0, 0]} size={[.17, .15, .05]} r={.015} color="#1C1008" line={0} />
        <RB at={[0, .11, .04]} size={[.19, .04, .1]} r={.01} turn={[.55, 0, 0]} color="#5A2418" line={0} />
        <Cy at={[0, -.005, .07]} r={.038} h={.16} turn={[Math.PI / 2, 0, 0]} color="#22222A" metal={.75} rough={.45} line={0} />
      </group>;})}
    <Cabin y={sheer(.12) - .1} />
    {/* stern lanterns, the curled prow with its lantern, bowsprit and anchor */}
    {[-.5, .5].map(z => <Lantern key={z} at={[STERN - .1, sheer(0) + .42, z]} t={t + z} s={1.2} />)}
    <group position={[BOW - 1.45, 0, 0]}>
      <Rope points={[[1.36, 1.3, 0], [1.6, 1.62, 0], [1.66, 1.9, 0], [1.5, 2, 0], [1.4, 1.9, 0], [1.47, 1.82, 0]]} r={.07} color="#4E2E16" rough={.75} />
      <Orb at={[1.47, 1.82, 0]} r={.09} {...BRASS} line={0} />
      <Cy at={[2, 1.62, 0]} r={.055} top={.03} h={1.2} turn={[0, 0, -1.05]} color="#5C3C22" line={0} />
      <Lantern at={[2.5, 1.84, 0]} t={t} s={1.3} />
      <Ring at={[1.16, .86, .5]} r={.13} thick={.028} turn={[0, .75, 0]} color="#2E3038" metal={.8} rough={.5} />
      <Cy at={[1.16, 1.02, .5]} r={.022} h={.26} color="#2E3038" metal={.8} line={0} />
    </group>
    <Mast x={-.95} top={3.7} t={t} sails={[{y: 3.36, w: .86, h: .46}, {y: 2.8, w: 1.2, h: .62}]} />
    <Mast x={.3} top={4.6} t={t} sails={[{y: 4.24, w: 1.06, h: .56}, {y: 3.55, w: 1.75, h: .92, cross: true}]} />
    <Mast x={1.45} top={3.85} t={t} sails={[{y: 3.5, w: .84, h: .44}, {y: 2.94, w: 1.3, h: .7, cross: true}]} />
    <mesh geometry={surface(16, 16, (u, v) => {const w = u * (1 - v); return [lerp(1.55, 3.3, w), lerp(lerp(3.6, 2.0, u), 2.4, v), Math.sin(Math.PI * Math.min(1, u + v)) * .2];})}>
      <meshStandardMaterial map={cloth(false)} side={DoubleSide} roughness={.95} emissive="#3A2C16" emissiveIntensity={.3} /></mesh>
    <Rope points={[[.3, 4.6, 0], [1.45, 3.85, 0], [3.35, 1.98, 0]]} r={.009} />
    <Rope points={[[.3, 4.6, 0], [-.95, 3.7, 0], [-2.2, 2.4, 0]]} r={.009} />
    {[[-.95, 3.3], [.3, 4.15], [1.45, 3.4]].map(([x, y]) => [1, -1].map(k => {
      const foot = (dx: number): V => [x + dx, sheer((x + dx - STERN) / (BOW - STERN)) + .1, k * beam((x + dx - STERN) / (BOW - STERN)) * .95];
      return <group key={`${x}${k}`}>
        {[-.36, -.18, 0].map(dx => <Rope key={dx} points={[[x, y, 0], foot(dx)]} r={.008} />)}
        {[.25, .4, .55, .7, .85].map(f => {const at = (dx: number) => foot(dx).map((v, i) => [x, y, 0][i] + (v - [x, y, 0][i]) * f) as V;
          return <Rope key={f} points={[at(-.36), at(0)]} r={.0055} />;})}
      </group>;}))}
    {children}
  </group></Lines.Provider>;
}

/** Height of the water at (x, z). */
const wave = (x: number, z: number, t: number) => Math.sin(x * 2.3 + t * 2.1) * .07 + Math.sin(z * 3.1 - t * 1.7 + x) * .055 + Math.sin((x + z) * 5.3 + t * 3) * .018;
/** A rolling sea whose surface is at y = `level`, with foam where the hull cuts it. */
export function Sea({t, level = .42}: {t: number; level?: number}) {
  const g = surface(150, 150, (u, v) => {const x = (u - .5) * 26, z = 8 - v * 26; return [x, level + wave(x, z, t), z];});
  return <>
    <mesh geometry={g} receiveShadow><meshStandardMaterial color="#1E86B8" roughness={.18} metalness={.3} side={DoubleSide} /></mesh>
    {Array.from({length: 96}, (_, i) => {const a = i * (Math.PI * 2 / 96), x = Math.cos(a) * (2.2 + (i % 4) * .06), z = Math.sin(a) * (.83 + (i % 3) * .06);
      return <mesh key={i} position={[x, level + wave(x, z, t) + .01, z]} scale={[1.3, .55 + Math.sin(t * 3 + i) * .12, 1]}>
        <sphereGeometry args={[.07 + (i % 3) * .022, 12, 10]} /><meshStandardMaterial color="#F2FBFF" roughness={.9} emissive="#7AA8C8" emissiveIntensity={.5} /></mesh>;})}
    {Array.from({length: 90}, (_, i) => {const x = ((i * 2.17 + t * .35) % 14) - 7, z = 5 - (i * 1.31) % 14;
      return <mesh key={i} position={[x, level + wave(x, z, t) + .018, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.18 + (i % 4) * .08, .022]} /><meshBasicMaterial color="#D8F2FF" transparent opacity={.45} depthWrite={false} /></mesh>;})}
  </>;
}
/** Small islands with palms and a far-off sister ship, for the view from above. */
export function Islands({t}: {t: number}) {
  return <Lines.Provider value={false}>
    {[[-8, -9, 1.5], [7.5, -12, 2], [9.5, -3, .9], [-10, -1, 1]].map(([x, z, k], i) => <group key={i} position={[x, .36, z]} scale={k}>
      <Orb at={[0, 0, 0]} r={1.1} scale={[1.2, .18, 1]} color="#E6CC8E" rough={.95} line={0} />
      <Orb at={[.1, .12, -.1]} r={.75} scale={[1.1, .42, .9]} color="#4F8A46" rough={.9} line={0} />
      {[[-.4, .25], [.35, -.3], [.55, .2]].map(([px, pz], j) => <group key={j} position={[px, .2, pz]} rotation={[0, j * 2, (j - 1) * .18]}>
        <Cy at={[0, .45, 0]} r={.06} top={.035} h={.9} color="#8A6234" line={0} />
        {Array.from({length: 6}, (_, l) => <mesh key={l} position={[Math.cos(l) * .2, .9, Math.sin(l) * .2]} rotation={[0, -l, -.45]} scale={[.32, .03, .09]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#3E8A3A" /></mesh>)}
      </group>)}
    </group>)}
    <group position={[-6.5, .42, -15]} scale={.55}><Galleon t={t + 2} turn={-.3} /></group>
  </Lines.Provider>;
}

