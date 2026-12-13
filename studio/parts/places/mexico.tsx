// A plaza in old Mexico: plastered houses with arches, shutters and tile roofs, a bell tower, a market stall, jars and cacao.
import React, {useMemo} from 'react';
import {Shape, ExtrudeGeometry, DoubleSide} from 'three';
import {RB, Cy, Orb, Ring, Lines, paint} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {plaster, cobbles, planks, striped, Turned, Rope, surface} from './kit3d.tsx';
import {dice} from '../../lib/noise.ts';

/** A round-topped slab, for arched doors and their stone frames. */
function Arch({at, w, h, d, color, map}: {at: V; w: number; h: number; d: number; color: string; map?: ReturnType<typeof plaster>}) {
  const g = useMemo(() => {const s = new Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
    return new ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 20});}, [w, h, d]);
  return <mesh geometry={g} position={at} castShadow receiveShadow><meshStandardMaterial color={color} map={map ?? null} roughness={.85} /></mesh>;
}
/** A sloped roof of curved clay tiles. */
function TileRoof({at, w, rows = 4}: {at: V; w: number; rows?: number}) {
  const n = Math.round(w / .11);
  return <group position={at} rotation={[.62, 0, 0]}>
    <RB at={[0, -.02, .16]} size={[w, .03, rows * .1]} r={.006} color="#8A3A22" line={0} />
    {Array.from({length: rows}, (_, j) => Array.from({length: n}, (_, i) => <Cy key={`${i},${j}`} at={[(i - (n - 1) / 2) * .11, .012 - j * .004, .02 + j * .1]} r={.052} top={.042} h={.12}
      turn={[Math.PI / 2, 0, 0]} color={['#C8552E', '#D8663A', '#B84A28'][(i * 2 + j) % 3]} rough={.6} sides={14} line={0} />))}
  </group>;
}
function Shutter({at, w = .26, h = .36, color}: {at: V; w?: number; h?: number; color: string}) {
  return <group position={at}>
    <RB at={[0, 0, 0]} size={[w + .08, h + .08, .05]} r={.012} color="#F4E8CC" line={0} />
    <RB at={[0, 0, .022]} size={[w, h, .02]} r={.004} color="#1C2A3A" rough={.1} metal={.6} line={0} />
    {[-1, 1].map(k => <group key={k} position={[k * (w * .5 + w * .24), 0, .06]} rotation={[0, -k * .45, 0]}>
      <RB at={[0, 0, 0]} size={[w * .48, h, .025]} r={.006} color={color} line={0} />
      {[-.32, -.16, 0, .16, .32].map(y => <RB key={y} at={[0, y * h, .016]} size={[w * .36, .018, .008]} r={.003} color="#00000055" line={0} />)}
    </group>)}
    {[-.3, 0, .3].map(x => <Cy key={x} at={[x * w, 0, .05]} r={.007} h={h} color="#2A2420" metal={.7} rough={.4} line={0} />)}
    <RB at={[0, -h / 2 - .07, .07]} size={[w + .12, .05, .14]} r={.012} color="#B8784A" line={0} />
    {Array.from({length: 7}, (_, i) => <Orb key={i} at={[(i - 3) * w * .17, -h / 2 - .005 + (i % 2) * .025, .1]} r={.04} color={i % 2 ? '#E4466A' : '#3F9A4A'} line={0} />)}
  </group>;
}
function House({at, w, h, color, door, seed, turn = 0}: {at: V; w: number; h: number; color: string; door: string; seed: number; turn?: number}) {
  return <group position={at} rotation={[0, turn, 0]}>
    {/* windows and a wooden balcony round the sides, a chimney on the roof */}
    {[-1, 1].map(k => <group key={k} position={[k * (w / 2 + .005), h * .66, -.12]} rotation={[0, k * Math.PI / 2, 0]}><Shutter at={[0, 0, 0]} w={.22} h={.3} color="#6A3E1E" /></group>)}
    <RB at={[w * .28, h + .42, -.2]} size={[.18, .42, .18]} r={.04} color="#B86A44" map={plaster()} line={0} />
    <RB at={[w * .28, h + .66, -.2]} size={[.24, .07, .24]} r={.02} color="#8A4A2E" line={0} />
    <RB at={[0, h * .55, .42]} size={[w * .92, .06, .26]} r={.025} color="#8A5424" map={planks(1, .2)} line={0} />
    {Array.from({length: 9}, (_, i) => <Turned key={i} at={[(i - 4) * w * .108, h * .55, .52]} profile={[[.018, 0], [.032, .05], [.016, .13], [.024, .16]]} color="#A8682E" />)}
    <RB at={[0, h * .55 + .17, .52]} size={[w * .94, .045, .06]} r={.02} color="#8A5424" line={0} />
    <RB at={[0, h / 2, 0]} size={[w, h, .6]} r={.11} color={color} map={plaster(1, h / w)} rough={.9} line={0} />
    <RB at={[0, .16, .01]} size={[w + .02, .32, .62]} r={.02} color="#A85A38" map={plaster()} line={0} />
    <Arch at={[0, 0, .29]} w={w * .38} h={h * .46} d={.04} color="#E8D8B8" map={plaster()} />
    <Arch at={[0, 0, .33]} w={w * .29} h={h * .42} d={.02} color={door} map={planks(1, 2)} />
    {[-.06, .06].map(x => <Ring key={x} at={[x, h * .18, .37]} r={.028} thick={.006} color="#C89A3A" metal={.8} rough={.3} />)}
    {[-1, 1].map(k => <Shutter key={k} at={[k * w * .26, h * .68, .31]} color={['#2A8AA8', '#2F7A4E', '#8A3A6A'][seed % 3]} />)}
    <TileRoof at={[0, h + .14, .02]} w={w + .2} rows={5} />
    <group rotation={[0, Math.PI, 0]}><TileRoof at={[0, h + .14, .02]} w={w + .2} rows={5} /></group>
    <Cy at={[0, h + .17, 0]} r={.06} h={w + .22} turn={[0, 0, Math.PI / 2]} color="#B84A28" line={0} />
    {[-.4, -.13, .13, .4].map(x => <Cy key={x} at={[x * w, h - .06, .32]} r={.035} h={.14} turn={[Math.PI / 2, 0, 0]} color="#6A3E1E" line={0} />)}
    <RB at={[w * .36, h * .36, .34]} size={[.09, .13, .09]} r={.012} color="#FFD27A" glow="#8A5A18" line={0} />
    <RB at={[w * .36, h * .36 + .09, .34]} size={[.14, .04, .13]} r={.008} color="#2A2420" line={0} />
  </group>;
}
function BellTower({at}: {at: V}) {
  return <group position={at}>
    <RB at={[0, 1.3, 0]} size={[.95, 2.6, .8]} r={.04} color="#F0D9A8" map={plaster(1, 2)} rough={.9} line={0} />
    {[2.62, 3.34].map(y => <RB key={y} at={[0, y, 0]} size={[1.1, .09, .95]} r={.02} color="#FFF2D4" line={0} />)}
    <RB at={[0, 2.98, 0]} size={[.82, .66, .68]} r={.03} color="#F0D9A8" map={plaster()} line={0} />
    <Arch at={[0, 2.7, .33]} w={.34} h={.54} d={.02} color="#3A2418" />
    <Turned at={[0, 2.82, .4]} profile={[[.12, 0], [.095, .03], [.075, .14], [.05, .2], [.012, .22]]} color="#C89A3A" metal={.85} rough={.3} />
    <Orb at={[0, 3.38, 0]} r={.44} scale={[1, .9, .85]} color="#C8552E" rough={.55} line={0} />
    <Cy at={[0, 3.92, 0]} r={.012} h={.34} color="#3A2418" line={0} /><Cy at={[0, 3.98, 0]} r={.012} h={.2} turn={[0, 0, Math.PI / 2]} color="#3A2418" line={0} />
    <Arch at={[0, .4, .41]} w={.4} h={.8} d={.02} color="#6A3E1E" map={planks(1, 2)} />
  </group>;
}
/** Cut paper flags: the holes really are see-through. */
const picado = (color: string, seed: number) => paint(`picado${color}${seed}`, 128, 160, (x, w, h) => {
  const r = dice(seed);
  x.fillStyle = color; x.fillRect(0, 0, w, h - 18);
  for (let i = 0; i < 6; i++) {x.beginPath(); x.arc(i * w / 5, h - 20, w / 11, 0, Math.PI); x.fill();}
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.arc(w / 2, h * .42, 17 + r() * 5, 0, 7); x.fill();
  for (let k = 0; k < 8; k++) {x.beginPath(); x.ellipse(w / 2 + Math.cos(k * .785) * 36, h * .42 + Math.sin(k * .785) * 42, 11, 5, k * .785, 0, 7); x.fill();}
  for (const [px, py] of [[18, 20], [110, 20], [18, 112], [110, 112]]) {x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill();}
});
function Flags({y, z, t}: {y: number; z: number; t: number}) {
  const colors = ['#E4463A', '#F6B420', '#2FA58A', '#C4467A', '#3A7AC8'], sag = (x: number) => y - Math.cos(x * .55) * .26;
  return <>
    <Rope points={Array.from({length: 9}, (_, i) => {const x = -2.6 + i * .65; return [x, sag(x), z] as V;})} r={.006} />
    {Array.from({length: 19}, (_, i) => {const x = -2.5 + i * .275;
      return <mesh key={i} position={[x, sag(x) - .12, z]} rotation={[Math.sin(t * 3 + i) * .18, 0, 0]}><planeGeometry args={[.22, .25]} />
        <meshStandardMaterial map={picado(colors[i % 5], i % 5)} transparent alphaTest={.5} side={DoubleSide} roughness={.8} emissive={colors[i % 5]} emissiveIntensity={.18} /></mesh>;})}
  </>;
}
export function Barrel({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.2, 0], [.26, .16], [.27, .28], [.25, .42], [.2, .56], [.01, .56]]} color="#B87238" map={planks(2, 1)} rough={.6} />
    {[[.06, .225], [.28, .272], [.5, .225]].map(([y, r]) => <Ring key={y} at={[0, y, 0]} r={r} thick={.016} turn={[Math.PI / 2, 0, 0]} color="#4A4A52" metal={.7} rough={.4} />)}
  </group>;
}
export function Crate({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <RB at={[0, .18, 0]} size={[.4, .36, .4]} r={.035} color="#C8904E" map={planks(1, 1)} line={0} />
    {[-.19, .19].map(x => [-.19, .19].map(z => <RB key={`${x}${z}`} at={[x, .18, z]} size={[.06, .39, .06]} r={.018} color="#8A5A2A" line={0} />))}
    {[.03, .34].map(y => <RB key={y} at={[0, y, .2]} size={[.42, .06, .03]} r={.012} color="#8A5A2A" line={0} />)}
  </group>;
}
export function Sack({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.17, 0], [.23, .12], [.2, .28], [.11, .37], [.08, .4], [.13, .46], [.01, .44]]} color="#D8BC8A" rough={.95} />
    <Ring at={[0, .39, 0]} r={.085} thick={.014} turn={[Math.PI / 2, 0, 0]} color="#8A5A2A" />
  </group>;
}
/** A clay water jar. */
export function Jar({at, s = 1, color = '#B8623A'}: {at: V; s?: number; color?: string}) {
  return <group position={at} scale={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.13, 0], [.2, .14], [.19, .27], [.1, .36], [.085, .42], [.12, .47], [.1, .47]]} color={color} rough={.55} />
    <Ring at={[0, .22, 0]} r={.201} thick={.008} turn={[Math.PI / 2, 0, 0]} color="#F4E0B0" />
  </group>;
}
/** A cacao pod, ribbed, ripe yellow or red. */
export function Pod({at, s = 1, color = '#E8A020', turn = .5}: {at: V; s?: number; color?: string; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, 0, turn]}>
    <Turned at={[0, -.17, 0]} profile={[[.004, 0], [.055, .04], [.095, .12], [.1, .2], [.075, .28], [.02, .34]]} color={color} rough={.45} />
    {Array.from({length: 8}, (_, i) => {const a = i * .785; return <Rope key={i} r={.007} color="#A85A18" points={[[0, -.17, 0], [Math.cos(a) * .096, -.05, Math.sin(a) * .096], [Math.cos(a) * .102, .04, Math.sin(a) * .102], [Math.cos(a) * .07, .12, Math.sin(a) * .07], [0, .17, 0]]} />;})}
    <Cy at={[0, .19, 0]} r={.015} h={.06} color="#5E7A2A" line={0} />
  </group>;
}
export function Basket({at, beans = false}: {at: V; beans?: boolean}) {
  return <group position={at}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.17, 0], [.25, .12], [.28, .26]]} color="#C89450" rough={.8} />
    {[.05, .1, .15, .2].map(y => <Ring key={y} at={[0, y, 0]} r={.19 + y * .36} thick={.008} turn={[Math.PI / 2, 0, 0]} color="#8A5E28" />)}
    <Ring at={[0, .265, 0]} r={.28} thick={.024} turn={[Math.PI / 2, 0, 0]} color="#9A6C30" />
    {beans ? <>{Array.from({length: 46}, (_, i) => {const a = i * 2.4, rad = .23 * Math.sqrt((i % 23) / 23);
      return <Orb key={i} at={[Math.cos(a) * rad, .25 + (i % 5) * .012 + (.23 - rad) * .25, Math.sin(a) * rad]} r={.036} scale={[1.35, .7, .9]} color={i % 2 ? '#6A3216' : '#84421E'} rough={.4} line={0} />;})}</>
      : <><Pod at={[-.1, .33, .02]} turn={1.1} /><Pod at={[.11, .34, .05]} color="#C8402A" turn={-.9} /><Pod at={[.0, .42, -.06]} color="#D88A28" turn={.2} /></>}
  </group>;
}
/** A market stall under a striped awning that stirs in the wind. */
export function Stall({at, t}: {at: V; t: number}) {
  const awning = useMemo(() => surface(30, 8, (u, v) => [(u - .5) * 1.5, -v * .26 + Math.sin(u * Math.PI * 6) * .018 * v, v * .62]), []);
  return <group position={at}>
    {[-.66, .66].map(x => <Turned key={x} at={[x, 0, .06]} profile={[[.045, 0], [.03, .2], [.028, 1.55], [.045, 1.62], [.01, 1.68]]} color="#7A4A24" />)}
    <mesh geometry={awning} position={[0, 1.72 + Math.sin(t * 2) * .012, -.16]} castShadow><meshStandardMaterial map={striped('#D8402A', '#F8EDD0', 10)} side={DoubleSide} roughness={.85} /></mesh>
    <RB at={[0, .66, 0]} size={[1.46, .07, .5]} r={.014} color="#B87A3E" map={planks(1, .25)} line={0} />
    <RB at={[0, .35, -.06]} size={[1.34, .56, .34]} r={.02} color="#9A5E2C" map={planks(1, 1)} line={0} />
    <RB at={[0, .5, .12]} size={[1.0, .34, .012]} r={.004} color="#FFFFFF" map={striped('#2FA58A', '#F6C440', 12)} line={0} />
  </group>;
}
export function Plaza({t}: {t: number}) {
  return <Lines.Provider value={false}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 44]} /><meshStandardMaterial color="#D8A470" map={cobbles(44)} roughness={.85} /></mesh>
    {/* a back row of houses, a garden wall and green hills close the horizon */}
    {[-11, -6.5, -2, 3, 7.5, 12].map((x, i) => <Orb key={x} at={[x, -.6, -13 - (i % 2) * 2]} r={3.6} scale={[1.5, .62 + (i % 3) * .16, .6]} color={['#6E9A5A', '#85AA62', '#5C8A58'][i % 3]} rough={1} line={0} />)}
    {[-4.8, -3.1, -1.3, 1.3, 3.1, 4.8].map((x, i) => <House key={x} at={[x, 0, -5.6]} w={1.55} h={1.5 + (i % 3) * .35} color={['#E8A0A8', '#F4D488', '#A8CC90', '#E89A60', '#9CC4DC', '#D8B8E0'][i]} door="#6A3E1E" seed={i} />)}
    {/* streets of houses on every side, so from above it is a town */}
    {Array.from({length: 30}, (_, i) => {const row = Math.floor(i / 10), k = i % 10;
      return <House key={i} at={[(k - 4.5) * 1.9 + (row % 2) * .8, 0, -7.9 - row * 1.9]} w={1.45} h={1.4 + ((i * 7) % 4) * .28} color={['#E8A0A8', '#F4D488', '#A8CC90', '#E89A60', '#9CC4DC', '#D8B8E0'][(i + row) % 6]} door="#6A3E1E" seed={i} />;})}
    {[-1, 1].map(k => Array.from({length: 8}, (_, i) => <House key={`${k}${i}`} at={[k * (5.4 + (i % 2) * 1.7), 0, -4.6 + i * 1.2]} turn={-k * Math.PI / 2} w={1.4} h={1.5 + ((i * 5) % 3) * .3} color={['#F4D488', '#E89A60', '#9CC4DC', '#E8A0A8'][i % 4]} door="#6A3E1E" seed={i + 40} />))}
    <group position={[2.6, 0, .9]}>
      <Turned at={[0, 0, 0]} profile={[[.01, 0], [.62, 0], [.66, .26], [.56, .26], [.54, .1]]} color="#C8B898" rough={.8} />
      <mesh position={[0, .2, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.56, 32]} /><meshStandardMaterial color="#3A9AC8" roughness={.15} metalness={.3} /></mesh>
      <Turned at={[0, .1, 0]} profile={[[.12, 0], [.07, .2], [.06, .55], [.26, .66], [.24, .7], [.05, .66], [.04, .86], [.01, .9]]} color="#D8C8A8" />
      {Array.from({length: 12}, (_, i) => {const a = i * .52, u = (t * 1.3 + i * .19) % 1;
        return <Orb key={i} at={[Math.cos(a) * u * .4, .96 + u * .25 - u * u * 1.0, Math.sin(a) * u * .4]} r={.022} color="#CDEBFF" glow="#3A6A8A" line={0} />;})}
    </group>
    <BellTower at={[.05, 0, -3.6]} />
    <House at={[-1.85, 0, -2.2]} turn={.5} w={1.4} h={1.95} color="#EC8048" door="#3E7A8A" seed={0} />
    <House at={[1.85, 0, -2.2]} turn={-.5} w={1.4} h={1.75} color="#D8563E" door="#5A7A3A" seed={1} />
    <House at={[-3.4, 0, -2.6]} turn={.75} w={1.3} h={2.4} color="#F6C65A" door="#6A3E1E" seed={2} />
    <House at={[3.4, 0, -2.6]} turn={-.75} w={1.3} h={2.2} color="#7AB8C0" door="#6A3E1E" seed={3} />
    <Barrel at={[1.05, 0, -.5]} /><Barrel at={[1.42, 0, -.3]} s={.78} />
    <Crate at={[-1.5, 0, -.4]} turn={.4} /><Crate at={[-1.45, .36, -.42]} s={.7} turn={-.2} />
    <Sack at={[-1.15, 0, -.15]} /><Sack at={[1.55, 0, .2]} s={.8} />
    <Flags y={2.95} z={-1.25} t={t} /><Flags y={3.5} z={-2.1} t={t + 1} />
    <Jar at={[-1.15, 0, -1.35]} s={1.25} /><Jar at={[-.82, 0, -1.55]} s={.9} color="#8A4A2E" /><Jar at={[1.25, 0, -1.45]} s={1.05} />
  </Lines.Provider>;
}
