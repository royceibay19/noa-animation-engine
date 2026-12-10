// "Banana cue today" words over the street, then the unanswered question, then the question for viewers.
import React from 'react';
import {Light, Sky} from '../v58-phase7/stick/StickScene';
import {Barangay} from '../v58-phase7/stick/BarangaySet';
import {SPOTS, PEOPLE_IN} from '../v58-phase7/stick/barangay.ts';
import {SkyThings} from '../v58-phase7/stick/SceneryView';
import {skewer} from '../v58-bananacue/kit.tsx';
import {Shine} from '../v58-bananacue/banana.tsx';
import {Pop, Title, Tag} from '../v58-bananacue/overlays.tsx';
import type {P} from '../v58-bananacue-stick/scenes.ts';
import {Actor, Lens, shot} from '../v58-bananacue-stick/actor.tsx';
import type {Hands} from '../v58-bananacue-stick/actor.tsx';
import {camAt, around, SWING} from '../v58-bananacue-stick/cast.ts';

const HIDE = Object.values(PEOPLE_IN).flat().map(r => r.who);
const stick = (h: Hands) => skewer(h.R.x, h.R.y, h.R.x + 18, h.R.y - 135);

function Street({t, time, sky}: {t: number; time: 'evening' | 'sunny'; sky: string}) {
  const x = SPOTS.palengke.x;
  return <>
    <Sky color={sky} /><Light time={time} x={0} z={0} /><Shine /><SkyThings t={t} />
    <group position={[-x, 0, 0]}><Barangay t={t} camX={x} hide={HIDE} /></group>
  </>;
}

export function TodayTop({t, c}: P) {
  return <>
    {([['SA KANTO', 'kanto'], ['SA TAPAT NG PAARALAN', 'paaralan'], ['SA PALENGKE', 'palengke']] as const).map(([word, cue], i) =>
      <Pop key={cue} t={t} at={c(cue) - .05} until={c('abot') - .1} top={75 + i * 62}><Tag size={23}>{word}</Tag></Pop>)}
    <Pop t={t} at={c('abot')} until={c('kagat') - .05} top={95}><Title size={50}>ABOT-KAYA</Title></Pop>
    <Pop t={t} at={c('kagat') + .15} until={c('kagat') + 1} top={170}><Title size={74} color="#fff">KRUNCH!</Title></Pop>
    <Pop t={t} at={c('kagat') + 1} until={c('paborito') - .05} top={95}><Title size={50}>NAKAKABUSOG</Title></Pop>
    <Pop t={t} at={c('paborito')} top={80}><Title size={46}>{'PABORITONG\nMERIENDA!'}</Title></Pop>
  </>;
}

export function MysteryWorld({t, d, c, talk}: P) {
  const sino = c('sino'), none = c('walang');
  const cam = camAt(t, [shot(0, [.3, 2.3, 6.6], [0, 1.35, 0]), shot(c('sundot') - .2, [0, 1.9, 4.8], [0, 1.45, 0]), shot(sino - .4, [-.1, 1.85, 4.6], [0, 1.45, 0]),
    around(sino + .8, [0, 1.55, .5], -SWING * .6, 3.8, 1.85), around(d, [0, 1.55, .5], -SWING * .6, 3.4, 1.8)]);
  return <>
    <Lens cam={cam} />
    <Street t={t} time="evening" sky="#F7A35C" />
    <Actor who="jun" at={[-.85, 0, -.15]} yaw={cam.yaw} t={t} side={1} gesture={t > sino ? 'think' : 'idle'} face={t > none ? 'shocked' : 'neutral'} />
    <Actor who="liza" at={[.9, 0, -.2]} yaw={cam.yaw} t={t} side={-1} gesture={t > none ? 'shrug' : 'idle'} face={t > none ? 'worried' : 'neutral'} />
    <Actor who="noa" at={[0, 0, .5]} yaw={cam.yaw} t={t} gesture={t > none ? 'shrug' : t > sino ? 'think' : 'talk'} face={t > none ? 'happy' : 'neutral'} mouthOpen={talk} />
  </>;
}
export function MysteryTop({t, c}: P) {
  const sino = c('sino');
  return <>
    <Pop t={t} at={.2} until={sino - .2} top={80}><Tag size={21}>{'May nagsasabing sa ilang bahagi\nng Batangas, noong dekada 1970…'}</Tag></Pop>
    <Pop t={t} at={c('sundot')} until={sino - .2} top={170}><Title size={50}>“SUNDOT-SAGING”</Title></Pop>
    <Pop t={t} at={sino} until={c('walang') - .05} top={90}><Title size={46}>{'SINO ANG UNANG\nGUMAWA?'}</Title></Pop>
    <Pop t={t} at={c('walang')} top={90}><Title size={48} color="#fff">{'WALANG\nNAKAKAALAM!'}</Title></Pop>
  </>;
}

export function AskWorld({t, d, c, talk}: P) {
  const comment = c('comment');
  const cam = camAt(t, [shot(0, [0, 2, 5.6], [0, 1.45, 0]), shot(comment - .3, [0, 2.1, 6.2], [0, 1.45, 0]), shot(d, [0, 2.2, 6.5], [0, 1.5, 0])]);
  const cheer = t > comment ? 'jump' as const : 'show' as const;
  return <>
    <Lens cam={cam} />
    <Street t={t} time="sunny" sky="#8FD3FF" />
    <Actor who="nena" at={[-1.05, 0, -.35]} yaw={cam.yaw} t={t} lead={1} gesture="show" face="happy" extra={stick} />
    <Actor who="jun" at={[1.05, 0, -.35]} yaw={cam.yaw} t={t} lead={-1} gesture={cheer} face="happy" />
    <Actor who="liza" at={[-.55, 0, -.9]} yaw={cam.yaw} t={t} gesture="idle" face="happy" />
    <Actor who="bea" at={[.55, 0, .25]} yaw={cam.yaw} t={t} gesture={cheer} face="happy" />
    <Actor who="noa" at={[-.1, 0, .55]} yaw={cam.yaw} t={t} gesture={t > comment ? 'point' : 'talk'} face="happy" mouthOpen={talk} />
  </>;
}
export function AskTop({t, c}: P) {
  return <>
    <Pop t={t} at={.25} top={75}><Title size={43}>{'ANO ANG PABORITO\nMONG MERIENDA?'}</Title></Pop>
    <Pop t={t} at={c('comment')} top={205}><Tag size={30} back="#E4572E" color="#fff">I-COMMENT MO NA! 👇</Tag></Pop>
  </>;
}
