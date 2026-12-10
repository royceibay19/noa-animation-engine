// A busy Filipino street in 3D, from the user's list (docs/superpowers/specs/2026-12-10-philippine-background-list.md).
// Invented names only. Everything moves from the time t, so renders are repeatable.
import React, {useMemo} from 'react';
import {CanvasTexture, CatmullRomCurve3, DoubleSide, SRGBColorSpace, Shape, Vector3} from 'three';

type V = [number, number, number];
const Box = ({p, s, c, rot}: {p: V; s: V; c: string; rot?: V}) => <mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={.85} /></mesh>;
const Ball = ({p, r, c}: {p: V; r: number; c: string}) => <mesh position={p} castShadow><sphereGeometry args={[r, 16, 12]} /><meshStandardMaterial color={c} /></mesh>;
const Wheel = ({p, r}: {p: V; r: number}) => <group position={p} rotation={[Math.PI / 2, 0, 0]}>
  <mesh castShadow><cylinderGeometry args={[r, r, .12, 24]} /><meshStandardMaterial color="#1d1d1d" /></mesh>
  <mesh position={[0, .065, 0]}><cylinderGeometry args={[r * .45, r * .45, .01, 20]} /><meshStandardMaterial color="#b9c0c4" /></mesh>
</group>;

function Sign({p, w, h, bg, fg = '#ffffff', text}: {p: V; w: number; h: number; bg: string; fg?: string; text: string}) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#2a1a12'; g.lineWidth = 12; g.strokeRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = c.height * .62; g.font = `900 ${size}px Arial`;
    const wide = g.measureText(text).width; if (wide > c.width * .9) size *= c.width * .9 / wide;
    g.font = `900 ${size}px Arial`; g.fillText(text, c.width / 2, c.height / 2);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  }, [w, h, bg, fg, text]);
  return <mesh position={p}><planeGeometry args={[w, h]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>;
}

const Cable = ({a, b, sag, z}: {a: number; b: number; sag: number; z: number}) => {
  const curve = useMemo(() => new CatmullRomCurve3([new Vector3(-3.4, a, z), new Vector3(0, (a + b) / 2 - sag, z + .1), new Vector3(3.4, b, z)]), [a, b, sag, z]);
  return <mesh><tubeGeometry args={[curve, 40, .012, 6]} /><meshBasicMaterial color="#1c1a19" /></mesh>;
};

const FLAGS = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#e67e22'];
function Banderitas({y, z, t}: {y: number; z: number; t: number}) {
  const flag = useMemo(() => {const s = new Shape(); s.moveTo(-.09, 0); s.lineTo(.09, 0); s.lineTo(0, -.22); s.closePath(); return s;}, []);
  return <group>
    <Cable a={y + .02} b={y + .02} sag={.3} z={z} />
    {Array.from({length: 24}, (_, i) => {const x = -2.76 + i * .24, u = x / 3.4;
      return <mesh key={i} position={[x, y - .3 * (1 - u * u), z + .1]} rotation={[Math.sin(t * 3 + i) * .25, 0, 0]}><shapeGeometry args={[flag]} /><meshBasicMaterial color={FLAGS[i % 5]} side={DoubleSide} toneMapped={false} /></mesh>;})}
  </group>;
}

function Jeepney({x}: {x: number}) {
  return <group position={[x, 0, -3.35]}>
    <Box p={[0, .62, 0]} s={[1.75, .62, .8]} c="#d9dfe2" />
    <Box p={[-.08, 1.08, 0]} s={[1.5, .32, .78]} c="#d9dfe2" />
    <Box p={[-.08, 1.28, 0]} s={[1.62, .09, .86]} c="#f1c40f" />
    <Box p={[1.02, .52, 0]} s={[.34, .42, .74]} c="#c0392b" />
    <Box p={[0, .55, 0]} s={[1.77, .22, .82]} c="#c0392b" />
    <Box p={[0, .39, 0]} s={[1.77, .07, .83]} c="#2f77c4" />
    {[-.62, -.27, .08, .43].map(wx => <group key={wx}><Box p={[wx, 1.05, .39]} s={[.27, .24, .03]} c="#34505e" /><Ball p={[wx, 1.01, .4]} r={.075} c="#ba7a4e" /></group>)}
    <Sign p={[-.05, .55, .42]} w={1.2} h={.17} bg="#c0392b" text="CUBAO – QUIAPO" />
    <Wheel p={[-.55, .24, .42]} r={.24} /><Wheel p={[.7, .24, .42]} r={.24} />
  </group>;
}

function Tricycle({x}: {x: number}) {
  return <group position={[x, 0, -2.3]} scale={.8}>
    <Box p={[-.28, .6, 0]} s={[.72, .7, .7]} c="#2f77c4" />
    <Box p={[-.28, .75, .36]} s={[.46, .3, .02]} c="#cfe8f5" />
    <Box p={[-.28, .36, .36]} s={[.73, .09, .02]} c="#f1c40f" />
    <Box p={[.36, .5, 0]} s={[.5, .14, .2]} c="#c0392b" />
    <Box p={[.3, .82, 0]} s={[.22, .38, .24]} c="#e8e4da" />
    <Ball p={[.32, 1.14, 0]} r={.13} c="#ba7a4e" />
    <Wheel p={[-.3, .2, .38]} r={.2} /><Wheel p={[.6, .2, .15]} r={.2} />
  </group>;
}

const SHOPS = [
  {x: -1.98, h: 2.5, wall: '#f0a35e', sign: '#a8321f', name: 'SARI-SARI'},
  {x: -.66, h: 3.05, wall: '#7fc4b5', sign: '#1f5f99', name: 'KARINDERYA'},
  {x: .66, h: 2.35, wall: '#f4d06f', sign: '#2f7d3b', name: 'VULCANIZING'},
  {x: 1.98, h: 2.8, wall: '#e9a6a6', sign: '#6a3d9a', name: 'E-LOAD DITO'},
];
const GOODS = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#ecf0f1'];

function Shops() {
  return <group>{SHOPS.map((s, i) => <group key={s.name} position={[s.x, 0, -5.2]}>
    <Box p={[0, s.h / 2, -.3]} s={[1.3, s.h, .6]} c={s.wall} />
    <Box p={[0, s.h + .06, -.1]} s={[1.38, .12, .85]} c="#8f989e" />
    {s.h > 2.4 && <Box p={[0, s.h - .4, .02]} s={[.8, .42, .03]} c="#4d6b7a" />}
    <Sign p={[0, 1.65, .06]} w={1.16} h={.34} bg={s.sign} text={s.name} />
    <Box p={[0, .72, .01]} s={[1.02, 1.32, .03]} c="#4a2f20" />
    {Array.from({length: 15}, (_, k) => <Box key={k} p={[-.36 + (k % 5) * .18, .5 + Math.floor(k / 5) * .27, .05]} s={[.09, .15, .06]} c={GOODS[(k + i) % 5]} />)}
  </group>)}</group>;
}

const RAINBOW = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#e74c3c', '#f1c40f'];
function FishballCart() {
  return <group position={[-.87, 0, -.82]} scale={.8}>
    <Box p={[0, .42, 0]} s={[.82, .38, .4]} c="#e74c3c" />
    <Sign p={[0, .42, .205]} w={.74} h={.2} bg="#fff3c4" fg="#a8321f" text="FISHBALL • KWEK-KWEK" />
    <Box p={[0, .64, 0]} s={[.72, .06, .34]} c="#555555" />
    {[-.24, -.12, 0, .12].map((x, i) => <Ball key={x} p={[x, .7, .05]} r={.05} c={i % 2 ? '#f39c12' : '#f6d58e'} />)}
    <Box p={[.27, .78, 0]} s={[.14, .2, .14]} c="#8b4a1c" />
    <Wheel p={[-.28, .16, .2]} r={.16} /><Wheel p={[.28, .16, .2]} r={.16} />
    <Box p={[-.38, 1.1, -.16]} s={[.035, 1.0, .035]} c="#6b5442" />
    <group position={[-.38, 1.72, -.16]}>{RAINBOW.map((c, i) => <mesh key={i} castShadow><coneGeometry args={[.55, .24, 3, 1, true, i * Math.PI / 4, Math.PI / 4]} /><meshStandardMaterial color={c} side={DoubleSide} /></mesh>)}</group>
  </group>;
}

function Clutter() {
  return <group>
    {[[1.28, -1.85], [1.55, -2.0]].map(([x, z]) => <group key={x} position={[x, 0, z]}>
      <mesh position={[0, .2, 0]} castShadow><coneGeometry args={[.12, .4, 20]} /><meshStandardMaterial color="#f26a1b" /></mesh>
      <mesh position={[0, .22, 0]}><cylinderGeometry args={[.06, .08, .08, 20]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <Box p={[0, .02, 0]} s={[.28, .04, .28]} c="#f26a1b" />
    </group>)}
    {[[1.72, .17, '#2b2b2b'], [1.5, .13, '#e9e4d8'], [1.88, .11, '#5b7bb5']].map(([x, r, c]) => <Ball key={c as string} p={[x as number, r as number, -4.1]} r={r as number} c={c as string} />)}
    {[-1.75, 1.75].map(x => <group key={x}><Box p={[x, 2.2, -4.15]} s={[.11, 4.4, .11]} c="#7a6652" /><Box p={[x, 4.1, -4.15]} s={[.6, .07, .07]} c="#5d4c3c" /></group>)}
  </group>;
}

export function PhStreet({t}: {t: number}) {
  const loop = (speed: number, start: number, span: number) => ((((start + speed * t) % span) + span) % span) - span / 2;
  return <group>
    {/* Noa's sidewalk, the road, the far sidewalk */}
    <Box p={[0, -.06, .9]} s={[12, .12, 5]} c="#c7baa0" />
    <Box p={[0, -.09, -2.85]} s={[12, .12, 2.5]} c="#6d6864" />
    <Box p={[0, -.06, -4.75]} s={[12, .12, 1.3]} c="#c7baa0" />
    {[-2.4, -.8, .8, 2.4].map(x => <Box key={x} p={[x, -.025, -2.85]} s={[.7, .01, .08]} c="#e8e0c8" />)}
    <Shops />
    <Jeepney x={loop(.75, 3.4, 9)} />
    <Tricycle x={-loop(.5, 6.2, 8)} />
    <FishballCart />
    <Clutter />
    <Banderitas y={2.95} z={-3.9} t={t} />
    {[[4.2, 3.9, .35], [4.05, 4.15, .5], [3.85, 3.75, .25], [4.35, 3.65, .6], [3.65, 3.95, .45], [4.0, 3.5, .3]].map(([a, b, s], i) => <Cable key={i} a={a} b={b} sag={s} z={-4.15 + i * .03} />)}
    <Sign p={[0, 3.45, -4.9]} w={1.7} h={.38} bg="#fff3c4" fg="#c0392b" text="MALIGAYANG PIYESTA!" />
  </group>;
}
