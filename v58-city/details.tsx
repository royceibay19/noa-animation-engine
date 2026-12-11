// What makes the city busy like the reference: service vehicles, a bank with columns, a burger shop,
// rooftop tanks and billboards, a playground with a pool, road works, a stone quay and a pine forest.
import React from 'react';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Apartment, House, Tower, Pine, Bush, Fence, Lamp, Gable, Window, Words, Wheels, Car, Jeepney, Tricycle} from './city.tsx';

const hash = (n: number) => {const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s);};
const At = ({at, turn = 0, s = 1, children}: {at: V; turn?: number; s?: number; children: React.ReactNode}) =>
  <group position={at} rotation={[0, turn, 0]} scale={s}>{children}</group>;

// ---------------------------------------------------------------- vehicles, facing +x
export const FireTruck = () => <group>
  <Box at={[-.35, .78, 0]} size={[2.3, .72, 1.12]} color="#D7261E" />
  <Box at={[1.22, .92, 0]} size={[.85, 1.0, 1.12]} color="#D7261E" />
  <Box at={[1.28, 1.12, 0]} size={[.78, .36, 1.15]} color="#9FD4EE" />
  <Box at={[-.35, .66, 0]} size={[2.32, .1, 1.15]} color="#F4F1EA" />
  {[-.28, .28].map(z => <Box key={z} at={[-.35, 1.34, z]} size={[2.25, .07, .07]} color="#dfe3e6" />)}
  {Array.from({length: 9}, (_, i) => <Box key={i} at={[-1.35 + i * .25, 1.34, 0]} size={[.06, .05, .6]} color="#dfe3e6" />)}
  <Box at={[1.22, 1.48, 0]} size={[.28, .14, .7]} color="#3E8BFF" />
  <Wheels x={[-1.05, -.35, 1.2]} z={.57} r={.27} />
</group>;
export const Ambulance = () => <group>
  <Box at={[-.3, .98, 0]} size={[1.7, 1.05, 1.1]} color="#F7F7F4" />
  <Box at={[.9, .75, 0]} size={[.75, .6, 1.08]} color="#F7F7F4" />
  <Box at={[.92, 1.17, 0]} size={[.55, .28, 1.0]} color="#9FD4EE" />
  <Box at={[-.3, .78, 0]} size={[1.72, .13, 1.13]} color="#D7261E" />
  {[-.57, .57].map(z => <group key={z}><Box at={[-.4, 1.15, z]} size={[.12, .42, .02]} color="#D7261E" /><Box at={[-.4, 1.15, z]} size={[.42, .12, .02]} color="#D7261E" /></group>)}
  <Box at={[.1, 1.57, 0]} size={[.22, .12, .6]} color="#3E8BFF" />
  <Wheels x={[-.75, .85]} z={.56} />
</group>;
export const GarbageTruck = () => <group>
  <Box at={[-.45, 1.05, 0]} size={[1.9, 1.2, 1.18]} color="#4F9A44" />
  <Box at={[-1.48, .95, 0]} size={[.18, 1.0, 1.1]} color="#3a7532" />
  <Box at={[1.07, .9, 0]} size={[.82, .92, 1.1]} color="#E9ECE6" />
  <Box at={[1.12, 1.08, 0]} size={[.76, .34, 1.13]} color="#9FD4EE" />
  {[-.9, -.45, 0].map(x => <Box key={x} at={[x, 1.68, 0]} size={[.1, .08, 1.2]} color="#3a7532" />)}
  <Wheels x={[-1.0, -.3, 1.1]} z={.58} r={.27} />
</group>;
export const Police = () => <group>
  <Car color="#F4F1EA" />
  <Box at={[0, .46, 0]} size={[.75, .47, 1.04]} color="#1D3F73" />
  <Box at={[-.28, 1.2, 0]} size={[.2, .13, .3]} color="#E2261C" /><Box at={[-.02, 1.2, 0]} size={[.2, .13, .3]} color="#3E8BFF" />
</group>;
export const Van = ({color = '#F4F1EA'}: {color?: string}) => <group>
  <Box at={[-.15, .9, 0]} size={[1.85, .92, 1.08]} color={color} />
  <Box at={[.96, .66, 0]} size={[.38, .46, 1.04]} color={color} />
  <Box at={[.55, 1.1, 0]} size={[.5, .34, 1.11]} color="#9FD4EE" />
  <Wheels x={[-.7, .72]} z={.55} />
</group>;

/** Drives round and round along a street. axis 'x' = the main street, 'z' = the cross street. */
function Loop({t, from, speed, axis, lane, children}: {t: number; from: number; speed: number; axis: 'x' | 'z'; lane: number; children: React.ReactNode}) {
  const [lo, len] = axis === 'x' ? [-20, 40] : [-16, 30];
  const p = (((from + t * speed - lo) % len) + len) % len + lo;
  return axis === 'x' ? <At at={[p, .06, lane]} turn={speed < 0 ? Math.PI : 0}>{children}</At>
    : <At at={[lane, .07, p]} turn={speed < 0 ? Math.PI / 2 : -Math.PI / 2}>{children}</At>;
}

// ---------------------------------------------------------------- buildings and roof things
const Bank = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .15, .25]} size={[3.8, .3, 2.8]} color="#BDB6A8" />
  <Box at={[0, 1.7, -.15]} size={[3.3, 2.8, 1.8]} color="#E6E0D0" />
  {[-1.35, -.45, .45, 1.35].map(x => <Rod key={x} at={[x, 1.45, 1.15]} r={.17} h={2.3} color="#F5F1E6" sides={10} />)}
  <Box at={[0, 2.75, 1.1]} size={[3.5, .3, .6]} color="#F5F1E6" />
  <Gable at={[0, 2.9, 1.1]} w={.6} d={3.5} h={.01} color="#F5F1E6" />
  <Words at={[0, 2.75, 1.42]} w={1.9} h={.27} text="BANGKO" back="#E6E0D0" color="#3a3428" />
  <Box at={[0, 3.2, -.15]} size={[3.6, .22, 2.1]} color="#8d8672" />
  <Rod at={[0, 3.34, -.15]} r={.8} h={.05} color="#5d636b" sides={24} />
  <Box at={[-.22, 3.39, -.15]} size={[.1, .03, .65]} color="#fff" /><Box at={[.22, 3.39, -.15]} size={[.1, .03, .65]} color="#fff" /><Box at={[0, 3.39, -.15]} size={[.38, .03, .1]} color="#fff" />
</group>;

const Burger = ({at}: {at: V}) => <group position={at} rotation={[.25, 0, 0]}>
  <mesh castShadow position={[0, .46, 0]} scale={[1, .6, 1]}><sphereGeometry args={[.72, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#D9942F" flatShading /></mesh>
  <Rod at={[0, .4, 0]} r={.78} h={.12} color="#5AA544" sides={9} />
  <Rod at={[0, .28, 0]} r={.74} h={.14} color="#6B3A1E" sides={12} />
  <Box at={[0, .37, 0]} size={[1.15, .05, 1.15]} color="#FFD23F" />
  <Rod at={[0, .12, 0]} r={.7} h={.2} color="#D9942F" sides={12} />
</group>;
const BurgerShop = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .95, 0]} size={[3.2, 1.9, 2.2]} color="#D9573F" />
  <Box at={[0, 2.0, 0]} size={[3.45, .22, 2.45]} color="#F1E6CE" />
  <Box at={[0, .7, 1.12]} size={[2.5, .95, .06]} color="#7FB9D6" />
  {[-.62, 0, .62].map(x => <Box key={x} at={[x, .7, 1.16]} size={[.06, .95, .03]} color="#F1E6CE" />)}
  <Words at={[0, 1.52, 1.14]} w={2.5} h={.42} text="BURGER ATBP." back="#FFD23F" color="#8a1d10" />
  <Burger at={[0, 2.12, 0]} />
</group>;

const Tank = ({at}: {at: V}) => <group position={at}>
  {[[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]].map(([x, z]) => <Rod key={`${x}${z}`} at={[x, .25, z]} r={.04} h={.5} color="#4a3a2a" />)}
  <Rod at={[0, .85, 0]} r={.42} h={.7} color="#9A6A3C" sides={10} />
  <mesh position={[0, 1.35, 0]} castShadow><coneGeometry args={[.5, .34, 10]} /><meshStandardMaterial color="#5a4636" flatShading /></mesh>
</group>;
const Billboard = ({at, text, back}: {at: V; text: string; back: string}) => <group position={at}>
  {[-.6, .6].map(x => <Rod key={x} at={[x, .3, -.04]} r={.05} h={.6} color="#4a4f56" />)}
  <Box at={[0, .95, -.05]} size={[2.1, .85, .06]} color="#4a4f56" />
  <Words at={[0, .95, .0]} w={1.95} h={.72} text={text} back={back} color="#fff" />
</group>;
/** The zig-zag metal stairs on the front of an old apartment. */
const FireEscape = ({at, floors}: {at: V; floors: number}) => <group position={at}>
  {Array.from({length: floors - 1}, (_, f) => <group key={f} position={[0, 1.35 + f * 1.15, 0]}>
    <Box at={[0, 0, .12]} size={[1.0, .05, .34]} color="#33363b" />
    <Box at={[0, .3, .29]} size={[1.0, .04, .03]} color="#33363b" />
    {[-.48, -.16, .16, .48].map(x => <Box key={x} at={[x, .15, .29]} size={[.03, .3, .03]} color="#33363b" />)}
    <group position={[0, -.57, .22]} rotation={[0, 0, f % 2 ? .72 : -.72]}><Box at={[0, 0, 0]} size={[.1, 1.45, .12]} color="#33363b" /></group>
  </group>)}
</group>;

// ---------------------------------------------------------------- street things
const Cone = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .03, 0]} size={[.26, .05, .26]} color="#E8701A" />
  <mesh position={[0, .24, 0]} castShadow><coneGeometry args={[.11, .4, 8]} /><meshStandardMaterial color="#F5831F" flatShading /></mesh>
  <Rod at={[0, .23, 0]} r={.07} h={.07} color="#fff" sides={8} />
</group>;
const Barrier = ({at, turn = 0}: {at: V; turn?: number}) => <At at={at} turn={turn}>
  {[0, 1, 2, 3, 4].map(i => <Box key={i} at={[-.4 + i * .2, .42, 0]} size={[.2, .2, .07]} color={i % 2 ? '#F4F1EA' : '#E8701A'} />)}
  {[-.4, .4].map(x => <Box key={x} at={[x, .2, 0]} size={[.07, .4, .3]} color="#4a4f56" />)}
</At>;
const Bin = ({at, color = '#2F8F5B'}: {at: V; color?: string}) => <group position={at}>
  <Box at={[0, .35, 0]} size={[.55, .65, .45]} color={color} /><Box at={[0, .72, 0]} size={[.62, .09, .52]} color="#2a2d31" />
</group>;
const Hydrant = ({at}: {at: V}) => <group position={at}>
  <Rod at={[0, .22, 0]} r={.1} h={.44} color="#D7261E" sides={8} /><Rod at={[0, .47, 0]} r={.13} h={.08} color="#D7261E" sides={8} /><Box at={[0, .27, 0]} size={[.34, .1, .1]} color="#D7261E" />
</group>;
const Umbrella = ({at, color}: {at: V; color: string}) => <group position={at}>
  <Rod at={[0, .55, 0]} r={.03} h={1.1} color="#8d8680" />
  <mesh position={[0, 1.18, 0]} castShadow><coneGeometry args={[.62, .34, 8]} /><meshStandardMaterial color={color} flatShading /></mesh>
  <Rod at={[0, .5, 0]} r={.3} h={.06} color="#F4F1EA" sides={10} />
</group>;
const Crates = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .2, 0]} size={[.4, .4, .4]} color="#B98545" /><Box at={[.43, .17, .05]} size={[.34, .34, .34]} color="#9A6A32" /><Box at={[.12, .55, 0]} size={[.3, .3, .3]} color="#C99A5B" />
</group>;

const Playground = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .03, 0]} size={[5.4, .06, 3.6]} color="#D9C08A" />
  {/* paddling pool with two rubber ducks */}
  <Rod at={[-1.3, .2, 0]} r={1.15} h={.34} color="#2F6DB0" sides={16} />
  <Rod at={[-1.3, .38, 0]} r={1.0} h={.04} color="#6FD0F2" sides={16} />
  {[[-1.6, -.2], [-.95, .35]].map(([x, z]) => <group key={x} position={[x, .5, z]}>
    <mesh scale={[.22, .15, .17]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#FFD23F" flatShading /></mesh>
    <mesh position={[.14, .16, 0]}><sphereGeometry args={[.1, 10, 8]} /><meshStandardMaterial color="#FFD23F" flatShading /></mesh>
  </group>)}
  {/* slide */}
  <Box at={[.9, .55, -.5]} size={[.55, 1.1, .55]} color="#2F6DB0" />
  <group position={[1.65, .6, -.5]} rotation={[0, 0, -.65]}><Box at={[0, 0, 0]} size={[1.5, .08, .45]} color="#FFD23F" /></group>
  <mesh position={[.9, 1.45, -.5]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[.52, .45, 4]} /><meshStandardMaterial color="#D7261E" flatShading /></mesh>
  {/* swing */}
  {[.6, 2.0].map(x => <Rod key={x} at={[x, .65, .85]} r={.05} h={1.3} color="#D7261E" />)}
  <Box at={[1.3, 1.32, .85]} size={[1.55, .09, .09]} color="#D7261E" />
  {[1.0, 1.6].map(x => <group key={x}><Rod at={[x, .9, .85]} r={.012} h={.8} color="#4a4f56" /><Box at={[x, .48, .85]} size={[.3, .05, .18]} color="#2F8F5B" /></group>)}
</group>;

/** The stone river wall with posts, drain holes and a railing, along the left front edge. */
const Quay = () => <group>
  <Box at={[-12.2, -.8, 14.15]} size={[15.8, 1.75, .5]} color="#B9AC96" />
  <Box at={[-12.2, .12, 14.15]} size={[16, .16, .66]} color="#D6CCB8" />
  {[-19.6, -16, -12.4, -8.8, -4.6].map(x => <group key={x}>
    <Box at={[x, -.75, 14.45]} size={[.65, 1.95, .3]} color="#A79A84" />
    <Box at={[x, .34, 14.3]} size={[.5, .3, .5]} color="#D6CCB8" />
  </group>)}
  {[-17.8, -14.2, -10.6, -6.7].map(x => <group key={x} position={[x, -.8, 14.42]} rotation={[Math.PI / 2, 0, 0]}>
    <mesh><cylinderGeometry args={[.45, .45, .08, 8]} /><meshStandardMaterial color="#8a7d68" flatShading /></mesh>
    <mesh position={[0, .05, 0]}><cylinderGeometry args={[.28, .28, .04, 8]} /><meshStandardMaterial color="#2c261e" /></mesh>
  </group>)}
  <Box at={[-12.2, .62, 14.3]} size={[15.4, .07, .07]} color="#4a4f56" />
  {Array.from({length: 24}, (_, i) => <Rod key={i} at={[-19.4 + i * .66, .4, 14.3]} r={.03} h={.45} color="#4a4f56" />)}
</group>;

/** Every barangay has one: a basketball court with a hoop at each end. */
const Court = ({at}: {at: V}) => <group position={at}>
  <Box at={[0, .03, 0]} size={[4.4, .06, 2.8]} color="#C96F45" />
  {[-1.38, 1.38].map(z => <Box key={z} at={[0, .07, z]} size={[4.3, .02, .06]} color="#fff" />)}
  {[-2.13, 0, 2.13].map(x => <Box key={x} at={[x, .07, 0]} size={[.06, .02, 2.76]} color="#fff" />)}
  <mesh position={[0, .075, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.5, .03, 6, 24]} /><meshStandardMaterial color="#fff" /></mesh>
  {[-1, 1].map(side => <group key={side} position={[side * 2.15, 0, 0]}>
    <Rod at={[0, .8, 0]} r={.05} h={1.6} color="#4a4f56" />
    <Box at={[-side * .07, 1.6, 0]} size={[.07, .5, .75]} color="#F4F1EA" />
    <mesh position={[-side * .28, 1.45, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[.17, .025, 6, 16]} /><meshStandardMaterial color="#E8701A" /></mesh>
  </group>)}
</group>;
/** A small wooden boat with outriggers, bobbing on the river. */
const Bangka = ({at, t, color}: {at: V; t: number; color: string}) => <group position={[at[0], at[1] + Math.sin(t * 1.8 + at[0]) * .06, at[2]]} rotation={[0, -.25, 0]}>
  <Box at={[0, 0, 0]} size={[2.2, .32, .62]} color={color} />
  <Box at={[0, .19, 0]} size={[2.0, .08, .44]} color="#8A5528" />
  {[-1.3, 1.3].map(x => <mesh key={x} position={[x, .04, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><boxGeometry args={[.44, .3, .44]} /><meshStandardMaterial color={color} flatShading /></mesh>)}
  {[-.75, .75].map(z => <Box key={z} at={[0, .02, z]} size={[1.9, .07, .07]} color="#D9B26A" />)}
  {[-.6, .6].map(x => <Box key={x} at={[x, .14, 0]} size={[.07, .07, 1.55]} color="#D9B26A" />)}
  <Box at={[-.2, .55, 0]} size={[.85, .06, .6]} color="#FFD23F" />
  {[-.55, .15].map(x => <Rod key={x} at={[x, .37, 0]} r={.025} h={.35} color="#4a4f56" />)}
</group>;

// ---------------------------------------------------------------- everything together
export function Details({t, traffic = true}: {t: number; traffic?: boolean}) {
  return <group>
    <Quay />
    <Bangka at={[-11, -1.5, 16.6]} t={t} color="#2F6DB0" />
    <Bangka at={[-3.5, -1.5, 17.6]} t={t} color="#D7261E" />
    <group position={[-3.0, 0, 6.7]} rotation={[0, Math.PI / 2, 0]}><Court at={[0, 0, 0]} /></group>
    {[[1.9, 4.1], [10.2, 4.2], [3.6, 4.3]].map(([x, z], i) => <Bush key={i} at={[x, .2, z]} s={.7 + hash(i + 200) * .35} />)}
    <Umbrella at={[9.4, 0, 6.8]} color="#D7261E" /><Crates at={[3.2, 0, 11.4]} />
    {[[1.4, 12.6], [3.0, 13.0], [-6.9 + 2.9, 13.0], [-.4, 13.2]].map(([x, z], i) => <Pine key={i} at={[x, 0, z]} s={.65 + hash(i + 300) * .3} />)}
    {/* the soil cliff on the right front, with a pine forest on top */}
    {[0, 1, 2, 3, 4, 5].map(i => <Box key={i} at={[2 + i * 3.4, -.9, 14.05 + hash(i) * .5]} size={[2.6, 1.5 + hash(i + 3) * .3, .55]} color={i % 2 ? '#8A5528' : '#9A6232'} />)}
    {Array.from({length: 34}, (_, i) => <Pine key={i} at={[8.2 + (i % 9) * 1.35 + hash(i) * .5, 0, 11.4 + Math.floor(i / 9) * .75 + hash(i + 50) * .35]} s={.7 + hash(i + 7) * .4} />)}

    {/* old town on the left: tall, tight and full of detail */}
    <Bank at={[-17.2, 0, -4.9]} />
    <Apartment at={[-17.6, 0, -9.4]} floors={5} color="#C96F52" trim="#7A3F2E" />
    <Apartment at={[-14.2, 0, -9.6]} floors={4} color="#4FA3A8" trim="#2c6368" />
    <Tower at={[-17.4, 0, -13.8]} h={10} color="#466F8F" />
    <Tower at={[-8.8, 0, -14]} h={8} color="#5B86A8" w={2.4} />
    <FireEscape at={[-9.4, 0, -3.33]} floors={4} />
    <FireEscape at={[-1.8, 0, -7.93]} floors={5} />
    <FireEscape at={[-17.6, 0, -8.33]} floors={5} />
    <Tank at={[-9.9, 4.9, -4.7]} />
    <Tank at={[-1.2, 6.05, -9.2]} />
    <Tank at={[-14.6, 4.9, -9.8]} />
    <Billboard at={[-12.5, 2.6, -4.1]} text="KAPE MUNA" back="#1D7A55" />
    <Billboard at={[-17.6, 6.05, -9.0]} text="LOAD NA DITO" back="#D7261E" />
    <Billboard at={[11.6, 3.75, -4.3]} text="SARAP!" back="#E8701A" />

    {/* new homes and shops on the right */}
    <BurgerShop at={[16.3, 0, -4.5]} />
    <House at={[16.4, 0, -9.0]} color="#6FA9C9" roof="#46505e" solar />
    <Apartment at={[14.8, 0, -13.4]} floors={3} color="#D9B26A" trim="#8A6428" />
    <Apartment at={[18.2, 0, -13.6]} floors={4} color="#C96F52" trim="#7A3F2E" w={2.2} />
    {[[18.6, -9], [19, -6.2], [14, -6.9], [-19, -2.9], [19.2, -2.9], [-19.2, -11.8], [-12.4, -11.8], [7.8, -15.2], [12.4, -15.4]].map(([x, z], i) => <Pine key={i} at={[x, 0, z]} s={.8 + hash(i + 11) * .45} />)}

    {/* left front: a parking yard above the river */}
    <Box at={[-14.2, .025, 8.4]} size={[10.6, .05, 8.6]} color="#5a5e66" />
    {[-18, -16.2, -14.4, -12.6, -10.8].map(x => <Box key={x} at={[x, .06, 7.4]} size={[.08, .02, 2.2]} color="#F2EEE4" />)}
    <At at={[-17.1, .07, 7.3]} turn={Math.PI / 2}><Car color="#2F6DB0" /></At>
    <At at={[-15.3, .07, 7.4]} turn={-Math.PI / 2}><Car color="#F5B316" sign="#222" /></At>
    <At at={[-11.7, .07, 7.3]} turn={Math.PI / 2}><Van /></At>
    <At at={[-15.8, .07, 11.2]} turn={.2}><Car color="#E8701A" /></At>
    <At at={[-12.2, .07, 11.8]} turn={-.15}><FireTruck /></At>
    <House at={[-17.4, 0, 3.7]} color="#E8D3A8" roof="#A63A2A" turn={Math.PI} />
    <Crates at={[-9.6, 0, 10]} /><Bin at={[-9.4, 0, 8.4]} /><Bin at={[-9.4, 0, 7.7]} color="#2F6DB0" />
    <Barrier at={[-9.3, 0, 12.4]} turn={Math.PI / 2} /><Umbrella at={[-18.6, 0, 12.6]} color="#D7261E" />

    {/* right front: playground, pool and a family street */}
    <Playground at={[14.6, 0, 8.1]} />
    <Fence at={[14.6, 0, 10.2]} length={5.6} />
    <Fence at={[14.6, 0, 6.0]} length={5.6} />
    <House at={[17.2, 0, 3.9]} color="#9CC07A" roof="#7A4630" turn={Math.PI} />

    {/* road works and street life */}
    {[[-3.7, 1.7], [-3.2, 1.9], [-2.7, 1.75], [12.8, -1.75], [13.4, -1.9]].map(([x, z]) => <Cone key={x} at={[x, .06, z]} />)}
    <Barrier at={[-8.6, .06, 1.9]} /><Barrier at={[9.4, .06, 1.9]} />
    {[[-8.4, -2.3], [3.4, -2.35], [14.4, 2.3], [-11.8, 2.3]].map(([x, z]) => <Hydrant key={x} at={[x, .08, z]} />)}
    <Bin at={[6.4, .08, -2.4]} /><Bin at={[-1.9, .08, -2.45]} color="#2F6DB0" /><Bin at={[-13.6, .08, 2.4]} />
    <Crates at={[9.6, .08, -2.5]} /><Crates at={[-11.4, .08, -2.6]} />
    <Umbrella at={[-8.9, .08, 2.5]} color="#FFD23F" /><Umbrella at={[8.2, .08, 2.4]} color="#2F8F5B" />
    {[-17, -8, 15.6].map(x => <Lamp key={x} at={[x, 0, -2.25]} />)}
    {[[10.6, 3.3], [12.4, 3.3], [-13.2, 3.4], [18.8, 11], [11.4, -2.9], [-15.2, -2.9], [17.8, -2.9]].map(([x, z], i) => <Bush key={i} at={[x, .2, z]} s={.8 + hash(i + 90) * .5} />)}

    {/* parked on the cross street's far end, and service vehicles on the move */}
    {traffic && <>
      <Loop t={t} from={-15} speed={2.1} axis="x" lane={.7}><Police /></Loop>
      <Loop t={t} from={15} speed={2.1} axis="x" lane={.7}><GarbageTruck /></Loop>
      <Loop t={t} from={-18} speed={-2.6} axis="x" lane={-.7}><Ambulance /></Loop>
      <Loop t={t} from={4} speed={2.4} axis="z" lane={-6.9}><Van color="#6FA9C9" /></Loop>
      <Loop t={t} from={-10} speed={-2.2} axis="z" lane={-5.5}><Jeepney /></Loop>
      <Loop t={t} from={10} speed={-2.2} axis="z" lane={-5.5}><Tricycle /></Loop>
    </>}
  </group>;
}
