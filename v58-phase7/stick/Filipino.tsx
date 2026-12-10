// Details that make a place look like a Filipino neighbourhood: hollow-block walls, rusty tin roofs, window
// grilles, laundry, plants in cans, wires. Surface patterns are painted in code (no downloaded pictures).
import React, {useMemo} from 'react';
import {CanvasTexture, CatmullRomCurve3, DoubleSide, RepeatWrapping, SRGBColorSpace, Vector3} from 'three';
import {Box, Ball} from './PhStreet';

type V = [number, number, number];
export type Pattern = 'block' | 'tin' | 'wood' | 'tile' | 'plaster';
/** fixed "random" 0..1, so every render is identical */
const rnd = (i: number) => {const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};

function paint(g: CanvasRenderingContext2D, kind: Pattern, color: string) {
  const S = 256;
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  const line = (x: number, y: number, w: number, h: number, c: string) => {g.fillStyle = c; g.fillRect(x, y, w, h);};
  if (kind === 'block') for (let row = 0; row < 4; row++) {
    line(0, row * 64, S, 4, 'rgba(0,0,0,.28)'); line(0, row * 64 + 4, S, 3, 'rgba(255,255,255,.22)');
    for (let i = 0; i < 2; i++) line(i * 128 + (row % 2) * 64, row * 64, 4, 64, 'rgba(0,0,0,.24)');
  }
  if (kind === 'tin') {
    for (let x = 0; x < S; x += 32) {line(x, 0, 11, S, 'rgba(255,255,255,.28)'); line(x + 20, 0, 9, S, 'rgba(0,0,0,.25)');}
    for (let i = 0; i < 16; i++) {g.fillStyle = `rgba(122,54,14,${.18 + rnd(i) * .4})`; g.beginPath(); g.ellipse(rnd(i + 40) * S, rnd(i + 80) * S, 5 + rnd(i + 7) * 17, 12 + rnd(i + 9) * 40, 0, 0, Math.PI * 2); g.fill();}
  }
  if (kind === 'wood') for (let x = 0; x < S; x += 42) {
    line(x, 0, 3, S, 'rgba(0,0,0,.35)');
    for (let i = 0; i < 5; i++) line(x + 8 + rnd(x + i) * 26, rnd(x + i * 3) * S, 2, 30 + rnd(i) * 50, 'rgba(0,0,0,.16)');
  }
  if (kind === 'tile') for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    if ((i + Math.floor(i / 4)) % 2) line(x, y, 64, 64, 'rgba(0,0,0,.17)');
    line(x, y, 64, 2, 'rgba(255,255,255,.35)'); line(x, y, 2, 64, 'rgba(255,255,255,.35)');
  }
  // dirt and wear on everything
  for (let i = 0; i < 700; i++) line(rnd(i) * S, rnd(i + 999) * S, 2 + rnd(i + 5) * 3, 2, rnd(i + 3) > .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.13)');
  if (kind === 'plaster' || kind === 'block') for (let i = 0; i < 7; i++) {
    g.fillStyle = `rgba(60,40,20,${.04 + rnd(i + 11) * .07})`; g.beginPath(); g.ellipse(rnd(i + 20) * S, 190 + rnd(i + 30) * 70, 20 + rnd(i) * 40, 10 + rnd(i + 2) * 25, 0, 0, Math.PI * 2); g.fill();
  }
}

/** A box with a painted pattern. One pattern tile covers about `tile` metres. */
export function Surface({p, s, c, kind, rot, tile = .8}: {p: V; s: V; c: string; kind: Pattern; rot?: V; tile?: number}) {
  const flat = s[1] < s[2];   // floors and roofs repeat along depth, walls along height
  const across = Math.max(s[0], flat ? s[0] : s[2]) / tile, up = (flat ? s[2] : s[1]) / tile;
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    paint(canvas.getContext('2d')!, kind, c);
    const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(across, up); t.anisotropy = 8; return t;
  }, [kind, c, across, up]);
  return <mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial map={texture} roughness={.9} /></mesh>;
}

/** Rusty corrugated roof, sloping to the front, weighed down with old tires. */
export function TinRoof({p, w, d, c = '#9aa4a8', tires = true}: {p: V; w: number; d: number; c?: string; tires?: boolean}) {
  return <group position={p} rotation={[.17, 0, 0]}>
    <Surface p={[0, 0, 0]} s={[w, .08, d]} c={c} kind="tin" tile={.7} />
    {tires && [-.3, .27].map(u => <mesh key={u} position={[u * w, .1, .1]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[.14, .06, 10, 24]} /><meshStandardMaterial color="#222222" /></mesh>)}
  </group>;
}

/** Window with glass slats behind iron bars. */
export function Window({p, w, h}: {p: V; w: number; h: number}) {
  return <group position={p}>
    <Box p={[0, 0, 0]} s={[w + .08, h + .08, .04]} c="#f2ead6" />
    <Box p={[0, 0, .015]} s={[w, h, .03]} c="#43616e" />
    {Array.from({length: 4}, (_, i) => <Box key={i} p={[0, -h / 2 + (i + .5) * h / 4, .035]} s={[w, .025, .01]} c="#bcd8e0" />)}
    {Array.from({length: 5}, (_, i) => <Box key={i} p={[-w / 2 + (i + .5) * w / 5, 0, .06]} s={[.022, h + .1, .02]} c="#2b2b2b" />)}
    <Box p={[0, 0, .065]} s={[w + .1, .025, .02]} c="#2b2b2b" />
  </group>;
}

const CLOTHES = ['#e74c3c', '#f4f4ee', '#3498db', '#f1c40f', '#2ecc71', '#34495e'];
export function Laundry({p, w, t}: {p: V; w: number; t: number}) {
  const n = Math.floor(w / .34);
  return <group position={p}>
    <Box p={[0, 0, 0]} s={[w, .012, .012]} c="#3a3a3a" />
    {Array.from({length: n}, (_, i) => <group key={i} position={[-w / 2 + (i + .5) * w / n, 0, 0]} rotation={[Math.sin(t * 2.2 + i) * .16, 0, 0]}>
      <Box p={[0, -.15, 0]} s={[.22, .27 + (i % 3) * .05, .02]} c={CLOTHES[(i * 5) % 6]} />
    </group>)}
  </group>;
}

/** A plant growing in an old paint can. */
export function Plant({p, size = 1}: {p: V; size?: number}) {
  return <group position={p} scale={size}>
    <mesh position={[0, .11, 0]} castShadow><cylinderGeometry args={[.11, .09, .22, 16]} /><meshStandardMaterial color="#c9d1d6" /></mesh>
    <mesh position={[0, .11, 0]}><cylinderGeometry args={[.112, .105, .08, 16]} /><meshStandardMaterial color="#c0392b" /></mesh>
    {[[0, .34, 0, .13], [-.09, .28, .03, .09], [.1, .3, -.02, .1], [.02, .45, 0, .08]].map(([x, y, z, r], i) => <Ball key={i} p={[x, y, z]} r={r} c={i % 2 ? '#4f8a3c' : '#6aa84f'} />)}
  </group>;
}

/** The upper floor most houses and shops have: block wall, barred windows, laundry, tin roof. */
export function UpperFloor({c, t, laundry = true}: {c: string; t: number; laundry?: boolean}) {
  return <group>
    <Surface p={[0, 3.25, -2.75]} s={[3.1, 1.3, .9]} c={c} kind="block" />
    <Box p={[0, 2.62, -2.2]} s={[3.35, .1, .35]} c="#8f8b82" />
    <Window p={[-.8, 3.35, -2.27]} w={.72} h={.55} />
    <Window p={[.75, 3.35, -2.27]} w={.72} h={.55} />
    {laundry && <Laundry p={[0, 3.12, -2.02]} w={2.8} t={t} />}
    <TinRoof p={[0, 4.02, -2.55]} w={3.4} d={1.5} />
    <Plant p={[1.45, 2.67, -2.12]} size={.8} />
    <Plant p={[-1.45, 2.67, -2.12]} size={.7} />
  </group>;
}

/** Tangle of power lines running the length of the barangay, high up at the back. */
export function Wires({from, to}: {from: number; to: number}) {
  const curves = useMemo(() => [4.55, 4.75, 4.95, 5.2, 4.4].map((y, k) => {
    const pts = [];
    for (let x = from, i = 0; x <= to; x += 2.25, i++) pts.push(new Vector3(x, y - (i % 2 ? .18 + ((i * (k + 2)) % 4) * .09 : 0), -4.2 + k * .06));
    return new CatmullRomCurve3(pts);
  }), [from, to]);
  return <group>{curves.map((c, i) => <mesh key={i}><tubeGeometry args={[c, 220, .013, 5]} /><meshBasicMaterial color="#1c1a19" side={DoubleSide} /></mesh>)}</group>;
}
