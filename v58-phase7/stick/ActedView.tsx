// Draws the acted story: the barangay behind, the actors where acting.ts puts them, captions with the speaker's name.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage, Camera, Light, NoaPanel} from './StickScene';
import {Barangay} from './BarangaySet';
import {BlueSky, SkyThings, Traffic} from './SceneryView';
import {Captions} from './Overlays';
import {noaSvg, NOA_DESIGN, PEOPLE} from './noa.ts';
import {NOA_SCALE} from './motion.ts';
import {buildShow, actAt} from './acting.ts';
import type {Player, Script} from './acting.ts';
import script from './stories/hulog-acted.json';

export const SHOW = buildShow(script as unknown as Script);
const NAME_COLOR: Record<string, string> = {NOA: '#FFD23F', JUN: '#7EC8FF', BEA: '#FF9CCB', 'ALING NENA': '#6EE7C8', RICO: '#D7B8FF', LIZA: '#FF9A9A'};

function Actor({p}: {p: Player}) {
  const size = p.who === 'noa' ? 1 : PEOPLE[p.who].size;
  const svg = noaSvg({design: NOA_DESIGN, who: p.who, view: p.view, face: p.face, facing: p.facing, pose: p.pose, mouthOpen: p.mouthOpen, prop: p.prop});
  return <group position={[p.x, 0, p.z]} scale={NOA_SCALE * size}><NoaPanel svg={svg} /></group>;
}

export function Acted() {
  const {width, height, fps} = useVideoConfig(), t = useCurrentFrame() / fps, a = actAt(SHOW, t), k = width / 540;
  const [x, y, z] = a.camera.look;
  return <AbsoluteFill style={{background: '#000'}}>
    <Stage time="sunny" blur={a.blur * 16} width={width} height={height}>
      <Camera pos={[a.camera.pos[0] - x, a.camera.pos[1], a.camera.pos[2]]} look={[0, y, z]} fov={38} />
      <BlueSky />
      <SkyThings t={t} />
      <Light time="sunny" x={0} z={0} />
      <group position={[-x, 0, 0]}>
        {/* the actors replace whoever usually stands in these places */}
        <group position={[-a.placeX, 0, 0]}><Barangay t={t} camX={a.placeX + x} hide={['noa', 'jun', 'liza', 'bea', 'nena', 'rico']} /></group>
        {a.actors.map(p => <Actor key={p.who} p={p} />)}
      </group>
      <Traffic t={t} farOnly />
    </Stage>
    {a.caption && <>
      <div style={{position: 'absolute', left: 0, right: 0, top: '65%', textAlign: 'center'}}>
        <span style={{fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: 24 * k, color: '#111', background: NAME_COLOR[a.name ?? ''] ?? '#fff',
          padding: `${4 * k}px ${14 * k}px`, borderRadius: 20 * k, border: `${3 * k}px solid #000`}}>{a.name}</span>
      </div>
      <Captions caption={a.caption} split={false} />
    </>}
  </AbsoluteFill>;
}
