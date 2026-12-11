// The story shots that happen out in the city: Boyet's cart on the pavement by Aling Nena's store,
// Noa telling the story beside it, and the neighbours coming over.
import React from 'react';
import {Camera, NoaPanel, Sky} from '../v58-phase7/stick/StickScene';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {Box, ramp, mix} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {nenaSvg} from '../v58-turon/nena.tsx';
import {boyetSvg} from '../v58-fishball/boyet.tsx';
import {HIM, SIZE} from '../v58-fishball/arms.ts';
import {Cart, Pan, StickPlate, Jug, Sauce} from '../v58-fishball/fishball.tsx';
import {Snake, Soup, Lantern} from '../v58-fishball/shots.tsx';
import type {P} from '../v58-fishball/shots.tsx';
import type {SceneId} from '../v58-fishball/timeline.ts';
import {City} from '../v58-city/city.tsx';
import {Details} from '../v58-city/details.tsx';
import {cameraAt} from './cam.ts';

export const Sun = () => <>
  <Sky color="#A9DCF5" />
  <hemisphereLight args={['#fff6e4', '#8a9a70', 1.5]} />
  <directionalLight position={[-12, 20, 12]} intensity={1.9} color="#ffe9c4" castShadow shadow-mapSize={[4096, 4096]}
    shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={90} shadow-bias={-.0004} />
</>;

type Gesture = 'talk' | 'point' | 'shrug' | 'think' | 'show' | 'wave' | 'jump';
type Face = 'happy' | 'shocked' | 'neutral';

/** What Noa is doing in each shot. */
function noaActs(id: SceneId, p: P): [Gesture, Face] {
  switch (id) {
    case 'hook': return [p.t >= p.c('totoo') ? 'shrug' : 'point', p.t >= p.c('ahas') - .2 ? 'shocked' : 'happy'];
    case 'china': return [p.t >= p.c('tsino') ? 'show' : p.t >= p.c('china') ? 'point' : 'think', p.t >= p.c('china') ? 'happy' : 'neutral'];
    case 'today': return ['show', 'happy'];
    case 'rumor': return ['think', 'neutral'];
    case 'truth': return [p.t >= p.c('vera') ? 'show' : 'point', 'happy'];
    case 'mystery': return [p.t >= p.c('walang') ? 'shrug' : 'think', p.t >= p.c('walang') ? 'shocked' : 'neutral'];
    case 'ask': return [p.t >= p.c('comment') ? 'jump' : 'show', 'happy'];
    default: return ['wave', 'happy'];
  }
}

const Table = ({at, children}: {at: V; children: React.ReactNode}) => <group position={at}>
  <Box at={[0, .68, 0]} size={[.62, .06, .5]} color="#8A5A32" />
  {[[-.25, -.19], [.25, -.19], [-.25, .19], [.25, .19]].map(([x, z]) => <Box key={`${x}${z}`} at={[x, .33, z]} size={[.06, .66, .06]} color="#6B4121" />)}
  <group position={[0, .715, 0]}>{children}</group>
</group>;

export function CityWorld({id, ...p}: P & {id: SceneId}) {
  const view = cameraAt(id, p.t, p.d, p.c);
  const [gesture, face] = noaActs(id, p);
  const asking = id === 'ask', happy = asking && p.t >= p.c('comment');
  const nena = id === 'hook' || (id === 'meet' && p.t < p.c('nena')) ? 0 : id === 'meet' ? .6 + .4 * ramp(p.t, p.c('nena'), .3) : 1;
  const kids = (id === 'today' && p.t >= p.c('paaralan') - .3) || id === 'rumor' && p.t < .5 || asking;
  const hop = (n: number) => happy || id === 'today' ? Math.abs(Math.sin(p.t * 6 + n * 1.7)) * .1 : 0;
  // the snake of the rumour pops up beside Noa
  const snake = id === 'hook' ? ramp(p.t, p.c('ahas') - .15, .45) : id === 'rumor' ? ramp(p.t, p.c('ahas') - .6, .5) : id === 'truth' ? 1 - ramp(p.t, p.c('walang'), .7) : 0;
  const lit = (k: string) => asking && p.t >= p.c(k) && p.t < p.c(k) + .8;
  const sauces: [string, string, boolean][] = [['#8A4A12', 'MATAMIS', lit('matamis') || lit('halo')], ['#B3261A', 'MAANGHANG', lit('maanghang') || lit('halo')], ['#D9C27A', 'SUKA', false]];
  return <>
    <Camera pos={view.pos} look={view.look} fov={38} />
    <Sun />
    <City t={p.t} />
    <Details t={p.t} />

    {/* Boyet and his cart */}
    <group position={[.2, .08, 2.75]}>
      <group position={HIM} scale={SIZE}><NoaPanel svg={boyetSvg(poseFor(happy ? 'jump' : id === 'meet' || id === 'today' ? 'wave' : 'talk', 'front', 1, p.t))} /></group>
      <group scale={[.8, 1, .55]}>
        <Cart />
        <Pan t={p.t} at={[-.38, .95, .34]} />
        <StickPlate at={[.4, .935, .26]} />
        {asking ? sauces.map(([color, name, up], i) => <group key={name} position={[-.02 + i * .22, .925 + (up ? .14 : 0), .86]}><Sauce at={[0, 0, 0]} color={color} name={name} /></group>)
          : <Jug at={[.66, .925, .62]} />}
      </group>
    </group>

    <Actor who="noa" at={[-1.38, .1, 3.4]} yaw={0} t={p.t} lead={1} gesture={gesture} face={face} mouthOpen={p.talk} scale={.82} />
    {nena > 0 && <group position={[1.45, .1, 3.3]} scale={.8 * nena}><NoaPanel svg={nenaSvg(poseFor('wave', 'front', 1, p.t + 1))} /></group>}
    {kids && <>
      <Actor who="bea" at={[-.55, .1 + hop(0), 5.0]} yaw={0} t={p.t} lead={1} gesture="jump" face="happy" scale={.72} />
      <Actor who="liza" at={[-2.35, .1 + hop(1), 4.3]} yaw={0} t={p.t} lead={1} gesture="wave" face="happy" scale={.8} />
      <Actor who="rico" at={[2.3, .1 + hop(2), 4.0]} yaw={0} t={p.t} lead={-1} gesture="point" face="happy" scale={.8} />
    </>}
    {/* neighbours across the street */}
    <Actor who="rico" at={[2.55, .1, -2.3]} yaw={0} t={p.t} lead={-1} gesture="talk" face="happy" />
    <Actor who="jun" at={[5.0, .05, 4.4]} yaw={0} t={p.t} lead={-1} gesture="point" face="happy" />

    {snake > 0 && <group position={[-.68, mix(-.5, .55, snake), 3.75]}><Snake t={id === 'truth' ? p.t * .3 : p.t} at={[0, 0, 0]} /></group>}

    {id === 'china' && p.t >= p.c('china') - .2 && <>
      <Table at={[-1.82, .08, 3.95]}><group scale={.85}><Soup /></group></Table>
      <group position={[-1.9, 2.2, 3.55]} scale={.9}><Lantern t={p.t} side={0} /></group>
      <group position={[-.55, 2.2, 3.55]} scale={.9}><Lantern t={p.t} side={2} /></group>
    </>}
    {(id === 'truth' || id === 'mystery' || id === 'hook') && <Table at={[-1.82, .08, 3.95]}><group scale={.85}><StickPlate at={[0, 0, 0]} /></group></Table>}
  </>;
}
