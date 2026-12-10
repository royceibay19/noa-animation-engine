// M4 generic story renderer: draws ANY automatically staged story (m4/data/stories.json) at any source frame.
// No story ids or scene data here - only set keys, prop visual keys and staged data.
import React from 'react';
import {AbsoluteFill, useVideoConfig, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import {LightingSystem, FloodedStreetSet, RiverbankSet, LandscapeDetails, BedroomSet} from './v4';
import {BarangayStreet, FamilyKitchen} from '../../m3/render/sets';
import {Envelope, PesoBill, RiceContainer, Plate, Ladle, Coin, WallCalendar, Billboard, SurveyStakes, TextPanel, Bucket, PaperBag, clamp, ease, mix} from '../../m3/render/props';
import type {V} from '../../m3/render/props';
import {RigBillboard} from '../../m3/render/RigBillboard';
import {GovOffice, MindSpace, AlarmClock, StandingMirror, PaperSheet, Placeholder} from './sets';
import {bake, poseAt, propWorld, propState} from '../rig/performer.ts';
import type {Baked, Pose, Action} from '../rig/performer.ts';
import type {StagedRun, Subject, VisualEvent} from '../rig/stage.ts';

export type StoryShot = {id: string; startFrame: number; endFrame: number; transitionIn: string; lighting: string; location: {id: string; weather: string; timeOfDay: string}; camera: {size: string; angle: string; move: string; subject: string; screenPos: string}; beat: {emotion: string}; overlay?: {text: string; style: string}};
export type Story = {id: string; fps: number; durationInFrames: number; narration: {file: string; endFrame: number}; words: {text: string; start: number; end: number; s: number; i: number}[]; shots: StoryShot[]; runs: StagedRun[]};

// ---------------------------------------------------------------- baking cache
const cache = new Map<string, Baked>();
export const bakeRun = (story: Story, run: StagedRun) => {const k = story.id + '|' + run.key; if (!cache.has(k)) cache.set(k, bake(run.scene)); return cache.get(k)!;};
const present = (b: Baked, id: string, f: number) => {const p = b.actors[id].present; return !p || (f >= p[0] && f < p[1]);};
export const runAt = (story: Story, f: number) => story.runs.find(r => f >= r.from && f < r.to) ?? story.runs[story.runs.length - 1];
export const shotAt = (story: Story, f: number) => [...story.shots].reverse().find(s => f >= s.startFrame) ?? story.shots[0];

// ---------------------------------------------------------------- sound cue mapping (with fallbacks; all CC0 libraries)
const CUE: Record<string, string> = {
  step_concrete: 'step_concrete', step_floor: 'step_floor', step_water: 'step_water', step_mud: 'step_mud', step_wood: 'step_floor',
  grab_paper: 'paper', place_paper: 'paper', give_paper: 'paper', grab_coin: 'coin_clink', place_coin: 'coin_clink', grab_utensil: 'grab_soft', place_utensil: 'plate_clink',
  grab_plate: 'plate_clink', place_plate: 'plate_clink', grab_bag: 'paper', give_bag: 'paper', grab_bucket: 'grab_soft', grab_sign: 'tap_wood', grab_wood: 'tap_wood',
  bill_flick: 'bill_flick', coin_clink: 'coin_clink', paper_flip: 'paper_flip', cloth_swish: 'cloth_swish', whoosh_short: 'whoosh_short', chair_creak: 'chair_creak',
  tap_wood: 'tap_wood', rice_pour: 'rice_pour', plate_clink: 'plate_clink', bucket_splash: 'bucket_splash', paper: 'paper',
};
export function storyAudio(story: Story, resolve: (key: string, n: number) => string | null) {
  const cues: {f: number; gain: number; file: string}[] = [], beds: {from: number; to: number; gain: number; file: string}[] = [];
  for (const run of story.runs) {
    const b = bakeRun(story, run);
    for (const c of b.cues) {
      if (c.f < run.from || c.f >= Math.min(run.to, story.durationInFrames) || (c.actor && !present(b, c.actor, c.f))) continue;
      const key = CUE[c.id] ?? (c.id.startsWith('grab_') || c.id.startsWith('place_') || c.id.startsWith('give_') ? 'grab_soft' : c.id);
      const file = resolve(key, c.n); if (file) cues.push({f: c.f, gain: c.gain, file});
    }
    for (const a of run.ambience) {const file = a.id === 'rain' ? 'rain.mp3' : resolve(a.id, 0); if (file) beds.push({from: run.from, to: Math.min(run.to, story.durationInFrames), gain: a.gain, file});}
  }
  return {cues, beds};
}

// ---------------------------------------------------------------- camera (M2/M3 director; subjects from staging)
const FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180);
const HEIGHT: Record<string, number> = {EWS: 9, WS: 4.2, MS: 2.1, MCU: 1.35, CU: .8, INSERT: .5};
type Cam = {pos: V; look: V; fov: number};
function directCamera(shot: StoryShot, u: number, target: V, firstActorChest: V | null, panFrom?: V): Cam {
  const c = shot.camera, k = ease(u);
  let d = (HEIGHT[c.size] ?? 3) / (2 * TAN), az = 0, side = 0;
  if (c.move === 'push-in') d *= interpolate(k, [0, 1], [1.2, .88]);
  if (c.move === 'pull-out') d *= interpolate(k, [0, 1], [.85, 1.18]);
  if (c.move === 'orbit') az = interpolate(k, [0, 1], [-.3, .3]);
  const width = d * 2 * TAN * (1080 / 1920);
  if (c.move === 'track') side = interpolate(k, [0, 1], [-.12, .12]) * width;
  const thirds = c.screenPos === 'left-third' ? .17 : c.screenPos === 'right-third' ? -.17 : 0;
  const look: V = [target[0] + thirds * width + side, target[1], target[2]];
  const yOff = c.angle === 'high' ? d * .42 : c.angle === 'low' ? -Math.min(d * .22, target[1] - .45) : 0;
  const pos: V = [target[0] + side + Math.sin(az) * d, target[1] + yOff, target[2] + Math.cos(az) * d];
  if (c.move === 'reveal' && firstActorChest) {
    const dEnd = HEIGHT.WS / (2 * TAN), end = firstActorChest, kk = ease(clamp(u * 1.25));
    return {pos: [end[0], end[1] + dEnd * .38, end[2] + dEnd], look: mix(target, end, kk), fov: interpolate(kk, [0, 1], [23, FOV])};
  }
  if (c.move === 'pan' && panFrom) return {pos, look: mix(panFrom, look, ease(clamp(u * 1.4))), fov: FOV};
  return {pos, look, fov: FOV};
}
function CameraRig({cam, zoom, shake}: {cam: Cam; zoom: number; shake: V}) {
  const {camera} = useThree(); const p = camera as PerspectiveCamera;
  const fov = cam.fov / zoom;
  p.position.set(cam.pos[0] + shake[0], cam.pos[1] + shake[1], cam.pos[2]); if (p.fov !== fov) {p.fov = fov; p.updateProjectionMatrix();}
  p.lookAt(cam.look[0] + shake[0], cam.look[1] + shake[1], cam.look[2]); p.updateMatrixWorld(); return null;
}

// ---------------------------------------------------------------- plan overlays + transitions (approved M2 styles)
function Overlay({shot, local, skipKinetic}: {shot: StoryShot; local: number; skipKinetic: boolean}) {
  if (!shot.overlay) return null;
  const {text, style} = shot.overlay;
  if (style === 'kinetic-title') {
    if (skipKinetic) return null;
    const s = interpolate(local, [2, 7, 10], [0, 1.18, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <div style={{position: 'absolute', top: '4%', width: '100%', textAlign: 'center', transform: `scale(${s}) rotate(-3deg)`, fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 180, color: '#ffe45b', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', textShadow: '0 10px 0 #111'}}>{text}</div>;
  }
  if (style !== 'label') return null; // other styles are not implemented yet (reported by M1 as unsupported)
  const [main, note] = text.split(/\s*\((.*)\)\s*$/);
  const x = interpolate(local, [0, 7], [-700, 0], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', top: '12%', left: 60, transform: `translateX(${x}px)`}}>
    <div style={{display: 'inline-block', background: '#111d', color: '#ffe45b', fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 64, padding: '18px 34px', borderLeft: '14px solid #ffe45b'}}>{main}</div>
    {note && <div style={{marginTop: 10, color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: 34, textShadow: '0 2px 6px #000'}}>{note === 'source' ? 'source: to be added before publishing' : note}</div>}
  </div>;
}
function Transition({shot, local}: {shot: StoryShot; local: number}) {
  if (shot.transitionIn === 'fade' || shot.transitionIn === 'fade-black') {const o = interpolate(local, [0, 9], [1, 0], {extrapolateRight: 'clamp'}); return o > 0 ? <AbsoluteFill style={{background: '#000', opacity: o}} /> : null;}
  if (shot.transitionIn === 'flash') {const o = interpolate(local, [0, 5], [.9, 0], {extrapolateRight: 'clamp'}); return o > 0 ? <AbsoluteFill style={{background: '#fff', opacity: o}} /> : null;}
  return null;
}

// ---------------------------------------------------------------- world (set + props) from staged data
const valueAt = (events: VisualEvent[], prop: string, key: string, f: number, def: number) => {
  let v = def;
  for (const e of events) if (e.prop === prop && e.key === key && f >= e.f) v = v + (e.to - v) * clamp((f - e.f) / Math.max(1, e.ramp));
  return v;
};
const activeMoveCue = (b: Baked, actor: string | undefined, cue: string, f: number) => {
  if (!actor) return 0;
  const m = b.actors[actor]?.actions.find(a => a.type === 'move' && (a as {cue?: string}).cue === cue && f >= a.start && f <= a.end) as Action | undefined;
  if (!m) return 0;
  const u = (f - m.start) / Math.max(1, m.end - m.start);
  return u > .4 && u < .75 ? Math.sin(Math.PI * (u - .4) / .35) : 0;
};
function SetFor({run, f, b}: {run: StagedRun; f: number; b: Baked}) {
  const t = f / 30;
  switch (run.set) {
    case 'barangay_street': return <BarangayStreet t={t} />;
    case 'family_kitchen': return <FamilyKitchen night={run.timeOfDay !== 'day'} />;
    case 'flooded_street': return <><FloodedStreetSet frame={f} fps={30} rain rainIntensity={1} actorPosition={b.roots[Object.keys(b.actors)[0]][Math.min(f, b.scene.frames)] as V} /><LandscapeDetails kind="flood" frame={f} fps={30} wind={1} wet={1} /></>;
    case 'riverbank': return <><RiverbankSet /><LandscapeDetails kind="riverbank" frame={f} fps={30} wind={1} wet={1} /></>;
    case 'bedroom': return <BedroomSet />;
    case 'gov_office': return <GovOffice />;
    case 'mind_space': return <MindSpace />;
    default: return null;
  }
}
function Props({run, f, b, poses}: {run: StagedRun; f: number; b: Baked; poses: Record<string, Pose>}) {
  const t = f / 30;
  const poseOf = (id: string) => poses[id] ?? poseAt(b, id, f);
  return <>{run.visuals.map(v => {
    const st = propState(b, v.id, f);
    if (st.holder && !present(b, st.holder.actor, f)) return null;
    const p = propWorld(b, v.id, f, poseOf).pos as V;
    const holder = st.holder?.actor;
    const lines = (v.text ?? '').split(/\s+[-–—|]\s+|\n/).filter(Boolean).map(s => s.toUpperCase());
    switch (v.visual) {
      case 'envelope': return <Envelope key={v.id} p={p} r={[-.1, .25, .05]} open={1} scale={.62} />;
      case 'money': return <PesoBill key={v.id} p={p} scale={.8} />;
      case 'coin': return <Coin key={v.id} p={p} />;
      case 'rice_container': return <RiceContainer key={v.id} p={p} level={valueAt(run.visualEvents, v.id, 'fill', f, .22)} />;
      case 'plate': return <Plate key={v.id} p={p} rice={valueAt(run.visualEvents, v.id, 'rice', f, 0)} />;
      case 'ladle': return <group key={v.id} position={p}><group scale={1.6}><Ladle p={[0, 0, 0]} tilt={-1.2 * activeMoveCue(b, holder, 'plate_clink', f)} /></group></group>;
      case 'wall_calendar': return <WallCalendar key={v.id} p={p} flip={valueAt(run.visualEvents, v.id, 'flip', f, 0)} />;
      case 'paper_bag': return <PaperBag key={v.id} p={p} />;
      case 'bucket': {const k = activeMoveCue(b, holder, 'bucket_splash', f); return <Bucket key={v.id} p={p} tilt={1.7 * k} water={k > .5 ? 0 : .6} />;}
      case 'billboard': return <Billboard key={v.id} p={p} lines={lines.length ? lines : ['']} />;
      case 'signboard': return <TextPanel key={v.id} p={p} w={1.0} h={.58} deps={'sign' + v.text} basic={false} draw={(c, W, H) => {
        c.fillStyle = '#efe6c4'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2d4a3e'; c.lineWidth = 16; c.strokeRect(12, 12, W - 24, H - 24);
        c.fillStyle = '#2d4a3e'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const ls = lines.length ? lines : [''];
        ls.forEach((l, i) => {c.font = `bold ${i === ls.length - 1 ? 104 : 80}px Arial`; c.fillStyle = i === ls.length - 1 ? '#1f7a3a' : '#2d4a3e'; c.fillText(l, W / 2, H * (i + 1) / (ls.length + 1), W * .9);});
      }} />;
      case 'survey_stakes': return <SurveyStakes key={v.id} t={t} />;
      case 'alarm_clock': return <AlarmClock key={v.id} p={p} t={t} ringing={/ring/i.test(v.state ?? '') && f - run.from < 24} />;
      case 'standing_mirror': return <StandingMirror key={v.id} p={p} />;
      case 'paper_sheet': return <PaperSheet key={v.id} p={p} stamped={valueAt(run.visualEvents, v.id, 'stamped', f, 0)} />;
      default: return <Placeholder key={v.id} p={p} label={v.id} />;
    }
  })}</>;
}

// ---------------------------------------------------------------- story scene at an arbitrary source frame
export function StoryScene({story, frame, overlays = true, zoom = 1, shake = [0, 0, 0], skipKinetic = false}: {story: Story; frame: number; overlays?: boolean; zoom?: number; shake?: V; skipKinetic?: boolean}) {
  const {fps, width, height} = useVideoConfig();
  const shot = shotAt(story, frame);
  const local = frame - shot.startFrame, u = local / Math.max(1, shot.endFrame - shot.startFrame - 1);
  const run = runAt(story, frame);
  const b = bakeRun(story, run);
  const ids = Object.keys(b.actors).filter(id => present(b, id, frame));
  const poses: Record<string, Pose> = Object.fromEntries(ids.map(id => [id, poseAt(b, id, frame)]));
  const resolve = (spec: Subject | undefined): V => {
    if (!spec) return [0, 1, 0];
    if (Array.isArray(spec)) return spec as V;
    if (typeof spec === 'object' && 'mix' in spec) {const [x, y, k] = spec.mix; return mix(resolve(x), resolve(y), k);}
    if (spec.startsWith('head:')) {const id = spec.slice(5), p = poses[id] ?? poseAt(b, id, frame), a = b.actors[id]; return [p.root[0], p.root[1] + 1.55 * a.scale * a.height, p.root[2]];}
    if (spec.startsWith('prop:')) return propWorld(b, spec.slice(5), frame, id => poses[id] ?? poseAt(b, id, frame)).pos as V;
    return [0, 1, 0];
  };
  const first = ids[0] ? (() => {const p = poses[ids[0]], a = b.actors[ids[0]]; return [p.root[0], p.root[1] + 1.05 * a.scale * a.height, p.root[2]] as V;})() : null;
  const cam = directCamera(shot, u, resolve(run.subjects[shot.id]), first, run.panFrom[shot.id] ? resolve(run.panFrom[shot.id]) : undefined);
  const wet = ['rain', 'flood'].includes(shot.location.weather);
  return <AbsoluteFill style={{background: '#000'}}>
    <ThreeCanvas width={width} height={height} shadows camera={{fov: FOV, near: .05, far: 120}}>
      <CameraRig cam={cam} zoom={zoom} shake={shake} />
      <LightingSystem lighting={shot.lighting} emotion={shot.beat.emotion} environment={run.lightingEnv} frame={local} fps={fps} rainIntensity={wet ? 1 : 0} />
      <SetFor run={run} f={frame} b={b} />
      <Props run={run} f={frame} b={b} poses={poses} />
      {run.waterY !== undefined && ids.map(id => {const r = poses[id].root; return [0, 1, 2].map(i => {const age = ((frame / 30 * .9 + i / 3) % 1); const rr = .15 + age * .55; return <mesh key={id + i} position={[r[0], run.waterY! + .02, r[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[rr * .9, rr, 32]} /><meshBasicMaterial color="#d8c6a6" transparent opacity={.5 * (1 - age)} depthWrite={false} /></mesh>;});})}
      {ids.map(id => <group key={id} position={poses[id].root as V} scale={b.actors[id].scale}><RigBillboard pose={poses[id] as never} character={b.actors[id].character} /></group>)}
    </ThreeCanvas>
    {overlays && <Overlay shot={shot} local={local} skipKinetic={skipKinetic} />}
    {overlays && <Transition shot={shot} local={local} />}
  </AbsoluteFill>;
}
