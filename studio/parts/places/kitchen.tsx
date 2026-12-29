// A Filipino kitchen on a rainy morning, and Lola's, the same one on a dry early morning: plank walls, tiled floor, clay stove and fire, shelves of pots, a set table and chairs.
import React from 'react';
import {DoubleSide} from 'three';
import {RB, Cy, Orb, Ring, Lines, Art, words} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {Puffs} from '../base3d.tsx';
import {Glow} from '../set.tsx';
import {planks, plaster, floorTiles, cobbles, striped, Turned, Rope, surface} from './kit3d.tsx';
import {House} from '../props/brgy.tsx';
import {Palm} from '../props/nature.tsx';

const POT: [number, number][] = [[.01, 0], [.14, 0], [.23, .09], [.24, .18], [.17, .28], [.19, .32], [.17, .33]];
const CUP: [number, number][] = [[.01, 0], [.06, 0], [.075, .14], [.066, .14], [.055, .02]];
/** A window with rain running down outside, deep sill and tied-back curtains. */
function RainWindow({at, t, w, h, dry = false}: {at: V; t: number; w: number; h: number; dry?: boolean}) {
  return <group position={at}>
    {dry ? <Art at={[0, 0, 0]} w={w} h={h} id="madaling-araw" px={768} lit draw={(x, W, H) => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8FC4E4'); g.addColorStop(.45, '#F6D9A8'); g.addColorStop(.72, '#FFC27A'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const sun = x.createRadialGradient(W * .68, H * .56, 0, W * .68, H * .56, W * .42); sun.addColorStop(0, 'rgba(255,250,214,1)'); sun.addColorStop(.16, 'rgba(255,240,180,.95)'); sun.addColorStop(.2, 'rgba(255,226,150,.5)'); sun.addColorStop(1, 'rgba(255,210,130,0)'); x.fillStyle = sun; x.fillRect(0, 0, W, H);
      for (const [y, c, a, b] of [[.62, '#9DB88A', .05, 3], [.7, '#7FA868', .045, 5], [.8, '#5C8F52', .03, 4]] as const) {x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * W, H * (y - a * Math.sin(i / 40 * b + y * 20))); x.lineTo(W, H); x.fill();}
      for (const [px, py, s] of [[.16, .86, 1], [.33, .8, .62]]) {x.strokeStyle = '#6A4A2C'; x.lineWidth = 13 * s; x.beginPath(); x.moveTo(px * W, py * H); x.quadraticCurveTo((px + .02) * W, (py - .2 * s) * H, (px + .05 * s) * W, (py - .4 * s) * H); x.stroke();
        for (let k = 0; k < 9; k++) {const an = -Math.PI + k * Math.PI / 8 + .1, L = W * .13 * s, cx = (px + .05 * s) * W, cy = (py - .4 * s) * H; x.strokeStyle = k % 2 ? '#3F7F44' : '#4F9850'; x.lineWidth = 9 * s; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(an) * L * .6, cy + Math.sin(an) * L * .6 - 12 * s, cx + Math.cos(an) * L, cy + Math.sin(an) * L * .5 + 34 * s); x.stroke();}}
    }} /> : <>
    <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#33507E" /></mesh>
    {[[-.45, -.2, .34], [.1, -.28, .46], [.55, -.22, .3]].map(([x, y, s], i) => <mesh key={i} position={[x * w, y * h, .001]} scale={[s * .7, s, 1]}><circleGeometry args={[.5, 20]} /><meshBasicMaterial color="#1E3A4A" /></mesh>)}
    {Array.from({length: 90}, (_, i) => {const x = ((i * .618) % 1 - .5) * (w - .06), y = h / 2 - ((i * .377 + t * (1.2 + (i % 4) * .25)) % 1) * (h - .12);
      return <mesh key={i} position={[x, y - .05, .006]} rotation={[0, 0, .12]}><planeGeometry args={[.007, .1]} /><meshBasicMaterial color="#D8E8FF" transparent opacity={.65} /></mesh>;})}</>}
    {[-w / 2, 0, w / 2].map(x => <RB key={x} at={[x, 0, .04]} size={[x ? .1 : .05, h + .1, .1]} r={.016} color="#9A5E2C" map={planks(.2, 1)} line={0} />)}
    {[-h / 2, .08, h / 2].map((y, i) => <RB key={i} at={[0, y, .04]} size={[w + .2, i === 1 ? .05 : .1, .1]} r={.016} color="#9A5E2C" map={planks(1, .2)} line={0} />)}
    <RB at={[0, -h / 2 - .08, .13]} size={[w + .3, .07, .28]} r={.02} color="#B8783E" map={planks(1, .2)} line={0} />
    <Turned at={[-w * .3, -h / 2 - .045, .16]} profile={[[.01, 0], [.07, 0], [.1, .14], [.085, .14]]} color="#B8623A" />
    {Array.from({length: 9}, (_, i) => <Orb key={i} at={[-w * .3 + Math.cos(i * 2.4) * .08, -h / 2 + .14 + (i % 3) * .05, .16 + Math.sin(i * 2.4) * .05]} r={.05} scale={[1, .55, .8]} color={i % 2 ? '#3F9A4A' : '#5CB85A'} line={0} />)}
    {[-1, 1].map(k => <mesh key={k} geometry={surface(16, 14, (u, v) => {const pinch = 1 - .62 * Math.exp(-Math.pow((v - .62) * 4.2, 2));
      return [k * (w / 2 + .14 - u * .36 * pinch), h / 2 + .06 - v * (h + .08), .12 + Math.sin(u * Math.PI * 5) * .035];})} castShadow>
      <meshStandardMaterial map={striped('#D8583A', '#F4C878', 6)} side={DoubleSide} roughness={.9} /></mesh>)}
    <Cy at={[0, h / 2 + .09, .15]} r={.016} h={w + .52} turn={[0, 0, Math.PI / 2]} color="#3A2418" line={0} />
  </group>;
}
/** A clay stove with a wood fire and a simmering pot. */
function Stove({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <RB at={[0, .3, 0]} size={[.74, .6, .5]} r={.08} color="#C8744A" map={plaster()} line={0} />
    <RB at={[0, .62, 0]} size={[.82, .06, .56]} r={.02} color="#A8562E" line={0} />
    <RB at={[0, .24, .252]} size={[.34, .28, .012]} r={.006} color="#1A0C06" line={0} />
    {[-.07, .07].map(x => <Cy key={x} at={[x, .15, .3]} r={.03} h={.26} turn={[Math.PI / 2, 0, x]} color="#6A3E1E" line={0} />)}
    {[0, 1, 2, 3, 4].map(i => {const h = .09 + Math.abs(Math.sin(t * 9 + i * 2)) * .08;
      return <mesh key={i} position={[(i - 2) * .05, .17 + h / 2, .27]}><coneGeometry args={[.034, h, 10]} /><meshBasicMaterial color={i % 2 ? '#FFC22A' : '#FF6A12'} toneMapped={false} /></mesh>;})}
    <Glow at={[0, .26, .5]} size={1.1} color="#FF8A20" strength={.45 + Math.sin(t * 13) * .08} />
    <Turned at={[0, .65, 0]} profile={POT} color="#8A4428" rough={.45} />
    <Cy at={[0, .955, 0]} r={.16} h={.012} color="#4A2410" rough={.25} line={0} />
    <Cy at={[.11, 1.12, 0]} r={.016} h={.42} turn={[0, 0, -.5]} color="#B8783E" line={0} />
  </group>;
}
function Shelf({at, w}: {at: V; w: number}) {
  return <group position={at}>
    <RB at={[0, 0, 0]} size={[w, .05, .26]} r={.012} color="#9A5E2C" map={planks(1, .2)} line={0} />
    {[-w * .4, w * .4].map(x => <RB key={x} at={[x, -.1, -.04]} size={[.05, .2, .16]} r={.012} turn={[.6, 0, 0]} color="#7A4418" line={0} />)}
  </group>;
}
export function Kitchen({t, morning = false}: {t: number; /** Dry and light outside, the lamp out, steam over the pot, and the calendar on December. */ morning?: boolean}) {
  return <Lines.Provider value={false}>
    <mesh position={[0, 0, .65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4.4, 4.4]} /><meshStandardMaterial color="#C8A890" map={floorTiles(5)} roughness={.45} /></mesh>
    <mesh position={[0, -.02, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#56704A" map={cobbles(30)} roughness={.35} /></mesh>
    <RB at={[0, .02, 2.95]} size={[4.6, .14, .2]} r={.05} color="#7A4418" map={planks(3, .2)} line={0} />
    {[[-3.9, -.8, .9], [3.9, -.6, -.9], [-3.6, -4.2, .4], [-.2, -4.8, 0], [3.4, -4.4, -.4], [-5.8, 2.2, 1.3], [5.8, 2.4, -1.3]].map(([x, z, turn], i) =>
      <House key={i} at={[x, 0, z]} turn={turn} w={2.2} floors={1} wall={['#E8A860', '#8CBCC8', '#D88A8A', '#A8C888', '#E8D088'][i % 5]} roof={['#A8442E', '#5A7A9A', '#8A5A3A'][i % 3]} seed={i + 2} night={!morning} />)}
    {[[-3.6, 1.6], [4.6, 3.4], [-2, -3], [2.1, -3.1], [-6, -2.5], [6.2, -2]].map(([x, z], i) => <Palm key={i} at={[x, 0, z]} s={.8 + (i % 3) * .12} />)}
    {/* lower wall of planks, upper wall of painted plaster */}
    <RB at={[0, 2.1, -1.5]} size={[4.4, 2, .1]} r={.004} color="#7AA8A0" map={plaster(2, 1)} line={0} />
    <RB at={[0, .55, -1.47]} size={[4.4, 1.1, .1]} r={.004} color="#A8662E" map={planks(3, 1)} line={0} />
    {Array.from({length: 15}, (_, i) => <RB key={i} at={[-2.1 + i * .3, .55, -1.41]} size={[.022, 1.1, .012]} r={.004} color="#6A3A18" line={0} />)}
    <RB at={[0, 1.12, -1.4]} size={[4.4, .07, .09]} r={.02} color="#7A4418" line={0} />
    {[-1, 1].map(k => <group key={k} position={[k * 2.15, 0, .35]} rotation={[0, -k * Math.PI / 2, 0]}>
      <RB at={[0, 2.1, 0]} size={[3.8, 2, .1]} r={.004} color="#6E9C94" map={plaster(2, 1)} line={0} />
      <RB at={[0, 3.13, 0]} size={[3.9, .1, .16]} r={.03} color="#8A5424" map={planks(2, .2)} line={0} />
      <RB at={[0, .55, .03]} size={[3.8, 1.1, .1]} r={.004} color="#9A5A28" map={planks(2.5, 1)} line={0} />
      <RB at={[0, 1.12, .09]} size={[3.8, .07, .09]} r={.02} color="#7A4418" line={0} />
      {[-1.5, 0, 1.5].map(x => <RB key={x} at={[x, 1.6, .08]} size={[.14, 3.2, .12]} r={.04} color="#8A5424" map={planks(.2, 2)} line={0} />)}
    </group>)}
    {[-2.02, 2.02].map(x => <RB key={x} at={[x, 1.6, -1.36]} size={[.18, 3.2, .18]} r={.05} color="#8A5424" map={planks(.2, 2)} line={0} />)}
    <group position={[-1.82, 0, -.35]} rotation={[0, Math.PI / 2, 0]}>
      <RB at={[0, .45, 0]} size={[1.1, .9, .46]} r={.07} color="#3E8A7E" map={planks(1, 1)} line={0} />
      <RB at={[0, .93, 0]} size={[1.2, .08, .54]} r={.035} color="#C8884A" map={planks(1, .4)} line={0} />
      {[-.26, .26].map(x => <group key={x}><RB at={[x, .44, .235]} size={[.44, .66, .025]} r={.03} color="#54A496" line={0} /><Orb at={[x + (x < 0 ? .15 : -.15), .46, .27]} r={.032} color="#E8AE45" metal={.7} rough={.3} line={0} /></group>)}
      <Turned at={[-.28, .97, 0]} profile={POT} color="#A4502C" scale={[.8, .8, .8]} />
      <Turned at={[.26, .97, 0]} profile={[[.01, 0], [.14, 0], [.22, .09]]} color="#B87238" />
      {[[.21, 1.07, .04], [.32, 1.07, -.03], [.27, 1.14, .01]].map(([x, y, z], i) => <Orb key={i} at={[x, y, z]} r={.065} color={['#F2A81E', '#E86A2A', '#F6C83A'][i]} rough={.4} line={0} />)}
    </group>
    <Turned at={[1.85, 0, .5]} profile={[[.01, 0], [.22, 0], [.29, .16], [.26, .36], [.14, .47], [.1, .5], [.17, .58], [.01, .55]]} color="#D8BC8A" rough={.95} />
    <Ring at={[1.85, .49, .5]} r={.11} thick={.018} turn={[Math.PI / 2, 0, 0]} color="#8A5A2A" />
    <RainWindow at={[-.12, 2.18, -1.42]} t={t} w={1.3} h={1.05} dry={morning} />
    <Shelf at={[-1.3, 2.55, -1.32]} w={.66} />
    <Shelf at={[-1.3, 1.95, -1.32]} w={.66} />
    {[-1.48, -1.3, -1.12].map((x, i) => <Turned key={x} at={[x, 2.575, -1.32]} profile={CUP} color={['#F4EEDF', '#D8583A', '#2F8A7E'][i]} rough={.25} />)}
    <Turned at={[-1.45, 1.975, -1.32]} profile={POT} color="#A4502C" scale={[.7, .7, .7]} />
    <Turned at={[-1.12, 1.975, -1.32]} profile={[[.01, 0], [.09, 0], [.1, .2], [.06, .26], [.065, .3]]} color="#8AC8D8" rough={.08} />
    <Shelf at={[1.22, 2.45, -1.32]} w={.7} />
    {[1.02, 1.22, 1.42].map(x => <group key={x} position={[x, 2.62, -1.4]} rotation={[-.12, 0, 0]}>
      <Cy at={[0, 0, 0]} r={.095} h={.018} turn={[Math.PI / 2, 0, 0]} color="#E8DCC0" rough={.25} line={0} /><Ring at={[0, 0, .012]} r={.088} thick={.008} color="#3A6AB8" /><Cy at={[0, 0, .012]} r={.045} h={.006} turn={[Math.PI / 2, 0, 0]} color="#C8583A" rough={.3} line={0} /></group>)}
    <Rope points={[[.82, 2.02, -1.36], [1.68, 2.02, -1.36]]} r={.012} color="#3A2418" />
    {[.92, 1.2, 1.5].map((x, i) => <group key={x} position={[x, 2.0, -1.33]} rotation={[0, 0, Math.sin(t * 1.4 + i) * .025]}>
      <Cy at={[0, -.14, 0]} r={.012} h={.28} color="#2A2420" metal={.7} rough={.35} line={0} />
      <Orb at={[0, -.34, 0]} r={.09 + i * .012} scale={[1, 1, .3]} color={i === 1 ? '#B8B8C0' : '#3A3A40'} metal={.75} rough={.3} line={0} /></group>)}
    {morning && <><mesh position={[0, 3.1, .65]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4.4, 4.4]} /><meshStandardMaterial color="#B98A54" map={planks(2, 3)} roughness={.8} /></mesh>
      {[-1, .3, 1.6].map(z => <mesh key={z} position={[0, 3.03, z]}><boxGeometry args={[4.4, .14, .13]} /><meshStandardMaterial color="#8A5424" map={planks(2, .2)} roughness={.7} /></mesh>)}</>}
    <Art at={[1.12, morning ? 1.35 : 1.38, -1.385]} w={morning ? .29 : .32} h={morning ? .36 : .4} id={morning ? 'kalendaryo-disyembre' : 'kalendaryo'} draw={(x, w, h) => {x.fillStyle = '#FFF8EA'; x.fillRect(0, 0, w, h); x.fillStyle = '#C8362E'; x.fillRect(0, 0, w, h * .22); words(x, morning ? 'DISYEMBRE' : 'ENERO', w / 2, h * .11, h * .12, '#fff', w * .9);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {x.fillStyle = '#4A3A30'; x.fillRect(w * .1 + i * w * .14, h * .34 + j * h * .15, w * .08, h * .06);}}} />
    <Stove at={[1.32, 0, -.95]} t={t} />
    {morning && <Puffs t={t} at={[1.32, 1.0, -.95]} n={9} spread={.16} rise={.75} size={.2} strength={.3} speed={.28} />}
    <Turned at={[-1.45, 0, -.95]} profile={[[.01, 0], [.2, 0], [.29, .22], [.27, .42], [.15, .56], [.17, .63], [.15, .63]]} color="#A4502C" rough={.6} />
    {/* the lamp over the table */}
    <Cy at={[.42, 3.35, -.25]} r={.008} h={1.1} color="#2A2420" line={0} />
    <Turned at={[.42, 2.68, -.25]} profile={[[.24, 0], [.21, .05], [.09, .14], [.03, .18]]} color="#E8A23A" rough={.3} metal={.3} />
    <Orb at={[.42, 2.68, -.25]} r={.065} color="#FFF2B0" glow={morning ? '#000000' : '#FFD060'} line={0} />
    {!morning && <Glow at={[.42, 2.55, -.1]} size={2.2} color="#FFB84A" strength={.36} />}
  </Lines.Provider>;
}
/** Lola's kitchen early on the day of the feast. */
export const LolaKitchen = ({t}: {t: number}) => <Kitchen t={t} morning />;
/** A wooden chair facing +z. */
export function Chair({at, turn = 0}: {at: V; turn?: number}) {
  return <Lines.Provider value={false}><group position={at} rotation={[0, turn, 0]}>
    <RB at={[0, .45, 0]} size={[.42, .06, .4]} r={.018} color="#B8783E" map={planks(.5, .5)} line={0} />
    {[-.17, .17].map(x => <group key={x}><Turned at={[x, 0, .15]} profile={[[.022, 0], [.035, .1], [.022, .2], [.034, .42]]} color="#8A5424" />
      <Turned at={[x, 0, -.16]} profile={[[.026, 0], [.03, .45], [.024, .85], [.04, .98], [.008, 1.02]]} color="#8A5424" /></group>)}
    {[.66, .82].map(y => <RB key={y} at={[0, y, -.16]} size={[.36, .09, .035]} r={.014} color="#B8783E" map={planks(.5, .2)} line={0} />)}
  </group></Lines.Provider>;
}
/** The kitchen table with turned legs and a checked runner; its top is at .78. */
export function Table({at = [0, 0, .25]}: {at?: V}) {
  return <Lines.Provider value={false}><group position={at}>
    <RB at={[0, .745, 0]} size={[1.9, .07, .82]} r={.022} color="#C8884A" map={planks(1.5, .7)} rough={.4} line={0} />
    <RB at={[0, .67, 0]} size={[1.74, .09, .68]} r={.012} color="#8A5424" map={planks(1.5, .2)} line={0} />
    {[-.82, .82].map(x => [-.3, .3].map(z => <Turned key={`${x}${z}`} at={[x, 0, z]} profile={[[.04, 0], [.065, .06], [.035, .14], [.06, .34], [.038, .52], [.058, .6], [.058, .68]]} color="#8A5424" rough={.45} />))}
    <RB at={[0, .786, 0]} size={[.78, .01, .84]} r={.003} color="#FFFFFF" map={striped('#C8362E', '#F4E8CC', 10)} line={0} />
    <Turned at={[-.66, .78, .08]} profile={CUP} color="#2F8A7E" rough={.2} scale={[1.2, 1.2, 1.2]} />
    <Turned at={[.7, .78, -.12]} profile={[[.01, 0], [.08, 0], [.1, .1], [.075, .24], [.095, .28], [.08, .28]]} color="#8AC8D8" rough={.08} />
  </group></Lines.Provider>;
}
