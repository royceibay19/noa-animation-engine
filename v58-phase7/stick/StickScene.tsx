// Draws one frame from stateAt(): the 3D place (existing V5.4 / 4E sets) and Noa on a flat panel inside it.
import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useVideoConfig, delayRender, continueRender, cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Color, DoubleSide, LinearFilter, PerspectiveCamera, SRGBColorSpace} from 'three';
import {EnvSet} from '../../v54/env/EnvSet';
import {register4e} from '../env/envdefs4e.ts';
import {noaSvg, NOA_DESIGN} from './noa.ts';
import {NOA_SCALE} from './motion.ts';
import {stateAt} from './state.ts';
import type {Video, FrameState} from './state.ts';

register4e();

/** Each place: the set to draw, where Noa stands in it, and whether the sky is visible. */
export const PLACES: Record<string, {key: string; spot: [number, number]; outdoor: boolean}> = {
  work: {key: 'flood_control_site/default@4e', spot: [0, .5], outdoor: true},
  home: {key: 'family_kitchen/table@4e', spot: [0, .9], outdoor: false},
  store: {key: 'sari_sari_store/default@4e', spot: [0, .8], outdoor: true},
  street: {key: 'barangay_street/doorstep@4e', spot: [0, .8], outdoor: true},
  office: {key: 'gov_office/office_floor', spot: [0, .9], outdoor: false},
  mind: {key: 'mind_space/stage@4e', spot: [0, .4], outdoor: false},
};
const SKY: Record<string, string> = {day: '#bcd6e4', evening: '#e8a46a', night: '#17203a'};

function Camera({pos, look, fov}: {pos: [number, number, number]; look: [number, number, number]; fov: number}) {
  const {camera} = useThree(); const c = camera as PerspectiveCamera;
  c.position.set(...pos); if (c.fov !== fov) {c.fov = fov; c.updateProjectionMatrix();}
  c.lookAt(...look); c.updateMatrixWorld(); return null;
}
function Sky({color}: {color: string}) {
  const {scene} = useThree();
  useLayoutEffect(() => {scene.background = new Color(color);}, [scene, color]);
  return null;
}
function Light({time}: {time: string}) {
  const night = time === 'night', evening = time === 'evening';
  return <>
    <hemisphereLight args={[night ? '#7f93c8' : '#fff4e0', night ? '#1c2030' : '#8a7458', night ? .75 : evening ? .9 : 1.15]} />
    <directionalLight position={[-4, 3, 3]} intensity={night ? .5 : evening ? 1.7 : 1.9} color={night ? '#9db4ff' : evening ? '#ffb070' : '#ffe2b0'} />
  </>;
}

/** The drawing is painted on a canvas and shown on a flat panel (same method as the approved V5.3 characters). */
function NoaPanel({svg}: {svg: string}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800; c.height = 1200; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('Drawing Noa');
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    const ctx = canvas.getContext('2d');
    if (!ctx) {finish(); return;}
    const img = new Image();
    img.onload = () => {if (done) return; ctx.clearRect(0, 0, 800, 1200); ctx.drawImage(img, 0, 0, 800, 1200); texture.needsUpdate = true; finish();};
    img.onerror = () => {if (done) return; finish(); cancelRender(new Error('Unable to draw Noa'));};
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group>
    <mesh position={[0, .015, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .5, 1]}><circleGeometry args={[.4, 32]} /><meshBasicMaterial color="#151515" transparent opacity={.28} depthWrite={false} /></mesh>
    <mesh position={[0, .98, 0]}>
      <planeGeometry args={[1.6, 2.4]} />
      <meshBasicMaterial map={texture} transparent alphaTest={.02} side={DoubleSide} toneMapped={false} />
    </mesh>
  </group>;
}

/** The mind stage is near-black: a soft glow behind and under Noa keeps the thin dark limbs readable. */
function Glow({x, z}: {x: number; z: number}) {
  return <group position={[x, 0, z]}>
    {[[1.25, .1], [.95, .14], [.65, .18]].map(([r, o]) => <mesh key={r} position={[0, .9, -.55]} scale={[1, 1.15, 1]}><circleGeometry args={[r, 48]} /><meshBasicMaterial color="#b9a2ff" transparent opacity={o} depthWrite={false} /></mesh>)}
    <mesh position={[0, .02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.1, 48]} /><meshBasicMaterial color="#8d7ad0" transparent opacity={.55} depthWrite={false} /></mesh>
  </group>;
}
/** A small stool behind Noa when sitting (behind, so the legs stay visible). */
function Stool({x, z}: {x: number; z: number}) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, .34, 0]}><boxGeometry args={[.5, .07, .34]} /><meshStandardMaterial color="#a97c4f" /></mesh>
    {[-.19, .19].map(dx => <mesh key={dx} position={[dx, .16, 0]}><boxGeometry args={[.06, .32, .06]} /><meshStandardMaterial color="#7a5836" /></mesh>)}
  </group>;
}

function World({s}: {s: FrameState}) {
  const place = PLACES[s.scene.place], [sx, sz] = place.spot, root = s.pose.root;
  const svg = noaSvg({design: NOA_DESIGN, view: s.view, face: s.face, pose: s.pose, mouthOpen: s.mouthOpen, facing: s.facing, prop: s.prop});
  return <>
    <Camera pos={[sx * .5, 1.35, sz + 3.9]} look={[sx, .95, sz]} fov={38} />
    <Sky color={place.outdoor ? SKY[s.scene.time] : '#241d1a'} />
    <Light time={s.scene.time} />
    <EnvSet locKey={place.key} seed={11} ctx={{timeOfDay: s.scene.time, weather: 'clear'}} t={s.local / 30} quality={{rain: 0, anims: true}} target={[sx, .95, sz]} />
    {s.scene.place === 'mind' && <Glow x={sx} z={sz} />}
    {s.scene.action === 'sit' && <Stool x={sx} z={sz - .28} />}
    <group position={[sx + root[0], root[1], sz + root[2]]} scale={NOA_SCALE}><NoaPanel svg={svg} /></group>
  </>;
}

export function StickScene({video, frame}: {video: Video; frame: number}) {
  const {width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}>
    <ThreeCanvas width={width} height={height} camera={{fov: 38, near: .1, far: 80, position: [0, 1.35, 4.5]}}>
      <World s={stateAt(video, frame)} />
    </ThreeCanvas>
  </AbsoluteFill>;
}
