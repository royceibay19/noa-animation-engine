// The camera visits every place: close on its subject first, then a snap back to show the 3D place around it.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage, Camera, Light} from './StickScene';
import {Barangay} from './BarangaySet';
import {BlueSky, SkyThings, Traffic} from './SceneryView';
import {shotAt} from './barangay.ts';

export function BarangayTour() {
  const {width, height, fps} = useVideoConfig(), t = useCurrentFrame() / fps, c = shotAt(t), x = c.look[0];
  return <AbsoluteFill style={{background: '#000'}}>
    <Stage time="sunny" blur={c.blur * 16} width={width} height={height}>
      {/* the world slides sideways under the camera, so the sun and shadows stay with the picture */}
      <Camera pos={[c.pos[0] - x, c.pos[1], c.pos[2]]} look={[0, c.look[1], c.look[2]]} fov={38} />
      <BlueSky />
      <SkyThings t={t} />
      <Light time="sunny" x={0} z={0} />
      <group position={[-x, 0, 0]}><Barangay t={t} camX={x} /></group>
      <Traffic t={t} />
    </Stage>
  </AbsoluteFill>;
}
