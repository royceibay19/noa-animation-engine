// Draws the story Noa tells: the barangay, whoever she is talking about, the money cards and her words.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage, Camera, Light, Sky, SKY, NoaPanel} from './StickScene';
import {Barangay} from './BarangaySet';
import {BlueSky, SkyThings, Traffic} from './SceneryView';
import {Captions} from './Overlays';
import {CardView} from './Cards';
import {noaSvg, NOA_DESIGN, PEOPLE} from './noa.ts';
import {NOA_SCALE} from './motion.ts';
import {buildStory, storyAt} from './narrated.ts';
import type {Script} from './narrated.ts';
import type {Player} from './acting.ts';
import script from './stories/kuwento-ni-jun.json';
import speech from './stories/noa-kuwento-ni-jun.speech.json';

export const STORY = buildStory(script as unknown as Script, speech);

/** `yaw`: the flat drawing is kept square to the camera as it goes round. */
function Actor({p, yaw}: {p: Player; yaw: number}) {
  const size = p.who === 'noa' ? 1 : PEOPLE[p.who].size;
  const svg = noaSvg({design: NOA_DESIGN, who: p.who, view: p.view, face: p.face, facing: p.facing, pose: p.pose, mouthOpen: p.mouthOpen, prop: p.prop, turn: p.turn});
  return <group position={[p.x, 0, p.z]} rotation={[0, yaw, 0]} scale={NOA_SCALE * size}><NoaPanel svg={svg} /></group>;
}

export function Narrated() {
  const {width, height, fps} = useVideoConfig(), t = useCurrentFrame() / fps, a = storyAt(STORY, t);
  const [x, y, z] = a.camera.look;
  return <AbsoluteFill style={{background: '#000'}}>
    <Stage time={a.time} blur={a.blur * 16} width={width} height={height}>
      <Camera pos={[a.camera.pos[0] - x, a.camera.pos[1], a.camera.pos[2]]} look={[0, y, z]} fov={38} />
      {a.time === 'sunny' ? <><BlueSky /><SkyThings t={t} /></> : <Sky color={SKY[a.time]} />}
      <Light time={a.time} x={0} z={0} />
      <group position={[-x, 0, 0]}>
        {/* the actors replace whoever usually stands in these places */}
        <group position={[-a.placeX, 0, 0]}><Barangay t={t} camX={a.placeX + x} hide={['noa', 'jun', 'liza', 'bea', 'nena', 'rico']} /></group>
        {a.actors.map(p => <Actor key={p.who} p={p} yaw={a.camera.yaw} />)}
      </group>
      <Traffic t={t} farOnly />
    </Stage>
    {a.card && <CardView card={a.card} age={a.cardAge} />}
    {a.caption && <Captions caption={a.caption} split={false} />}
  </AbsoluteFill>;
}
