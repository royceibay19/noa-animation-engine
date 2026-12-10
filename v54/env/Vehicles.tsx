// V5.4 vehicles (original procedural models): jeepney, tricycle, car, moving along their background lane track.
import React, {useMemo} from 'react';
import {BoxGeometry, CylinderGeometry, MeshToonMaterial, DataTexture, RedFormat, NearestFilter} from 'three';
import {vehicleAt} from '../world/world.ts';
import type {VehicleTrack} from '../world/world.ts';

const grad = (() => {const t = new DataTexture(new Uint8Array([90, 135, 180, 220, 255]), 5, 1, RedFormat); t.minFilter = NearestFilter; t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;})();
const BOX = new BoxGeometry(1, 1, 1), WHEEL = new CylinderGeometry(1, 1, 1, 14);
const mats = new Map<string, MeshToonMaterial>();
const m = (c: string) => {if (!mats.has(c)) mats.set(c, new MeshToonMaterial({color: c, gradientMap: grad})); return mats.get(c)!;};
const B = ({p, s, c}: {p: [number, number, number]; s: [number, number, number]; c: string}) => <mesh position={p} scale={s} geometry={BOX} material={m(c)} castShadow />;
const W = ({p, r}: {p: [number, number, number]; r: number}) => <mesh position={p} scale={[r, .12, r]} rotation={[Math.PI / 2, 0, 0]} geometry={WHEEL} material={m('#1c1c1c')} />;

/** Vehicle model, local frame: forward = +z, length along z. */
function Model({kind, color, spin}: {kind: VehicleTrack['kind']; color: string; spin: number}) {
  if (kind === 'jeepney') return <group>
    <B p={[0, 1.05, -.3]} s={[1.7, 1.15, 3.4]} c={color} /><B p={[0, 1.7, -.3]} s={[1.8, .08, 3.5]} c="#d8d8d2" />
    <B p={[0, .85, 1.75]} s={[1.6, .7, 1.1]} c={color} /><B p={[0, 1.35, 1.35]} s={[1.5, .45, .05]} c="#9fc4dc" />
    <B p={[0, .85, 2.32]} s={[1.3, .5, .05]} c="#c9c9c2" />{[-.56, 0, .56].map(x => <B key={x} p={[x, 1.05, 2.36]} s={[.08, .55, .04]} c="#8a8a84" />)}
    {[-1, 1].map(sd => <B key={sd} p={[sd * .86, 1.2, -.3]} s={[.02, .35, 3.0]} c="#2d3438" />)}
    {[-1, 1].map(sd => <B key={'s' + sd} p={[sd * .87, .75, -.3]} s={[.02, .12, 3.2]} c="#e0423a" />)}
    {[[-.8, 1.5], [.8, 1.5], [-.8, -1.4], [.8, -1.4]].map(([x, z], i) => <group key={i} position={[x, .35, z]} rotation={[spin, 0, 0]}><W p={[0, 0, 0]} r={.35} /></group>)}
  </group>;
  if (kind === 'tricycle') return <group>
    <B p={[0, .55, .2]} s={[.12, .5, 1.1]} c="#2d2d2d" /><B p={[.55, .75, -.05]} s={[.85, .8, 1.25]} c={color} /><B p={[.55, 1.25, -.05]} s={[.95, .06, 1.35]} c={color} />
    <B p={[0, .95, .55]} s={[.6, .05, .05]} c="#8a8a84" />
    {[[0, .3, .75], [0, .3, -.4], [.95, .3, -.05]].map((q, i) => <group key={i} position={q as [number, number, number]} rotation={[spin, 0, 0]}><W p={[0, 0, 0]} r={.3} /></group>)}
  </group>;
  return <group>
    <B p={[0, .6, 0]} s={[1.7, .6, 4.0]} c={color} /><B p={[0, 1.1, -.2]} s={[1.5, .5, 2.0]} c={color} /><B p={[0, 1.1, .82]} s={[1.4, .42, .04]} c="#9fc4dc" />
    {[[-.8, 1.3], [.8, 1.3], [-.8, -1.3], [.8, -1.3]].map(([x, z], i) => <group key={i} position={[x, .32, z]} rotation={[spin, 0, 0]}><W p={[0, 0, 0]} r={.32} /></group>)}
  </group>;
}

export function Vehicles({tracks, frame}: {tracks: VehicleTrack[]; frame: number}) {
  const list = useMemo(() => tracks, [tracks]);
  return <>{list.map(v => {const at = vehicleAt(v, frame); if (!at) return null; return <group key={v.id} position={at.p} rotation={[0, at.yaw, 0]}><Model kind={v.kind} color={v.color} spin={frame * .4} /></group>;})}</>;
}
