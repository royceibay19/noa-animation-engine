// Turon in 3D, modelled from the user's reference photo: crisp golden rolls with a glossy brown-sugar glaze,
// cut pieces showing saba and yellow langka, served on a banana leaf over a bamboo tray. All made in code.
import React, {useMemo} from 'react';
import {BufferAttribute, CanvasTexture, CylinderGeometry, DoubleSide, PlaneGeometry, SRGBColorSpace, RepeatWrapping} from 'three';

type V = [number, number, number];
const hash = (x: number, y: number) => {const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s);};
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(hash(i, j), hash(i + 1, j), u), l(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x: number, y: number) => noise(x, y) * .57 + noise(x * 2.1, y * 2.1) * .29 + noise(x * 4.3, y * 4.3) * .14;
const step = (a: number, b: number, x: number) => {const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t);};
type RGB = [number, number, number];
const blend = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

function paint(w: number, h: number, pixel: (u: number, v: number) => RGB) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!, img = x.createImageData(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const rgb = pixel(px / w, py / h), n = (py * w + px) * 4;
    img.data[n] = rgb[0]; img.data[n + 1] = rgb[1]; img.data[n + 2] = rgb[2]; img.data[n + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------------------------------------------------------- the fried wrapper
const skins = new Map<number, CanvasTexture>();
function wrapper(seed: number) {
  let t = skins.get(seed); if (t) return t;
  t = paint(256, 384, (u, v) => {
    const a = u * Math.PI * 2, x = Math.cos(a) * 1.6 + seed * 7, y = v * 7 + Math.sin(a) * 1.6;
    let c = blend([204, 132, 46], [166, 90, 20], step(.34, .66, fbm(x * 1.3, y)));
    c = blend(c, [112, 42, 2], step(.46, .64, fbm(x + 40, y * .8)));          // pools of caramel
    c = blend(c, [76, 24, 0], step(.7, .8, fbm(x * 2.2 + 9, y * 2.2)) * .7);
    c = blend(c, [238, 178, 84], step(.85, .92, noise(x * 24, y * 24)) * .6);  // sugar crystals
    return c;
  });
  t.wrapS = t.wrapT = RepeatWrapping; skins.set(seed, t); return t;
}
const rolls = new Map<string, CylinderGeometry>();
function roll(seed: number, length: number) {
  const key = `${seed}:${length}`; let g = rolls.get(key); if (g) return g;
  g = new CylinderGeometry(.17, .17, length, 40, 48, true);
  const p = g.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), s = y / length + .5;
    const end = 1 - .22 * Math.pow(Math.abs(2 * s - 1), 6);
    const wrinkle = 1 + (fbm(s * 7 + seed, a * 2) - .5) * .14;
    const flap = a > .4 && a < 1.5 ? 1 + .07 * step(.4, 1.5, a) : 1;           // the last fold of the wrapper
    p.setXYZ(i, x * end * wrinkle * flap, y, z * end * wrinkle * flap * .82);
  }
  g.computeVertexNormals(); rolls.set(key, g); return g;
}
const Glazed = ({map}: {map: CanvasTexture}) => <meshPhysicalMaterial map={map} bumpMap={map} bumpScale={1.6} roughness={.5} clearcoat={.4} clearcoatRoughness={.3} envMapIntensity={.18} specularIntensity={.35} emissive="#ffffff" emissiveMap={map} emissiveIntensity={.14} />;

/** The filling seen on a cut end: wrapper edge, cream saba, yellow langka in the middle. */
let cutMap: CanvasTexture | null = null;
function cut() {
  return cutMap ??= paint(192, 192, (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y) + (fbm(u * 8, v * 8) - .5) * .12;
    if (r > .84) return [150, 78, 16];
    if (r > .72) return [225, 168, 78];
    const langka = step(.46, .56, fbm(u * 4 + 3, v * 9)) * (r < .55 ? 1 : 0);
    return blend(blend([250, 214, 128], [240, 180, 70], fbm(u * 9, v * 9)), [255, 205, 0], langka);
  });
}

/** One turon lying along x. Length 1 is a whole roll. */
export function Turon({at = [0, 0, 0], turn = [0, 0, 0], scale = 1, seed = 1}: {at?: V; turn?: V; scale?: number; seed?: number}) {
  const map = wrapper(seed % 4);
  return <group position={at} rotation={turn} scale={scale}>
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={roll(seed % 4, 1)} castShadow receiveShadow><Glazed map={map} /></mesh>
      {[1, -1].map(s => <mesh key={s} position={[0, s * .497, 0]} scale={[.78, .12, .64]} castShadow><sphereGeometry args={[.17, 24, 16]} /><Glazed map={map} /></mesh>)}
    </group>
  </group>;
}

/** Half a turon, the cut end facing +x, with strands of langka showing. */
export function TuronHalf({at = [0, 0, 0], turn = [0, 0, 0], scale = 1, seed = 1}: {at?: V; turn?: V; scale?: number; seed?: number}) {
  const map = wrapper(seed % 4);
  return <group position={at} rotation={turn} scale={scale}>
    <group rotation={[0, 0, Math.PI / 2]}><mesh geometry={roll(seed % 4, .52)} castShadow receiveShadow><Glazed map={map} /></mesh></group>
    <mesh position={[.26, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[.82, 1, 1]}><circleGeometry args={[.135, 36]} /><meshStandardMaterial map={cut()} roughness={.6} /></mesh>
    <mesh position={[-.26, 0, 0]} scale={[.12, .64, .52]}><sphereGeometry args={[.2, 20, 14]} /><Glazed map={map} /></mesh>
    {[0, 1, 2].map(i => <mesh key={i} position={[.27, -.035 + i * .035, -.03 + (i % 2) * .06]} rotation={[.4 * i, .3, 1.2 + i * .3]} scale={[1, 2.1, .6]} castShadow>
      <sphereGeometry args={[.032, 14, 10]} /><meshPhysicalMaterial color="#FFCB05" roughness={.35} clearcoat={.5} envMapIntensity={.3} /></mesh>)}
  </group>;
}

// ---------------------------------------------------------------- banana leaf and bamboo tray
export function BananaLeaf({at = [0, 0, 0], turn = 0, width = 2, depth = 1.2}: {at?: V; turn?: number; width?: number; depth?: number}) {
  const map = useMemo(() => paint(512, 320, (u, v) => {
    const side = Math.abs(v - .5), vein = Math.pow(Math.abs(Math.sin((u * 46 - side * 16) * Math.PI)), 12);
    let c = blend([14, 76, 20], [38, 108, 26], fbm(u * 5, v * 5));
    c = blend(c, [76, 138, 40], vein * .5);
    return side < .014 ? [128, 164, 62] : c;
  }), []);
  const g = useMemo(() => {
    const g = new PlaneGeometry(width, depth, 48, 24), p = g.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / width * 2, y = p.getY(i) / depth * 2;
      const narrow = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 4)), .5) * .78 + .22;
      p.setXYZ(i, p.getX(i), p.getY(i) * narrow, Math.sin(x * 9 + y * 3) * .008 + y * y * .035);
    }
    g.computeVertexNormals(); return g;
  }, [width, depth]);
  return <mesh position={at} rotation={[-Math.PI / 2, 0, turn]} geometry={g} receiveShadow castShadow><meshStandardMaterial map={map} roughness={.5} side={DoubleSide} /></mesh>;
}
export function BambooTray({at = [0, 0, 0], width = 2.2, depth = 1.4}: {at?: V; width?: number; depth?: number}) {
  const n = Math.round(depth / .1);
  return <group position={at}>
    {Array.from({length: n}, (_, i) => <mesh key={i} position={[0, 0, -depth / 2 + (i + .5) * depth / n]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
      <cylinderGeometry args={[depth / n * .4, depth / n * .4, width * (.97 + .05 * hash(i, 4)), 12]} /><meshStandardMaterial color={i % 3 ? '#B9873F' : '#9C6B2B'} roughness={.6} /></mesh>)}
    {[-.38, .38].map(k => <mesh key={k} position={[k * width, depth / n * .35, 0]} castShadow><boxGeometry args={[.07, .03, depth * 1.03]} /><meshStandardMaterial color="#6E4518" roughness={.7} /></mesh>)}
  </group>;
}

/** The plate from the photo: two whole turon, two cut pieces on top, on a banana leaf. About 2 units wide. */
export function TuronPlate({at = [0, 0, 0], turn = 0, scale = 1}: {at?: V; turn?: number; scale?: number}) {
  return <group position={at} rotation={[0, turn, 0]} scale={scale}>
    <BambooTray at={[0, 0, 0]} />
    <BananaLeaf at={[0, .07, 0]} turn={.12} width={2.05} depth={1.3} />
    <Turon at={[.12, .24, .32]} turn={[-.2, .22, 0]} scale={1.18} seed={1} />
    <Turon at={[-.22, .24, -.08]} turn={[.3, .3, 0]} scale={1.15} seed={2} />
    <TuronHalf at={[.0, .46, -.28]} turn={[0, -1.05, .32]} scale={1.15} seed={3} />
    <TuronHalf at={[.48, .36, -.36]} turn={[0, -.55, .2]} scale={1.15} seed={0} />
  </group>;
}
