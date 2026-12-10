// Coconut, mango and bamboo trees in 3D, each planted in its own patch of grass on the ground.
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {CatmullRomCurve3, Color, InstancedMesh, Object3D, Vector3} from 'three';
import {TREES} from './scenery.ts';
import type {Tree} from './scenery.ts';

type V = [number, number, number];
/** Same numbers every time, so every render draws the same tree. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
type Leaf = {p: V; r: V; s: V; c: string};
/** Many leaves drawn in one go. */
function Leaves({leaves}: {leaves: Leaf[]}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!, o = new Object3D(), c = new Color();
    leaves.forEach((l, i) => {
      o.position.set(...l.p); o.rotation.set(...l.r); o.scale.set(...l.s); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(l.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [leaves]);
  return <instancedMesh ref={ref} args={[undefined, undefined, leaves.length]} castShadow frustumCulled={false}>
    <sphereGeometry args={[1, 7, 5]} /><meshStandardMaterial roughness={.65} flatShading />
  </instancedMesh>;
}
/** A round branch from a to b, thicker at a. */
function Limb({a, b, r0, r1, c}: {a: V; b: V; r0: number; r1: number; c: string}) {
  const mid = new Vector3(...a).add(new Vector3(...b)).multiplyScalar(.5), dir = new Vector3(...b).sub(new Vector3(...a)), len = dir.length();
  return <mesh position={mid} castShadow onUpdate={m => m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize())}>
    <cylinderGeometry args={[r1, r0, len, 12]} /><meshStandardMaterial color={c} roughness={.95} />
  </mesh>;
}
function Bed() {
  const grass = useMemo(() => {const r = random(77); return Array.from({length: 38}, (): Leaf => {
    const a = r() * Math.PI * 2, d = .12 + r() * .24;
    return {p: [Math.cos(a) * d, .08, Math.sin(a) * d * .7], r: [(r() - .5) * .8, 0, (r() - .5) * .8], s: [.018, .09 + r() * .06, .018], c: r() > .5 ? '#4f9a32' : '#6cb53c'};
  });}, []);
  return <group>
    <mesh position={[0, .025, 0]} scale={[1, 1, .75]} receiveShadow><cylinderGeometry args={[.4, .44, .05, 28]} /><meshStandardMaterial color="#7a5a36" roughness={1} /></mesh>
    {Array.from({length: 14}, (_, i) => {const a = i / 14 * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * .43, .045, Math.sin(a) * .32]} scale={[1, .65, 1]} castShadow>
      <sphereGeometry args={[.065 + (i % 3) * .008, 9, 7]} /><meshStandardMaterial color={i % 2 ? '#e8e4da' : '#c9c3b4'} roughness={.9} /></mesh>;})}
    <Leaves leaves={grass} />
  </group>;
}

function Coconut({t, seed}: {t: number; seed: number}) {
  const curve = useMemo(() => new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(.02, 1.3, 0), new Vector3(.14, 2.7, 0), new Vector3(.36, 3.9, 0)]), []);
  const crown = curve.getPoint(1);
  const {leaves, ribs} = useMemo(() => {
    const r = random(seed + 11), leaves: Leaf[] = [], ribs: V[][] = [];
    for (let i = 0; i < 11; i++) {
      const turn = i / 11 * Math.PI * 2 + r() * .3, reach = 1.0 + r() * .3, lift = .28 + (i % 3) * .24;
      const at = (u: number): V => [Math.cos(turn) * reach * u, lift * 2.2 * u - (lift * 1.6 + .75) * u * u, Math.sin(turn) * reach * u * .75];
      ribs.push(Array.from({length: 7}, (_, k) => at(k / 6)));
      for (let k = 1; k <= 16; k++) {
        const u = k / 16.5, p = at(u), long = .26 * (1 - u * .55);
        for (const side of [-1, 1]) leaves.push({
          p: [p[0] - Math.sin(turn) * side * long * .62, p[1] - long * .3, p[2] + Math.cos(turn) * side * long * .62],
          r: [0, -turn - side * 1.15, -.35], s: [long * .85, .012, .042], c: i % 3 === 0 ? '#5cb33a' : i % 3 === 1 ? '#3f9b34' : '#2f8530',
        });
      }
    }
    return {leaves, ribs};
  }, [seed]);
  return <group>
    {Array.from({length: 22}, (_, i) => {
      const a = curve.getPoint(i / 22), b = curve.getPoint((i + 1.08) / 22), w = .15 - i * .0036 + (i < 2 ? .04 - i * .018 : 0);
      return <Limb key={i} a={[a.x, a.y, a.z]} b={[b.x, b.y, b.z]} r0={w} r1={w * .84} c={i % 2 ? '#8d6e4a' : '#a4845c'} />;
    })}
    <group position={crown} rotation={[0, 0, Math.sin(t * 1.4 + seed) * .035]}>
      {ribs.map((rib, i) => rib.slice(1).map((b, k) => <Limb key={`${i} ${k}`} a={rib[k]} b={b} r0={.03 - k * .004} r1={.026 - k * .004} c="#8aa832" />))}
      <Leaves leaves={leaves} />
      {([[-.14, -.14, .1], [.13, -.16, .08], [0, -.25, .15], [.02, -.1, -.13], [-.07, -.3, 0]] as V[]).map((p, i) =>
        <mesh key={i} position={p} scale={[1, 1.15, 1]} castShadow><sphereGeometry args={[.115, 16, 12]} /><meshStandardMaterial color={i % 2 ? '#9bbb30' : '#6e9426'} roughness={.45} /></mesh>)}
    </group>
  </group>;
}

const CLUMPS: [number, number, number, number][] = [[0, 3.35, 0, .62], [-.52, 3.05, .08, .44], [.52, 3.08, -.05, .46], [-.24, 3.85, .02, .44], [.3, 3.8, .1, .42], [0, 2.9, .24, .4]];
function Mango({t, seed}: {t: number; seed: number}) {
  const leaves = useMemo(() => {
    const r = random(seed + 23), out: Leaf[] = [];
    for (const [x, y, z, size] of CLUMPS) for (let i = 0; i < 105; i++) {
      const a = r() * Math.PI * 2, up = r() * 2 - 1, d = size * (.82 + r() * .3), flat = Math.sqrt(1 - up * up);
      out.push({p: [x + Math.cos(a) * flat * d, y + up * d * .82, z + Math.sin(a) * flat * d], r: [r() * 1.4 - .7, r() * 6.3, r() * 1.4 - .7],
        s: [.15, .03, .07], c: up > .35 ? (r() > .5 ? '#66b53c' : '#4ea334') : up > -.35 ? (r() > .5 ? '#388e3c' : '#2f7d32') : '#235e27'});
    }
    return out;
  }, [seed]);
  const bark = '#6e4a2c';
  return <group>
    <Limb a={[0, 0, 0]} b={[0, .22, 0]} r0={.27} r1={.17} c={bark} />
    <Limb a={[0, .2, 0]} b={[.05, 1.5, 0]} r0={.17} r1={.13} c={bark} />
    <Limb a={[.05, 1.48, 0]} b={[0, 2.9, 0]} r0={.13} r1={.1} c={bark} />
    <group position={[0, .48, 0]}>
    {([[-.5, 3.0, .08], [.5, 3.05, -.05], [-.2, 3.7, 0], [.26, 3.65, .1]] as V[]).map((b, i) => <Limb key={i} a={[0, 2.3 + (i % 2) * .1, 0]} b={b} r0={.085} r1={.035} c={bark} />)}
    <group position={[Math.sin(t * 1.1 + seed) * .018, 0, 0]}>
      {CLUMPS.map(([x, y, z, s], i) => <mesh key={i} position={[x, y, z]} scale={[1, .82, 1]}><sphereGeometry args={[s * .74, 18, 14]} /><meshStandardMaterial color="#2a6e2c" roughness={.9} /></mesh>)}
      <Leaves leaves={leaves} />
      {([[-.62, 2.68, .42], [-.46, 2.6, .46], [.24, 2.44, .56], [.62, 2.72, .34], [.74, 2.64, .28], [-.08, 2.52, .62], [.34, 3.3, .6]] as V[]).map((p, i) => <group key={i} position={p}>
        <Limb a={[0, .24, 0]} b={[0, .08, 0]} r0={.008} r1={.008} c="#5d7a26" />
        <mesh scale={[.8, 1.25, .75]} rotation={[0, 0, .25]} castShadow><sphereGeometry args={[.1, 16, 12]} /><meshStandardMaterial color={i % 3 === 2 ? '#c6d62f' : '#ffb814'} roughness={.4} /></mesh>
      </group>)}
    </group>
    </group>
  </group>;
}

const CULMS: [number, number, number, number][] = [[-.26, 3.0, .09, .05], [-.15, 3.9, .03, 0], [-.03, 3.4, -.04, .12], [.1, 4.15, -.09, -.05], [.23, 2.9, -.15, .04], [.05, 2.35, .06, .15], [-.1, 2.7, .12, -.08]];
function Bamboo({t, seed}: {t: number; seed: number}) {
  const tops = useMemo(() => {
    const r = random(seed + 41);
    return CULMS.map(([, h]) => {
      const out: Leaf[] = [];
      for (let k = 0; k < 9; k++) {
        const y = h * (.5 + .52 * r()), side = r() > .5 ? 1 : -1, out2 = .12 + r() * .14;
        for (let i = 0; i < 4; i++) out.push({p: [side * (out2 + i * .035), y - i * .045, (r() - .5) * .2], r: [(r() - .5) * .9, (r() - .5), -side * (.35 + i * .22)],
          s: [.15, .012, .032], c: ['#4c9a2a', '#6bb52f', '#86c440'][Math.floor(r() * 3)]});
      }
      return out;
    });
  }, [seed]);
  return <group>{CULMS.map(([x, h, lean, z], i) => <group key={i} position={[x, 0, z]} rotation={[0, 0, lean + Math.sin(t * 1.7 + i + seed) * .016]}>
    <Limb a={[0, 0, 0]} b={[0, h, 0]} r0={.052} r1={.026} c={i % 2 ? '#93bd3a' : '#adcd4c'} />
    {Array.from({length: Math.floor(h / .4)}, (_, k) => {const y = .4 * (k + 1), w = .056 - (y / h) * .025; return <mesh key={k} position={[0, y, 0]}>
      <cylinderGeometry args={[w, w, .032, 12]} /><meshStandardMaterial color="#5d7a26" /></mesh>;})}
    <Leaves leaves={tops[i]} />
  </group>)}</group>;
}

const KIND = {coconut: Coconut, mango: Mango, bamboo: Bamboo};
export function Trees({t, camX}: {t: number; camX: number}) {
  return <group>{TREES.map((q, i) => [q, i] as [Tree, number]).filter(([q]) => Math.abs(q.x - camX) < 7).map(([q, i]) => {
    const Shape3d = KIND[q.kind];
    return <group key={i} position={[q.x, 0, q.z]} scale={q.size}><Bed /><Shape3d t={t} seed={i + 1} /></group>;
  })}</group>;
}
