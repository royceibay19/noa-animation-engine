// The things in the world, built with texture and small detail: nipa huts, plants, baskets, lamps, the room.
import React, {useMemo} from 'react';
import {PlaneGeometry, DoubleSide, Vector2, Shape} from 'three';
import type {Texture} from 'three';
import type {V} from '../base3d.tsx';
import {wood, bamboo, thatch, weave, earth, meadow, sackcloth, shell, leaf, ripples, sky, tiled} from '../../lib/tex.ts';
import type {SkyName} from '../../lib/tex.ts';
import {fbm, dice} from '../../lib/noise.ts';
import {Glow, Cloud} from '../cards.tsx';

type Skin = {color: string; map?: Texture; rough?: number; bump?: number; glow?: string; metal?: number};
const Mat = ({color, map, rough = .88, bump = 2.2, glow, metal = 0}: Skin) =>
  <meshStandardMaterial color={color} map={map ?? null} bumpMap={map ?? null} bumpScale={bump} roughness={rough} metalness={metal} emissive={glow ?? '#000000'} />;
export const Block = ({at, size, turn, ...skin}: Skin & {at: V; size: V; turn?: V}) =>
  <mesh position={at} rotation={turn} castShadow receiveShadow><boxGeometry args={size} /><Mat {...skin} /></mesh>;
export const Pole = ({at, r, h, top, turn, sides = 14, ...skin}: Skin & {at: V; r: number; h: number; top?: number; turn?: V; sides?: number}) =>
  <mesh position={at} rotation={turn} castShadow receiveShadow><cylinderGeometry args={[top ?? r, r, h, sides]} /><Mat {...skin} /></mesh>;
const Ring = ({at, r, thick, color, map}: {at: V; r: number; thick: number; color: string; map?: Texture}) =>
  <mesh position={at} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[r, thick, 8, 40]} /><Mat color={color} map={map} /></mesh>;
const Lump = ({at, scale, turn, ...skin}: Skin & {at: V; scale: V; turn?: V}) =>
  <mesh position={at} scale={scale} rotation={turn} castShadow receiveShadow><sphereGeometry args={[1, 24, 18]} /><Mat {...skin} /></mesh>;

// ---------------------------------------------------------------- houses
/** A nipa hut on short stilts: bamboo walls, a thatched gable roof, a plank door and a propped-open window. */
export function Hut({at, wall, roof, s = 1, lit = false, turn = 0}: {at: V; wall: string; roof: string; s?: number; lit?: boolean; turn?: number}) {
  const gable = useMemo(() => {const g = new Shape(); g.moveTo(-.46, 0); g.lineTo(.46, 0); g.lineTo(0, .46); g.closePath(); return g;}, []);
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    {[[-.5, -.38], [.5, -.38], [-.5, .38], [.5, .38]].map(([x, z]) => <Pole key={`${x}${z}`} at={[x, .08, z]} r={.05} h={.18} color="#8A5A30" map={bamboo()} />)}
    <Block at={[0, .17, 0]} size={[1.18, .06, .98]} color="#9A6A3A" map={wood()} />
    <Block at={[0, .56, 0]} size={[1.08, .74, .86]} color={wall} map={tiled(bamboo(), 1.6, 1)} />
    <Block at={[0, .31, .434]} size={[1.1, .26, .012]} color={wall} map={tiled(weave(), 7, 2)} />
    {[-.54, .54].map(x => <Pole key={x} at={[x, .56, .44]} r={.035} h={.78} color="#8A5A30" map={bamboo()} />)}
    <Block at={[0, .93, .44]} size={[1.16, .05, .05]} color="#6A4222" map={wood()} />
    {[-.55, .55].map(x => <mesh key={x} position={[x, .92, 0]} rotation={[0, Math.PI / 2, 0]} castShadow><shapeGeometry args={[gable]} /><meshStandardMaterial color={wall} map={tiled(weave(), 5, 5)} side={DoubleSide} roughness={.9} /></mesh>)}
    {[-1, 1].map(side => <group key={side} position={[0, 1.18, side * .29]} rotation={[side * .7, 0, 0]}>
      <Block at={[0, 0, 0]} size={[1.34, .075, .8]} color={roof} map={tiled(thatch(), 2, 1)} bump={4} />
      <Block at={[0, .05, -side * .13]} size={[1.38, .05, .4]} color={roof} map={tiled(thatch(), 2, .6)} bump={4} />
      {Array.from({length: 15}, (_, i) => <mesh key={i} position={[-.62 + i * .089, -.045, side * .4]} rotation={[side * .35 + Math.PI, 0, Math.sin(i * 5) * .15]} castShadow>
        <coneGeometry args={[.04, .1 + (i % 3) * .03, 5]} /><Mat color={roof} map={thatch()} /></mesh>)}
    </group>)}
    <Pole at={[0, 1.45, 0]} r={.04} h={1.44} color="#7A4E26" map={bamboo()} turn={[0, 0, Math.PI / 2]} />
    {/* door and steps */}
    <Block at={[-.22, .5, .445]} size={[.33, .62, .02]} color="#3A2212" />
    <Block at={[-.22, .49, .462]} size={[.27, .56, .025]} color="#8A5A2E" map={tiled(wood(), .6, 1.6)} />
    <Lump at={[-.13, .49, .485]} scale={[.018, .018, .018]} color="#D9A93C" metal={.6} rough={.4} />
    <Block at={[-.22, .1, .58]} size={[.36, .05, .16]} color="#8A5A30" map={wood()} />
    <Block at={[-.22, .04, .7]} size={[.4, .05, .16]} color="#8A5A30" map={wood()} />
    {/* window */}
    <Block at={[.25, .6, .445]} size={[.36, .32, .02]} color="#3A2212" />
    <mesh position={[.25, .6, .458]}><planeGeometry args={[.3, .26]} /><meshBasicMaterial color={lit ? '#FFCB62' : '#2E4A63'} toneMapped={false} /></mesh>
    <Block at={[.25, .6, .47]} size={[.018, .27, .012]} color="#5A3A1E" />
    <Block at={[.25, .6, .47]} size={[.31, .018, .012]} color="#5A3A1E" />
    <Block at={[.25, .82, .55]} size={[.42, .03, .24]} color={roof} map={thatch()} turn={[.45, 0, 0]} />
    <Block at={[.25, .43, .49]} size={[.4, .035, .09]} color="#8A5A30" map={wood()} />
    {lit && <Glow at={[.25, .6, .62]} size={1} color="#FF9E3D" strength={.75} />}
  </group>;
}

// ---------------------------------------------------------------- plants
/** A long leaf that arches over and droops at the tip. */
function Frond({length, width, droop, color, split, ...pos}: {length: number; width: number; droop: number; color: string; split: boolean; rotation: V; position: V}) {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(length, width, 16, 4); g.rotateX(-Math.PI / 2); g.translate(length / 2, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {const u = p.getX(i) / length, side = Math.abs(p.getZ(i)) / (width / 2); p.setY(i, u * length * .38 - droop * u * u * length - side * side * width * .22);}
    g.computeVertexNormals();
    return g;
  }, [length, width, droop]);
  return <mesh {...pos} geometry={geo} castShadow><meshStandardMaterial color={color} map={leaf(split)} alphaTest={.5} side={DoubleSide} roughness={.75} /></mesh>;
}
export function Palm({at, s = 1}: {at: V; s?: number}) {
  const lean = (at[0] > 0 ? -1 : 1) * .05;
  return <group position={at} scale={s}>
    {Array.from({length: 9}, (_, i) => <group key={i} position={[lean * i * i * .13, .1 + i * .19, 0]} rotation={[0, 0, -lean * i * .6]}>
      <Pole at={[0, 0, 0]} r={.1 - i * .005} top={.083 - i * .005} h={.2} color="#A97C4C" map={tiled(wood(), 1, .4)} />
      <Ring at={[0, .09, 0]} r={.086 - i * .005} thick={.016} color="#7A5330" />
    </group>)}
    <group position={[lean * 10.4, 1.76, 0]}>
      {Array.from({length: 11}, (_, i) => <Frond key={i} position={[0, .02 * (i % 3), 0]} rotation={[0, i * 2.4, (i % 3) * .22 - .1]} length={.95 + (i % 4) * .12} width={.42} droop={.62 + (i % 3) * .14} color={['#5FAE45', '#3F8C34', '#7ABF4E'][i % 3]} split />)}
      {[0, 2.1, 4.2].map(a => <Lump key={a} at={[Math.cos(a) * .1, -.07, Math.sin(a) * .1]} scale={[.085, .1, .085]} color="#8FA83A" rough={.6} />)}
    </group>
  </group>;
}
export function Banana({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Pole at={[0, .35, 0]} r={.07} top={.045} h={.7} color="#8FB35A" map={bamboo()} />
    {Array.from({length: 7}, (_, i) => <Frond key={i} position={[0, .62 + (i % 3) * .07, 0]} rotation={[0, i * 2.4, .35 + (i % 3) * .28]} length={.8 + (i % 3) * .14} width={.34} droop={.75} color={['#6DBE3E', '#4E9E30', '#8ACB4A'][i % 3]} split={false} />)}
  </group>;
}
/** Tufts of grass scattered over a patch, keeping the middle clear for the actors. */
export function Grass({n = 60, seed = 3, spread = 7, clear = 1.2, color = '#7FA83A'}: {n?: number; seed?: number; spread?: number; clear?: number; color?: string}) {
  const tufts = useMemo(() => {
    const r = dice(seed);
    return Array.from({length: n}, () => {
      let x = (r() - .5) * spread * 2, z = 1.4 - r() * spread;
      if (Math.abs(x) < clear && z > -1) x += x < 0 ? -clear : clear;
      return {x, z, s: .55 + r() * .8, a: r() * 6};
    });
  }, [n, seed, spread, clear]);
  return <>{tufts.map((q, i) => <group key={i} position={[q.x, 0, q.z]} rotation={[0, q.a, 0]} scale={q.s}>
    {[-2, -1, 0, 1, 2].map(k => <mesh key={k} position={[k * .028, .06 + (2 - Math.abs(k)) * .018, (k % 2) * .025]} rotation={[(k % 2) * .25, 0, -k * .24]} castShadow>
      <coneGeometry args={[.013, .13 + (2 - Math.abs(k)) * .04, 4]} /><Mat color={color} /></mesh>)}
  </group>)}</>;
}
export function Rocks({n = 18, seed = 9, spread = 5, color = '#A9988A'}: {n?: number; seed?: number; spread?: number; color?: string}) {
  const list = useMemo(() => {const r = dice(seed); return Array.from({length: n}, () => ({x: (r() - .5) * spread * 2, z: 1.8 - r() * spread, s: .025 + r() * r() * .15, a: r() * 6}));}, [n, seed, spread]);
  return <>{list.map((q, i) => <mesh key={i} position={[q.x, q.s * .35, q.z]} rotation={[q.a, q.a * 2, 0]} scale={[q.s * 1.4, q.s * .8, q.s]} castShadow receiveShadow>
    <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} roughness={.9} flatShading /></mesh>)}</>;
}

// ---------------------------------------------------------------- things
export const Egg = ({at, scale, color = '#EDE8D2', turn}: {at: V; scale: V; color?: string; turn?: V}) => <Lump at={at} scale={scale} turn={turn} color={color} map={shell()} rough={.42} bump={.4} />;
export function Basket({at, s = 1, eggs = 14}: {at: V; s?: number; eggs?: number}) {
  const profile = useMemo(() => [[0, 0], [.2, 0], [.25, .04], [.3, .15], [.335, .26], [.34, .33], [.31, .33], [.28, .22], [0, .2]].map(([x, y]) => new Vector2(x, y)), []);
  return <group position={at} scale={s}>
    <mesh castShadow receiveShadow><latheGeometry args={[profile, 40]} /><meshStandardMaterial color="#D69A48" map={tiled(weave(), 7, 2)} bumpMap={tiled(weave(), 7, 2)} bumpScale={4} side={DoubleSide} roughness={.8} /></mesh>
    <Ring at={[0, .33, 0]} r={.325} thick={.028} color="#C08838" map={bamboo()} />
    <Ring at={[0, .07, 0]} r={.268} thick={.015} color="#8A5A22" />
    <Ring at={[0, .2, 0]} r={.316} thick={.013} color="#8A5A22" />
    <Pole at={[0, .29, 0]} r={.29} h={.04} color="#E5BC66" map={thatch()} />
    {Array.from({length: eggs}, (_, i) => {const a = i * 2.4, r = i ? .06 + Math.sqrt(i / eggs) * .19 : 0;
      return <Egg key={i} at={[Math.cos(a) * r, .345 + (1 - r / .3) * .05, Math.sin(a) * r]} scale={[.06, .082, .06]} color={i % 3 ? '#EFEAD6' : '#D3E0CE'} turn={[Math.sin(i) * .4, 0, Math.cos(i * 2) * .4]} />;})}
    {Array.from({length: 16}, (_, i) => <Block key={i} at={[Math.cos(i * 2.7) * .29, .335, Math.sin(i * 2.7) * .29]} size={[.13, .008, .012]} color="#F0D080" turn={[0, i * 1.9, .2]} />)}
  </group>;
}
export function Jar({at, s = 1, color = '#B5603A'}: {at: V; s?: number; color?: string}) {
  const profile = useMemo(() => [[0, 0], [.11, 0], [.19, .1], [.2, .2], [.14, .3], [.08, .34], [.1, .38], [.07, .38], [0, .33]].map(([x, y]) => new Vector2(x, y)), []);
  return <group position={at} scale={s}>
    <mesh castShadow receiveShadow><latheGeometry args={[profile, 32]} /><meshStandardMaterial color={color} map={tiled(earth(), 2, 1)} side={DoubleSide} roughness={.55} /></mesh>
    <Ring at={[0, .2, 0]} r={.2} thick={.008} color="#E8C9A0" />
  </group>;
}
export function Sack({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <Lump at={[0, .2, 0]} scale={[.23, .22, .19]} color="#D9BC86" map={tiled(sackcloth(), 2, 2)} />
    <Pole at={[0, .42, 0]} r={.08} top={.12} h={.1} color="#D9BC86" map={sackcloth()} />
    <Ring at={[0, .39, 0]} r={.085} thick={.014} color="#7A4A22" />
  </group>;
}
export function Crate({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <Block at={[0, .17, 0]} size={[.46, .34, .36]} color="#B98750" map={tiled(wood(), .8, .8)} />
    {[.02, .32].map(y => <Block key={y} at={[0, y, 0]} size={[.49, .045, .39]} color="#8A5A2C" map={wood()} />)}
    {[-.22, .22].map(x => <Block key={x} at={[x, .17, .185]} size={[.05, .34, .015]} color="#8A5A2C" map={wood()} />)}
    <Block at={[0, .17, .188]} size={[.5, .04, .012]} color="#8A5A2C" map={wood()} turn={[0, 0, .62]} />
  </group>;
}
export function Fence({from, to, z, h = .55}: {from: number; to: number; z: number; h?: number}) {
  const n = Math.round((to - from) / .34);
  return <>
    {Array.from({length: n + 1}, (_, i) => <group key={i}>
      <Pole at={[from + i * .34, h / 2 + Math.sin(i * 7) * .02, z]} r={.035} h={h + Math.sin(i * 7) * .05} color="#C79C58" map={bamboo()} turn={[0, 0, Math.sin(i * 3.7) * .05]} />
      {[.32, .8].map(k => <Ring key={k} at={[from + i * .34, h * k, z]} r={.042} thick={.008} color="#6A4A22" />)}
    </group>)}
    {[.32, .8].map(k => <Pole key={k} at={[(from + to) / 2, h * k, z + .04]} r={.022} h={to - from + .2} color="#B88A48" map={bamboo()} turn={[0, 0, Math.PI / 2]} />)}
  </>;
}
/** Washing hung out to dry. */
export function Washing({at, t = 0}: {at: V; t?: number}) {
  return <group position={at}>
    {[-.75, .75].map(x => <Pole key={x} at={[x, .62, 0]} r={.028} h={1.24} color="#9A6A3A" map={bamboo()} />)}
    <Pole at={[0, 1.18, 0]} r={.006} h={1.5} color="#3A2A1A" turn={[0, 0, Math.PI / 2]} />
    {['#D9483B', '#F2E9D8', '#3E86C9', '#F2C14E'].map((c, i) => <group key={i} position={[-.52 + i * .35, 1.17, 0]} rotation={[Math.sin(t * 2 + i) * .18, 0, 0]}>
      <Block at={[0, -.17 - (i % 2) * .04, 0]} size={[.26, .32 + (i % 2) * .08, .012]} color={c} map={sackcloth()} />
    </group>)}
  </group>;
}
/** The far distance: a line of trees and roofs, and smoke rising, so the world does not just stop. */
export function Horizon({t, leafy = '#4E7F44', roofs = '#9A5A3E', smoke = '#E8E4E0'}: {t: number; leafy?: string; roofs?: string; smoke?: string}) {
  const list = useMemo(() => {const r = dice(41); return Array.from({length: 70}, (_, i) => ({x: -17 + i * .5 + r(), z: -13 - r() * 11, s: .35 + r() * .8, house: i % 7 === 3}));}, []);
  return <>
    {list.map((q, i) => q.house
      ? <group key={i} position={[q.x, 0, q.z]} scale={q.s * 1.3}><Block at={[0, .3, 0]} size={[.8, .6, .6]} color="#C9A97A" /><mesh position={[0, .82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[.7, .46, 4]} /><meshStandardMaterial color={roofs} flatShading /></mesh></group>
      : <group key={i} position={[q.x, 0, q.z]} scale={q.s}>
        <Pole at={[0, .5, 0]} r={.07} h={1} color="#5A4028" sides={6} />
        {[[0, 1.2, .55], [-.3, .95, .4], [.32, 1, .42]].map(([x, y, s]) => <mesh key={x} position={[x, y, 0]} castShadow><icosahedronGeometry args={[s, 1]} /><meshStandardMaterial color={leafy} flatShading roughness={.9} /></mesh>)}
      </group>)}
    {[[-5.5, -15], [6.5, -18]].map(([x, z], j) => Array.from({length: 6}, (_, i) => {const u = (i / 6 + t * .05) % 1;
      return <Cloud key={`${j}-${i}`} at={[x + u * u * 2.2, 1 + u * 4.5, z]} size={.5 + u * 1.5} color={smoke} strength={.5 * (1 - u)} />;}))}
  </>;
}

/** A solid duck egg, `w` wide, standing at its middle; `crack` draws a break down the front. */
export function DuckEgg({at, w, turn = 0, crack = false}: {at: V; w: number; turn?: number; crack?: boolean}) {
  return <group position={at} rotation={[0, 0, turn]}>
    <Egg at={[0, 0, 0]} scale={[w / 2, w * .66, w / 2]} color="#F4F0DC" />
    {crack && [[-.04, .34, .7], [.06, .2, -.75], [-.05, .06, .7], [.05, -.08, -.7], [-.02, -.21, .6]].map(([x, y, a]) =>
      <Block key={y} at={[x * w, y * w, w * .5 * Math.sqrt(Math.max(0, 1 - (y / .66) ** 2))]} size={[w * .035, w * .2, w * .02]} color="#3A2414" turn={[0, 0, a]} />)}
  </group>;
}
/** A wooden mallet with an iron head; the head sits at the far end of the handle. */
export function Hammer() {
  return <>
    <Pole at={[-.17, 0, 0]} r={.03} h={.44} color="#B07838" map={wood()} turn={[0, 0, Math.PI / 2]} />
    <Block at={[-.41, 0, 0]} size={[.15, .28, .15]} color="#B8C2CC" metal={.55} rough={.38} />
    {[-.115, .115].map(y => <Block key={y} at={[-.41, y, 0]} size={[.165, .035, .165]} color="#5A626C" metal={.6} rough={.4} />)}
  </>;
}
/** A pile of golden rice husk filling a cut-open basket; `k` from 0 to 1 lets it pour in. */
export function Husk({k, n = 520}: {k: number; n?: number}) {
  const bits = useMemo(() => {const r = dice(77); return Array.from({length: n}, () => ({u: r(), x: r() * 2 - 1, z: r(), a: r() * 6, b: r() * 6, len: .05 + r() * .07, c: Math.floor(r() * 4)}));}, [n]);
  return <>{bits.map((q, i) => {
    const y = .12 + q.u * 1.02, wide = .6 + y * .15, fall = Math.min(1, Math.max(0, (k - q.u * .7) / .3));
    return fall <= 0 ? null : <mesh key={i} position={[-.05 + q.x * wide, y + (1 - fall) * 1.2, -.14 + q.z * .2]} rotation={[q.a, q.b, q.a + q.b]} castShadow receiveShadow>
      <cylinderGeometry args={[.008, .013, q.len, 5]} /><meshStandardMaterial color={['#E8BC5E', '#C9923A', '#F6D88E', '#A8742A'][q.c]} roughness={.75} /></mesh>;
  })}</>;
}

// ---------------------------------------------------------------- ground and water
/** Uneven ground. It only dips below zero, so everything placed at height 0 still stands on it. */
export function Ground({color, y = 0, grass = false}: {color: string; y?: number; grass?: boolean}) {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(70, 70, 200, 200); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), far = Math.min(1, Math.max(0, (Math.hypot(x, z) - 2) / 4));
      p.setY(i, -fbm(x / 70 + .5, z / 70 + .5, 38, 3) * (.04 + far * .14));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const map = grass ? tiled(meadow(), 30, 30) : tiled(earth(), 24, 24);
  return <mesh geometry={geo} position={[0, y, 0]} receiveShadow><meshStandardMaterial color={color} map={map} bumpMap={map} bumpScale={grass ? 3 : 5} roughness={.86} /></mesh>;
}
const WATER: Record<SkyName, string> = {morning: '#4FA8D6', gold: '#D08A52', grey: '#6C7E9C', warm: '#7A5A3A', night: '#5A74C0'};
/** Still water that mirrors the sky. */
export function Water({at, size, mood, round = false}: {at: V; size: [number, number]; mood: SkyName; round?: boolean}) {
  return <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} scale={round ? [size[0], size[1], 1] : 1}>
    {round ? <circleGeometry args={[.5, 40]} /> : <planeGeometry args={size} />}
    <meshStandardMaterial color={WATER[mood]} envMap={sky(mood)} envMapIntensity={1.25} metalness={.8} roughness={.1} bumpMap={tiled(ripples(), round ? 2 : size[0], round ? 2 : size[1])} bumpScale={1.4} />
  </mesh>;
}

// ---------------------------------------------------------------- light and rooms
/** A brass lamp with a glass chimney on a wooden stand; `on` from 0 to 1. */
export function Lamp({at, on, light = true}: {at: V; on: number; light?: boolean}) {
  return <group position={at}>
    <Pole at={[0, .52, 0]} r={.042} top={.036} h={.96} color="#7A4A24" map={wood()} />
    <Pole at={[0, .035, 0]} r={.21} top={.17} h={.07} color="#6A3E1E" map={wood()} />
    {[.12, .95].map(y => <Ring key={y} at={[0, y, 0]} r={.052} thick={.014} color="#C9962E" />)}
    <Pole at={[0, 1.06, 0]} r={.09} top={.17} h={.14} color="#C9962E" metal={.7} rough={.35} />
    <Ring at={[0, 1.13, 0]} r={.17} thick={.014} color="#E5B84A" />
    <mesh position={[0, 1.18, 0]}><sphereGeometry args={[.075, 24, 16]} /><meshBasicMaterial color={on > .1 ? '#FFF4CC' : '#4A3A2A'} toneMapped={false} /></mesh>
    <mesh position={[0, 1.21, 0]}><cylinderGeometry args={[.07, .105, .17, 24, 1, true]} /><meshStandardMaterial color="#FFF2D0" transparent opacity={.22} roughness={.1} side={DoubleSide} /></mesh>
    {on > 0 && <Glow at={[0, 1.2, .1]} size={.75} color="#FFC060" strength={.9 * on} />}
    {light && <pointLight position={[0, 1.35, .3]} color="#FF9E3D" intensity={6 * on} distance={5} />}
  </group>;
}
/** The inside of the balut maker's wooden house. */
export function Room({window = '#243B7A'}: {window?: string}) {
  const day = window === '#8FD0FF';
  return <>
    {Array.from({length: 17}, (_, i) => <Block key={i} at={[-3.2 + i * .4, -.05, 0]} size={[.385, .1, 7]} color={i % 3 ? '#9A6A42' : '#A87848'} map={tiled(wood(), 1, 7)} turn={[0, 0, 0]} />)}
    {Array.from({length: 13}, (_, i) => <Block key={i} at={[0, .18 + i * .36, -1.9]} size={[8, .345, .1]} color={i % 2 ? '#8E6140' : '#9C6E48'} map={tiled(wood(), 5, .26)} />)}
    {[-1.78, 1.42].map(x => <Block key={x} at={[x, 2, -1.8]} size={[.16, 4.2, .16]} color="#5E3C22" map={tiled(wood(), .3, 4)} />)}
    <Block at={[0, 3.05, -1.75]} size={[8, .17, .2]} color="#5E3C22" map={tiled(wood(), 6, .3)} />
    {/* window with the sky outside */}
    <mesh position={[.72, 2.25, -1.83]}><planeGeometry args={[.72, .86]} /><meshBasicMaterial map={tiled(sky(day ? 'morning' : 'night'), 1, 1)} color={day ? '#FFFFFF' : window === '#243B7A' ? '#C8D4FF' : '#B8A0C0'} toneMapped={false} /></mesh>
    {[[.72, 2.71, .88, .09], [.72, 1.79, .98, .11], [.72, 2.25, .8, .035]].map(([x, y, w, h], i) => <Block key={i} at={[x, y, -1.78]} size={[w, h, .09]} color="#4A2E18" map={wood()} />)}
    {[.33, .72, 1.11].map((x, i) => <Block key={x} at={[x, 2.25, -1.78]} size={[i === 1 ? .035 : .07, .94, .09]} color="#4A2E18" map={wood()} />)}
    {/* shelves */}
    {[.98, 1.85].map(y => <group key={y}>
      <Block at={[-.9, y, -1.62]} size={[1.5, .065, .46]} color="#6E4526" map={wood()} />
      {[-1.5, -.3].map(x => <Block key={x} at={[x, y - .13, -1.72]} size={[.05, .28, .05]} color="#4A2E18" turn={[-.7, 0, 0]} />)}
    </group>)}
    <Basket at={[-1.25, 1.01, -1.6]} s={.75} /><Basket at={[-.65, 1.01, -1.6]} s={.7} /><Basket at={[-.95, 1.88, -1.6]} s={.75} />
    <Jar at={[-.38, 1.88, -1.6]} s={.85} /><Jar at={[-1.5, 1.88, -1.6]} s={.65} color="#7A8A5A" />
    <Sack at={[1.3, 0, -1.25]} s={1.5} turn={-.3} /><Sack at={[-1.55, 0, -1.2]} s={1.2} turn={.5} /><Jar at={[1.0, 0, -1.55]} s={1.4} />
    <Crate at={[-.95, 0, -1.5]} s={1.15} turn={.15} />
    {/* a calendar, and a bulb of garlic strings hanging from the beam */}
    <Block at={[.05, 1.62, -1.83]} size={[.34, .44, .015]} color="#F2E6C8" map={sackcloth()} turn={[0, 0, .04]} />
    <Block at={[.05, 1.8, -1.815]} size={[.34, .09, .012]} color="#C8402C" turn={[0, 0, .04]} />
    {[0, 1, 2].map(i => [0, 1, 2, 3].map(j => <Block key={`${i}${j}`} at={[-.05 + j * .067, 1.66 - i * .08, -1.815]} size={[.032, .03, .006]} color="#5A4030" />))}
    {[1.28, 1.52].map(x => <group key={x}>
      <Pole at={[x, 2.75, -1.65]} r={.007} h={.55} color="#8A6A3A" />
      {[0, 1, 2, 3].map(i => <Lump key={i} at={[x + (i % 2 ? .035 : -.035), 2.55 - i * .09, -1.65]} scale={[.05, .055, .05]} color={x > 1.4 ? '#C8402C' : '#F0E4C8'} />)}
    </group>)}
  </>;
}
/** Bits of dust drifting in the light. */
export function Motes({t, n = 36, color = '#FFE0A0', strength = .55}: {t: number; n?: number; color?: string; strength?: number}) {
  return <>{Array.from({length: n}, (_, i) => <Glow key={i} at={[Math.sin(i * 7.3) * 1.9 + Math.sin(t * .6 + i) * .12, ((i * .31 + t * (.05 + (i % 3) * .02)) % 2.8) + .1, .9 - (i % 7) * .33]}
    size={.025 + (i % 4) * .012} color={color} strength={strength} />)}</>;
}
/** A work table. */
export function Counter({y = .86}: {y?: number}) {
  return <>
    <Block at={[0, y - .05, .55]} size={[2.5, .1, .9]} color="#C08A52" map={tiled(wood(), 2, .8)} />
    <Block at={[0, y - .13, .96]} size={[2.4, .07, .05]} color="#8A5A30" map={tiled(wood(), 2, .2)} />
    {[-1.1, 1.1].map(x => <Block key={x} at={[x, (y - .1) / 2, .55]} size={[.13, y - .1, .7]} color="#7E5028" map={wood()} />)}
    <Block at={[0, .25, .55]} size={[2.2, .07, .07]} color="#7E5028" map={wood()} />
  </>;
}
