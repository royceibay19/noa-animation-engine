// The nine scenes of the road video. Rough framing for now: the looks are being checked first.
import React from 'react';
import {Path, go} from '../../parts/kit.tsx';
import type {P, Stop} from '../../parts/kit.tsx';
import {Person} from '../../parts/set.tsx';
import {Gold, Night, Lamp} from '../../parts/looks.tsx';
import {Roads, TrafficLight, Sign, RoadCar} from '../../parts/props/road.tsx';
import {Building, Tree, StreetLamp} from '../../parts/props/city.tsx';
import {Palm} from '../../parts/props/nature.tsx';
import {RB, Cy} from '../../parts/props/base.tsx';
import {lightAt, along} from '../../lib/traffic.ts';
import type {Lamp as Colour} from '../../lib/traffic.ts';
import {NIGHT} from '../../lib/toon.ts';
import type {V} from '../../parts/base3d.tsx';

const HOUSES: [number, number, number, string, string | undefined][] = [
  [-4.3, -4.6, 2.3, '#F2A878', 'BOTIKA'], [-7.4, -4.9, 3.1, '#8CC8C0', undefined], [-4.6, -9, 3.6, '#F4D488', undefined], [-8.5, -10, 2.6, '#B8A0E0', undefined],
  [4.3, -4.6, 2.5, '#7FC4A8', 'KAINAN'], [7.4, -4.9, 2.2, '#E8968A', undefined], [4.6, -9, 3.2, '#A8BCE8', undefined], [8.6, -10, 3.8, '#F0C078', undefined],
  [-4.4, -14, 4.4, '#C8B0A0', undefined], [4.4, -14.5, 4, '#9CC4D8', undefined], [0, -34, 4.6, '#B8C4D8', undefined], [-6, -19, 3.4, '#D8A8B8', undefined], [6.5, -20, 4.8, '#B0D0B0', undefined],
];
/** The barangay around the corner: the same houses in every scene. */
function Town({night = false}: {night?: boolean}) {
  return <>
    {HOUSES.map(([x, z, h, wall, shop], i) => <group key={i} position={[x, 0, z]} scale={1.7}>
      <Building at={[0, 0, 0]} w={1.5} h={h * .55} seed={71 + i} wall={wall} shop={shop} share={night ? .45 : .3} glow={night ? 1 : 0} roof={false} />
      {[-1, 1].map(s => <RB key={s} at={[0, h * .55 + .24, s * .25]} size={[1.7, .05, .6]} turn={[s * .55, 0, 0]} color={['#B4503C', '#4E8A72', '#8E98A8', '#C8742E'][i % 4]} rough={.55} metal={.3} />)}
    </group>)}
    {([[-2.7, -3.2], [2.8, -7], [-2.8, -12], [11, -3.4], [-11, -3.6]] as const).map(([x, z], i) => <Tree key={i} at={[x, 0, z]} s={1.7} seed={i + 2} />)}
    <Palm at={[2.7, 0, -2.8]} s={1.9} /><Palm at={[-10, 0, 6]} s={2} />
    <StreetLamp at={[-2.2, 0, -7]} lit={night} />
    {/* the posts and wires every barangay has */}
    {[-2.3, -9, -17].map(z => <group key={z} position={[2.25, 0, z]}><Cy at={[0, 2.3, 0]} r={.07} h={4.6} color="#6A5240" /><RB at={[0, 4.35, 0]} size={[.9, .08, .08]} color="#6A5240" /></group>)}
    {[-.35, .35].map(x => <RB key={x} at={[2.25 + x, 4.42, -9.65]} size={[.015, .015, 14.7]} color="#2A2230" line={0} />)}
  </>;
}
const drive = (points: [number, number][], d: number) => {const p = along(points, d); return {at: [p.x, 0, p.z] as V, heading: p.heading, gone: d};};
const EAST: [number, number][] = [[-22, .75], [22, .75]], WEST: [number, number][] = [[22, -.75], [-22, -.75]];
const Guard = (p: {at: V; t: number; face?: 'happy' | 'sweat' | 'smug' | 'think'; arms?: 'rest' | 'hips' | 'reach' | 'holdUp' | 'chin'; size?: number; night?: boolean}) =>
  <Person who="guwardiya" wear={['vest']} at={p.at} size={p.size ?? 1} t={p.t} face={p.face ?? 'happy'} arms={p.arms ?? 'rest'} light={p.night ? NIGHT : undefined} />;

function Hook({t, d}: P) {
  const stops: Stop[] = [[0, [5, 13, 19], [0, 0, -2]], [d * .5, [1.5, 6.5, 12], [0, .6, -1]], [d, [0, 3.6, 12.5], [-.3, 1, -.5]]];
  return <><Gold /><Path t={t} stops={stops} /><Roads /><Town />
    <TrafficLight at={[1.95, 0, -1.95]} lamp={lightAt(t, [[0, 'green'], [2, 'yellow'], [3, 'red']])} />
    <RoadCar {...drive(EAST, 17 + go(t, 0, d * .6) * 3.4)} driver={{who: 'empleyado', face: 'shocked'}} brake />
    <RoadCar {...drive([[.75, -14], [.75, 14]], 9 + go(t, 0, d * .6) * 3)} color="#1F8E8A" driver={{who: 'dealer', face: 'sweat'}} brake />
    <Person who="bata" at={[-1.55, 0, 3.3]} size={.72} t={t} face="sweat" />
  </>;
}
function Stopping({t, d, c}: P) {
  return <><Gold /><Path t={t} stops={[[0, [1, 2.8, 12], [0, 1.2, 0]], [d, [.2, 2.4, 9.6], [0, 1.2, 0]]]} /><Roads /><Town />
    <Sign at={[.75, 0, 1.9]} text="STOP" />
    <Guard at={[-.5, 0, 2.1]} t={t} arms={t < c('pa') ? 'holdUp' : 'hips'} face={t < c('pa') ? 'smug' : 'sweat'} />
    <RoadCar {...drive(WEST, 17 + t * 2.2)} driver={{who: 'empleyado', face: 'happy'}} />
  </>;
}
function Lights({t, d, c}: P) {
  const lamp: Colour = lightAt(t, [[0, 'red'], [c('light') + .5, 'yellow'], [c('berde'), 'green']]);
  return <><Gold /><Path t={t} stops={[[0, [-1.2, 2.6, 11], [0, 1.5, 0]], [d, [.6, 2.2, 9.6], [.2, 1.4, 0]]]} /><Roads /><Town />
    <TrafficLight at={[1.3, 0, 1.8]} lamp={lamp} />
    <RoadCar {...drive(EAST, 21.4 + go(t, c('nagmadali'), d) * 1.5)} driver={{who: 'dealer', face: t < c('nagmadali') ? 'happy' : t < c('berde') ? 'sweat' : 'smug'}} />
  </>;
}
function Signs({t, d}: P) {
  const many: [string, number, number, number, number, number][] = [['STOP', -1.15, 1.9, 1, .05, 0], ['BAGAL', -.45, 1.6, .9, -.08, .5], ['BAWAL', .65, 2, 1.05, .06, 1], ['ONE WAY', 1.2, 1.7, .9, -.05, 1.5], ['MAG-INGAT', -1.1, .9, .75, .1, 2], ['TAWIRAN', 1.25, .7, .8, .08, 2.5]];
  return <><Gold /><Path t={t} stops={[[0, [0, 2.3, 11], [0, 1.6, 0]], [d, [.6, 3.6, 14], [0, 1.4, 0]]]} /><Roads /><Town />
    {many.map(([text, x, z, s, lean, at]) => t >= at * d / 4 && <Sign key={text} at={[x, 0, z - 1]} text={text} s={s} lean={lean} fill={text === 'BAWAL' ? '#F4F0E4' : text === 'ONE WAY' ? '#2A64B8' : '#F7D23C'} ink={text === 'ONE WAY' ? '#FFFFFF' : text === 'BAWAL' ? '#B81E12' : '#231A10'} />)}
    <Guard at={[0, 0, 2.6]} t={t} face="smug" arms="hips" />
  </>;
}
function Dark({t, d, c}: P) {
  return <><Night /><Path t={t} stops={[[0, [-2, 3, 10], [0, 1.4, 0]], [c('rotonda'), [0, 4, 11], [0, 1.2, 0]], [d, [1, 8.5, 13], [0, .2, 0]]]} />
    <Roads round={t >= c('rotonda')} /><Town night />
    <Lamp at={[-2.2, 0, 1.9]} /><Lamp at={[2.2, 0, -1.9]} />
    {t < c('ilaw') && <TrafficLight at={[1.9, 0, 1.9]} lamp="red" />}
    {t < c('karatula') && <><Sign at={[-.2, 0, 1.9]} text="STOP" /><Sign at={[.9, 0, 2.2]} text="BAWAL" fill="#F4F0E4" ink="#B81E12" s={.85} /></>}
    <Guard at={[-1.2, 0, 2.6]} t={t} arms="reach" face="think" night />
  </>;
}
function Angry({t, d, c}: P) {
  const her = t >= c('nena') && t < c('panoorin');
  return <><Gold /><Path t={t} stops={[[0, [0, 3, 14], [0, 1.2, 2]], [c('gusto'), [-.3, 2.1, 11.2], [-.15, 1.2, 2.8]], [d, [.3, 2.1, 10.8], [.15, 1.2, 2.8]]]} /><Roads round /><Town />
    <Person who="nena" at={[-.75, 0, 3]} t={t} face="angry" arms={her ? 'cheer' : 'hips'} shake={her ? 1 : 0} />
    <Guard at={[.75, 0, 3]} t={t} face={t < c('panoorin') ? 'think' : 'smug'} arms={t < c('panoorin') ? 'rest' : 'chin'} />
    <Person who="bata" at={[-1.35, 0, 1.7]} size={.72} t={t} face="angry" /><Person who="amo" at={[1.4, 0, 1.6]} size={.95} t={t} face="angry" arms="hips" />
  </>;
}
/** Cars going round the island, slowly. */
const ring = (a: number) => ({at: [Math.cos(a) * 2.15, 0, -Math.sin(a) * 2.15] as V, heading: a + Math.PI / 2, gone: a * 2.15});
function Slow({t, d}: P) {
  return <><Gold /><Path t={t} stops={[[0, [-7, 8, 12], [0, .4, 0]], [d * .5, [0, 6, 12], [0, .5, 0]], [d, [6, 7, 12], [0, .4, 0]]]} /><Roads round /><Town />
    <RoadCar {...ring(3.6 + t * .28)} driver={{who: 'empleyado', face: 'happy'}} />
    <RoadCar {...ring(.4 + t * .28)} color="#1F8E8A" driver={{who: 'dealer', face: 'happy'}} />
    <Person who="bata" at={[-2.5 + go(t, 0, d) * .9, 0, 1.9]} size={.75} t={t} walk={1} face="happy" />
  </>;
}
function Why({t, d, c}: P) {
  return <><Gold /><Path t={t} stops={[[0, [-1, 2.4, 10.4], [0, 1.4, 0]], [d, [.8, 2.1, 9.6], [0, 1.4, 0]]]} /><Roads /><Town />
    <TrafficLight at={[1.9, 0, -.2]} lamp={t < c('hindi') ? 'green' : 'off'} />
    <RoadCar at={[-.1, 0, .75]} driver={{who: 'empleyado', face: t < c('akala') ? 'happy' : t < c('hindi') ? 'sleep' : 'shocked'}} />
    <Person who="noa" at={[-.72, 0, 3.3]} size={.64} t={t} face="happy" arms="chin" />
  </>;
}
function Lesson({t, d, c}: P) {
  return <><Gold /><Path t={t} stops={[[0, [0, 2.4, 11.2], [0, 1.2, 1]], [c('tumingin'), [0, 2.6, 11.6], [0, 1.2, 1]], [d, [0, 13, 22], [0, 0, -2]]]} /><Roads round /><Town />
    <Person who="noa" at={[-.8, 0, 3.2]} t={t} face="happy" arms={t < c('ikaw') ? 'rest' : 'reach'} />
    <Person who="bata" at={[.75, 0, 3.2]} size={.8} t={t} face="happy" />
    <Sign at={[1.9, 0, 2.2]} text="TAWIRAN" s={.8} />
  </>;
}
export const WORLDS: Record<string, (p: P) => React.ReactElement> = {hook: Hook, stop: Stopping, light: Lights, signs: Signs, night: Dark, angry: Angry, slow: Slow, why: Why, lesson: Lesson};
