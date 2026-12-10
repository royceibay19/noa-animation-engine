// The camera travels the whole barangay once.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage, Camera, Sky, Light, SKY} from './StickScene';
import {Barangay} from './BarangaySet';
import {tourAt} from './barangay.ts';

export function BarangayTour() {
  const {width, height, fps} = useVideoConfig(), t = useCurrentFrame() / fps;
  return <AbsoluteFill style={{background: '#000'}}>
    <Stage time="day" width={width} height={height}>
      <Camera pos={[0, 1.57, 6.5]} look={[0, .95, 0]} fov={38} />
      <Sky color={SKY.day} />
      <Light time="day" x={0} z={0} />
      {/* the world slides past a still camera, so the sun and shadows stay with the picture */}
      <group position={[-tourAt(t).x, 0, 0]}><Barangay t={t} /></group>
    </Stage>
  </AbsoluteFill>;
}
