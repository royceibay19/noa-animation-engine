// Lola's dining room: a front door, a window with capiz panels and a parol, family furniture, and the long table for the whole family.
import React, {useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import {DoubleSide, ExtrudeGeometry, Object3D, Shape} from 'three';
import {RB, Cy, Orb, Ring, Lines, Art, Mat, paint} from '../props/base.tsx';
import type {V} from '../props/base.tsx';
import {ramp} from '../base3d.tsx';
import {Glow, Shaft} from '../set.tsx';
import {planks, plaster, floorTiles, cobbles, striped, Turned, Rope, surface} from './kit3d.tsx';
import {House} from '../props/brgy.tsx';
import {Palm} from '../props/nature.tsx';
import {LeafTree} from '../props/life.tsx';
import {dice} from '../../lib/noise.ts';

const BACK = -2.5, SIDE = 1.95, TOP = 3.1, WOOD = '#8A5424', DARK = '#6A3A18', WALL = '#D9B987', LOW = '#4E8078';
/** The window opening and the doorway in the back wall: middle, and half the width. */
const WIN = {x: -.74, y: 1.8, w: 1.1, h: 1.12}, DOOR = {x: .86, w: .88, h: 2.08};

/** A panel of capiz: small panes of pearly shell in a wooden grid. */
function Capiz({at, w, h, night}: {at: V; w: number; h: number; night: boolean}) {
  const nx = Math.max(2, Math.round(w / .15)), ny = Math.max(1, Math.round(h / .15));
  return <group position={at}>
    <Art at={[0, 0, 0]} w={w} h={h} id={`capiz${nx},${ny}${night}`} px={384} lit={!night} draw={(x, W, H) => {
      const r = dice(nx * 31 + ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const l = i * W / nx, t = j * H / ny, a = W / nx, b = H / ny, v = (night ? 118 : 206) + r() * 34, g = x.createLinearGradient(l, t, l + a, t + b);
        g.addColorStop(0, night ? `rgb(${v - 14},${v},${v + 26})` : `rgb(${v},${v - 6},${v - 28})`); g.addColorStop(.55, night ? `rgb(${v - 4},${v + 10},${v + 34})` : `rgb(${v + 6},${v + 3},${v - 12})`); g.addColorStop(1, night ? `rgb(${v - 34},${v - 22},${v + 2})` : `rgb(${v - 26},${v - 26},${v - 40})`);
        x.fillStyle = g; x.fillRect(l, t, a, b);
        x.strokeStyle = 'rgba(150,130,100,.28)'; x.lineWidth = 2; for (let k = 1; k < 4; k++) {x.beginPath(); x.ellipse(l + a * .2, t + b * .9, a * .28 * k, b * .26 * k, -.5, 0, 7); x.save(); x.clip(); x.restore(); x.stroke();}
      }
      x.strokeStyle = '#6A3A18'; x.lineWidth = 9; for (let i = 0; i <= nx; i++) {x.beginPath(); x.moveTo(i * W / nx, 0); x.lineTo(i * W / nx, H); x.stroke();} for (let j = 0; j <= ny; j++) {x.beginPath(); x.moveTo(0, j * H / ny); x.lineTo(W, j * H / ny); x.stroke();}
    }} />
    {[-1, 1].map(k => <group key={k}><RB at={[k * w / 2, 0, .01]} size={[.045, h + .045, .05]} r={.01} color={WOOD} /><RB at={[0, k * h / 2, .01]} size={[w, .045, .05]} r={.01} color={WOOD} /></group>)}
  </group>;
}
/** A star lantern of paper and bamboo with two tails. */
function Parol({at, t, night}: {at: V; t: number; night: boolean}) {
  const star = useMemo(() => {const s = new Shape();
    for (let i = 0; i < 10; i++) {const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .1 : .235; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);}
    s.closePath(); return new ExtrudeGeometry(s, {depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .03, bevelSegments: 2});}, []);
  return <group position={at} rotation={[0, 0, Math.sin(t * 1.1) * .02]}>
    <Rope points={[[0, .24, 0], [0, .5, 0]]} r={.005} />
    <mesh geometry={star} castShadow><meshStandardMaterial color="#C8241C" emissive="#E02A10" emissiveIntensity={night ? .55 : .04} roughness={.55} /></mesh>
    {[0, Math.PI].map(side => <group key={side} rotation={[0, side, 0]} position={[0, 0, side ? .03 : 0]}>{Array.from({length: 5}, (_, i) => {const a = Math.PI / 2 + i * Math.PI * .4; return <group key={i}>
      <Cy at={[Math.cos(a) * .115, Math.sin(a) * .115, .068]} r={.006} h={.2} turn={[0, 0, a - Math.PI / 2]} color="#FFE08A" />
      <mesh position={[Math.cos(a) * .1, Math.sin(a) * .1, .062]} rotation={[0, 0, a]}><circleGeometry args={[.05, 3]} /><meshStandardMaterial color="#FFD24A" emissive="#FFA010" emissiveIntensity={night ? .5 : .03} /></mesh></group>;})}</group>)}
    <Ring at={[0, 0, .02]} r={.262} thick={.009} color="#C89A50" />
    {[-1, 1].map(k => <group key={k} position={[k * .15, -.2, .02]} rotation={[0, 0, k * .12]}>
      <Orb at={[0, 0, 0]} r={.03} color="#FFD24A" />
      {[-2, -1, 0, 1, 2].map(i => <mesh key={i} position={[i * .013, -.13 + Math.abs(i) * .012, 0]} rotation={[0, 0, i * .07 + Math.sin(t * 1.6 + i) * .03]}><planeGeometry args={[.011, .23]} /><meshStandardMaterial color={['#3FA05A', '#F4E8CC', '#E8402E', '#F4E8CC', '#3FA05A'][i + 2]} side={DoubleSide} /></mesh>)}
    </group>)}
    {night && <Glow at={[0, 0, .14]} size={1.2} color="#FF4A18" strength={.2} />}
  </group>;
}
/** The front door: panels of wood, a small pane of capiz and a brass knob, the same on both sides. `open` is how far it has swung into the room, in radians. */
function FrontDoor({night, open = 0}: {night: boolean; open?: number}) {
  const w = DOOR.w - .005, h = DOOR.h - .004;
  return <group position={[DOOR.x, 0, BACK]}>
    <group position={[-w / 2, 0, 0]} rotation={[0, -open, 0]}><group position={[w / 2, 0, 0]}>
    <RB at={[0, h / 2, 0]} size={[w, h, .055]} r={.012} color="#8E4A22" map={planks(.7, 1.6)} />
    {[0, Math.PI].map(side => <group key={side} rotation={[0, side, 0]} scale={[side ? -1 : 1, 1, 1]}>
    {[[.5, .74], [1.13, .36]].map(([y, high]) => <group key={y}>
      <RB at={[0, y, .032]} size={[w - .2, high, .02]} r={.01} color={DARK} /><RB at={[0, y, .044]} size={[w - .27, high - .07, .026]} r={.014} color="#A45A2C" map={planks(.6, .4)} /></group>)}
    <RB at={[0, 1.68, .03]} size={[w - .2, .5, .03]} r={.01} color={DARK} />
    <Capiz at={[0, 1.68, .052]} w={w - .27} h={.42} night={night} />
    <Cy at={[w / 2 - .075, 1.0, .05]} r={.034} h={.012} turn={[Math.PI / 2, 0, 0]} color="#C8963A" metal={.8} rough={.3} />
    <Orb at={[w / 2 - .075, 1.0, .09]} r={.032} color="#E5B850" metal={.85} rough={.22} />
    </group>)}
    </group></group>
    {[-1, 1].map(k => <RB key={k} at={[k * (DOOR.w / 2 + .035), DOOR.h / 2, .05]} size={[.1, DOOR.h, .13]} r={.016} color={WOOD} map={planks(.2, 1.4)} />)}
    <RB at={[0, DOOR.h + .04, .05]} size={[DOOR.w + .24, .11, .15]} r={.016} color={WOOD} map={planks(1, .2)} />
  </group>;
}
/** A glass-fronted cabinet with the good plates, against the left wall. */
function Platera() {
  const plate = (x: number, y: number, r: number, c: string) => <group key={`${x},${y}`} position={[x, y + r, .05]} rotation={[-.14, 0, 0]}>
    <Cy at={[0, 0, 0]} r={r} h={.012} turn={[Math.PI / 2, 0, 0]} color="#F4EEDF" rough={.22} /><Ring at={[0, 0, .009]} r={r * .88} thick={.006} color={c} /><Ring at={[0, 0, .009]} r={r * .45} thick={.004} color={c} /></group>;
  return <group position={[-SIDE + .24, 0, -1.2]} rotation={[0, Math.PI / 2, 0]}>
    <RB at={[0, .42, 0]} size={[1.2, .84, .42]} r={.02} color="#7E4520" map={planks(1.2, 1)} />
    {[-.29, .29].map(x => <group key={x}><RB at={[x, .42, .215]} size={[.5, .64, .02]} r={.012} color="#9A5A2C" map={planks(.6, .8)} /><Orb at={[x - Math.sign(x) * .2, .46, .24]} r={.02} color="#E5B850" metal={.8} rough={.25} /></group>)}
    <RB at={[0, .87, .01]} size={[1.28, .06, .48]} r={.02} color="#A8662E" map={planks(1.2, .3)} />
    <RB at={[0, 1.5, -.15]} size={[1.16, 1.2, .04]} r={.01} color="#5A2E12" map={planks(1.2, 1.2)} />
    {[-.58, .58].map(x => <RB key={x} at={[x, 1.5, -.02]} size={[.05, 1.24, .3]} r={.012} color="#7E4520" />)}
    {[1.28, 1.7].map(y => <RB key={y} at={[0, y, -.02]} size={[1.14, .03, .28]} r={.008} color="#9A5A2C" />)}
    <RB at={[0, 2.13, 0]} size={[1.3, .08, .38]} r={.03} color="#A8662E" map={planks(1.2, .2)} />
    {[-.4, -.13, .14, .41].map(x => plate(x, 1.3, .115, '#3A6AB8'))}{[-.38, -.1].map(x => plate(x, 1.72, .125, '#C8583A'))}
    {[.16, .3, .44].map((x, i) => <Turned key={x} at={[x, 1.715, .02]} profile={[[.01, 0], [.045, 0], [.056, .13], [.05, .13], [.04, .012]]} color={['#A8D0C8', '#E8C86A', '#A8D0C8'][i]} rough={.12} />)}
    {[-.36, -.14, .1].map((x, i) => <Turned key={x} at={[x, .9, .02]} profile={[[.01, 0], [.05, 0], [.075, .09], [.066, .09], [.04, .012]]} color={['#F4EEDF', '#D8583A', '#F4EEDF'][i]} rough={.2} />)}
    <Turned at={[.38, .9, 0]} profile={[[.01, 0], [.09, 0], [.13, .12], [.08, .22], [.055, .27], [.08, .32], [.06, .32]]} color="#4E8078" rough={.3} />
  </group>;
}
/** The big wooden spoon and fork that hang in Filipino dining rooms, over a low cabinet with a plant. */
function RightSide() {
  return <group position={[SIDE - .06, 0, -.95]} rotation={[0, -Math.PI / 2, 0]}>
    <group position={[-.17, 1.78, .06]} rotation={[0, 0, .1]}><RB at={[0, -.2, 0]} size={[.05, .66, .03]} r={.02} color="#9A5A2C" /><Orb at={[0, .26, 0]} r={.13} scale={[.8, 1.25, .2]} color="#A8662E" /><Orb at={[0, .27, .018]} r={.1} scale={[.75, 1.2, .16]} color="#7E4520" /></group>
    <group position={[.17, 1.78, .06]} rotation={[0, 0, -.1]}><RB at={[0, -.2, 0]} size={[.05, .66, .03]} r={.02} color="#9A5A2C" /><RB at={[0, .15, 0]} size={[.21, .1, .035]} r={.03} color="#A8662E" />{[-.084, -.028, .028, .084].map(x => <RB key={x} at={[x, .29, 0]} size={[.032, .26, .03]} r={.014} color="#A8662E" />)}</group>
    <RB at={[0, .38, .24]} size={[1.05, .68, .36]} r={.02} color="#7E4520" map={planks(1.1, .8)} />
    <RB at={[0, .74, .24]} size={[1.14, .05, .42]} r={.018} color="#A8662E" map={planks(1.1, .3)} />
    <RB at={[0, .768, .24]} size={[.62, .008, .44]} r={.003} color="#FFFFFF" map={striped('#F4E8CC', '#C8583A', 10)} />
    <Turned at={[.14, .77, .24]} profile={[[.01, 0], [.09, 0], [.13, .17], [.115, .17]]} color="#B8623A" />
    {Array.from({length: 15}, (_, i) => {const a = i * 2.4, h = .2 + (i % 5) * .055; return <mesh key={i} position={[.14 + Math.cos(a) * .1, .92 + h * .6, .24 + Math.sin(a) * .09]} rotation={[Math.sin(a) * .5, -a, -Math.cos(a) * .55]} scale={[.045, h * .62, .012]} castShadow><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={['#2F7A3E', '#4FA04C', '#3C8C44'][i % 3]} roughness={.6} /></mesh>;})}
    <Turned at={[-.3, .77, .22]} profile={[[.01, 0], [.07, 0], [.075, .2], [.05, .25], [.05, .29], [.01, .3]]} color="#C8362E" rough={.3} />
  </group>;
}
/** A wall in pieces: painted plaster above, boards below, with a rail between them. */
function Wall({from, to, low = 0, high = TOP}: {from: number; to: number; low?: number; high?: number}) {
  const w = to - from, x = (from + to) / 2, split = 1.02, up = Math.max(low, split);
  return <group>
    {high > split && <RB at={[x, (up + high) / 2, BACK]} size={[w, high - up, .1]} r={.003} color={WALL} map={plaster(1, 1)} />}
    {low < split && <><RB at={[x, (low + Math.min(high, split)) / 2, BACK + .02]} size={[w, Math.min(high, split) - low, .1]} r={.003} color={LOW} map={planks(w * .6, .8)} />
      {Array.from({length: Math.max(1, Math.round(w / .16)) - 1}, (_, i, n = Math.max(1, Math.round(w / .16))) => <RB key={i} at={[from + (i + 1) * w / n, (low + split) / 2, BACK + .074]} size={[.012, split - low, .008]} r={.002} color="#35605A" />)}
      {high > split && <RB at={[x, split, BACK + .08]} size={[w, .065, .07]} r={.015} color={WOOD} />}
      <RB at={[x, .06, BACK + .08]} size={[w, .12, .05]} r={.01} color={DARK} /></>}
  </group>;
}
/** Turns the soft reflections of the studio down. Set again for every picture, because the studio's light sets them too. */
function Dim({to}: {to: number}) {
  useFrame(({scene}) => {scene.environmentIntensity = to;});
  return null;
}
/** The night sky far behind the houses, with stars and a full moon in the gap between them. Drawn after the dark of the street, so it stays clear. */
function NightSky() {
  const sky = paint('handaan-sky', 2048, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h), r = dice(61);
    g.addColorStop(0, '#081030'); g.addColorStop(.6, '#142458'); g.addColorStop(1, '#2C4686'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {const d = .6 + r() ** 3 * 2.6; x.fillStyle = `rgba(226,236,255,${.3 + r() * .7})`; x.beginPath(); x.arc(r() * w, r() * h, d, 0, 7); x.fill();}
  });
  const moon = paint('handaan-moon', 1024, 1024, (x, w) => {
    const c = w / 2, R = w * .15, r = dice(17), halo = x.createRadialGradient(c, c, R * .9, c, c, c);
    halo.addColorStop(0, 'rgba(190,212,255,.62)'); halo.addColorStop(.18, 'rgba(150,180,250,.3)'); halo.addColorStop(.5, 'rgba(120,150,235,.1)'); halo.addColorStop(1, 'rgba(120,150,235,0)');
    x.fillStyle = halo; x.fillRect(0, 0, w, w);
    x.save(); x.beginPath(); x.arc(c, c, R, 0, 7); x.clip(); x.fillStyle = '#F4F2E2'; x.fillRect(0, 0, w, w);
    for (const [u, v, s] of [[-.35, -.3, .34], [.1, -.42, .22], [-.12, .08, .3], [.38, .1, .2], [.02, .5, .24], [-.5, .3, .16]]) {x.fillStyle = 'rgba(168,176,196,.42)'; x.beginPath(); x.ellipse(c + u * R, c + v * R, s * R, s * R * .8, u, 0, 7); x.fill();}
    for (let i = 0; i < 26; i++) {x.fillStyle = 'rgba(150,158,182,.3)'; x.beginPath(); x.arc(c + (r() * 2 - 1) * R, c + (r() * 2 - 1) * R, R * (.03 + r() * .06), 0, 7); x.fill();}
    x.restore();
  });
  return <>
    <mesh position={[0, 5, -15]} renderOrder={3}><planeGeometry args={[30, 13]} /><meshBasicMaterial map={sky} transparent fog={false} depthWrite={false} toneMapped={false} /></mesh>
    <mesh position={[-1.13, 1.62, -12]} renderOrder={4}><planeGeometry args={[2.3, 2.3]} /><meshBasicMaterial map={moon} transparent fog={false} depthWrite={false} toneMapped={false} /></mesh>
  </>;
}
/** Moonlight that comes in through the window and lies on the table: the window frame, the parol and the chairs throw real shadows in it. */
function Moonlight() {
  const target = useMemo(() => {const o = new Object3D(); o.position.set(-.15, .8, .1); return o;}, []);
  return <><primitive object={target} />
    <spotLight position={[-1.72, 2.85, -5.6]} target={target} color="#98B4FF" intensity={1.05} angle={.34} penumbra={.4} decay={0} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.02} shadow-camera-near={2} shadow-camera-far={12} />
    {[0, 1, 2].map(i => <Shaft key={i} at={[WIN.x + .3 + i * .17, 1.12, BACK + .7 + i * .35]} tilt={.42} w={.3} h={1.5} color="#7FA0FF" strength={.07} />)}</>;
}
/** What stands at the front door outside: a low step, a mat and plants in pots. It is lower than the window sill, so it is not seen through the window. */
function Porch() {
  const pot = (x: number, z: number, s: number, c: string, seed: number) => <group key={x} position={[x, .06, z]} scale={s}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.13, 0], [.18, .24], [.2, .24], [.2, .29], [.165, .29], [.15, .22]]} color={c} />
    <Cy at={[0, .24, 0]} r={.15} h={.02} color="#4A3222" />
    {Array.from({length: 17}, (_, i) => {const a = i * 2.4 + seed, h = .2 + (i % 5) * .06; return <mesh key={i} position={[Math.cos(a) * .12, .28 + h * .7, Math.sin(a) * .12]} rotation={[Math.sin(a) * .5, -a, -Math.cos(a) * .5]} scale={[.05, h * .62, .014]} castShadow><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={['#3F8C46', '#5CAE54', '#4C9C4C'][i % 3]} roughness={.6} /></mesh>;})}
    {Array.from({length: 7}, (_, i) => <Orb key={i} at={[Math.cos(i * 2.4 + seed) * .15, .52 + (i % 3) * .07, Math.sin(i * 2.4 + seed) * .15]} r={.038} scale={[1, .7, 1]} color={seed % 2 ? '#E8485A' : '#F2B83A'} />)}
  </group>;
  return <group>
    <RB at={[DOOR.x, .0, BACK - .52]} size={[1.5, .1, .94]} r={.02} color="#B9AFA0" map={plaster(1, .6)} />
    <RB at={[DOOR.x, .06, BACK - .42]} size={[.74, .022, .42]} r={.01} color="#B87A3A" map={striped('#F4E8CC', '#D8B078', 12)} />
    {pot(DOOR.x + .66, BACK - .4, .95, '#B8623A', 1)}{pot(DOOR.x - .7, BACK - .42, .8, '#C87A48', 2)}
  </group>;
}
/** Morning sun that falls in through the open door, with the shadow of whoever stands there. */
function DoorLight({much}: {much: number}) {
  const target = useMemo(() => {const o = new Object3D(); o.position.set(DOOR.x - .5, 0, BACK + 1.7); return o;}, []);
  return <><primitive object={target} />
    <spotLight position={[DOOR.x + 1.1, 3.1, BACK - 4.2]} target={target} color="#FFE0A0" intensity={1.5 * much} angle={.3} penumbra={.3} decay={0} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.02} shadow-camera-near={1} shadow-camera-far={12} />
    <Glow at={[DOOR.x, 1.1, BACK - .7]} size={2.6} color="#FFE6B0" strength={.3 * much} /></>;
}
/** The room is open towards +z, with the table's place in the middle. Outside it is New Year's Eve, or the morning after. */
export function DiningRoom({t, morning = false, door = 0, front = false}: {t: number; morning?: boolean; /** How far the front door is open, in radians. */ door?: number; /** Seen from the street: what is out there stands behind the camera and is left out. */ front?: boolean}) {
  const night = !morning, l = WIN.x - WIN.w / 2, r = WIN.x + WIN.w / 2, sill = WIN.y - WIN.h / 2, head = WIN.y + WIN.h / 2, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2;
  return <Lines.Provider value={false}>
    <mesh position={[0, 0, .4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4, 6]} /><meshStandardMaterial color={morning ? '#D8BCA0' : '#B08E78'} map={floorTiles(6)} roughness={morning ? .36 + .5 * Math.min(1, door) : .9} /></mesh>
    {door > 0 && <><Porch /><mesh position={[3.4, -.03, BACK - 4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[6.2, 6.2]} /><meshStandardMaterial color={morning ? '#D8C4A0' : '#3A4458'} map={cobbles(4)} roughness={.95} /></mesh></>}
    {front && <RB at={[0, TOP / 2, 3.3]} size={[SIDE * 2, TOP, .1]} color="#8A6E4C" map={plaster(2, 1)} />}{door > 0 && morning && <DoorLight much={Math.min(1, door)} />}
    {!front && <>{/* outside */}
    <mesh position={[0, -.04, -9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[50, 13]} /><meshStandardMaterial color={morning ? '#A8B078' : '#4A5A5A'} map={cobbles(20)} roughness={.8} /></mesh>
    {[[-3.9, -8.6, .15], [1.9, -9.6, 0], [4.9, -8.8, -.15]].map(([x, z, turn], i) => <House key={i} at={[x, 0, z]} turn={turn} w={2.7} floors={1 + i % 2} wall={['#E8A860', '#8CBCC8', '#D88A8A'][i]} roof={['#A8442E', '#5A7A9A', '#8A5A3A'][i]} seed={i + 5} night={night} />)}
    {/* low hills behind the houses */}
    {[[-3.2, 3.4, .95], [.4, 3, .7], [4.2, 3.6, 1]].map(([x, w, h], i) => <mesh key={i} position={[x, -.05, -14]} scale={[w, h, .6]}><sphereGeometry args={[1, 32, 16]} /><meshStandardMaterial color={morning ? ['#6FA05A', '#86B066', '#5E9455'][i] : '#101C3A'} roughness={1} /></mesh>)}
    <Palm at={[-2.75, 0, -6.6]} s={1.15} />{morning && <LeafTree at={[.7, 0, -7.4]} s={.9} />}
    {morning && <Glow at={[WIN.x, 2.1, -4]} size={3.2} color="#FFE2A0" strength={.5} />}
    {/* the night lies over the street; what is closer than this (fireworks, people at the window) stays bright */}
    {night && <mesh position={[0, 3, -5]}><planeGeometry args={[16, 9]} /><meshBasicMaterial color="#0B1434" transparent opacity={.66} fog={false} depthWrite={false} /></mesh>}
    {night && <NightSky />}</>}
    {/* the back wall round the window and the doorway */}
    <Wall from={-SIDE} to={l} /><Wall from={l} to={r} high={sill} /><Wall from={l} to={r} low={head} /><Wall from={r} to={a} /><Wall from={a} to={b} low={DOOR.h} /><Wall from={b} to={SIDE} />
    {[-1, 1].map(k => <group key={k} position={[k * SIDE, 0, .4]} rotation={[0, -k * Math.PI / 2, 0]}>
      <RB at={[0, 2.06, -.05]} size={[5.8, 2.08, .1]} r={.003} color="#CCA974" map={plaster(3, 1)} /><RB at={[0, .51, -.03]} size={[5.8, 1.02, .1]} r={.003} color="#457068" map={planks(3.5, .8)} />
      {Array.from({length: 35}, (_, i) => <RB key={i} at={[-2.8 + i * .165, .51, .024]} size={[.012, 1.02, .008]} r={.002} color="#2F5650" />)}
      <RB at={[0, 1.02, .03]} size={[5.8, .065, .07]} r={.015} color={WOOD} /><RB at={[0, .06, .03]} size={[5.8, .12, .05]} r={.01} color={DARK} />
      <RB at={[0, TOP - .06, .03]} size={[5.8, .12, .1]} r={.02} color={WOOD} map={planks(3, .2)} />
    </group>)}
    {[-SIDE + .04, SIDE - .04].map(x => <RB key={x} at={[x, TOP / 2, BACK + .07]} size={[.13, TOP, .13]} r={.02} color={WOOD} map={planks(.2, 2)} />)}
    <RB at={[0, TOP - .06, BACK + .08]} size={[SIDE * 2, .12, .1]} r={.02} color={WOOD} map={planks(2, .2)} />
    {/* the ceiling lets the studio's light through, so it throws no shadow on the table */}
    <mesh position={[0, TOP, .4]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[4, 6]} /><meshStandardMaterial color="#B98A54" map={planks(2, 3)} roughness={.8} /></mesh>
    {[-1.5, -.2, 1.1].map(z => <mesh key={z} position={[0, TOP - .07, z]}><boxGeometry args={[4, .14, .13]} /><Mat color={WOOD} map={planks(2, .2)} /></mesh>)}
    {/* the window: frame, sill, panels of capiz slid open, and a short curtain */}
    {[l, r].map(x => <RB key={x} at={[x, WIN.y, BACK + .04]} size={[.075, WIN.h + .1, .17]} r={.012} color={WOOD} map={planks(.2, 1)} />)}
    {[sill, head].map(y => <RB key={y} at={[WIN.x, y, BACK + .04]} size={[WIN.w + .1, .075, .17]} r={.012} color={WOOD} map={planks(1, .2)} />)}
    <RB at={[WIN.x, sill - .055, BACK + .12]} size={[WIN.w + .3, .05, .27]} r={.015} color="#A8662E" map={planks(1, .2)} />
    <Capiz at={[l - .26, WIN.y, BACK + .1]} w={.44} h={WIN.h} night={night} /><Capiz at={[r + .24, WIN.y, BACK + .1]} w={.4} h={WIN.h} night={night} />
    <mesh geometry={surface(90, 8, (u, v) => [WIN.x + (u - .5) * (WIN.w + .16), head + .1 - v * (.25 + .03 * Math.cos(u * Math.PI * 16)), BACK + .2 + Math.sin(u * Math.PI * 26) * .022])} castShadow><meshStandardMaterial map={striped('#F4E8CC', '#C8583A', 12)} side={DoubleSide} roughness={.9} /></mesh>
    <Cy at={[WIN.x, head + .11, BACK + .2]} r={.014} h={WIN.w + .36} turn={[0, 0, Math.PI / 2]} color="#3A2418" />
    <Parol at={[WIN.x - .27, WIN.y + .1, BACK + .16]} t={t} night={night} />
    <FrontDoor night={night} open={door} />
    <RB at={[DOOR.x, .012, BACK + .42]} size={[.78, .024, .44]} r={.01} color="#A83A2E" map={striped('#E8D8B8', '#F4E8CC', 14)} />
    <Platera /><RightSide />
    {/* the lamp over the table */}
    <Cy at={[0, 2.85, -.1]} r={.008} h={.5} color="#2A2420" />
    <Turned at={[0, 2.38, -.1]} profile={[[.3, 0], [.285, .06], [.2, .16], [.08, .24], [.03, .27]]} color="#C8883C" rough={.7} map={planks(3, .5)} />
    <Orb at={[0, 2.4, -.1]} r={.07} color="#FFF2C8" glow={night ? '#8A5010' : '#000000'} />
    {/* at night the soft light from all around is nearly gone: the moon, and a lamp turned very low */}
    {night ? <><Dim to={.07} /><pointLight position={[WIN.x, 1.55, BACK + .5]} color="#5A78D0" intensity={.8} distance={3.2} decay={1.5} /><Glow at={[0, 2.32, .1]} size={.9} color="#FF9A40" strength={.2} /><spotLight position={[0, 2.36, -.1]} color="#FFC070" intensity={1.9} angle={.8} penumbra={1} distance={6} decay={1.5} /><Moonlight /></>
      : <><pointLight position={[WIN.x + .3, 1.5, BACK + 1.3]} color="#FFE0A8" intensity={1.6} distance={5} decay={1.6} />{[0, 1, 2].map(i => <Shaft key={i} at={[-.42 + i * .3, 1.25, BACK + .5 + i * .3]} tilt={.5} w={.34} h={2.7} color="#FFE2A8" strength={.13} />)}</>}
  </Lines.Provider>;
}

/** The same room while its front door opens: it starts to move half a second into the scene and stands open from the second second on. */
export const DoorOpens = ({t, morning}: {t: number; morning?: boolean}) => <DiningRoom t={t} morning={morning} door={ramp(t, .5, 1.4) * 1.72} />;

/** Boards and frames on the street side of the back wall, a tin roof over it, and the neighbourhood on both sides. */
function Outside({night}: {night: boolean}) {
  const l = WIN.x - WIN.w / 2, r = WIN.x + WIN.w / 2, sill = WIN.y - WIN.h / 2, head = WIN.y + WIN.h / 2, a = DOOR.x - DOOR.w / 2, b = DOOR.x + DOOR.w / 2, Z = BACK - .075, end = SIDE + .14;
  const top = TOP + .28, boards = [[-end, l, .5, top], [l, r, .5, sill], [l, r, head, top], [r, a, .5, top], [a, b, DOOR.h, top], [b, end, .5, top]], stone = [[-end, a], [b, end]];
  return <group>
    {boards.map(([x0, x1, y0, y1], i) => <group key={i}><RB at={[(x0 + x1) / 2, (y0 + y1) / 2, Z]} size={[x1 - x0, y1 - y0, .05]} r={.003} color="#A9CDBE" map={planks((x1 - x0) * .6, (y1 - y0) * .8)} />
      {Array.from({length: Math.floor((y1 - y0) / .19)}, (_, k) => <RB key={k} at={[(x0 + x1) / 2, y0 + (k + 1) * .19, Z - .027]} size={[x1 - x0, .014, .012]} r={.003} color="#7FA698" />)}</group>)}
    {stone.map(([x0, x1], i) => <group key={i}><RB at={[(x0 + x1) / 2, .25, Z - .02]} size={[x1 - x0, .5, .09]} r={.01} color="#C8B494" map={plaster(2, .5)} /><RB at={[(x0 + x1) / 2, .52, Z - .04]} size={[x1 - x0, .06, .14]} r={.015} color="#F4EBD8" /></group>)}
    {[-end + .05, end - .05].map(x => <RB key={x} at={[x, TOP / 2, Z - .02]} size={[.14, TOP, .12]} r={.015} color="#F4EBD8" map={planks(.2, 2)} />)}
    {/* frames of the window and the door */}
    {[l - .05, r + .05].map(x => <RB key={x} at={[x, WIN.y, Z - .04]} size={[.11, WIN.h + .2, .09]} r={.015} color="#F4EBD8" />)}
    <RB at={[WIN.x, head + .06, Z - .05]} size={[WIN.w + .32, .12, .11]} r={.015} color="#F4EBD8" /><RB at={[WIN.x, sill - .06, Z - .1]} size={[WIN.w + .36, .09, .22]} r={.015} color="#F4EBD8" />
    {/* a box of flowers under the window */}
    <RB at={[WIN.x, sill - .22, Z - .15]} size={[WIN.w, .19, .2]} r={.02} color="#9A5A2C" map={planks(1, .2)} />
    {Array.from({length: 26}, (_, i) => <Orb key={i} at={[WIN.x + (i / 25 - .5) * (WIN.w - .1), sill - .11 + (i % 3) * .035 + (i % 2) * (i % 4 > 0 ? .055 : 0), Z - .15 + (i % 2 ? .05 : -.05)]} r={.052} scale={[1, .8, 1]} color={i % 4 === 1 ? '#E8485A' : i % 4 === 3 ? '#F2B83A' : i % 2 ? '#4C9C4C' : '#3F8C46'} />)}
    {[a - .055, b + .055].map(x => <RB key={x} at={[x, DOOR.h / 2, Z - .04]} size={[.12, DOOR.h, .1]} r={.015} color="#F4EBD8" />)}
    <RB at={[DOOR.x, DOOR.h + .06, Z - .05]} size={[DOOR.w + .34, .13, .12]} r={.015} color="#F4EBD8" />
    {/* the roof, which comes down over the step, on two posts */}
    <group position={[0, TOP + .22, BACK - .3]} rotation={[-.34, 0, 0]}>
      <RB at={[0, 0, .5]} size={[SIDE * 2 + .8, .06, 3]} r={.01} color="#A8442E" />
      {Array.from({length: 29}, (_, i) => <Cy key={i} at={[(i - 14) * .163, .03, .5]} r={.04} h={3} turn={[Math.PI / 2, 0, 0]} sides={12} color={i % 2 ? '#B84E36' : '#A8442E'} rough={.5} />)}
      <RB at={[0, -.07, -1.0]} size={[SIDE * 2 + .8, .15, .05]} r={.01} color="#F4EBD8" />
    </group>
    {[-SIDE - .1, SIDE + .1].map(x => <group key={x}><RB at={[x, 1.42, BACK - 1.12]} size={[.12, 2.84, .12]} r={.02} color="#F4EBD8" map={planks(.2, 2)} /><RB at={[x, .1, BACK - 1.12]} size={[.24, .2, .24]} r={.02} color="#C8B494" /></group>)}
    <mesh position={[0, -.045, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 44]} /><meshStandardMaterial color={night ? '#2E4438' : '#7FA85A'} roughness={1} /></mesh>
    <mesh position={[0, -.03, BACK - 7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[13.9, 13.9]} /><meshStandardMaterial color={night ? '#5A6478' : '#D8C4A0'} map={cobbles(9)} roughness={.95} /></mesh>
    <House at={[-4.6, 0, -1.2]} turn={Math.PI} w={3} floors={2} wall="#E8A860" roof="#5A7A9A" seed={5} night={night} /><House at={[4.7, 0, -1.4]} turn={Math.PI} w={3} floors={1} wall="#D88A8A" roof="#8A5A3A" seed={7} night={night} />
    <Palm at={[-3.4, 0, 2.2]} s={1.9} /><LeafTree at={[3.6, 0, 1.6]} s={1.5} />
  </group>;
}
/** The front of Lola's house from the street, with the door closed. It is the dining room itself, turned round, so the parol and the window are the same ones. */
export const HouseFront = ({t, morning = false}: {t: number; morning?: boolean}) => <group position={[0, 0, BACK]} rotation={[0, Math.PI, 0]}>
  <DiningRoom t={t} morning={morning} front /><Lines.Provider value={false}><Porch /><Outside night={!morning} /></Lines.Provider>
</group>;

const LONG = 2.3, WIDE = 1.14;
const cloth = () => paint('handaan-cloth', 1024, 2048, (x, w, h) => {
  const r = dice(44);
  x.fillStyle = '#F6EDD8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {x.fillStyle = `rgba(150,120,80,${r() * .1})`; i % 2 ? x.fillRect(r() * w, r() * h, 9, 1) : x.fillRect(r() * w, r() * h, 1, 9);}
  const flower = (cx: number, cy: number, s: number, c: string) => {for (let k = 0; k < 5; k++) {const a = k * Math.PI * .4; x.fillStyle = c; x.beginPath(); x.ellipse(cx + Math.cos(a) * s, cy + Math.sin(a) * s, s * .8, s * .55, a, 0, 7); x.fill();} x.fillStyle = '#F2B83A'; x.beginPath(); x.arc(cx, cy, s * .45, 0, 7); x.fill();};
  x.strokeStyle = '#B8362E'; x.lineWidth = 10; x.strokeRect(70, 70, w - 140, h - 140); x.lineWidth = 4; x.strokeRect(94, 94, w - 188, h - 188);
  const bloom = (px: number, py: number, i: number) => {x.fillStyle = '#4E8A4E'; for (const k of [-1, 1]) {x.beginPath(); x.ellipse(px + k * 26, py + 12, 17, 8, k * .5, 0, 7); x.fill();} flower(px, py, 15, i % 2 ? '#D8583A' : '#B8362E');};
  for (let i = 0; i < 8; i++) for (const y of [34, h - 34]) bloom(64 + i * (w - 128) / 7, y, i);
  for (let i = 1; i < 16; i++) for (const y of [34, w - 34]) bloom(y, 34 + i * (h - 68) / 16, i);
});
/** The long family table under an embroidered cloth, for six people: two at the ends and two on each side. Its top is at .79. */
export function FeastTable({at}: {at: V}) {
  const skirt = useMemo(() => {
    // once round the edge of the table top; the cloth hangs in folds that open towards the hem
    const w = WIDE / 2 + .012, d = LONG / 2 + .012, round = 2 * (WIDE + LONG);
    return surface(520, 8, (u, v) => {
      let s = u * round, x = 0, z = 0, nx = 0, nz = 0;
      if (s < WIDE) {x = -w + s / WIDE * 2 * w; z = d; nz = 1;} else if ((s -= WIDE) < LONG) {x = w; z = d - s / LONG * 2 * d; nx = 1;} else if ((s -= LONG) < WIDE) {x = w - s / WIDE * 2 * w; z = -d; nz = -1;} else {s -= WIDE; x = -w; z = -d + s / LONG * 2 * d; nx = -1;}
      const out = v * (.03 + .02 * Math.sin(u * Math.PI * 2 * 38)), hem = v > .99 ? .012 * Math.abs(Math.sin(u * Math.PI * 130)) : 0;
      return [x + nx * out, .79 - v * .27 + hem, z + nz * out];
    });
  }, []);
  return <Lines.Provider value={false}><group position={at}>
    <RB at={[0, .755, 0]} size={[WIDE, .05, LONG]} r={.02} color="#B8783E" map={planks(1, 1.5)} />
    <RB at={[0, .68, 0]} size={[WIDE - .16, .1, LONG - .16]} r={.012} color={WOOD} map={planks(1, .2)} />
    {[-.44, .44].map(x => [-1, 1].map(z => <Turned key={`${x}${z}`} at={[x, 0, z]} profile={[[.045, 0], [.07, .06], [.04, .14], [.068, .34], [.042, .52], [.064, .6], [.064, .7]]} color={WOOD} rough={.45} />))}
    <RB at={[0, .78, 0]} size={[WIDE + .024, .014, LONG + .024]} r={.006} color="#F2E8D2" />
    <mesh position={[0, .7885, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[WIDE, LONG]} /><meshStandardMaterial map={cloth()} roughness={.92} /></mesh>
    <mesh geometry={skirt} castShadow receiveShadow><meshStandardMaterial color="#EFE4CC" roughness={.95} side={DoubleSide} /></mesh>
  </group></Lines.Provider>;
}
