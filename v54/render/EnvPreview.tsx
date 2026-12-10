// V5.4 environment preview / showcase: one family per segment, a slow camera move, and the living world (background
// people planned by v54/world/world.ts, baked by the unchanged M4 performer, drawn by the unchanged V5.3 renderer).
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import {LightingSystem} from '../../m4/render/v4';
import {EnvSet, layoutFor} from '../env/EnvSet';
import {Vehicles} from '../env/Vehicles';
import {FAMILY} from '../env/families.ts';
import {planWorld, PRESETS} from '../world/world.ts';
import {bake, poseAt} from '../../m4/rig/performer.ts';
import {RigBillboard53} from '../../v53/render/Character53';
import {entryAt} from '../../v53/render/cast53';

type V = [number, number, number];
export type PreviewShot = {key: string; seed: number; timeOfDay: string; weather: string; lighting: string; pos: V; look: V; fov: number; label: string; pos1?: V; look1?: V; world?: boolean; sub?: string};
function Cam({pos, look, fov}: {pos: V; look: V; fov: number}) {
  const {camera} = useThree(); const p = camera as PerspectiveCamera;
  p.position.set(...pos); if (p.fov !== fov) {p.fov = fov; p.updateProjectionMatrix();} p.lookAt(...look); p.updateMatrixWorld(); return null;
}
const ease = (u: number) => u * u * (3 - 2 * u);
const mix = (a: V, b: V, u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

function World({s, per, local}: {s: PreviewShot; per: number; local: number}) {
  const fam = FAMILY[s.key];
  const w = useMemo(() => {
    const L = layoutFor(s.key, s.seed, {timeOfDay: s.timeOfDay, weather: s.weather});
    const m = fam.def.marks, marksZ = Math.min(m.left.pos[2], m.center.pos[2], m.right.pos[2]);
    const plan = planWorld({family: fam.id, layout: L, seed: s.seed, from: 0, to: per, preset: PRESETS.high, storyActors: [], usedDesigns: [], marksZ, marksX: [m.left.pos[0], m.center.pos[0], m.right.pos[0]]});
    const b = plan.extras.length ? bake({fps: 30, frames: per, props: [], actors: plan.extras.map(e => ({...e, surface: fam.def.surface}))} as never) : null;
    return {plan, b};
  }, [s, per, fam]);
  return <>
    <Vehicles tracks={w.plan.vehicles} frame={local} />
    {w.b && w.plan.extras.map(e => {const p = poseAt(w.b!, e.id, local); return <group key={e.id} position={p.root as V} scale={e.scale}><RigBillboard53 pose={p as never} entry={entryAt({}, e.id, e.character, local)} /></group>;})}
  </>;
}

export function EnvPreview({shots, per}: {shots: PreviewShot[]; per: number}) {
  const f = useCurrentFrame(), {width, height, fps} = useVideoConfig();
  const i = Math.min(shots.length - 1, Math.floor(f / per)), s = shots[i], local = f - i * per, u = ease(Math.min(1, local / Math.max(1, per - 1)));
  const fam = FAMILY[s.key];
  const pos = s.pos1 ? mix(s.pos, s.pos1, u) : s.pos, look = s.look1 ? mix(s.look, s.look1, u) : s.look;
  const fade = per > 1 ? interpolate(local, [0, 8, per - 8, per], [1, 0, 0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  return <AbsoluteFill style={{background: '#000'}}>
    <ThreeCanvas width={width} height={height} shadows camera={{fov: s.fov, near: .05, far: 120}}>
      <Cam pos={pos} look={look} fov={s.fov} />
      <LightingSystem lighting={s.lighting} emotion="neutral" environment={fam?.def.lightingEnv ?? 'street'} frame={local} fps={fps} rainIntensity={s.weather === 'clear' ? 0 : 1} />
      <EnvSet locKey={s.key} seed={s.seed} ctx={{timeOfDay: s.timeOfDay, weather: s.weather}} t={f / fps} quality={{rain: PRESETS.high.rain, anims: true}} target={look} />
      {s.world && per > 1 && <World s={s} per={per} local={local} />}
    </ThreeCanvas>
    <div style={{position: 'absolute', top: 60, left: 50, right: 50, color: '#fff', font: 'bold 52px Arial', textShadow: '0 3px 10px #000'}}>{s.label}</div>
    {s.sub && <div style={{position: 'absolute', top: 130, left: 50, right: 50, color: '#ffe45b', font: 'bold 34px Arial', textShadow: '0 3px 10px #000'}}>{s.sub}</div>}
    <div style={{position: 'absolute', bottom: 60, left: 50, color: '#ffffffaa', font: '28px Arial'}}>V5.4 environment showcase - test render</div>
    {fade > 0 && <AbsoluteFill style={{background: '#000', opacity: fade}} />}
  </AbsoluteFill>;
}
