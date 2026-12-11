// The toy city with our own characters in it: from the air, and down in the street with Boyet's cart.
import React from 'react';
import {registerRoot, Composition, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage, Camera, NoaPanel, Sky} from '../v58-phase7/stick/StickScene';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {nenaSvg} from '../v58-turon/nena.tsx';
import {boyetSvg} from '../v58-fishball/boyet.tsx';
import {HIM, SIZE} from '../v58-fishball/arms.ts';
import {Cart, Pan, StickPlate, Jug} from '../v58-fishball/fishball.tsx';
import {City} from './city.tsx';
import {Details} from './details.tsx';

const Sun = () => <>
  <Sky color="#A9DCF5" />
  <hemisphereLight args={['#fff6e4', '#8a9a70', 1.5]} />
  <directionalLight position={[-12, 20, 12]} intensity={1.9} color="#ffe9c4" castShadow shadow-mapSize={[4096, 4096]}
    shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={90} shadow-bias={-.0004} />
</>;

/** Boyet with his cart on the front pavement, and neighbours around him. */
function People({t}: {t: number}) {
  return <>
    <group position={[.2, .08, 2.75]}>
      <group position={HIM} scale={SIZE}><NoaPanel svg={boyetSvg(poseFor('wave', 'front', 1, t))} /></group>
      <group scale={[.8, 1, .55]}>
        <Cart />
        <Pan t={t} at={[-.38, .95, .34]} />
        <StickPlate at={[.4, .935, .26]} />
        <Jug at={[.66, .925, .62]} />
      </group>
    </group>
    <Actor who="noa" at={[-1.38, .1, 3.4]} yaw={0} t={t} lead={1} gesture="show" face="happy" scale={.82} />
    <group position={[1.45, .1, 3.3]} scale={.8}><NoaPanel svg={nenaSvg(poseFor('wave', 'front', 1, t + 1))} /></group>
    <Actor who="bea" at={[-1.15, .1, 4.7]} yaw={0} t={t} lead={1} gesture="jump" face="happy" scale={.8} />
    <Actor who="liza" at={[-4.0, .1, -2.3]} yaw={0} t={t} lead={1} gesture="wave" face="happy" />
    <Actor who="rico" at={[2.55, .1, -2.3]} yaw={0} t={t} lead={-1} gesture="talk" face="happy" />
    <Actor who="jun" at={[5.0, .05, 4.4]} yaw={0} t={t} lead={-1} gesture="point" face="happy" />
  </>;
}

/** The camera dives from high above the city down to the street. */
const AIR: [V, V] = [[17, 25, 33], [-1, .2, -.5]], STREET: [V, V] = [[0, 5.0, 14.2], [0, 1.9, 0]];
function Shot({t, k}: {t: number; k: number}) {
  const at = (a: V, b: V) => a.map((v, i) => mix(v, b[i], k)) as V;
  const orbit = Math.sin(t * .35) * 2 * (1 - k);
  const pos = at(AIR[0], STREET[0]);
  return <>
    <Camera pos={[pos[0] + orbit, pos[1], pos[2]]} look={at(AIR[1], STREET[1])} fov={38} />
    <Sun />
    <City t={t} />
    <Details t={t} />
    <People t={t} />
  </>;
}
const view = (k: (t: number) => number) => () => {
  const {width, height} = useVideoConfig(), t = useCurrentFrame() / 30;
  const high = 1 - k(t);
  // a soft blur at the top and bottom edges makes the view from above look like a toy model
  const soft = (edge: 'top' | 'bottom', size: number) => <div style={{position: 'absolute', left: 0, right: 0, [edge]: 0, height: size,
    backdropFilter: `blur(${5 * high}px)`, maskImage: `linear-gradient(to ${edge === 'top' ? 'bottom' : 'top'}, #000 35%, transparent)`}} />;
  return <>
    <Stage time="sunny" blur={0} width={width} height={height}><Shot t={t} k={k(t)} /></Stage>
    {high > .02 && <>{soft('top', height * .24)}{soft('bottom', height * .17)}</>}
  </>;
};

/** The whole city in one picture, everything sharp: from the front corner, and straight down like a map. */
const whole = (pos: V, look: V) => () => {
  const {width, height} = useVideoConfig(), t = useCurrentFrame() / 30;
  return <Stage time="sunny" blur={0} width={width} height={height}>
    <Camera pos={pos} look={look} fov={38} />
    <Sun />
    <City t={t} />
    <Details t={t} />
    <People t={t} />
  </Stage>;
};

registerRoot(() => <>
  <Composition id="Whole" component={whole([17, 34, 43], [0, -1, 1.5])} width={1280} height={720} fps={30} durationInFrames={90} />
  <Composition id="Map" component={whole([0, 60, 16], [0, 0, .6])} width={1280} height={960} fps={30} durationInFrames={90} />
  <Composition id="Air" component={view(() => 0)} width={540} height={960} fps={30} durationInFrames={90} />
  <Composition id="Street" component={view(() => 1)} width={540} height={960} fps={30} durationInFrames={90} />
  <Composition id="Wide" component={view(() => 0)} width={960} height={720} fps={30} durationInFrames={90} />
  <Composition id="Fly" component={view(t => ramp(t, 2.2, 3.8))} width={540} height={960} fps={30} durationInFrames={240} />
</>);
