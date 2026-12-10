import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import {NoaHybrid, CharacterViewContext, LightingSystem, SubtitleEngine, FloodedStreetSet, RiverbankSet, LandscapeDetails} from './v4';
import {BarangayStreet, FamilyKitchen} from './sets';
import {Envelope, InsertHand, RiceContainer, Plate, Ladle, Coin, WallCalendar, Billboard, SurveyStakes, TextPanel, V, clamp, ease, mix} from './props';

export type Shot = {
  id: string; startFrame: number; endFrame: number; transitionIn: string; lighting: string;
  location: {id: string; layout: string; timeOfDay: string; weather: string};
  camera: {size: string; angle: string; move: string; subject: string; screenPos: string};
  beat: {emotion: string}; actions: {actor: string; verb: string; start: number; end: number}[];
  overlay?: {text: string; style: string};
};
export type Clip = {id: string; fps: number; durationInFrames: number; narration: {file: string; endFrame: number}; captions: {text: string; start: number; end: number}[]; shots: Shot[]; cast: {role: string; character: string}[]};

type Actor = {role: string; pos: V; scale: number; motion?: string; emotion?: string; yaw?: number; prop?: 'none' | 'bag' | 'phone' | 'wallet' | 'money'; handPose?: {x: number; y: number}; actionFrame?: number};
type Staging = {actors: Actor[]; props: React.ReactNode; subjects: Record<string, V>; panFrom?: V; fovFrom?: number};

/** Progress of a verb inside the shot (0 before start, 1 after end). */
const verbU = (shot: Shot, verb: string, u: number) => {
  const a = shot.actions.find(x => x.verb === verb);
  return a ? ease((u - a.start) / Math.max(.01, a.end - a.start)) : 0;
};
/** World position of an SVG point for a NoaHybrid placed at pos with scale s (plane 1.6 x 2.4, centre y .98). */
const svgToWorld = (pos: V, s: number, x: number, y: number): V => [pos[0] + (x / 400 - .5) * 1.6 * s, pos[1] + (2.18 - y / 600 * 2.4) * s, pos[2] + .02];
const head = (a: Actor): V => [a.pos[0], a.pos[1] + 1.55 * a.scale, a.pos[2]];
const chest = (a: Actor): V => [a.pos[0], a.pos[1] + 1.05 * a.scale, a.pos[2]];

// ---------------------------------------------------------------- staging per location (M2 scope)
function stage(shot: Shot, u: number, t: number, local: number): Staging {
  const L = `${shot.location.id}/${shot.location.layout}`;
  if (L === 'barangay_street/doorstep') {
    const voter: Actor = {role: 'voter', pos: [.3, 0, .45], scale: .8, emotion: shot.id === 'V01' ? 'shocked' : 'fear', motion: 'idle',
      yaw: -0.75 * verbU(shot, 'turn', u)};
    // Buyer stays out of frame; only the offering arm enters (insert-hand convention).
    const offer = shot.id === 'V01' ? verbU(shot, 'offer', u) : 1;
    const env: V = mix([-.75, .88, .95], [.04, .93, 1.02], offer);
    const shake = shot.id === 'V01' ? Math.sin(local * 1.7) * .006 * (1 - offer) : Math.sin(t * 2) * .004;
    const envPos: V = [env[0], env[1] + shake, env[2]];
    // CU on the offer keeps the voter's reaction in frame: frame between envelope and face.
    const offerFrame = mix(envPos, head(voter), .42);
    return {
      actors: [voter],
      subjects: {envelope: offerFrame, voter: head(voter), street: [0, 1.2, 0]},
      props: <><BarangayStreet t={t} /><Envelope p={envPos} r={[-.15, .35 - .2 * offer, .08]} open={.6 + .4 * offer} scale={.62} /><InsertHand from={[-1.6, .7, 1.4]} to={[envPos[0] - .1, envPos[1] - .01, envPos[2] + .01]} radius={.035} /></>,
    };
  }
  if (L === 'family_kitchen/table') {
    const child: Actor = {role: 'child', pos: [-.62, .1, -.62], scale: .62, yaw: .3};
    const voter: Actor = {role: 'voter', pos: [.05, 0, -1.65], scale: .8, emotion: 'sad', motion: 'idle'};
    const serve = verbU(shot, 'serve-food', u);
    const count = verbU(shot, 'count-money', u);
    const flip = verbU(shot, 'turn-object', u);
    const container: V = [.42, .78, -.5], plate: V = [-.3, .78, -.25];
    // Ladle: scoop in container -> over plate -> tilt.
    const ladleArc = ease(serve * 1.6);
    const ladlePos = mix([container[0], container[1] + .38, container[2]], [plate[0] + .05, plate[1] + .2, plate[2]], ladleArc);
    const tilt = serve > .62 ? -1.3 * ease((serve - .62) / .3) : 0;
    const coinStack = [0, 1, 2].map(i => {
      const k = clamp(count * 3 - i);
      const from: V = [.38 + i * .06, .785, .25], to: V = [.08, .785 + i * .009, .08];
      return mix(from, to, ease(k));
    });
    const handTarget: V = count > 0 && count < 1 ? (() => {const i = Math.min(2, Math.floor(count * 3)); return [coinStack[i][0] + .03, coinStack[i][1] + .03, coinStack[i][2]];})() : [.45, .83, .3];
    const cal: V = [.62, 1.62, -2.13];
    const isV05 = shot.id === 'V05';
    const actors = shot.id === 'V03' ? [child] : isV05 ? [{...voter, handPose: {x: 352, y: 150 - 70 * flip}, yaw: .2}] : [];
    return {
      actors,
      subjects: {table: [-.1, .85, -.4], coins: [.1, .8, .1], voter: head(voter), rice_container: container},
      props: <>
        <FamilyKitchen night />
        <RiceContainer p={container} level={.22 - .08 * serve} />
        <Plate p={plate} rice={serve > .7 ? ease((serve - .7) / .3) : 0} />
        {shot.id === 'V03' && <><group scale={1.6} position={ladlePos}><Ladle p={[0, 0, 0]} tilt={tilt} /></group><InsertHand from={[1.25, 1.45, -.1]} to={[ladlePos[0] + .03, ladlePos[1] + .38, ladlePos[2]]} radius={.04} /></>}
        {coinStack.map((c, i) => <Coin key={i} p={c} />)}
        {shot.id === 'V04' && <InsertHand from={[1.0, 1.15, .9]} to={handTarget} radius={.03} />}
        <WallCalendar p={cal} flip={isV05 ? flip : 0} />
      </>,
    };
  }
  if (L === 'flooded_street/default') {
    const wadeX = shot.id === 'F01' ? interpolate(u, [0, 1], [-.15, .05]) : interpolate(u, [0, 1], [.05, .45]);
    const noa: Actor = {role: 'noa', pos: [wadeX, 0, .9], scale: .8, motion: 'wade', emotion: shot.id === 'F01' ? 'worried' : 'fear', prop: 'bag'};
    const billboard: V = [0, 4.75, -7.6];
    return {
      actors: [noa],
      subjects: {billboard, noa: shot.camera.size === 'WS' ? chest(noa) : head(noa)},
      props: <><FloodedStreetSet frame={local + shot.startFrame} fps={30} rain rainIntensity={1} actorPosition={noa.pos} />
        <LandscapeDetails kind="flood" frame={local} fps={30} wind={1} wet={1} />
        <Billboard p={billboard} lines={['FLOOD CONTROL PROJECT', '₱ BILLIONS ALLOCATED', 'FOR A FLOOD-FREE BARANGAY']} />
        {[0, 1, 2].map(i => {const age = ((t * .9 + i / 3) % 1); const r = .15 + age * .55; return <mesh key={i} position={[noa.pos[0], .37, noa.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r * .9, r, 32]} /><meshBasicMaterial color="#d8c6a6" transparent opacity={.5 * (1 - age)} depthWrite={false} /></mesh>;})}
      </>,
      fovFrom: 23,
    };
  }
  if (L === 'riverbank/default') {
    const turn = verbU(shot, 'turn', u);
    const noa: Actor = {role: 'noa', pos: shot.id === 'F03' ? [.15, 0, .05] : [-.1, 0, .55], scale: .8, motion: shot.id === 'F03' ? 'inspect' : 'idle', emotion: shot.id === 'F03' ? 'curious' : 'shocked', prop: 'bag',
      yaw: shot.id === 'F03' ? .45 : .45 - 1.05 * turn, actionFrame: local};
    const sign: V = [.95, 1.35, -.15];
    return {
      actors: [noa],
      // F03: Noa reading the sign - frame weighted toward the sign so both read.
      subjects: {signboard_blank: shot.id === 'F03' ? mix(head(noa), sign, .68) : sign, riverbank: [-2.1, .7, -1.6], noa: head(noa)},
      panFrom: sign,
      props: <><RiverbankSet /><LandscapeDetails kind="riverbank" frame={local} fps={30} wind={1} wet={1} />
        <TextPanel p={[.95, 1.35, -.153]} w={1.0} h={.58} deps="riversign" basic={false} draw={(c, W, H) => {
          c.fillStyle = '#efe6c4'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2d4a3e'; c.lineWidth = 16; c.strokeRect(12, 12, W - 24, H - 24);
          c.fillStyle = '#2d4a3e'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = 'bold 82px Arial'; c.fillText('RIVER FLOOD BARRIER', W / 2, H * .24);
          c.font = 'bold 64px Arial'; c.fillText('PROJECT STATUS:', W / 2, H * .5);
          c.fillStyle = '#1f7a3a'; c.font = 'bold 96px Arial'; c.fillText('COMPLETED ✔', W / 2, H * .77);
        }} />
        <SurveyStakes t={t} />
      </>,
    };
  }
  return {actors: [], subjects: {}, props: <mesh><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="magenta" /></mesh>};
}

// ---------------------------------------------------------------- camera director
const FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180);
const HEIGHT: Record<string, number> = {EWS: 9, WS: 4.2, MS: 2.1, MCU: 1.35, CU: .8, INSERT: .5};

type Cam = {pos: V; look: V; fov: number};
function directCamera(shot: Shot, u: number, st: Staging): Cam {
  const c = shot.camera;
  const target = st.subjects[c.subject] ?? Object.values(st.subjects)[0] ?? [0, 1, 0];
  const k = ease(u);
  let d = (HEIGHT[c.size] ?? 3) / (2 * TAN);
  let az = 0, side = 0;
  if (c.move === 'push-in') d *= interpolate(k, [0, 1], [1.2, .88]);
  if (c.move === 'pull-out') d *= interpolate(k, [0, 1], [.85, 1.18]);
  if (c.move === 'orbit') az = interpolate(k, [0, 1], [-.3, .3]);
  const width = d * 2 * TAN * (1080 / 1920);
  if (c.move === 'track') side = interpolate(k, [0, 1], [-.12, .12]) * width;
  const thirds = c.screenPos === 'left-third' ? .17 : c.screenPos === 'right-third' ? -.17 : 0;
  const look: V = [target[0] + thirds * width + side, target[1], target[2]];
  const yOff = c.angle === 'high' ? d * .42 : c.angle === 'low' ? -Math.min(d * .22, target[1] - .45) : 0;
  const pos: V = [target[0] + side + Math.sin(az) * d, target[1] + yOff, target[2] + Math.cos(az) * d];
  if (c.move === 'reveal') {
    // Tilt down + zoom out: start tight on the subject, end on the first actor in a wide frame.
    const actor = st.actors[0];
    const end: V = actor ? chest(actor) : target;
    const dEnd = HEIGHT.WS / (2 * TAN);
    const camEnd: V = [end[0], end[1] + dEnd * .38, end[2] + dEnd];
    const kk = ease(clamp(u * 1.25));
    return {pos: camEnd, look: mix(target, end, kk), fov: interpolate(kk, [0, 1], [st.fovFrom ?? 18, FOV])};
  }
  if (c.move === 'pan' && st.panFrom) {
    return {pos, look: mix(st.panFrom, look, ease(clamp(u * 1.4))), fov: FOV};
  }
  return {pos, look, fov: FOV};
}

function CameraRig({cam}: {cam: Cam}) {
  const {camera} = useThree();
  const p = camera as PerspectiveCamera;
  p.position.set(...cam.pos);
  if (p.fov !== cam.fov) {p.fov = cam.fov; p.updateProjectionMatrix();}
  p.lookAt(...cam.look);
  p.updateMatrixWorld();
  return null;
}

// ---------------------------------------------------------------- overlays
function Overlay({shot, local}: {shot: Shot; local: number}) {
  if (!shot.overlay) return null;
  const {text, style} = shot.overlay;
  if (style === 'kinetic-title') {
    const s = interpolate(local, [2, 7, 10], [0, 1.18, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const rot = interpolate(local, [2, 10], [-8, -3], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return <div style={{position: 'absolute', top: '4%', width: '100%', textAlign: 'center', transform: `scale(${s}) rotate(${rot}deg)`, fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 180, color: '#ffe45b', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', textShadow: '0 10px 0 #111', letterSpacing: -4}}>{text}</div>;
  }
  const [main, note] = text.split(/\s*\((.*)\)\s*$/);
  const x = interpolate(local, [0, 7], [-700, 0], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', top: '12%', left: 60, transform: `translateX(${x}px)`}}>
    <div style={{display: 'inline-block', background: '#111d', color: '#ffe45b', fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 64, padding: '18px 34px', borderLeft: '14px solid #ffe45b', letterSpacing: 1}}>{main}</div>
    {note && <div style={{marginTop: 10, color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: 34, textShadow: '0 2px 6px #000'}}>{note === 'source' ? 'source: to be added before publishing' : note}</div>}
  </div>;
}

function Transition({shot, local}: {shot: Shot; local: number}) {
  if (shot.transitionIn === 'fade') {
    const o = interpolate(local, [0, 9], [1, 0], {extrapolateRight: 'clamp'});
    return o > 0 ? <AbsoluteFill style={{background: '#000', opacity: o}} /> : null;
  }
  if (shot.transitionIn === 'flash') {
    const o = interpolate(local, [0, 5], [.9, 0], {extrapolateRight: 'clamp'});
    return o > 0 ? <AbsoluteFill style={{background: '#fff', opacity: o}} /> : null;
  }
  return null;
}

// ---------------------------------------------------------------- player
export function ClipPlayer({clip}: {clip: Clip}) {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const shot = [...clip.shots].reverse().find(s => frame >= s.startFrame) ?? clip.shots[0];
  const local = frame - shot.startFrame;
  const u = local / Math.max(1, shot.endFrame - shot.startFrame - 1);
  const t = frame / fps;
  const st = stage(shot, u, t, local);
  const cam = directCamera(shot, u, st);
  const characterOf = (role: string) => clip.cast.find(c => c.role === role)?.character ?? 'noa';
  const outdoorWet = ['rain', 'flood'].includes(shot.location.weather);
  const env = shot.location.id === 'flooded_street' ? 'flood' : shot.location.id === 'riverbank' ? 'riverbank' : 'street';
  const end = clip.narration.endFrame;
  return <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile(clip.narration.file)} endAt={end} volume={f => interpolate(f, [end - 5, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
    {clip.shots.some(s => ['rain', 'flood'].includes(s.location.weather)) && <Audio src={staticFile('rain.mp3')} loop volume={.22} />}
    <ThreeCanvas width={width} height={height} shadows camera={{fov: FOV, near: .05, far: 120}}>
      <CameraRig cam={cam} />
      <LightingSystem lighting={shot.lighting} emotion={shot.beat.emotion} environment={env} frame={local} fps={fps} rainIntensity={outdoorWet ? 1 : 0} />
      {st.props}
      {st.actors.map(a => {
        const id = characterOf(a.role);
        return <group key={a.role} position={a.pos} scale={a.scale}>
          <CharacterViewContext.Provider value={a.yaw ?? 0}>
            <NoaHybrid frame={a.actionFrame ?? frame} globalFrame={frame} fps={fps} emotion={a.emotion ?? 'neutral'} motion={a.motion ?? 'idle'}
              characterId={id === 'noa' ? undefined : id} prop={a.prop ?? 'none'} handPose={a.handPose} speakingEnabled={false} />
          </CharacterViewContext.Provider>
        </group>;
      })}
    </ThreeCanvas>
    <Overlay shot={shot} local={local} />
    <SubtitleEngine frame={frame} fps={fps} words={clip.captions} ready />
    <Transition shot={shot} local={local} />
  </AbsoluteFill>;
}
