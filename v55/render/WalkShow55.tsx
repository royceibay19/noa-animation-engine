// V5.5 diagnostic walking showcase: the SAME path baked by the V5.4 performer (top half, V5.3 drawing) and the V5.5
// performer (bottom half, V5.5 drawing incl. DRAFT turn artwork), rendered as real 3D billboards with the production
// billboard material, under the same camera. Markers: anatomical RIGHT / LEFT hand and foot (rig 'L' = right).
// Readout: view, speed, gait phase, planted feet. Segments come from v55/data/walkshow.json (tools/walkshow.mjs).
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import * as M4 from '../../m4/rig/performer.ts';
import * as V55 from '../rig/performer55.ts';
import {RigBillboard53} from '../../v53/render/Character53';
import {RigBillboard55} from './Character55';
import {entryAt} from '../../v53/render/cast53';
import {PaperBag} from '../../m3/render/props';
import type {CastProfiles53} from '../../v53/render/cast53';

export type Seg = {label: string; character: string; turn: boolean; frames: number; path: {f: number; x: number; z: number}[]; gait?: {f: number; style: 'walk' | 'run' | 'tired'}[];
  bag?: 'L' | 'R'; cam: {pos: [number, number, number]; look: [number, number, number]}[]; camCut?: number[]; slow?: number};
export type WalkShowData = {segments: Seg[]; castProfiles: CastProfiles53};
const FOVY = 34, HALF_H = 960;

function Cam({pos, look}: {pos: [number, number, number]; look: [number, number, number]}) {
  const {camera} = useThree(); const c = camera as PerspectiveCamera;
  c.position.set(...pos); if (c.fov !== FOVY) {c.fov = FOVY; c.updateProjectionMatrix();} c.lookAt(...look); c.updateMatrixWorld(); return null;
}
function Floor() {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[14, 10]} /><meshStandardMaterial color="#c9c2b0" depthWrite={false} /></mesh>
    {Array.from({length: 15}, (_, i) => <mesh key={'x' + i} rotation={[-Math.PI / 2, 0, 0]} position={[-7 + i, .002, 0]}><planeGeometry args={[.02, 10]} /><meshBasicMaterial color="#8d8676" depthWrite={false} /></mesh>)}
    {Array.from({length: 11}, (_, i) => <mesh key={'z' + i} rotation={[-Math.PI / 2, 0, 0]} position={[0, .002, -5 + i]}><planeGeometry args={[14, .02]} /><meshBasicMaterial color="#8d8676" depthWrite={false} /></mesh>)}
    <mesh position={[0, 1.5, -3.2]}><planeGeometry args={[14, 3]} /><meshStandardMaterial color="#e3ddd0" /></mesh>
  </group>;
}
const proj = (cam: {pos: number[]; look: number[]}, q: number[]) => {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), fl = (HALF_H / 2) / Math.tan(FOVY * Math.PI / 360);
  const d = sub(q, cam.pos), z = dot(d, f); return {x: 540 + dot(d, r) / z * fl, y: HALF_H / 2 - dot(d, u) / z * fl};
};
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => {const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l];};

function Half({engine, seg, f, castProfiles, top}: {engine: 'v54' | 'v55'; seg: Seg; f: number; castProfiles: CastProfiles53; top: number}) {
  const E = (engine === 'v54' ? M4 : V55) as typeof V55;
  const b = useMemo(() => E.bake({fps: 30, frames: seg.frames, props: seg.bag ? [{id: 'bag', kind: 'bag', rest: [0, 0, 0], heldBy: {actor: 'a', hand: seg.bag}, carry: 'side', holdOffset: [0, -.12, .02]}] : [],
    actors: [{id: 'a', character: seg.character, scale: .8, height: 1, seed: 7, path: seg.path, emotions: [], actions: [], surface: 'ground', turn: engine === 'v55' && seg.turn, gait: seg.gait}]} as never), [engine, seg]);
  const pose = E.poseAt(b, 'a', f);
  const ci = (seg.camCut ?? []).filter(x => x <= f).length, cam = seg.cam[Math.min(ci, seg.cam.length - 1)];
  const entry = entryAt({castProfiles}, 'a', seg.character, f);
  const bag = seg.bag ? E.propWorld(b, 'bag', f, () => pose).pos : null;
  const world = (q: {x: number; y: number}) => E.svgToWorld(pose.xf as never, E.localToSvg(pose.xf as never, q), .05);
  const mk = (q: {x: number; y: number}, c: string, t: string) => {const s = proj(cam, world(q)); return <g key={t}><circle cx={s.x} cy={s.y} r={13} fill={c} stroke="#000" strokeWidth={2.5} opacity={.9} /><text x={s.x} y={s.y - 18} fontSize={22} fontWeight={900} textAnchor="middle" fill={c} stroke="#fff" strokeWidth={4} paintOrder="stroke">{t}</text></g>;};
  const v = (pose as V55.Pose).view, feet = (pose as V55.Pose).feet;
  const planted = feet ? `${feet.L.planted ? 'R-foot planted ' : ''}${feet.R.planted ? 'L-foot planted' : ''}` : '';
  return <div style={{position: 'absolute', left: 0, top, width: 1080, height: HALF_H, overflow: 'hidden'}}>
    <ThreeCanvas width={1080} height={HALF_H} camera={{fov: FOVY, near: .05, far: 60}}>
      <Cam pos={cam.pos} look={cam.look} />
      <ambientLight intensity={.9} /><directionalLight position={[2, 5, 4]} intensity={1.2} />
      <Floor />
      {bag && <PaperBag p={bag as [number, number, number]} />}
      <group position={pose.root as [number, number, number]} scale={.8}>
        {engine === 'v54' ? <RigBillboard53 pose={pose as never} entry={entry} /> : <RigBillboard55 pose={pose} entry={entry} />}
      </group>
    </ThreeCanvas>
    <svg width={1080} height={HALF_H} style={{position: 'absolute', left: 0, top: 0}}>
      {mk(pose.arms.L.end, '#1f63d6', 'R hand')}{mk(pose.arms.R.end, '#e0701a', 'L hand')}
      {mk(pose.legs.L.end, '#1f63d6', 'R foot')}{mk(pose.legs.R.end, '#e0701a', 'L foot')}
    </svg>
    <div style={{position: 'absolute', left: 24, top: 18, font: 'bold 34px Arial', color: '#111', background: 'rgba(255,255,255,.75)', padding: '4px 12px'}}>{engine === 'v54' ? 'V5.4 (unchanged)' : 'V5.5'} - {seg.label}</div>
    <div style={{position: 'absolute', left: 24, bottom: 16, font: '24px monospace', color: '#111', background: 'rgba(255,255,255,.75)', padding: '4px 10px', whiteSpace: 'pre'}}>
      {`f${f}${seg.slow ? ` (slow ${seg.slow}x)` : ''}  speed ${(b.speed.a[Math.min(f, seg.frames)] ?? 0).toFixed(2)} m/s  phase ${((b.phase.a[Math.min(f, seg.frames)] ?? 0) % 1).toFixed(2)}${v ? `  view ${v.kind} ${v.theta.toFixed(2)}` : `  yaw ${pose.yaw.toFixed(2)}`}\n${planted}`}</div>
  </div>;
}

export function WalkShow55({segments, castProfiles}: WalkShowData) {
  const frame = useCurrentFrame();
  let t = frame, seg = segments[0];
  for (const s of segments) {const len = s.frames * (s.slow ?? 1); if (t < len) {seg = s; break;} t -= len; seg = s;}
  const f = Math.min(seg.frames, Math.floor(t / (seg.slow ?? 1)));
  return <AbsoluteFill style={{background: '#fff'}}>
    <Half engine="v54" seg={seg} f={f} castProfiles={castProfiles} top={0} />
    <Half engine="v55" seg={seg} f={f} castProfiles={castProfiles} top={HALF_H} />
    <div style={{position: 'absolute', left: 0, top: HALF_H - 3, width: 1080, height: 6, background: '#111'}} />
  </AbsoluteFill>;
}
export const walkShowFrames = (d: WalkShowData) => d.segments.reduce((x, s) => x + s.frames * (s.slow ?? 1), 0);
