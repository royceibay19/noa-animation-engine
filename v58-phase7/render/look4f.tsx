// V5.8 Phase 4F renderer side of the cinematic look. Applies the per-shot look computed by fx/look4f.ts (no decisions here).
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AdditiveBlending, CanvasTexture, Color, DoubleSide, Fog, Object3D, Quaternion, RepeatWrapping, Vector3} from 'three';
import {vignetteAt} from '../fx/look4f';
import type {Rig, Effect, Grade} from '../fx/look4f';
type V3 = [number, number, number];

/** Motivated key / fill / rim (+ hemisphere bounce, practicals). Shadow settings match the V4 key light so shadow quality is comparable. */
export function LightRig4F({rig}: {rig: Rig}) {
  const {scene} = useThree(), target = useMemo(() => new Object3D(), []);
  React.useLayoutEffect(() => {scene.background = new Color(rig.background); scene.fog = rig.fog ? new Fog(rig.fog.c, rig.fog.near, rig.fog.far) : null;});
  return <>
    <ambientLight color={rig.ambient.c} intensity={rig.ambient.i} />
    <hemisphereLight args={[rig.hemi.sky, rig.hemi.ground, rig.hemi.i]} />
    {rig.key.spot ? <><primitive object={target} position={rig.key.spot.target} />
      <spotLight position={rig.key.p} target={target} color={rig.key.c} intensity={rig.key.i} angle={rig.key.spot.angle} penumbra={rig.key.spot.penumbra} decay={2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-.0001} shadow-normalBias={.02} shadow-radius={4} /></>
    : <directionalLight position={rig.key.p} color={rig.key.c} intensity={rig.key.i} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-6} shadow-camera-right={6}
      shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={.5} shadow-camera-far={20} shadow-bias={-.0001} shadow-normalBias={.02} shadow-radius={4} />}
    <directionalLight position={rig.fill.p} color={rig.fill.c} intensity={rig.fill.i} />
    <directionalLight position={rig.rim.p} color={rig.rim.c} intensity={rig.rim.i} />
    {rig.extra.map((d, i) => <directionalLight key={i} position={d.p} color={d.c} intensity={d.i} />)}
    {rig.practicals.map((l, i) => <pointLight key={'p' + i} position={l.p} color={l.c} intensity={l.i} distance={l.d} decay={1.5} />)}
  </>;
}

const texCache = new Map<string, CanvasTexture>();
function radialTex(kind: 'round' | 'box', white = false) {   // black = shadow / AO alpha mask; white = glow sprite for additive effects
  const k = 'rad' + kind + white; if (texCache.has(k)) return texCache.get(k)!;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {const u = (x + .5) / 32 - 1, v = (y + .5) / 32 - 1, d = kind === 'round' ? Math.hypot(u, v) : Math.max(Math.abs(u), Math.abs(v)), a = Math.max(0, 1 - d) ** 1.6;
    const o = (y * 64 + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = white ? 255 : 0; img.data[o + 3] = Math.round(a * 255);}
  g.putImageData(img, 0, 0); const t = new CanvasTexture(c); texCache.set(k, t); return t;
}
/** Deterministic value noise (two octaves) -> alpha; colour = tint. */
function noiseTex(seed: number, tint: string) {
  const k = 'n' + seed + tint; if (texCache.has(k)) return texCache.get(k)!;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, img = g.createImageData(N, N), col = new Color(tint);
  const h = (x: number, y: number) => {const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s);};
  const vn = (x: number, y: number, f: number) => {const X = x * f / N, Y = y * f / N, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, m = (a: number) => ((a % f) + f) % f;
    const a = h(m(x0), m(y0)), b = h(m(x0 + 1), m(y0)), cc = h(m(x0), m(y0 + 1)), d = h(m(x0 + 1), m(y0 + 1)), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;};
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {const v = .6 * vn(x, y, 8) + .4 * vn(x, y, 32), o = (y * N + x) * 4;
    img.data[o] = col.r * 255; img.data[o + 1] = col.g * 255; img.data[o + 2] = col.b * 255; img.data[o + 3] = Math.round(Math.max(0, v - .35) / .65 * 255);}
  g.putImageData(img, 0, 0); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; texCache.set(k, t); return t;
}

/** Soft contact shadow under every actor's feet (grounds the flat billboard characters). */
export function ContactShadows({feet}: {feet: {p: V3; r: number; a: number}[]}) {
  const tex = radialTex('round');
  return <>{feet.map((q, i) => <mesh key={i} position={q.p} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[q.r * 2, q.r * 1.2]} />
    <meshBasicMaterial map={tex} color="#000000" transparent opacity={q.a} depthWrite={false} polygonOffset polygonOffsetFactor={-2} toneMapped={false} /></mesh>)}</>;
}
/** Painted contact ambient occlusion: soft dark footprint around every grounded collider (furniture, walls, props). */
export function AOPatches({ao}: {ao: {c: V3; s: [number, number]; a: number}[]}) {
  const tex = radialTex('box');
  return <>{ao.map((q, i) => <mesh key={i} position={q.c} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={q.s} />
    <meshBasicMaterial map={tex} color="#000000" transparent opacity={q.a} depthWrite={false} polygonOffset polygonOffsetFactor={-1} toneMapped={false} /></mesh>)}</>;
}
/** Lightweight procedural surface detail (noise mottling) lying on floors / walls. */
export function Decals({list}: {list: {p: V3; r: V3; s: [number, number]; seed: number; a: number; tile: number; tint: string}[]}) {
  return <>{list.map((d, i) => {const t = noiseTex(d.seed, d.tint).clone(); t.needsUpdate = true; t.repeat.set(d.tile * d.s[0] / Math.max(d.s[0], d.s[1]), d.tile * d.s[1] / Math.max(d.s[0], d.s[1]));
    return <mesh key={i} position={d.p} rotation={d.r}><planeGeometry args={d.s} /><meshLambertMaterial map={t} transparent opacity={d.a} depthWrite={false} polygonOffset polygonOffsetFactor={-1} /></mesh>;})}</>;
}

const hash = (i: number, n: number) => {const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x);};
/** Deterministic effects (frame-indexed). */
export function Effects3D({fx, frame}: {fx: Effect[]; frame: number}) {
  const t = frame / 30, glow = radialTex('round', true);
  return <>{fx.map((e, k) => {
    const P = e.params as any;
    if (e.type === 'dust') return <group key={k}>{Array.from({length: P.n}, (_, i) => {const x = (hash(i, 1) - .5) * P.area[0] + Math.sin(t * (.2 + hash(i, 2) * .3) + i) * .25, span = P.y[1] - P.y[0];
      const y = P.y[0] + ((hash(i, 3) * span + t * (.03 + hash(i, 4) * .05)) % span), z = (hash(i, 5) - .5) * P.area[1] + P.zc;
      return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[P.size, 5, 4]} /><meshBasicMaterial color="#efe3c6" transparent opacity={.45 * (1 - (y - P.y[0]) / span)} depthWrite={false} /></mesh>;})}</group>;
    if (e.type === 'shaft') {const [a, b] = [P.top as V3, P.floor as V3], mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dir = new Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]), len = dir.length();
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()), breathe = 1 + Math.sin(t * .35) * .12;   // plane's long axis along window -> floor
      return <group key={k} position={mid} quaternion={q}>{[0, 1, 2].map(j => <mesh key={j} position={[(j - 1) * P.w * .28, 0, 0]}><planeGeometry args={[P.w * (j === 1 ? .5 : .32), len]} />
        <meshBasicMaterial color={P.c} transparent opacity={P.a * breathe * (j === 1 ? 1 : .6)} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} toneMapped={false} /></mesh>)}</group>;}
    if (e.type === 'floor-pool') return <mesh key={k} position={[0, .012, .2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[P.r * 2, P.r * 2]} /><meshBasicMaterial map={glow} color={P.c} transparent opacity={P.a} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>;
    if (e.type === 'cycle-trail') return <group key={k}>{Array.from({length: P.n}, (_, i) => {const a = t * P.speed * Math.PI * 2 - i * .11, s = 1 - i / P.n;
      return <mesh key={i} position={[Math.sin(a) * P.r, P.y, P.z + Math.cos(a) * P.r * .6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[P.size * s + .05, P.size * s + .05]} />
        <meshBasicMaterial map={glow} color={P.c} transparent opacity={.85 * s} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>;})}</group>;
    if (e.type === 'cycle-pulse') {const tt = t - (P.t0 ?? 0); if (tt < 0) return null; const u = (tt % P.period) / P.period, r = P.r0 + (P.r1 - P.r0) * u;   // Phase 5: no pulse before the spoken anchor (t0)
      return <mesh key={k} position={[0, P.y, P.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .6, 1]}><ringGeometry args={[r - .02, r + .02, 64]} /><meshBasicMaterial color={P.c} transparent opacity={.5 * (1 - u)} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>;}
    if (e.type === 'scarcity-drift') return <group key={k}>{Array.from({length: P.n}, (_, i) => {const u = ((t / P.period) + hash(i, 7)) % 1, x = P.x[0] + (P.x[1] - P.x[0]) * hash(i, 8), y = P.y[0] + (P.y[1] - P.y[0]) * hash(i, 9) - u * .25;
      return <mesh key={i} position={[x, y, P.z0 + (P.z1 - P.z0) * u]} rotation={[Math.PI / 2, 0, t * 2 + i]}><cylinderGeometry args={[P.r, P.r, .01, 20]} /><meshBasicMaterial color={P.c} transparent opacity={(1 - u) * Math.min(1, u * 5)} toneMapped={false} /></mesh>;})}</group>;
    return null;
  })}</>;
}

/** Grade overlays for the 3D layer: tint (soft-light), shadow lift (screen), vignette drawn from the SAME vignetteAt() the QC uses. */
export function GradeOverlays({g}: {g: Grade}) {
  const vig = useMemo(() => {const c = document.createElement('canvas'); c.width = 54; c.height = 96; const x = c.getContext('2d')!, img = x.createImageData(54, 96);
    for (let j = 0; j < 96; j++) for (let i = 0; i < 54; i++) {const o = (j * 54 + i) * 4; img.data[o + 3] = Math.round(vignetteAt(g.vignette, (i + .5) / 54, (j + .5) / 96) * 255);}
    x.putImageData(img, 0, 0); return c.toDataURL();}, [g.vignette]);
  return <>
    {g.tint.a > 0 && <div style={{position: 'absolute', inset: 0, background: g.tint.c, opacity: g.tint.a, mixBlendMode: 'soft-light', pointerEvents: 'none'}} />}
    {g.lift.a > 0 && <div style={{position: 'absolute', inset: 0, background: g.lift.c, opacity: g.lift.a, mixBlendMode: 'screen', pointerEvents: 'none'}} />}
    {g.vignette > 0 && <img src={vig} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none'}} />}
  </>;
}
export const gradeFilter = (g: Grade) => `brightness(${g.brightness}) contrast(${g.contrast}) saturate(${g.saturate})`;
