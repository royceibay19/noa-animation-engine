// The building blocks of every prop: rounded shapes with an ink outline, painted labels, and reflections.
import React, {useContext, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {BackSide, CanvasTexture, PMREMGenerator, SRGBColorSpace, RepeatWrapping, DoubleSide} from 'three';
import type {Texture} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {V} from '../base3d.tsx';

export type {V};
export const INK = '#1B1018';
/** Ink outlines round props. A realistic scene sets this to false. */
export const Lines = React.createContext(true);
export type Skin = {color: string; rough?: number; metal?: number; glow?: string; map?: Texture | null; flat?: boolean};
export const Mat = ({color, rough = .62, metal = 0, glow = '#000000', map = null, flat = false}: Skin) =>
  <meshStandardMaterial color={color} roughness={rough} metalness={metal} emissive={glow} map={map} flatShading={flat} />;

const boxes = new Map<string, RoundedBoxGeometry>();
const rounded = (w: number, h: number, d: number, r: number) => {
  const key = [w, h, d, r].map(n => n.toFixed(3)).join();
  let g = boxes.get(key);
  if (!g) boxes.set(key, g = new RoundedBoxGeometry(w, h, d, 2, Math.max(.001, Math.min(r, w / 2.05, h / 2.05, d / 2.05))));
  return g;
};
/** A box with soft corners. `line` is how thick its ink outline is (0 = none). */
export function RB({at, size, r = .02, turn, line = .007, ...skin}: Skin & {at: V; size: V; r?: number; turn?: V; line?: number}) {
  const [w, h, d] = size, ink = useContext(Lines);
  return <group position={at} rotation={turn}>
    <mesh geometry={rounded(w, h, d, r)} castShadow receiveShadow><Mat {...skin} /></mesh>
    {ink && line > 0 && <mesh geometry={rounded(w + line * 2, h + line * 2, d + line * 2, r + line)}><meshBasicMaterial color={INK} side={BackSide} /></mesh>}
  </group>;
}
/** A cylinder or cone, with the same outline. */
export function Cy({at, r, h, top, turn, sides = 32, line = .006, ...skin}: Skin & {at: V; r: number; h: number; top?: number; turn?: V; sides?: number; line?: number}) {
  const ink = useContext(Lines);
  return <group position={at} rotation={turn}>
    <mesh castShadow receiveShadow><cylinderGeometry args={[top ?? r, r, h, sides]} /><Mat {...skin} /></mesh>
    {ink && line > 0 && <mesh><cylinderGeometry args={[(top ?? r) + line, r + line, h + line * 2, sides]} /><meshBasicMaterial color={INK} side={BackSide} /></mesh>}
  </group>;
}
export function Orb({at, r, scale = [1, 1, 1], line = .006, ...skin}: Skin & {at: V; r: number; scale?: V; line?: number}) {
  const ink = useContext(Lines);
  return <group position={at} scale={scale}>
    <mesh castShadow receiveShadow><sphereGeometry args={[r, 28, 20]} /><Mat {...skin} /></mesh>
    {ink && line > 0 && <mesh><sphereGeometry args={[r + line, 28, 20]} /><meshBasicMaterial color={INK} side={BackSide} /></mesh>}
  </group>;
}
export function Ring({at, r, thick, turn, arc = Math.PI * 2, ...skin}: Skin & {at: V; r: number; thick: number; turn?: V; arc?: number}) {
  return <mesh position={at} rotation={turn} castShadow receiveShadow><torusGeometry args={[r, thick, 14, 72, arc]} /><Mat {...skin} /></mesh>;
}

const paints = new Map<string, CanvasTexture>();
export type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
/** A picture painted once with code and reused. */
export function paint(key: string, w: number, h: number, draw: Draw, repeat?: [number, number]) {
  let t = paints.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    if (repeat) {t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat);}
    paints.set(key, t);
  }
  return t;
}
/** Centred bold text, shrunk to fit `max` pixels. */
export function words(x: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, color: string, max = 9999) {
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `900 ${size}px "Arial Black", Arial`;
  const wide = x.measureText(text).width;
  if (wide > max) x.font = `900 ${Math.floor(size * max / wide)}px "Arial Black", Arial`;
  x.fillStyle = color; x.fillText(text, cx, cy);
}
/** A flat painted surface (screen, poster, name plate). `lit` makes it glow like a screen. `alpha` keeps see-through parts. */
export function Art({at, w, h, id, px = 512, draw, turn, lit = false, alpha = false}: {at: V; w: number; h: number; id: string; px?: number; draw: Draw; turn?: V; lit?: boolean; alpha?: boolean}) {
  const map = useMemo(() => paint(id, px, Math.round(px * h / w), draw), [id, px, w, h]);
  return <mesh position={at} rotation={turn} receiveShadow={!lit}><planeGeometry args={[w, h]} />
    {lit ? <meshBasicMaterial map={map} toneMapped={false} transparent={alpha} side={DoubleSide} />
      : <meshStandardMaterial map={map} roughness={.7} transparent={alpha} alphaTest={alpha ? .4 : 0} side={DoubleSide} />}
  </mesh>;
}

let room: {gl: unknown; map: Texture} | null = null;
/** Soft reflections, so metal and glossy things shine. */
export function Shine({amount = .35}: {amount?: number}) {
  const {gl, scene} = useThree();
  if (!room || room.gl !== gl) room = {gl, map: new PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture};
  scene.environment = room.map;
  scene.environmentIntensity = amount;
  return null;
}
