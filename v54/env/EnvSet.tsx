// V5.4 environment renderer: draws a seeded family layout. All static primitives are batched into a handful of
// InstancedMeshes (one per primitive type x material kind), sharing geometry and materials; signs reuse the M3
// TextPanel; animated parts (trees, tarps, curtains, fans) are small groups; weather = instanced rain + puddles.
import React, {useMemo, useLayoutEffect, useRef} from 'react';
import {BoxGeometry, CylinderGeometry, SphereGeometry, MeshToonMaterial, MeshBasicMaterial, DataTexture, RedFormat, NearestFilter, Color, Object3D, InstancedMesh, Euler} from 'three';
import {TextPanel} from '../../m3/render/props';
import {buildLayout} from './families.ts';
import type {EnvCtx} from './families.ts';
import type {Prim, Sign, Anim} from './builder.ts';
import {Rand} from './builder.ts';

// ---- shared resources (created once per page)
const grad = (() => {const t = new DataTexture(new Uint8Array([90, 135, 180, 220, 255]), 5, 1, RedFormat); t.minFilter = NearestFilter; t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;})();
const GEO = {box: new BoxGeometry(1, 1, 1), cyl: new CylinderGeometry(1, 1, 1, 14), sph: new SphereGeometry(1, 12, 9)};
const MAT = {toon: new MeshToonMaterial({color: '#ffffff', gradientMap: grad}), glow: new MeshBasicMaterial({color: '#ffffff', toneMapped: false})};
const toonCache = new Map<string, MeshToonMaterial>();
const toon = (c: string) => {if (!toonCache.has(c)) toonCache.set(c, new MeshToonMaterial({color: c, gradientMap: grad})); return toonCache.get(c)!;};
const layoutCache = new Map<string, ReturnType<typeof buildLayout>>();
export function layoutFor(key: string, seed: number, ctx: EnvCtx) {
  const k = `${key}|${seed}|${ctx.timeOfDay}|${ctx.weather}`;
  if (!layoutCache.has(k)) layoutCache.set(k, buildLayout(key, seed, ctx));
  return layoutCache.get(k)!;
}

const scaleOf = (q: Prim): [number, number, number] => q.t === 'box' ? q.s : q.t === 'cyl' ? [q.s[0], q.s[1], q.s[0]] : [q.s[0], q.s[1], q.s[2]];
function Batch({prims, kind}: {prims: Prim[]; kind: 'box' | 'cyl' | 'sph'}) {
  const ref = useRef<InstancedMesh>(null);
  const glow = prims[0]?.glow ?? false, shadow = prims[0]?.shadow !== false && !glow;
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new Object3D(), c = new Color();
    prims.forEach((q, i) => {o.position.set(...q.p); o.rotation.copy(new Euler(q.r?.[0] ?? 0, q.r?.[1] ?? 0, q.r?.[2] ?? 0, 'YXZ')); o.scale.set(...scaleOf(q)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c));});
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere();
  }, [prims]);
  return <instancedMesh ref={ref} args={[GEO[kind], glow ? MAT.glow : MAT.toon, prims.length]} castShadow={shadow} receiveShadow={!glow} frustumCulled={false} />;
}
function Prims({prims}: {prims: Prim[]}) {
  const groups = useMemo(() => {
    const g = new Map<string, Prim[]>();
    for (const q of prims) {const k = `${q.t}|${q.glow ? 1 : 0}|${q.shadow === false ? 0 : 1}`; if (!g.has(k)) g.set(k, []); g.get(k)!.push(q);}
    return [...g.entries()];
  }, [prims]);
  return <>{groups.map(([k, ps]) => <Batch key={k} prims={ps} kind={ps[0].t} />)}</>;
}
function SignPanel({s}: {s: Sign}) {
  return <group position={s.p} rotation={new Euler(s.r?.[0] ?? 0, s.r?.[1] ?? 0, s.r?.[2] ?? 0, 'YXZ')}>
    <TextPanel p={[0, 0, .005]} w={s.w} h={s.h} deps={'v54' + s.bg + s.fg + s.lines.join('|')} basic={false} draw={(c, W, H) => {
      c.fillStyle = s.bg; c.fillRect(0, 0, W, H); c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      const n = s.lines.length;
      s.lines.forEach((l, i) => {let f = s.font ?? Math.min(H / n * .62, 150); c.font = `bold ${f}px Arial`; while (c.measureText(l).width > W * .9 && f > 20) {f -= 4; c.font = `bold ${f}px Arial`;} c.fillText(l, W / 2, H * (i + .5) / n);});
    }} />
  </group>;
}
function Animated({a, t}: {a: Anim; t: number}) {
  const v = a.kind === 'spin' ? t * a.freq * Math.PI * 2 + a.phase : Math.sin(t * a.freq * Math.PI * 2 + a.phase) * a.amp;
  const rot: [number, number, number] = a.axis === 'x' ? [v, 0, 0] : a.axis === 'y' ? [0, v, 0] : [0, 0, v];
  return <group position={a.pivot} rotation={rot}>{a.prims.map((q, i) => <mesh key={i} position={q.p} rotation={new Euler(q.r?.[0] ?? 0, q.r?.[1] ?? 0, q.r?.[2] ?? 0, 'YXZ')} scale={scaleOf(q)} geometry={GEO[q.t]} material={toon(q.c)} castShadow={q.shadow !== false} />)}</group>;
}
/** Flood water surface (M4 waterY) with drifting debris. */
function FloodWater({t, seed, y}: {t: number; seed: number; y: number}) {
  const debris = useMemo(() => {const R = new Rand(seed + 9); return Array.from({length: 18}, (_, i) => ({x: (i % 2 ? 1 : -1) * R.range(.9, 2.3), z: R.range(-13, 3), a: R.range(0, 6.28), k: i % 3}));}, [seed]);
  return <group>
    <mesh position={[0, y, -5]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[12, 26]} /><meshStandardMaterial color="#786044" roughness={.38} metalness={.05} transparent opacity={.8} depthWrite={false} /></mesh>
    {debris.map((d, i) => <mesh key={i} position={[d.x + Math.sin(t * .7 + d.a) * .08, y + .03 + Math.sin(t * 2 + d.a) * .015, d.z + Math.cos(t * .4 + d.a) * .12]} rotation={[0, d.a + t * .05, 0]} scale={d.k === 0 ? [.05, .05, .24] : d.k === 1 ? [.12, .04, .25] : [.18, .02, .18]} geometry={d.k === 2 ? GEO.sph : GEO.box} material={toon(['#a5b8b3', '#486c87', '#bcb6a7'][d.k])} />)}
  </group>;
}
/** Instanced rain streaks falling through a box around the camera target. */
export function Rain({t, count, center}: {t: number; count: number; center: [number, number, number]}) {
  const ref = useRef<InstancedMesh>(null);
  const drops = useMemo(() => {const R = new Rand(4242); return Array.from({length: count}, () => ({x: R.range(-5, 5), z: R.range(-6, 4), y0: R.range(0, 6), v: R.range(7, 9)}));}, [count]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new Object3D();
    drops.forEach((d, i) => {o.position.set(center[0] + d.x, ((d.y0 - t * d.v) % 6 + 6) % 6, center[2] + d.z); o.rotation.set(0, 0, .12); o.scale.set(.008, .32, .008); o.updateMatrix(); m.setMatrixAt(i, o.matrix);});
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[GEO.box, undefined, count]} frustumCulled={false}><meshBasicMaterial color="#c9d6e2" transparent opacity={.45} depthWrite={false} /></instancedMesh>;
}
/** Puddles with expanding ripple rings (wet ground). */
function Puddles({t, seed, area}: {t: number; seed: number; area: [number, number, number, number]}) {
  const ps = useMemo(() => {const R = new Rand(seed); return Array.from({length: 7}, () => ({x: R.range(area[0], area[1]), z: R.range(area[2], area[3]), r: R.range(.25, .55), ph: R.range(0, 1)}));}, [seed, area]);
  return <>{ps.map((p, i) => {const age = (t * .8 + p.ph) % 1; return <group key={i} position={[p.x, .013, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh><circleGeometry args={[p.r, 24]} /><meshStandardMaterial color="#3d4a52" roughness={.15} metalness={.2} transparent opacity={.55} depthWrite={false} /></mesh>
    <mesh position={[0, 0, .002]}><ringGeometry args={[p.r * age * .9, p.r * age, 24]} /><meshBasicMaterial color="#c9d6e2" transparent opacity={.35 * (1 - age)} depthWrite={false} /></mesh>
  </group>;})}</>;
}

export type EnvProps = {locKey: string; seed: number; ctx: EnvCtx; t: number; quality: {rain: number; anims: boolean}; target: [number, number, number]};
export function EnvSet({locKey, seed, ctx, t, quality, target}: EnvProps) {
  const L = layoutFor(locKey, seed, ctx);
  const wet = ctx.weather === 'rain' || ctx.weather === 'flood';
  return <group>
    <Prims prims={L.prims} />
    {L.signs.map((s, i) => <SignPanel key={i} s={s} />)}
    {L.lights.map((l, i) => <pointLight key={i} position={l.p} color={l.c} intensity={l.i} distance={l.d} />)}
    {L.anims.map((a, i) => quality.anims ? <Animated key={i} a={a} t={t} /> : <Animated key={i} a={a} t={0} />)}
    {L.counts['water'] && <FloodWater t={t} seed={seed} y={.35} />}
    {wet && quality.rain > 0 && <Rain t={t} count={quality.rain} center={[target[0], 0, target[2]]} />}
    {wet && ctx.weather !== 'flood' && (L.counts['puddles'] || L.family.includes('street') || L.family.includes('store') || L.family.includes('market') || L.family.includes('flood_control')) && <Puddles t={t} seed={seed} area={[-2.5, 2.5, -.8, 2.2]} />}
  </group>;
}
