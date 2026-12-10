// Draws one frame from stateAt(): the 3D place (existing V5.4 / 4E sets) and Noa on a flat panel inside it.
import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useVideoConfig, delayRender, continueRender, cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {CanvasTexture, Color, DoubleSide, LinearFilter, PerspectiveCamera, SRGBColorSpace} from 'three';
import {EnvSet} from '../../v54/env/EnvSet';
import {register4e} from '../env/envdefs4e.ts';
import {noaSvg, NOA_DESIGN, PEOPLE} from './noa.ts';
import {PhStreet} from './PhStreet';
import {LogoSign} from './LogoSign';
import {layoutFor} from '../../v54/env/layoutCache.ts';
import type {Passerby} from './crowd.ts';
import {NOA_SCALE} from './motion.ts';
import {stateAt} from './state.ts';
import type {Video, FrameState} from './state.ts';
import {Captions} from './Overlays';

register4e();

/** Each place: the set to draw, where Noa stands in it, the height of the floor there (measured from the set), and whether the sky is visible. */
export const PLACES: Record<string, {key: string; spot: [number, number]; floor?: number; outdoor: boolean; wide?: number}> = {
  work: {key: 'flood_control_site/default@4e', spot: [0, .5], outdoor: true},
  home: {key: 'family_kitchen/table@4e', spot: [0, .9], outdoor: false},
  store: {key: 'sari_sari_store/default@4e', spot: [0, .8], floor: .125, outdoor: true},
  street: {key: 'barangay_street/doorstep@4e', spot: [0, .8], floor: .125, outdoor: true},
  office: {key: 'gov_office/office_floor', spot: [0, .9], outdoor: false},
  kalsada: {key: 'ph-street', spot: [0, 0], outdoor: true, wide: 1.55},   // wider view so the busy street shows
  mind: {key: 'mind_space/stage@4e', spot: [0, .4], outdoor: false},
};
export const SKY: Record<string, string> = {sunny: '#52adf2', day: '#bcd6e4', evening: '#e8a46a', night: '#17203a'};

export function Camera({pos, look, fov}: {pos: [number, number, number]; look: [number, number, number]; fov: number}) {
  const {camera} = useThree(); const c = camera as PerspectiveCamera;
  c.position.set(...pos); if (c.fov !== fov) {c.fov = fov; c.updateProjectionMatrix();}
  c.lookAt(...look); c.updateMatrixWorld(); return null;
}
export function Sky({color}: {color: string}) {
  const {scene} = useThree();
  useLayoutEffect(() => {scene.background = new Color(color);}, [scene, color]);
  return null;
}
/** One low warm sun from the side gives the long shadows; at night a cool moon and a warm lamp. */
const LIGHT: Record<string, {sky: string; ground: string; fill: number; sun: string; power: number; height: number}> = {
  day: {sky: '#fff1da', ground: '#8a7458', fill: .85, sun: '#ffd89a', power: 2.6, height: 2.6},
  sunny: {sky: '#ffffff', ground: '#c9bda6', fill: 1.45, sun: '#fff6e0', power: 2.1, height: 5},
  evening: {sky: '#ffd9b0', ground: '#6a4a3a', fill: .6, sun: '#ff9a4a', power: 2.9, height: 1.8},
  night: {sky: '#7f93c8', ground: '#1c2030', fill: .55, sun: '#8fa8ff', power: .7, height: 2.8},
};
export function Light({time, x, z}: {time: string; x: number; z: number}) {
  const l = LIGHT[time] ?? LIGHT.day;
  return <>
    <hemisphereLight args={[l.sky, l.ground, l.fill]} />
    <directionalLight position={[x - 4.6, l.height, z + 2.2]} intensity={l.power} color={l.sun} castShadow
      shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-.0004} />
    {time === 'night' && <pointLight position={[x + .9, 1.8, z + .7]} color="#ffb25e" intensity={5} distance={5} />}
  </>;
}
/** Soft patches of leaf shade on the ground outdoors (fixed positions, never random). */
const LEAVES = Array.from({length: 26}, (_, i) => ({x: ((i * 73) % 31) / 31 * 4.4 - 2.2, z: ((i * 47) % 29) / 29 * 2.6 - 1.1, r: .08 + ((i * 17) % 11) / 90}));
function LeafShade({x, z, t}: {x: number; z: number; t: number}) {
  return <group position={[x, .012, z]}>{LEAVES.map((q, i) => <mesh key={i} position={[q.x + Math.sin(t * 1.3 + i) * .03, i * .0001, q.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, .8, 1]}>
    <circleGeometry args={[q.r, 12]} /><meshBasicMaterial color="#2a2418" transparent opacity={.15} depthWrite={false} /></mesh>)}</group>;
}

/** The drawing is painted on a canvas and shown on a flat panel (same method as the approved V5.3 characters). */
export function NoaPanel({svg}: {svg: string}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('Drawing Noa');
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    const ctx = canvas.getContext('2d');
    if (!ctx) {finish(); return;}
    const img = new Image();
    img.onload = () => {if (done) return; ctx.clearRect(0, 0, 1200, 1800); ctx.drawImage(img, 0, 0, 1200, 1800); texture.needsUpdate = true; finish();};
    img.onerror = () => {if (done) return; finish(); cancelRender(new Error('Unable to draw Noa'));};
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group>
    <mesh position={[0, .015, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .5, 1]}><circleGeometry args={[.4, 32]} /><meshBasicMaterial color="#151515" transparent opacity={.28} depthWrite={false} /></mesh>
    <mesh position={[0, 1.05, 0]} castShadow>
      <planeGeometry args={[1.6, 2.4]} />
      <meshBasicMaterial map={texture} transparent alphaTest={.1} side={DoubleSide} toneMapped={false} />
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

/** One of the other people, on the same kind of flat panel as Noa, sized for their age. */
export function Other({p}: {p: Passerby}) {
  const size = PEOPLE[p.who].size;
  const svg = noaSvg({design: NOA_DESIGN, who: p.who, shirt: p.shirt, view: p.view, face: p.face, facing: p.facing, pose: p.pose});
  return <group position={[p.x, 0, p.z]} scale={NOA_SCALE * size}><NoaPanel svg={svg} /></group>;
}

function World({s}: {s: FrameState}) {
  const place = PLACES[s.scene.place], [sx, sz] = place.spot, floor = place.floor ?? 0, wide = place.wide ?? 1, root = s.pose.root, c = s.camera;
  const svg = noaSvg({design: NOA_DESIGN, view: s.view, face: s.face, pose: s.pose, mouthOpen: s.mouthOpen, facing: s.facing, prop: s.prop});
  return <>
    <Camera pos={[sx + c.pos[0], c.look[1] + (c.pos[1] - c.look[1]) * wide, sz + c.pos[2] * wide]} look={[sx + c.look[0], c.look[1], sz + c.look[2]]} fov={c.fov} />
    <Sky color={place.outdoor ? SKY[s.scene.time] : '#241d1a'} />
    <Light time={s.scene.time} x={sx} z={sz} />
    {place.key === 'ph-street'
      ? <PhStreet t={s.time} />
      : <EnvSet locKey={place.key} seed={11} ctx={{timeOfDay: s.scene.time, weather: 'clear'}} t={s.local / 30} quality={{rain: 0, anims: true}} target={[sx, .95, sz]} />}
    {/* the older places have plain text signs: cover each with one that has its logo */}
    {place.key !== 'ph-street' && layoutFor(place.key, 11, {timeOfDay: s.scene.time, weather: 'clear'}).signs.map((g, i) =>
      <LogoSign key={i} p={[g.p[0], g.p[1], g.p[2] + .02]} w={g.w} h={g.h} bg={g.bg} fg={g.fg} text={g.lines.join(' ')} />)}
    {s.crowd.map(p => <Other key={p.id} p={p} />)}
    {place.outdoor && s.scene.time !== 'night' && <group position={[0, floor, 0]}><LeafShade x={sx} z={sz} t={s.local / 30} /></group>}
    {s.scene.place === 'mind' && <Glow x={sx} z={sz} />}
    {s.scene.action === 'sit' && <group position={[0, floor, 0]}><Stool x={sx} z={sz - .28} /></group>}
    <group position={[sx + root[0], floor + root[1], sz + root[2]]} scale={NOA_SCALE}><NoaPanel svg={svg} /></group>
  </>;
}

/** Colour grade per time of day: warm tint, slightly lifted blacks, dark corners. */
const GRADE: Record<string, {tint: string; amount: number; lift: string; vignette: number}> = {
  day: {tint: '#ffb54a', amount: .22, lift: '#140d04', vignette: .38},
  sunny: {tint: '#ffd27a', amount: .06, lift: '#050505', vignette: .16},
  evening: {tint: '#ff7a1e', amount: .34, lift: '#160a06', vignette: .48},
  night: {tint: '#3550c8', amount: .3, lift: '#080a18', vignette: .58},
};
/** The 3D canvas with the colour grade on top. */
export function Stage({time, blur = 0, width, height, children}: {time: string; blur?: number; width: number; height: number; children: React.ReactNode}) {
  const g = GRADE[time] ?? GRADE.day;
  return <div style={{position: 'relative', width, height, overflow: 'hidden', background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip-blur" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} edgeMode="duplicate" /></filter></svg>
    <div style={{width, height, filter: `${blur > .5 ? 'url(#whip-blur) ' : ''}saturate(1.12) contrast(1.04)`}}>
      <ThreeCanvas width={width} height={height} shadows camera={{fov: 38, near: .1, far: 80, position: [0, 1.35, 4.5]}}>
        {children}
      </ThreeCanvas>
    </div>
    <AbsoluteFill style={{background: g.tint, opacity: g.amount, mixBlendMode: 'soft-light'}} />
    <AbsoluteFill style={{background: g.lift, mixBlendMode: 'screen'}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse 85% 70% at 50% 46%, transparent 55%, rgba(18,8,2,${g.vignette}) 100%)`}} />
  </div>;
}

function Panel({s, width, height}: {s: FrameState; width: number; height: number}) {
  return <Stage time={s.scene.time} blur={s.blur * 22} width={width} height={height}><World s={s} /></Stage>;
}

function Shot({s}: {s: FrameState}) {
  const {width, height} = useVideoConfig();
  if (!s.split) return <Panel s={s} width={width} height={height} />;
  const half = (height - 6) / 2;
  return <AbsoluteFill style={{background: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
    <Panel s={s} width={width} height={half} /><Panel s={s.split} width={width} height={half} />
  </AbsoluteFill>;
}

export function StickScene({video, frame}: {video: Video; frame: number}) {
  const s = stateAt(video, frame);
  return <AbsoluteFill style={{background: '#000'}}>
    <Shot s={s} />
    {s.previous && <AbsoluteFill style={{opacity: 1 - s.transition.u}}><Shot s={s.previous} /></AbsoluteFill>}
    {s.caption && <Captions caption={s.caption} split={!!s.split} />}
  </AbsoluteFill>;
}
