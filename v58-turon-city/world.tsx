// The story shots of the turon video, out in the city: Aling Nena's table on the pavement in front of her store,
// Noa telling the story beside it, and the neighbours coming for merienda.
import React from 'react';
import {Camera, NoaPanel} from '../v58-phase7/stick/StickScene';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {Actor} from '../v58-bananacue-stick/actor.tsx';
import {Box, ramp} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {nenaSvg} from '../v58-turon/nena.tsx';
import {Table, TuronPile} from '../v58-turon/food.tsx';
import {TuronPlate} from '../v58-turon/turon.tsx';
import {Turron, Lumpia, Monggo} from '../v58-turon/shots.tsx';
import type {P} from '../v58-turon/shots.tsx';
import type {SceneId} from '../v58-turon/timeline.ts';
import {City} from '../v58-city/city.tsx';
import {Details} from '../v58-city/details.tsx';
import {Sun} from '../v58-fishball-city/world.tsx';
import {cameraAt} from './cam.ts';

type Gesture = 'talk' | 'point' | 'shrug' | 'think' | 'show' | 'wave' | 'jump';
type Face = 'happy' | 'shocked' | 'neutral';

/** What Noa is doing in each shot. */
function noaActs(id: SceneId, p: P): [Gesture, Face] {
  switch (id) {
    case 'hook': return [p.t >= p.c('paano') ? 'shrug' : p.t >= p.c('ibang') ? 'show' : 'point', p.t < p.c('ibang') ? 'shocked' : 'happy'];
    case 'name': return [p.t >= p.c('hiniram') ? 'shrug' : p.t >= p.c('turron') ? 'point' : 'think', p.t >= p.c('hiniram') ? 'happy' : 'neutral'];
    case 'lumpia': return [p.t >= p.c('tsino') - .5 ? 'talk' : 'show', 'happy'];
    case 'names': return [p.t >= p.c('valencia') ? 'show' : p.t >= p.c('malabon') ? 'point' : 'talk', 'happy'];
    case 'today': return ['show', 'happy'];
    case 'mystery': return [p.t >= p.c('walang') ? 'shrug' : 'think', p.t >= p.c('walang') ? 'shocked' : 'neutral'];
    case 'ask': return [p.t >= p.c('comment') ? 'jump' : 'show', 'happy'];
    default: return ['wave', 'happy'];
  }
}

/** A small table beside Noa for the thing he is talking about. It pops in at time `at`. */
const Stand = ({t, at, where, children}: {t: number; at: number; where: V; children: React.ReactNode}) => t < at ? null :
  <group position={where} scale={.6 + .4 * ramp(t, at, .3)}>
    <Box at={[0, .68, 0]} size={[.62, .06, .5]} color="#8A5A32" />
    {[[-.25, -.19], [.25, -.19], [-.25, .19], [.25, .19]].map(([x, z]) => <Box key={`${x}${z}`} at={[x, .33, z]} size={[.06, .66, .06]} color="#6B4121" />)}
    <group position={[0, .715, 0]}>{children}</group>
  </group>;
const LEFT: V = [-1.63, .08, 3.95], RIGHT: V = [-.66, .08, 3.95];

export function CityWorld({id, ...p}: P & {id: SceneId}) {
  const view = cameraAt(id, p.t, p.d, p.c);
  const [gesture, face] = noaActs(id, p);
  const asking = id === 'ask', happy = asking && p.t >= p.c('comment');
  const crowd = (id === 'today' && p.t >= p.c('paaralan') - .3) || (id === 'mystery' && p.t < .5) || asking;
  const hop = (n: number) => happy || id === 'today' ? Math.abs(Math.sin(p.t * 6 + n * 1.7)) * .1 : 0;
  const nena = happy ? 'jump' : id === 'meet' || id === 'today' ? 'wave' : 'talk';
  const turon = <group scale={.8}><TuronPile at={[0, 0, 0]} /></group>;
  return <>
    <Camera pos={view.pos} look={view.look} fov={38} />
    <Sun />
    <City t={p.t} />
    <Details t={p.t} />

    {/* Aling Nena and her table */}
    <group position={[.2, .08, 2.75]}>
      <group position={[0, .17, -.36]} scale={.93}><NoaPanel svg={nenaSvg(poseFor(nena, 'front', 1, p.t))} /></group>
      <group scale={[.8, 1, .55]}><Table /></group>
      <TuronPile at={[-.38, .945, .3]} scale={.9} />
      <TuronPile at={[.42, .945, .28]} scale={.75} />
    </group>

    <Actor who="noa" at={[-1.38, .1, 3.4]} yaw={0} t={p.t} lead={1} gesture={gesture} face={face} mouthOpen={p.talk} scale={.82} />
    {crowd && <>
      <Actor who="bea" at={[-.55, .1 + hop(0), 5.0]} yaw={0} t={p.t} lead={1} gesture="jump" face="happy" scale={.72} />
      <Actor who="liza" at={[-2.35, .1 + hop(1), 4.3]} yaw={0} t={p.t} lead={1} gesture="wave" face="happy" scale={.8} />
      <Actor who="jun" at={[1.55, .1 + hop(2), 3.6]} yaw={0} t={p.t} lead={-1} gesture="point" face="happy" scale={.8} />
    </>}
    {/* neighbours across the street */}
    <Actor who="rico" at={[2.55, .1, -2.3]} yaw={0} t={p.t} lead={-1} gesture="talk" face="happy" />
    <Actor who="liza" at={[-4.0, .1, -2.3]} yaw={0} t={p.t} lead={1} gesture="wave" face="happy" />

    {id === 'hook' && <Stand t={p.t} at={0} where={LEFT}><TuronPlate at={[0, .04, 0]} turn={-.2} scale={.3} /></Stand>}
    {id === 'name' && <>
      <Stand t={p.t} at={p.c('turron')} where={LEFT}><Turron /></Stand>
      <Stand t={p.t} at={p.c('hiniram')} where={RIGHT}>{turon}</Stand>
    </>}
    {id === 'lumpia' && <>
      <Stand t={p.t} at={.1} where={LEFT}><Lumpia /></Stand>
      <Stand t={p.t} at={p.c('lumpia')} where={RIGHT}>{turon}</Stand>
    </>}
    {id === 'names' && (p.t < p.c('malabon')
      ? <Stand t={p.t} at={0} where={LEFT}>{turon}</Stand>
      : <>
        <Stand t={p.t} at={p.c('monggo') - .3} where={LEFT}><Monggo /></Stand>
        <Stand t={p.t} at={p.c('malabon')} where={RIGHT}>{turon}</Stand>
      </>)}
    {id === 'mystery' && <Stand t={p.t} at={0} where={LEFT}>{turon}</Stand>}
  </>;
}
