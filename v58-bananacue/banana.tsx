// The banana cue in 3D, modelled from the user's reference photo: two fried saba on a bamboo stick,
// golden with dark, glossy brown-sugar glaze. Shape and colours come from code (no downloaded files).
import React, {useLayoutEffect, useMemo} from 'react';
import {BufferAttribute, CanvasTexture, PMREMGenerator, QuadraticBezierCurve3, RepeatWrapping, SRGBColorSpace, TubeGeometry, Vector3} from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

type V = [number, number, number];

// ---------------------------------------------------------------- repeatable noise (never random)
const hash = (x: number, y: number, z: number) => {const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s);};
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  const at = (a: number, b: number, c: number) => hash(i + a, j + b, k + c), l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(at(0, 0, 0), at(1, 0, 0), u), l(at(0, 1, 0), at(1, 1, 0), u), v), l(l(at(0, 0, 1), at(1, 0, 1), u), l(at(0, 1, 1), at(1, 1, 1), u), v), w);
}
const fbm = (x: number, y: number, z: number) => noise(x, y, z) * .57 + noise(x * 2.1, y * 2.1, z * 2.1) * .29 + noise(x * 4.3, y * 4.3, z * 4.3) * .14;
const step = (a: number, b: number, x: number) => {const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t);};

// ---------------------------------------------------------------- the skin: golden fruit, browned patches, glaze
type RGB = [number, number, number];
const PALE: RGB = [236, 170, 40], GOLD: RGB = [196, 108, 4], BROWNED: RGB = [136, 58, 2], GLAZE: RGB = [72, 24, 0], CHAR: RGB = [30, 10, 1];
const blend = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const skins = new Map<number, {map: CanvasTexture; bump: CanvasTexture}>();
function skin(seed: number) {
  const old = skins.get(seed); if (old) return old;
  const W = 384, H = 192;
  const color = document.createElement('canvas'), rough = document.createElement('canvas');
  color.width = rough.width = W; color.height = rough.height = H;
  const cx = color.getContext('2d')!, rx = rough.getContext('2d')!, ci = cx.createImageData(W, H), ri = rx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = y / H * Math.PI * 2, u = x / W, px = u * 4.2 + seed * 9.1, py = Math.cos(a) * 1.25, pz = Math.sin(a) * 1.25;   // wraps with no seam
    let c = blend(PALE, GOLD, step(.34, .54, fbm(px * 1.6, py * 1.6, pz * 1.6)));
    c = blend(c, BROWNED, step(.42, .6, fbm(px + 31, py, pz)));
    const glaze = step(.47, .57, fbm(px * .85 + 71, py * .85, pz * .85));
    c = blend(c, GLAZE, glaze * .92);
    c = blend(c, CHAR, step(.68, .76, fbm(px * 2.6 + 13, py * 2.6, pz * 2.6)) * (.35 + .65 * glaze));
    const grain = (noise(px * 22, py * 22, pz * 22) - .5) * 26;
    const n = (y * W + x) * 4, lumps = (fbm(px * 5 + 5, py * 5, pz * 5) * .65 + noise(px * 17, py * 17, pz * 17) * .35) * 255;
    ci.data[n] = c[0] + grain; ci.data[n + 1] = c[1] + grain * .8; ci.data[n + 2] = c[2] + grain * .3; ci.data[n + 3] = 255;
    ri.data[n] = ri.data[n + 1] = ri.data[n + 2] = lumps; ri.data[n + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); rx.putImageData(ri, 0, 0);
  const tex = (c: HTMLCanvasElement) => {const t = new CanvasTexture(c); t.wrapT = RepeatWrapping; t.anisotropy = 8; return t;};
  const map = tex(color); map.colorSpace = SRGBColorSpace;
  const made = {map, bump: tex(rough)}; skins.set(seed, made); return made;
}

// ---------------------------------------------------------------- the shape: plump, blunt ends, a little lumpy
const shapes = new Map<number, TubeGeometry>();
function shape(seed: number) {
  const old = shapes.get(seed); if (old) return old;
  const L = 56, R = 36, bend = .07 + hash(seed, 1, 2) * .06;
  const curve = new QuadraticBezierCurve3(new Vector3(-.5, 0, 0), new Vector3(0, 0, bend), new Vector3(.5, 0, 0));
  const g = new TubeGeometry(curve, L, .235, R, false), p = g.attributes.position as BufferAttribute;
  for (let i = 0; i <= L; i++) {
    const s = i / L, c = curve.getPointAt(s), off = 2 * s - 1;
    const fat = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(off), 3.4)), .5) * (1 - .1 * off);
    for (let j = 0; j <= R; j++) {
      const n = i * (R + 1) + j, a = j / R * Math.PI * 2;
      const sides = 1 + .035 * Math.cos(a * 4 + seed);   // saba is slightly four-sided
      const lump = 1 + (fbm(s * 6 + seed * 3, Math.cos(a) * 2, Math.sin(a) * 2) - .5) * .22 + (noise(s * 19 + seed, Math.cos(a) * 6, Math.sin(a) * 6) - .5) * .06;
      const k = fat * sides * lump;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k);
    }
  }
  g.computeVertexNormals(); shapes.set(seed, g); return g;
}

/** One fried saba, 1 unit long. `coat` 0..1 fades from plain peeled fruit to fully glazed. */
export function Saba({at = [0, 0, 0], turn = [0, 0, 0], scale = 1, seed = 1, coat = 1, plain = '#F6DC8C'}: {at?: V; turn?: V; scale?: number; seed?: number; coat?: number; plain?: string}) {
  const g = shape(seed % 6), s = skin(seed % 6);
  return <group position={at} rotation={turn} scale={scale}>
    <mesh scale={[1.04, .86, .86]} geometry={g} castShadow receiveShadow>
      {/* the key makes a new material when the skin appears: adding a texture to a drawn material leaves it plain white */}
      <meshPhysicalMaterial key={coat > .05 ? 'glazed' : 'plain'} map={coat > .05 ? s.map : null}color={coat > .05 ? '#ffffff' : plain} bumpMap={s.bump} bumpScale={3.2}
        roughness={.62 - .2 * coat} clearcoat={.85 * coat} clearcoatRoughness={.24} envMapIntensity={.42} specularIntensity={.5} />
    </mesh>
  </group>;
}

/** A whole stick, lying along x, centred. `left` = bananas not yet eaten (the one at the tip goes first). */
export function BananaCue({at = [0, 0, 0], turn = [0, 0, 0], scale = 1, seed = 1, left = 2}: {at?: V; turn?: V; scale?: number; seed?: number; left?: number}) {
  return <group position={at} rotation={turn} scale={scale}>
    <mesh position={[-.16, 0, .035]} rotation={[0, 0, -Math.PI / 2]} castShadow><cylinderGeometry args={[.022, .022, 2.45, 10]} /><meshStandardMaterial color="#E8C583" roughness={.6} /></mesh>
    <mesh position={[1.135, 0, .035]} rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[.022, .15, 10]} /><meshStandardMaterial color="#E8C583" roughness={.6} /></mesh>
    {left > 0 && <Saba at={[-.45, 0, 0]} turn={[hash(seed, 2, 3) * 2, .03, 0]} scale={.92} seed={seed} />}
    {left > 1 && <Saba at={[.5, 0, 0]} turn={[hash(seed, 4, 5) * 2, -.04, 0]} scale={.88} seed={seed + 1} />}
  </group>;
}

function woodTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d')!, i = x.createImageData(512, 512);
  for (let py = 0; py < 512; py++) for (let px = 0; px < 512; px++) {
    const strip = Math.floor(py / 74), grain = fbm(px / 190 + strip * 7, py / 5, strip), k = (hash(strip, 3, 9) - .5) * 20 + (grain - .5) * 46, n = (py * 512 + px) * 4;
    i.data[n] = 190 + k; i.data[n + 1] = 128 + k; i.data[n + 2] = 62 + k * .8; i.data[n + 3] = 255;
  }
  x.putImageData(i, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
export function Board({at = [0, 0, 0], turn = 0, width = 3.4, depth = 2.8}: {at?: V; turn?: number; width?: number; depth?: number}) {
  const map = useMemo(woodTexture, []);
  return <mesh position={at} rotation={[0, turn, 0]} receiveShadow castShadow><boxGeometry args={[width, .12, depth]} /><meshStandardMaterial map={map} roughness={.55} /></mesh>;
}

/** Soft room reflections, so the glaze looks wet. Put once in any scene that shows food. */
export function Shine() {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const maker = new PMREMGenerator(gl), env = maker.fromScene(new RoomEnvironment(), .04);
    scene.environment = env.texture;
    return () => {scene.environment = null; env.dispose(); maker.dispose();};
  }, [gl, scene]);
  return null;
}
