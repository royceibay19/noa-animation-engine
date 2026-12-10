// V5.5 animal lineup + action showcase + human-animal interactions (data: v55/data/animalshow.json written by
// v55/tools/animalshow.mjs). Humans use the V5.5 performer and drawing; animals the V5.5 animal rig and DRAFT artwork.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import {bake, poseAt, propWorld, propState} from '../rig/performer55.ts';
import type {ActorDef, PropDef, Pose} from '../rig/performer55.ts';
import {bakeAnimal, poseAnimal} from '../animals/rig.ts';
import type {AnimalTrack} from '../animals/rig.ts';
import {SPECIES, designOf} from '../animals/species.ts';
import {RigBillboard55} from './Character55';
import {AnimalBillboard} from './AnimalArt55';
import {FoodBowl} from './props55';
import {PaperBag} from '../../m3/render/props';
import {entryAt} from '../../v53/render/cast53';
import type {CastProfiles53} from '../../v53/render/cast53';

export type ShowSeg = {label: string; frames: number; humans: ActorDef[]; props: PropDef[]; animals: AnimalTrack[]; cam: {pos: [number, number, number]; look: [number, number, number]; fov?: number};
  notes: {from: number; to: number; text: string}[]; tags?: {animal: string; text: string}[]};
export type AnimalShowData = {segments: ShowSeg[]; castProfiles: CastProfiles53};
export const animalShowFrames = (d: AnimalShowData) => d.segments.reduce((x, s) => x + s.frames, 0);

function Cam({pos, look, fov}: {pos: [number, number, number]; look: [number, number, number]; fov: number}) {
  const {camera} = useThree(); const c = camera as PerspectiveCamera;
  c.position.set(...pos); if (c.fov !== fov) {c.fov = fov; c.updateProjectionMatrix();} c.lookAt(...look); c.updateMatrixWorld(); return null;
}
export function Ground({color = '#b9c49a'}: {color?: string}) {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 30]} /><meshStandardMaterial color={color} depthWrite={false} /></mesh>
    <mesh position={[0, 12, -6]}><planeGeometry args={[60, 24]} /><meshStandardMaterial color="#dfe8ee" /></mesh>
  </group>;
}
const proj = (cam: ShowSeg['cam'], q: number[], W = 1080, H = 1920) => {
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: number[]) => {const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l];};
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), fl = (H / 2) / Math.tan((cam.fov ?? 34) * Math.PI / 360);
  const d = sub(q, cam.pos), z = dot(d, f); return {x: W / 2 + dot(d, r) / z * fl, y: H / 2 - dot(d, u) / z * fl};
};

export function StageFrame({seg, f, castProfiles, labels = true}: {seg: ShowSeg; f: number; castProfiles: CastProfiles53; labels?: boolean}) {
  const b = useMemo(() => bake({fps: 30, frames: seg.frames, actors: seg.humans, props: seg.props}), [seg]);
  const ab = useMemo(() => seg.animals.map(t => bakeAnimal(t, seg.frames)), [seg]);
  const poses: Record<string, Pose> = {};
  for (const h of seg.humans) poses[h.id] = poseAt(b, h.id, f);
  const animalPoses = ab.map(x => {
    const span = x.track.carried?.find(c => f >= c.from && f <= c.to);
    const carrier = span ? propWorld(b, `animal:${x.track.id}`, f, id => poses[id]).pos : null;
    return {x, p: poseAnimal(x, f, carrier)};
  });
  return <>
    <ThreeCanvas width={1080} height={1920} camera={{fov: seg.cam.fov ?? 34, near: .05, far: 80}}>
      <Cam pos={seg.cam.pos} look={seg.cam.look} fov={seg.cam.fov ?? 34} />
      <ambientLight intensity={.85} /><directionalLight position={[3, 6, 5]} intensity={1.2} />
      <Ground />
      {seg.props.filter(p => !p.id.startsWith('animal:')).map(p => {const pos = propWorld(b, p.id, f, id => poses[id]).pos as [number, number, number]; return p.kind === 'bowl' ? <FoodBowl key={p.id} p={pos} full={propState(b, p.id, f).holder ? 1 : 1} /> : <PaperBag key={p.id} p={pos} />;})}
      {animalPoses.map(({x, p}) => <group key={x.track.id} position={p.root as [number, number, number]}><AnimalBillboard pose={p} design={x.track.design} /></group>)}
      {seg.humans.map(h => <group key={h.id} position={poses[h.id].root as [number, number, number]} scale={h.scale}><RigBillboard55 pose={poses[h.id]} entry={entryAt({castProfiles}, h.id, h.character, f)} /></group>)}
    </ThreeCanvas>
    {labels && <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      {animalPoses.map(({x, p}) => {const d = designOf(x.track.design), sp = SPECIES[d.species], s = proj(seg.cam, [p.root[0], p.root[1] - .08, p.root[2]]); const tag = seg.tags?.find(t => t.animal === x.track.id)?.text ?? `${sp.label}`;
        return <text key={x.track.id} x={s.x} y={s.y + 34} fontSize={26} fontWeight={800} textAnchor="middle" fill="#1b1b1b" stroke="#fff" strokeWidth={5} paintOrder="stroke">{tag}</text>;})}
    </svg>}
  </>;
}

export function AnimalShow55({segments, castProfiles}: AnimalShowData) {
  const frame = useCurrentFrame();
  let t = frame, seg = segments[0];
  for (const s of segments) {if (t < s.frames) {seg = s; break;} t -= s.frames; seg = s;}
  const f = Math.min(seg.frames, t);
  const note = seg.notes.filter(n => f >= n.from && f < n.to).map(n => n.text).join('\n');
  return <AbsoluteFill style={{background: '#fff'}}>
    <StageFrame seg={seg} f={f} castProfiles={castProfiles} />
    <div style={{position: 'absolute', left: 30, top: 40, right: 30, font: 'bold 46px Arial', color: '#111', background: 'rgba(255,255,255,.8)', padding: '10px 18px', borderRadius: 10}}>{seg.label}</div>
    {note && <div style={{position: 'absolute', left: 30, top: 150, right: 30, font: '34px Arial', color: '#111', background: 'rgba(255,255,255,.8)', padding: '8px 16px', borderRadius: 10, whiteSpace: 'pre-wrap'}}>{note}</div>}
    <div style={{position: 'absolute', left: 30, bottom: 40, font: '26px Arial', color: '#333', background: 'rgba(255,255,255,.8)', padding: '6px 12px'}}>DRAFT animal artwork and synthesized sounds - pending approval</div>
  </AbsoluteFill>;
}
