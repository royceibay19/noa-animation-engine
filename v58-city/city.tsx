// A low-poly toy city in the style of the user's reference, built entirely in code (no downloaded models),
// with a Filipino twist: jeepneys, tricycles, a barangay church and Tindahan ni Aling Nena.
// Units match the stick characters: a grown-up is about 2 units tall. The main street runs along x at z = 0.
import React, {useMemo} from 'react';
import {CanvasTexture, SRGBColorSpace, Shape, Vector2, ExtrudeGeometry} from 'three';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';

const hash = (n: number) => {const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s);};

/** A solid triangle roof: ridge along x. */
function Gable({at, w, d, h, color}: {at: V; w: number; d: number; h: number; color: string}) {
  const g = useMemo(() => {
    const g = new ExtrudeGeometry(new Shape([new Vector2(-d / 2, 0), new Vector2(d / 2, 0), new Vector2(0, h)]), {depth: w, bevelEnabled: false});
    g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
  }, [w, d, h]);
  return <mesh position={at} geometry={g} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.85} flatShading /></mesh>;
}
function Words({at, w, h, text, back, color}: {at: V; w: number; h: number; text: string; back: string; color: string}) {
  const map = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const x = c.getContext('2d')!;
    x.fillStyle = back; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = '#2b1704'; x.lineWidth = 24; x.strokeRect(12, 12, c.width - 24, c.height - 24);
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(c.height * .56)}px Arial`;
    x.fillText(text, c.width / 2, c.height / 2, c.width - 90);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
  return <mesh position={at}><planeGeometry args={[w, h]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>;
}
const Window = ({at, w = .5, h = .6, lit = false}: {at: V; w?: number; h?: number; lit?: boolean}) => <group position={at}>
  <Box at={[0, 0, 0]} size={[w + .1, h + .1, .05]} color="#F2EEE4" />
  <Box at={[0, 0, .02]} size={[w, h, .05]} color={lit ? '#FFD98A' : '#4E7FA6'} />
  <Box at={[0, 0, .05]} size={[.04, h, .02]} color="#F2EEE4" />
</group>;

/** A family house: walls, gable roof, door, windows, and sometimes solar panels. */
export function House({at, color, roof, turn = 0, solar = false}: {at: V; color: string; roof: string; turn?: number; solar?: boolean}) {
  return <group position={at} rotation={[0, turn, 0]}>
    <Box at={[0, .08, 0]} size={[2.7, .16, 2.1]} color="#8d8680" />
    <Box at={[0, .9, 0]} size={[2.5, 1.5, 1.9]} color={color} />
    <Gable at={[0, 1.65, 0]} w={2.8} d={2.3} h={.9} color={roof} />
    <Box at={[.75, 2.35, -.35]} size={[.28, .7, .28]} color="#9B4A34" />
    <Box at={[-.1, .65, .97]} size={[.5, 1.0, .05]} color="#6B3F22" />
    <Window at={[-.75, .95, .96]} /><Window at={[.72, .95, .96]} lit />
    {solar && [-.65, .05, .75].map(x => <group key={x} position={[x - .1, 2.14, .6]} rotation={[.66, 0, 0]}><Box at={[0, 0, 0]} size={[.6, .04, .5]} color="#24405e" /></group>)}
  </group>;
}

/** An apartment block with rows of windows, shutters and an air conditioner or two. */
export function Apartment({at, floors, color, trim, w = 2.6}: {at: V; floors: number; color: string; trim: string; w?: number}) {
  const h = floors * 1.15 + .3;
  return <group position={at}>
    <Box at={[0, h / 2, 0]} size={[w, h, 2.1]} color={color} />
    <Box at={[0, h + .1, 0]} size={[w + .24, .22, 2.34]} color={trim} />
    <Box at={[-w * .22, h + .42, -.3]} size={[.7, .45, .7]} color="#9aa0a6" />
    {Array.from({length: floors}, (_, f) => <group key={f}>
      {[-w * .28, w * .28].map((x, i) => <Window key={i} at={[x, .8 + f * 1.15, 1.06]} lit={hash(f * 7 + i + w) > .72} />)}
      <Box at={[0, .35 + f * 1.15, 1.09]} size={[w + .08, .08, .1]} color={trim} />
      {hash(f + at[0]) > .5 && <Box at={[w * .02, .72 + f * 1.15, 1.14]} size={[.32, .22, .18]} color="#c9cdd1" />}
    </group>)}
  </group>;
}

/** A glass tower with floor lines and a helipad. */
export function Tower({at, h, color = '#3F6E9A', w = 2.8}: {at: V; h: number; color?: string; w?: number}) {
  return <group position={at}>
    <Box at={[0, h / 2, 0]} size={[w, h, w]} color={color} />
    {Array.from({length: Math.floor(h / .65)}, (_, i) => <Box key={i} at={[0, .5 + i * .65, 0]} size={[w + .05, .07, w + .05]} color="#cfe0ea" />)}
    {[-w / 4, w / 4].map(x => <Box key={x} at={[x, h / 2, w / 2 + .02]} size={[.07, h, .03]} color="#cfe0ea" />)}
    <Box at={[0, h + .15, 0]} size={[w + .3, .3, w + .3]} color="#4a4f56" />
    <Rod at={[0, h + .32, 0]} r={w * .34} h={.05} color="#5d636b" sides={24} />
    <Box at={[-.28, h + .37, 0]} size={[.12, .03, .8]} color="#fff" /><Box at={[.28, h + .37, 0]} size={[.12, .03, .8]} color="#fff" /><Box at={[0, h + .37, 0]} size={[.5, .03, .12]} color="#fff" />
  </group>;
}

/** A giant stick of fish balls for the roof of a shop. */
const GiantStick = ({at}: {at: V}) => <group position={at} rotation={[0, 0, .6]}>
  <Rod at={[0, .1, 0]} r={.05} h={2.2} color="#E9C98A" />
  {[.2, .7, 1.2].map(y => <mesh key={y} position={[0, y - .15, 0]} castShadow><sphereGeometry args={[.3, 10, 8]} /><meshStandardMaterial color="#D69A22" roughness={.6} flatShading /></mesh>)}
</group>;

export function Store({at}: {at: V}) {
  return <group position={at}>
    <Box at={[0, 1.15, 0]} size={[3.6, 2.3, 2.2]} color="#E8D3A8" />
    <Box at={[0, 2.38, 0]} size={[3.85, .2, 2.45]} color="#7A3F1E" />
    <Box at={[0, .75, 1.13]} size={[2.6, 1.15, .06]} color="#4a2a12" />
    {Array.from({length: 18}, (_, i) => <Box key={i} at={[-1.1 + (i % 6) * .44, .45 + Math.floor(i / 6) * .34, 1.18]} size={[.26, .24, .08]} color={['#E4572E', '#F2B134', '#2F8F5B', '#2F6DB0', '#C4201A'][i % 5]} />)}
    {Array.from({length: 9}, (_, i) => <group key={i} position={[-1.6 + i * .4, 1.52, 1.35]} rotation={[.55, 0, 0]}><Box at={[0, 0, 0]} size={[.4, .06, .62]} color={i % 2 ? '#fff6e6' : '#D7261E'} /></group>)}
    <Words at={[0, 2.03, 1.14]} w={3.2} h={.46} text="TINDAHAN NI ALING NENA" back="#B7241D" color="#FFF3D6" />
    <GiantStick at={[1.25, 2.9, 0]} />
  </group>;
}

export function Church({at}: {at: V}) {
  return <group position={at}>
    <Box at={[0, 1.1, 0]} size={[2.6, 2.2, 2.2]} color="#F1EBDD" />
    <Gable at={[0, 2.2, 0]} w={2.8} d={2.5} h={1.0} color="#46505e" />
    <Box at={[-1.6, 1.9, .3]} size={[1.0, 3.8, 1.0]} color="#F1EBDD" />
    <mesh position={[-1.6, 4.45, .3]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[.82, 1.3, 4]} /><meshStandardMaterial color="#46505e" flatShading /></mesh>
    <Box at={[-1.6, 5.35, .3]} size={[.08, .55, .08]} color="#FFD23F" /><Box at={[-1.6, 5.42, .3]} size={[.32, .08, .08]} color="#FFD23F" />
    <Box at={[0, .6, 1.13]} size={[.7, 1.2, .05]} color="#6B3F22" />
    {[-.75, .75].map(x => <Window key={x} at={[x, 1.3, 1.12]} w={.32} h={.75} />)}
    <Window at={[-1.6, 2.9, .83]} w={.36} h={.5} />
  </group>;
}

export const Pine = ({at, s = 1}: {at: V; s?: number}) => <group position={at} scale={s}>
  <Rod at={[0, .25, 0]} r={.1} h={.5} color="#6B4226" />
  {[[.62, .75], [.48, 1.15], [.33, 1.52]].map(([r, y]) => <mesh key={y} position={[0, y, 0]} castShadow><coneGeometry args={[r, .7, 7]} /><meshStandardMaterial color="#3F8A3A" roughness={.9} flatShading /></mesh>)}
</group>;
const Bush = ({at, s = 1}: {at: V; s?: number}) => <mesh position={at} scale={[s * .38, s * .3, s * .38]} castShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#5AA544" roughness={.9} flatShading /></mesh>;
const Fence = ({at, length}: {at: V; length: number}) => <group position={at}>
  {Array.from({length: Math.floor(length / .24)}, (_, i) => <Box key={i} at={[-length / 2 + i * .24, .22, 0]} size={[.09, .44, .05]} color="#F5F2EA" />)}
  <Box at={[0, .26, -.03]} size={[length, .07, .04]} color="#F5F2EA" />
</group>;
const Lamp = ({at}: {at: V}) => <group position={at}>
  <Rod at={[0, 1.25, 0]} r={.05} h={2.5} color="#4a4f56" />
  <Box at={[0, 2.52, .22]} size={[.1, .08, .55]} color="#4a4f56" />
  <Box at={[0, 2.46, .44]} size={[.2, .08, .22]} color="#FFE9A0" />
</group>;
function Fountain({at, t}: {at: V; t: number}) {
  return <group position={at}>
    <Rod at={[0, .15, 0]} r={1.0} h={.3} color="#B9B2A6" sides={8} />
    <Rod at={[0, .32, 0]} r={.82} h={.06} color="#5FC3E8" sides={8} />
    <Rod at={[0, .65, 0]} r={.16} h={.7} color="#B9B2A6" sides={8} />
    <Rod at={[0, 1.02, 0]} r={.42} h={.12} color="#B9B2A6" sides={8} />
    {Array.from({length: 18}, (_, i) => {const u = (t * .9 + i / 18) % 1, a = i * 2.4;
      return <mesh key={i} position={[Math.cos(a) * u * .6, 1.1 + Math.sin(Math.PI * u) * .55 - u * .7, Math.sin(a) * u * .6]}><sphereGeometry args={[.055, 6, 5]} /><meshStandardMaterial color="#BDEBFF" flatShading /></mesh>;})}
  </group>;
}

// ---------------------------------------------------------------- vehicles, all driving along +x
const Wheels = ({x, z = .52, r = .22}: {x: number[]; z?: number; r?: number}) => <>
  {x.map(px => [-z, z].map(pz => <group key={`${px}${pz}`} position={[px, r, pz]} rotation={[Math.PI / 2, 0, 0]}>
    <mesh castShadow><cylinderGeometry args={[r, r, .16, 10]} /><meshStandardMaterial color="#22201f" flatShading /></mesh>
    <mesh><cylinderGeometry args={[r * .45, r * .45, .18, 8]} /><meshStandardMaterial color="#c9ced3" flatShading /></mesh>
  </group>))}
</>;
export function Car({color, sign}: {color: string; sign?: string}) {
  return <group>
    <Box at={[0, .45, 0]} size={[2.0, .45, 1.02]} color={color} />
    <Box at={[-.12, .86, 0]} size={[1.1, .4, .96]} color={color} />
    <Box at={[-.12, .86, 0]} size={[.96, .28, .98]} color="#9FD4EE" />
    <Box at={[-.12, 1.09, 0]} size={[1.12, .08, 1.0]} color={color} />
    <Box at={[1.01, .46, .3]} size={[.05, .14, .18]} color="#FFF1B0" /><Box at={[1.01, .46, -.3]} size={[.05, .14, .18]} color="#FFF1B0" />
    {sign && <Box at={[-.12, 1.2, 0]} size={[.3, .14, .5]} color={sign} />}
    <Wheels x={[-.62, .62]} />
  </group>;
}
/** The jeepney: long silver nose, open windows and bright stripes. */
export function Jeepney() {
  return <group>
    <Box at={[-.35, .72, 0]} size={[2.2, .62, 1.12]} color="#D7261E" />
    <Box at={[-.35, 1.22, 0]} size={[2.1, .4, 1.06]} color="#26343f" />
    {[-1.35, -.85, -.35, .15, .65].map(x => <Box key={x} at={[x, 1.22, 0]} size={[.08, .42, 1.12]} color="#D7261E" />)}
    <Box at={[-.35, 1.48, 0]} size={[2.35, .14, 1.22]} color="#F4F1EA" />
    <Box at={[-.35, .82, 0]} size={[2.22, .12, 1.15]} color="#FFD23F" />
    <Box at={[-.35, .6, 0]} size={[2.22, .08, 1.15]} color="#2F6DB0" />
    <Box at={[1.08, .62, 0]} size={[.7, .42, .82]} color="#c9ced3" />
    <Box at={[1.45, .6, 0]} size={[.06, .34, .6]} color="#4a4f56" />
    <Box at={[1.46, .5, .44]} size={[.08, .12, .12]} color="#FFF1B0" /><Box at={[1.46, .5, -.44]} size={[.08, .12, .12]} color="#FFF1B0" />
    <Wheels x={[-.95, 1.02]} z={.56} r={.25} />
  </group>;
}
export function Tricycle() {
  return <group>
    <Box at={[-.25, .62, .28]} size={[.95, .62, .55]} color="#2F8F5B" />
    <Box at={[-.25, 1.12, .28]} size={[1.05, .1, .65]} color="#FFD23F" />
    <Box at={[-.25, .9, .28]} size={[.7, .3, .57]} color="#9FD4EE" />
    <Box at={[.15, .6, -.28]} size={[.8, .18, .18]} color="#D7261E" />
    <Rod at={[.5, .82, -.28]} r={.03} h={.4} color="#4a4f56" />
    <mesh position={[0, 1.12, -.28]} castShadow><sphereGeometry args={[.19, 10, 8]} /><meshStandardMaterial color="#BA7A4E" flatShading /></mesh>
    <Box at={[0, .8, -.28]} size={[.28, .4, .26]} color="#2F6DB0" />
    <Wheels x={[-.4, .5]} z={.4} r={.2} />
  </group>;
}
export function Bus() {
  return <group>
    <Box at={[0, .95, 0]} size={[3.1, 1.15, 1.15]} color="#F5B316" />
    {[-1.05, -.45, .15, .75].map(x => <Box key={x} at={[x, 1.18, 0]} size={[.45, .4, 1.18]} color="#9FD4EE" />)}
    <Box at={[1.56, 1.12, 0]} size={[.04, .5, .95]} color="#9FD4EE" />
    <Box at={[0, .68, 0]} size={[3.13, .09, 1.18]} color="#22201f" />
    <Wheels x={[-1.0, 1.0]} z={.58} r={.27} />
  </group>;
}
/** A vehicle that drives along the street and comes round again. `lane` is its z; it faces the way it drives. */
function Driving({t, from, speed, lane, children}: {t: number; from: number; speed: number; lane: number; children: React.ReactNode}) {
  const x = ((from + t * speed + 17) % 34 + 34) % 34 - 17;
  return <group position={[x, .06, lane]} rotation={[0, speed < 0 ? Math.PI : 0, 0]}>{children}</group>;
}

// ---------------------------------------------------------------- the whole city
/** `traffic` = false leaves the street empty (for close shots where a passing bus would hide someone). */
export function City({t, traffic = true}: {t: number; traffic?: boolean}) {
  return <group>
    {/* the block of land, its soil edge and the river below */}
    <Box at={[0, -.2, -3]} size={[30, .4, 26]} color="#7FB45A" />
    <Box at={[0, -.75, -3]} size={[29.8, .7, 25.8]} color="#9A6232" />
    <Box at={[0, -1.35, -3]} size={[29.6, .5, 25.6]} color="#6E4220" />
    <mesh position={[0, -1.7, -3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#4FA8D8" roughness={.35} /></mesh>
    {/* streets and pavements */}
    <Box at={[0, .02, 0]} size={[30, .06, 3.0]} color="#4b4f57" />
    <Box at={[-6.2, .025, -3]} size={[2.8, .06, 26]} color="#4b4f57" />
    {Array.from({length: 24}, (_, i) => <Box key={i} at={[-14.4 + i * 1.25, .06, 0]} size={[.6, .02, .1]} color="#F2EEE4" />)}
    {Array.from({length: 20}, (_, i) => <Box key={i} at={[-6.2, .065, -15 + i * 1.25]} size={[.1, .02, .6]} color="#F2EEE4" />)}
    {Array.from({length: 6}, (_, i) => <Box key={i} at={[-4.2, .07, -1.15 + i * .46]} size={[.8, .02, .22]} color="#F2EEE4" />)}
    {[-2.15, 2.15].map(z => [[-11.3, 7.2], [5.2, 19.6]].map(([x, w]) => <Box key={`${z}${x}`} at={[x, .05, z]} size={[w, .1, 1.3]} color="#C9C3B6" />))}

    {/* behind the street: the store, homes, the church */}
    <Store at={[.2, 0, -4.3]} />
    <House at={[4.4, 0, -4.4]} color="#E7A94B" roof="#7A4630" solar />
    <House at={[8.0, 0, -4.3]} color="#6FA9C9" roof="#3f4a57" />
    <Apartment at={[11.6, 0, -4.6]} floors={3} color="#C96F52" trim="#7A3F2E" />
    <Apartment at={[-3.0, 0, -4.6]} floors={3} color="#4FA3A8" trim="#2c6368" w={2.0} />
    <Apartment at={[-9.4, 0, -4.4]} floors={4} color="#D9B26A" trim="#8A6428" />
    <Apartment at={[-12.5, 0, -4.4]} floors={2} color="#8C7BB0" trim="#554875" w={2.4} />
    <Church at={[7.2, 0, -8.8]} />
    <House at={[2.4, 0, -8.6]} color="#E8D3A8" roof="#A63A2A" />
    <Apartment at={[-1.8, 0, -9.0]} floors={5} color="#B7583F" trim="#6E2E1E" />
    <House at={[11.8, 0, -8.8]} color="#9CC07A" roof="#5a4636" />
    <Tower at={[-10.8, 0, -9.6]} h={9} />
    <Tower at={[-3.6, 0, -13.2]} h={11} color="#2F5F86" />
    <Tower at={[1.4, 0, -13.8]} h={7.5} color="#5B86A8" w={3.2} />
    <Tower at={[-12.6, 0, -13.6]} h={7} color="#466F8F" />
    <Apartment at={[5.6, 0, -13.2]} floors={4} color="#E0C9A0" trim="#8d7650" w={3.2} />
    <Apartment at={[10.2, 0, -13.2]} floors={5} color="#6E93B5" trim="#3d5a76" />
    {[[13.6, -11], [13.2, -14], [4.6, -7], [-4.2, -7.4], [9.8, -6.8], [13.8, -7.4], [-.2, -11.4], [3.9, -11], [8.8, -11.4]].map(([x, z], i) => <Pine key={i} at={[x, 0, z]} s={.9 + hash(i) * .5} />)}

    {/* in front of the street: a park with a fountain, and two homes */}
    <Fountain at={[6.6, 0, 6.0]} t={t} />
    <House at={[-10.4, 0, 5.4]} color="#C96F52" roof="#46505e" turn={Math.PI} />
    <Fence at={[-10.4, 0, 3.4]} length={3.4} />
    <House at={[11.6, 0, 5.6]} color="#F1EBDD" roof="#B7241D" turn={Math.PI} solar />
    <Fence at={[11.6, 0, 3.5]} length={3.4} />
    {[[9.2, 8.2], [10.4, 9.0], [8.2, 9.2], [-9.2, 8.4], [-11.2, 8.8], [-12.6, 7.6], [-8.8, 6.8], [3.8, 8.6], [13.2, 8.4]].map(([x, z], i) => <Pine key={i} at={[x, 0, z]} s={.85 + hash(i + 20) * .45} />)}
    {[[4.8, 4.2], [8.4, 4.4], [5.0, 7.6], [8.6, 7.2], [-4.4, 4.0], [2.2, -2.9], [6.2, -2.9], [-1.8, -2.9], [9.8, -2.9]].map(([x, z], i) => <Bush key={i} at={[x, .2, z]} s={.9 + hash(i + 40) * .4} />)}
    {[-12, -3.6, 2.9, 9.5].map(x => <Lamp key={x} at={[x, 0, -2.25]} />)}

    {/* more life in front of the street, like the busy blocks of the reference */}
    <Apartment at={[-10.8, 0, 11.4]} floors={2} color="#4FA3A8" trim="#2c6368" />
    <House at={[-2.6, 0, 11.0]} color="#E7A94B" roof="#7A4630" turn={Math.PI} solar />
    <Fence at={[-2.6, 0, 9.0]} length={3.4} />
    <House at={[6.0, 0, 11.4]} color="#6FA9C9" roof="#A63A2A" turn={Math.PI} />
    <Box at={[3.6, .025, 8.9]} size={[4.6, .05, 2.6]} color="#5a5e66" />
    {[-1.5, 0, 1.5].map((x, i) => <group key={x} position={[3.6 + x, .06, 8.9]} rotation={[0, Math.PI / 2, 0]}><Car color={['#D7261E', '#2F6DB0', '#F5B316'][i]} /></group>)}
    {[[-4.0, 8.2], [-13.4, 3.8], [13.8, 11.2], [9.4, 11.6], [-8.4, 11.8], [13.6, 1.9 + 1.6]].map(([x, z], i) => <Pine key={i} at={[x, 0, z]} s={.8 + hash(i + 60) * .45} />)}
    {traffic && <>
      <Driving t={t} from={-3} speed={2.1} lane={.7}><Jeepney /></Driving>
      <Driving t={t} from={9} speed={2.1} lane={.7}><Tricycle /></Driving>
      <Driving t={t} from={3} speed={-2.6} lane={-.7}><Car color="#F5B316" sign="#fff" /></Driving>
      <Driving t={t} from={14} speed={-2.6} lane={-.7}><Bus /></Driving>
      <Driving t={t} from={-12} speed={-2.6} lane={-.7}><Car color="#2F6DB0" /></Driving>
    </>}
    <group position={[-6.9, .06, 5.6]} rotation={[0, Math.PI / 2, 0]}><Car color="#F4F1EA" sign="#D7261E" /></group>
    <group position={[-5.5, .06, -7.6]} rotation={[0, -Math.PI / 2, 0]}><Car color="#2F8F5B" /></group>
  </group>;
}
