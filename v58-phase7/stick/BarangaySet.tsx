// The barangay in 3D: one long street of places with open fronts so the characters can act in them.
// All names invented. Everything moves from the time t, so renders are repeatable.
import React from 'react';
import {Box, Ball, Wheel, PhStreet} from './PhStreet';
import {LogoSign} from './LogoSign';
import {Surface, TinRoof, Window, Laundry, Plant, UpperFloor, Wires} from './Filipino';
import {NEW_PLACES} from './NewPlaces';
import {Trees} from './TreesView';
import {LAND, ROAD_Z} from './scenery.ts';
import {Other, NoaPanel} from './StickScene';
import {noaSvg, NOA_DESIGN, PEOPLE} from './noa.ts';
import {NOA_SCALE} from './motion.ts';
import {crowdAt} from './crowd.ts';
import {SPOTS, ORDER, PEOPLE_IN} from './barangay.ts';
import type {Resident} from './barangay.ts';

type V = [number, number, number];
const Cone = ({p}: {p: V}) => <group position={p}>
  <mesh position={[0, .2, 0]} castShadow><coneGeometry args={[.12, .4, 20]} /><meshStandardMaterial color="#f26a1b" /></mesh>
  <Box p={[0, .02, 0]} s={[.28, .04, .28]} c="#f26a1b" />
</group>;

const END = SPOTS[ORDER[ORDER.length - 1]].x;
const MID = END / 2, LONG = END + 16;

function Ground() {
  return <group>
    <Surface p={[MID, -.06, .9]} s={[LONG, .12, 5]} c="#c4b69a" kind="plaster" tile={2.2} />
    <Box p={[MID, -.015, -1.62]} s={[LONG, .05, .09]} c="#e3d9c0" />
    <Surface p={[MID, -.09, -2.85]} s={[LONG, .12, 2.5]} c="#6d6864" kind="plaster" tile={1.6} />
    <Surface p={[MID, -.06, -4.75]} s={[LONG, .12, 1.3]} c="#b8ab90" kind="tile" tile={1.4} />
    {/* grass behind everything, so the far trees stand on the ground */}
    <Surface p={[MID, -.08, (LAND.back - 5.35) / 2]} s={[LONG, .12, -5.35 - LAND.back]} c="#6fa64a" kind="plaster" tile={1.8} />
    {/* the road nearest the camera */}
    <Surface p={[MID, -.045, ROAD_Z]} s={[LONG, .1, 1.15]} c="#5f6368" kind="plaster" tile={1.6} />
    {[ROAD_Z - .62, ROAD_Z + .62].map(z => <Box key={z} p={[MID, .01, z]} s={[LONG, .02, .07]} c="#f4d03f" />)}
    {Array.from({length: Math.floor(LONG / .9)}, (_, i) => <Box key={i} p={[-8 + i * .9, .01, ROAD_Z]} s={[.45, .01, .05]} c="#f4f4ee" />)}
    {/* cracks and a drain along Noa's side of the street */}
    {Array.from({length: Math.floor(LONG / 1.7)}, (_, i) => <group key={i} position={[-8 + i * 1.7, 0, 0]}>
      <Box p={[0, .004, -1.1 + (i % 3) * .35]} s={[.5, .004, .012]} rot={[0, (i % 5) * .6, 0]} c="#8a7d66" />
      {i % 4 === 1 && <group position={[.4, .006, -1.42]}>{[-.12, -.04, .04, .12].map(x => <Box key={x} p={[x, 0, 0]} s={[.035, .006, .22]} c="#4a4338" />)}</group>}
    </group>)}
  </group>;
}

/** Two-storey houses far behind, so there is no empty sky between places. The street has its own shops. */
const HOUSES = ['#d7a77a', '#9fc3b4', '#e3c46b', '#c99ab0', '#a9bccb', '#c7b08a'];
function FarSide({camX}: {camX: number}) {
  return <group>{Array.from({length: Math.ceil(LONG / 1.25)}, (_, i) => {
    const x = -7 + i * 1.25;
    if (Math.abs(x - SPOTS.street.x) < 3.1 || Math.abs(x - camX) > 8) return null;
    const h = 1.9 + ((i * 7) % 5) * .35;
    return <group key={i} position={[x, 0, -5.6]}>
      <Surface p={[0, h / 2, 0]} s={[1.14, h, .5]} c={HOUSES[i % 6]} kind={i % 2 ? 'block' : 'plaster'} />
      <TinRoof p={[0, h + .08, .1]} w={1.24} d={.85} c={i % 3 ? '#9aa4a8' : '#a86a4a'} tires={false} />
      <Window p={[-.22, h - .5, .27]} w={.36} h={.34} />
      {i % 2 === 0 && <Window p={[.25, h - 1.15, .27]} w={.3} h={.32} />}
    </group>;
  })}</group>;
}

function WorkSite({t}: {t: number}) {
  return <group>
    <Surface p={[0, .01, -2.4]} s={[3.4, .06, 1.6]} c="#b39a72" kind="plaster" />
    {/* unfinished concrete frame, two floors */}
    <Surface p={[0, 1.0, -3.2]} s={[3.1, 2.0, .1]} c="#a5a197" kind="block" />
    {[-1.45, -.5, .5, 1.45].map(x => <Surface key={x} p={[x, 1.9, -3.0]} s={[.2, 3.8, .2]} c="#b4b0a6" kind="plaster" />)}
    {[2.05, 3.55].map(y => <Surface key={y} p={[0, y, -3.0]} s={[3.15, .17, .45]} c="#bdb9af" kind="plaster" />)}
    {[-1.45, -.5, .5, 1.45].map(x => <group key={x}>{[-.05, .05].map(dx => <Box key={dx} p={[x + dx, 4.05, -3.0]} s={[.022, .55, .022]} c="#8b4a2a" />)}</group>)}
    {/* blue tarp */}
    <Box p={[-.98, 2.8, -3.05]} s={[.82, 1.3, .03]} rot={[0, 0, Math.sin(t * 1.6) * .025]} c="#2f77c4" />
    {/* scaffolding */}
    {[.95, 1.55].map(x => <Box key={x} p={[x, 1.5, -2.55]} s={[.05, 3.0, .05]} c="#6b7f8c" />)}
    {[1.05, 2.1, 2.95].map(y => <Surface key={y} p={[1.25, y, -2.55]} s={[.75, .06, .34]} c="#c08a45" kind="wood" tile={.3} />)}
    {/* hollow blocks, sand pile, wheelbarrow, cones */}
    {Array.from({length: 12}, (_, i) => <Surface key={i} p={[-1.4 + (i % 4) * .27, .12 + Math.floor(i / 4) * .17, -1.95]} s={[.25, .16, .2]} c="#a19e95" kind="plaster" tile={.3} />)}
    <mesh position={[-.45, .22, -2.65]} castShadow><coneGeometry args={[.52, .45, 24]} /><meshStandardMaterial color="#cbb083" roughness={1} /></mesh>
    <group position={[.75, 0, -2.15]}><Box p={[0, .34, 0]} s={[.55, .22, .36]} rot={[0, 0, .1]} c="#2e7d32" /><Wheel p={[.24, .14, .08]} r={.14} /><Box p={[-.36, .36, 0]} s={[.3, .035, .035]} c="#444444" /></group>
    <Cone p={[1.25, 0, -1.65]} /><Cone p={[1.55, 0, -1.95]} />
    <LogoSign p={[0, 2.5, -2.4]} w={2.4} h={.38} bg="#1d3d6b" fg="#ffd23f" text={SPOTS.work.sign!} />
  </group>;
}

/** A room with the front wall taken off. */
function Room({wall, floor, children}: {wall: string; floor: string; children: React.ReactNode}) {
  return <group>
    <Surface p={[0, .02, -2.45]} s={[3.2, .08, 1.6]} c={floor} kind="tile" tile={.9} />
    <Surface p={[0, 1.25, -3.2]} s={[3.2, 2.5, .1]} c={wall} kind="block" />
    {[-1.6, 1.6].map(x => <Surface key={x} p={[x, 1.25, -2.65]} s={[.1, 2.5, 1.2]} c={wall} kind="block" />)}
    {children}
  </group>;
}

function House({t}: {t: number}) {
  return <group>
    <Room wall="#8ec6b8" floor="#c9a877">
      <Window p={[-.85, 1.55, -3.12]} w={.75} h={.6} />
      <Box p={[-1.17, 1.55, -3.02]} s={[.2, .72, .04]} c="#e07a3f" /><Box p={[-.53, 1.55, -3.02]} s={[.2, .72, .04]} c="#e07a3f" />
      {/* calendar, family photo, wall clock */}
      <Box p={[.1, 1.65, -3.13]} s={[.28, .4, .03]} c="#ffffff" /><Box p={[.1, 1.8, -3.11]} s={[.28, .1, .03]} c="#c0392b" />
      <Box p={[.7, 1.65, -3.13]} s={[.46, .34, .03]} c="#7a5836" /><Box p={[.7, 1.65, -3.11]} s={[.38, .26, .03]} c="#f4d06f" />
      <mesh position={[1.25, 1.85, -3.11]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.14, .14, .04, 28]} /><meshStandardMaterial color="#f4f4ee" /></mesh>
      <Box p={[1.25, 1.89, -3.08]} s={[.015, .09, .01]} c="#222222" /><Box p={[1.28, 1.85, -3.08]} s={[.07, .015, .01]} c="#222222" />
      {/* table with plates, two stools */}
      <Surface p={[.55, .62, -2.35]} s={[1.0, .07, .6]} c="#a97c4f" kind="wood" tile={.4} />
      {[.13, .97].map(x => <Box key={x} p={[x, .31, -2.35]} s={[.08, .62, .08]} c="#7a5836" />)}
      {[.32, .78].map(x => <mesh key={x} position={[x, .67, -2.3]}><cylinderGeometry args={[.13, .1, .025, 24]} /><meshStandardMaterial color="#f4f4ee" /></mesh>)}
      {[-.2, 1.3].map(x => <group key={x}><Box p={[x, .36, -2.3]} s={[.32, .06, .32]} c="#c0392b" /><Box p={[x, .18, -2.3]} s={[.07, .34, .07]} c="#8b2c20" /></group>)}
      {/* cabinet with a rice cooker, standing fan */}
      <Surface p={[-1.2, .35, -2.9]} s={[.55, .62, .45]} c="#a97c4f" kind="wood" tile={.3} />
      <mesh position={[-1.2, .77, -2.88]} castShadow><cylinderGeometry args={[.16, .15, .2, 24]} /><meshStandardMaterial color="#f2f2ee" /></mesh>
      <mesh position={[-1.2, .89, -2.88]}><cylinderGeometry args={[.13, .16, .05, 24]} /><meshStandardMaterial color="#c0392b" /></mesh>
      <Box p={[1.35, .5, -2.9]} s={[.04, 1.0, .04]} c="#cccccc" />
      <group position={[1.35, 1.05, -2.86]} rotation={[0, 0, t * 14]}>{[0, 1, 2].map(i => <group key={i} rotation={[0, 0, i * Math.PI * 2 / 3]}><Box p={[0, .1, 0]} s={[.09, .18, .015]} c="#5dade2" /></group>)}</group>
      <mesh position={[1.35, 1.05, -2.83]}><torusGeometry args={[.22, .012, 8, 32]} /><meshStandardMaterial color="#cccccc" /></mesh>
    </Room>
    <UpperFloor c="#d79a73" t={t} />
    <Plant p={[-1.42, .06, -1.75]} size={1.1} /><Plant p={[1.45, .06, -1.75]} />
    <LogoSign p={[0, 2.3, -1.66]} w={1.9} h={.36} bg="#7a4a2a" fg="#fff3c4" text={SPOTS.house.sign!} />
  </group>;
}

function Store({t}: {t: number}) {
  const goods = ['#2c3e50', '#e74c3c', '#3498db', '#ecf0f1', '#f1c40f'];
  return <group>
    <Room wall="#f2b45e" floor="#b9b2a4">
      {[.55, 1.1, 1.65].map(y => <Surface key={y} p={[0, y, -3.0]} s={[2.9, .05, .3]} c="#8a643c" kind="wood" tile={.4} />)}
      {/* top shelf phones, middle shelf shoes, bottom TVs */}
      {Array.from({length: 9}, (_, i) => <group key={i} position={[-1.2 + i * .3, 1.82, -2.98]}><Box p={[0, 0, 0]} s={[.14, .27, .04]} c="#1d1d1d" /><Box p={[0, 0, .025]} s={[.11, .21, .01]} c={goods[(i % 4) + 1]} /></group>)}
      {Array.from({length: 7}, (_, i) => <group key={i} position={[-1.15 + i * .38, 1.21, -2.95]}><Box p={[0, 0, 0]} s={[.24, .1, .14]} c={goods[i % 5]} /><Box p={[-.06, .08, 0]} s={[.11, .09, .13]} c={goods[i % 5]} /></group>)}
      {[-.95, 0, .95].map(x => <group key={x}><Box p={[x, .81, -2.95]} s={[.68, .44, .1]} c="#1d1d1d" /><Box p={[x, .81, -2.89]} s={[.6, .36, .02]} c="#4fb3e8" /></group>)}
      {/* counter with jars */}
      <Surface p={[.75, .38, -2.0]} s={[1.35, .72, .35]} c="#c0392b" kind="wood" tile={.5} />
      <Box p={[.75, .77, -2.0]} s={[1.45, .07, .42]} c="#f3e2b3" />
      {[.35, .65, .95].map((x, i) => <group key={x} position={[x, .93, -1.98]}><mesh castShadow><cylinderGeometry args={[.1, .1, .24, 18]} /><meshStandardMaterial color={goods[i + 1]} transparent opacity={.75} /></mesh><Box p={[0, .14, 0]} s={[.17, .04, .17]} c="#c0392b" /></group>)}
    </Room>
    <UpperFloor c="#8fb58a" t={t} laundry={false} />
    {/* strings of sachets hanging in front, like every tindahan */}
    {[-1.4, -1.22, 1.22, 1.4].map((x, k) => <group key={x} position={[x, 2.05, -1.72]} rotation={[0, 0, Math.sin(t * 1.8 + k) * .04]}>
      {Array.from({length: 8}, (_, i) => <Box key={i} p={[0, -i * .13, 0]} s={[.13, .11, .02]} c={goods[(i + k) % 5]} />)}
    </group>)}
    <LogoSign p={[0, 2.33, -1.66]} w={2.8} h={.38} bg="#a8321f" text={SPOTS.store.sign!} />
  </group>;
}

function LoanBooth({t}: {t: number}) {
  return <group>
    <Surface p={[0, 1.05, -3.0]} s={[2.4, 2.1, .12]} c="#6a4aa0" kind="plaster" />
    {[-1.15, 1.15].map(x => <Box key={x} p={[x, 1.1, -2.05]} s={[.08, 2.2, .08]} c="#c9c9c9" />)}
    {Array.from({length: 9}, (_, i) => <Box key={i} p={[-1.12 + i * .28, 2.22, -2.45]} s={[.28, .12, 1.15]} rot={[.18, 0, 0]} c={i % 2 ? '#ffffff' : '#8e44ad'} />)}
    {/* posters with big peso coins and a ladder of papers */}
    {[-.65, .65].map((x, k) => <group key={x} position={[x, 1.45, -2.92]}>
      <Box p={[0, 0, 0]} s={[.6, .75, .02]} c={k ? '#f1c40f' : '#f4f4ee'} />
      <mesh position={[0, .08, .015]}><circleGeometry args={[.18, 28]} /><meshBasicMaterial color={k ? '#c0392b' : '#2e9e4f'} /></mesh>
      {[-.18, -.27].map(y => <Box key={y} p={[0, y, .015]} s={[.42, .04, .005]} c="#333333" />)}
    </group>)}
    <Surface p={[0, .38, -2.15]} s={[1.6, .72, .4]} c="#f1c40f" kind="wood" tile={.5} />
    {/* a phone on a stand and a pile of coins on the desk */}
    <Box p={[-.4, .93, -2.1]} s={[.2, .34, .05]} c="#1d1d1d" /><Box p={[-.4, .93, -2.07]} s={[.16, .27, .01]} c="#7ee08a" />
    {Array.from({length: 5}, (_, i) => <mesh key={i} position={[.15, .76 + i * .035, -2.05]} castShadow><cylinderGeometry args={[.11, .11, .03, 20]} /><meshStandardMaterial color="#f6c453" metalness={.5} roughness={.4} /></mesh>)}
    {/* plastic chair for the next customer */}
    <group position={[-1.35, 0, -1.7]}><Box p={[0, .38, 0]} s={[.34, .05, .32]} c="#2f77c4" /><Box p={[0, .62, -.15]} s={[.34, .4, .04]} c="#2f77c4" />{[-.14, .14].map(x => <Box key={x} p={[x, .19, 0]} s={[.04, .38, .28]} c="#245f9c" />)}</group>
    {/* flag that waves */}
    <Box p={[1.45, 1.1, -1.9]} s={[.04, 2.2, .04]} c="#888888" />
    <Box p={[1.62, 1.95, -1.9]} s={[.3, .42, .02]} rot={[0, Math.sin(t * 3) * .35, 0]} c="#e74c3c" />
    <Laundry p={[0, 3.45, -3.2]} w={2.4} t={t} />
    <LogoSign p={[0, 2.68, -1.95]} w={2.8} h={.4} bg="#4a2a7a" fg="#ffd23f" text={SPOTS.booth.sign!} />
  </group>;
}

const STORY_PLACES: Record<string, (p: {t: number}) => React.ReactNode> = {work: WorkSite, house: House, store: Store, booth: LoanBooth};

/** A character standing in a place, breathing a little. */
function Person({r, t, i}: {r: Resident; t: number; i: number}) {
  const size = r.who === 'noa' ? 1 : PEOPLE[r.who].size;
  const svg = noaSvg({design: NOA_DESIGN, who: r.who, shirt: r.shirt, view: 'front', face: r.face});
  return <group position={[r.x, 0, r.z]} scale={[NOA_SCALE * size, NOA_SCALE * size * (1 + Math.sin(t * 2.6 + i) * .008), NOA_SCALE * size]}><NoaPanel svg={svg} /></group>;
}

/** `camX`: where the camera is; places far from it are not drawn. */
export function Barangay({t, camX, hide = []}: {t: number; camX: number; hide?: string[]}) {
  return <group>
    <Ground />
    <FarSide camX={camX} />
    <Wires from={-8} to={END + 8} />
    <Trees t={t} camX={camX} />
    {ORDER.map(k => {
      const x = SPOTS[k].x;
      if (Math.abs(x - camX) > 7) return null;
      const Place = STORY_PLACES[k] ?? NEW_PLACES[k];
      return <group key={k} position={[x, 0, 0]}>
        {k === 'street'
          ? <>
              <PhStreet t={t} inBarangay driveTime={t - 6} />
              {crowdAt('kalsada', t).map(p => <Other key={p.id} p={p} />)}
            </>
          : <Place t={t} />}
        {PEOPLE_IN[k].filter(r => !hide.includes(r.who)).map((r, i) => <Person key={r.who + i} r={r} t={t} i={i} />)}
      </group>;
    })}
  </group>;
}
