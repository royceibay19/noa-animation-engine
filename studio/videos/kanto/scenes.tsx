// The nine scenes of the road video: a barangay crossroads that became safer without its traffic light.
import React from 'react';
import {Path, go} from '../../parts/kit.tsx';
import {ramp, mix} from '../../parts/base3d.tsx';
import type {P, Stop} from '../../parts/kit.tsx';
import {Person} from '../../parts/set.tsx';
import {Gold, Night, Lamp} from '../../parts/looks.tsx';
import {Roads, TrafficLight, Sign, RoadCar} from '../../parts/props/road.tsx';
import {Cockpit} from '../../parts/props/cars.tsx';
import {House, Tricycle, Jeepney, Banderitas, Wire, Post, Cone} from '../../parts/props/brgy.tsx';
import {Sky, Birds, Motes, Rain} from '../../parts/props/sky.tsx';
import type {Weather} from '../../parts/props/sky.tsx';
import {Tree, StreetLamp} from '../../parts/props/city.tsx';
import {Palm, Banana} from '../../parts/props/nature.tsx';
import {lightAt, along} from '../../lib/traffic.ts';
import type {Lamp as Colour} from '../../lib/traffic.ts';
import {NIGHT} from '../../lib/toon.ts';
import type {Face, ArmsName} from '../../lib/rig.ts';
import type {V} from '../../parts/base3d.tsx';

// x, z, width, floors, wall, roof, shop name
const HOUSES: [number, number, number, number, string, string, string?][] = [
  [-4.4, -4.1, 3.2, 2, '#35B39A', '#B4503C', 'ALING NENA STORE'], [-8.1, -4.3, 3.4, 2, '#F2A65E', '#8E98A8'], [-12, -4.2, 3.2, 1, '#E8D48A', '#4E8A72'],
  [4.4, -4.1, 3.2, 2, '#E4735C', '#8E98A8', 'BOTIKA'], [8.1, -4.3, 3.4, 2, '#6FA8D8', '#B4503C'], [12, -4.2, 3.2, 1, '#C9A0D8', '#C8742E'],
  [-4.2, -8.6, 3, 3, '#F4D07C', '#8E98A8'], [4.2, -8.6, 3, 2, '#8FCB86', '#B4503C', 'KAINAN'], [-4.4, -13, 3.2, 2, '#A8BCE8', '#C8742E'], [4.4, -13, 3.2, 3, '#F0A0A8', '#4E8A72'],
  [-4.3, -17.6, 3.2, 3, '#7FC4C0', '#B4503C'], [4.3, -17.6, 3.2, 2, '#E8B070', '#8E98A8'], [-8.6, -10, 3.4, 2, '#D8B0A0', '#4E8A72'], [8.6, -10, 3.4, 3, '#B8CC90', '#8E98A8'],
];
/** The barangay around the corner: the same houses, posts and flags in every scene. */
function Town({t, weather = 'clear'}: {t: number; weather?: Weather}) {
  const night = weather === 'night';
  return <>
    <Sky weather={weather} t={t} />
    {HOUSES.map(([x, z, w, floors, wall, roof, shop], i) => <House key={i} at={[x, 0, z]} w={w} floors={floors} wall={wall} roof={roof} shop={shop} seed={i + 3} night={night} />)}
    {([[-7, -23], [0, -30], [7, -23], [-14, -16], [14, -16]] as const).map(([x, z], i) => <House key={'f' + i} at={[x, 0, z]} w={5} floors={3 + i % 2} wall={['#B8C4D8', '#C8B8C8', '#A8C0C8'][i % 3]} roof="#8E98A8" seed={30 + i} night={night} />)}
    {([[-2.6, -3], [2.6, -6.4], [-2.7, -11], [2.7, -15.2], [-10.5, -2.6], [10.5, -2.6]] as const).map(([x, z], i) => <Tree key={i} at={[x, 0, z]} s={1.6} seed={i + 2} />)}
    <Palm at={[2.9, 0, -2.7]} s={2.1} /><Palm at={[-6.2, 0, -6.6]} s={2.3} /><Banana at={[-2.6, 0, -6.6]} />
    {[-2.35, -8.8, -15.6].map((z, i) => <group key={z}><Post at={[2.15, 0, z]} box={i === 0} /><Post at={[-2.15, 0, z - 1.4]} /></group>)}
    {([[2.15, -2.35, -8.8], [2.15, -8.8, -15.6], [-2.15, -3.75, -10.2], [-2.15, -10.2, -17]] as const).map(([x, a, b], i) => <group key={i}>{[-.4, .4].map(o => <Wire key={o} a={[x + o, 4.7, a]} b={[x + o, 4.7, b]} />)}</group>)}
    <Wire a={[-2.15, 4.4, -3.75]} b={[2.15, 4.4, -2.35]} sag={.3} />
    <Banderitas a={[-2.6, 3.7, -3]} b={[2.6, 3.7, -6.4]} t={t} /><Banderitas a={[2.6, 3.9, -8.8]} b={[-2.6, 3.9, -11]} t={t + 2} />
    <Jeepney at={[-6.4, 0, -2.3]} color="#2F7CD8" /><Tricycle at={[4.6, 0, -2.4]} turn={-.2} />
    <StreetLamp at={[-2.3, 0, -7.6]} lit={night} />
    {!night && <><Birds t={t} /><Motes t={t} /></>}
  </>;
}
const drive = (points: [number, number][], d: number) => {const p = along(points, d); return {at: [p.x, 0, p.z] as V, heading: p.heading, gone: d};};
const EAST: [number, number][] = [[-22, .75], [22, .75]], WEST: [number, number][] = [[22, -.75], [-22, -.75]];
const Guard = (p: {at: V; t: number; face?: Face; arms?: ArmsName; size?: number; night?: boolean}) =>
  <Person who="guwardiya" wear={['vest']} at={p.at} size={p.size ?? 1.15} t={p.t} face={p.face ?? 'happy'} arms={p.arms ?? 'rest'} light={p.night ? NIGHT : undefined} />;

/** One unbroken move: from over the rooftops, down to the near miss, right up to the worried driver, and back out. */
function Hook({t, d}: P) {
  const crash = go(t, 0, d * .45), stops: Stop[] = [[0, [7, 11, 17], [0, 1, -4]], [d * .3, [1.4, 3.6, 10], [-.4, 1.4, -1]],
    [d * .6, [-1.55, 1.55, 4.3], [-1.75, 1.34, .75]], [d * .74, [-1.7, 1.5, 3.9], [-1.78, 1.34, .75]], [d, [0, 2.3, 10.5], [-.2, 1.5, -1]]];
  return <><Gold /><Path t={t} stops={stops} /><Roads /><Town t={t} />
    <TrafficLight at={[1.95, 0, -1.95]} lamp={lightAt(t, [[0, 'green'], [d * .15, 'yellow'], [d * .3, 'red']])} />
    <RoadCar {...drive(EAST, 17.4 + crash * 2.85)} driver={{who: 'empleyado', face: 'shocked'}} brake={t > d * .2} />
    <RoadCar {...drive([[.8, -14], [.8, 14]], 9.6 + crash * 2.3)} color="#139C90" plate="BRGY 7" driver={{who: 'dealer', face: 'sweat'}} brake={t > d * .2} />
    <Person who="bata" at={[1.95, 0, 2.3]} size={.8} t={t} face="sweat" />
  </>;
}
function Stopping({t, d, c}: P) {
  const failed = t >= c('pa');
  return <><Gold /><Path t={t} stops={[[0, [.5, 1.9, 9.6], [0, 1.6, 0]], [c('pa'), [.2, 1.85, 9], [0, 1.6, 0]], [d, [-.15, 1.8, 8.5], [-.02, 1.6, 0]]]} /><Roads /><Town t={t} />
    <Sign at={[.66, 0, 1.6]} text="STOP" /><Cone at={[1.0, 0, 2.4]} />
    <Guard at={[-.6, 0, 2.2]} t={t} arms={failed ? 'hips' : 'holdUp'} face={failed ? 'sweat' : 'smug'} />
    <RoadCar {...drive(WEST, 17.4 + t * 2.3)} driver={{who: 'empleyado', face: 'happy'}} />
  </>;
}
function Lights({t, d, c}: P) {
  const lamp: Colour = lightAt(t, [[0, 'red'], [c('light') + .5, 'yellow'], [c('berde'), 'green']]);
  const rush = c('nagmadali');
  return <><Gold /><Path t={t} stops={[[0, [-.4, 2, 8.6], [.1, 1.7, 0]], [rush, [-.6, 1.75, 7.4], [-.25, 1.45, .6]], [d, [1.1, 1.65, 7.6], [.75, 1.45, .6]]]} /><Roads /><Town t={t} />
    <TrafficLight at={[1.35, 0, -1.9]} lamp={lamp} />
    <RoadCar {...drive(EAST, 21.6 + go(t, rush, d) * 1.7)} driver={{who: 'dealer', face: t < rush ? 'happy' : t < c('berde') ? 'sweat' : 'smug'}} />
  </>;
}
function Signs({t, d}: P) {
  const many: [string, number, number, number, number, number][] = [['STOP', -1.1, 1.7, 1.05, .05, 0], ['BAGAL', -.42, 1.2, .95, -.08, .4], ['BAWAL', .5, 1.6, 1.1, .06, .8], ['ONE WAY', 1.15, 1.2, .95, -.05, 1.2], ['MAG-INGAT', -.95, 2.6, .7, .1, 1.7], ['TAWIRAN', 1.0, 2.5, .75, .08, 2.1], ['STOP', .05, .7, 1.45, -.03, 2.5]];
  return <><Gold /><Path t={t} stops={[[0, [-.1, 1.7, 8.8], [0, 1.9, 0]], [d, [.5, 3.4, 12.5], [0, 1.6, 0]]]} /><Roads /><Town t={t} />
    {many.map(([text, x, z, s, lean, at], i) => t >= at * d / 4.2 && <Sign key={i} at={[x, 0, z - .8]} text={text} s={s * ramp(t, at * d / 4.2, .18) || .01} lean={lean} fill={text === 'BAWAL' ? '#F4F0E4' : text === 'ONE WAY' ? '#2A64B8' : '#F7D23C'} ink={text === 'ONE WAY' ? '#FFFFFF' : text === 'BAWAL' ? '#B81E12' : '#231A10'} />)}
    <Guard at={[0, 0, 2.9]} t={t} face="smug" arms="hips" />
    <Cone at={[-1.2, 0, 3]} /><Cone at={[1.2, 0, 3]} />
  </>;
}
/** Night, in the rain: the light and the signs come down, and the island appears. */
function Dark({t, d, c}: P) {
  const gone = t >= c('rotonda');
  return <><Night /><Path t={t} stops={[[0, [-.4, 1.8, 9.6], [0, 1.8, 0]], [c('ilaw'), [0, 2.1, 9.4], [0, 1.6, 0]], [c('rotonda'), [.3, 3.4, 10.5], [0, 1.2, 0]], [d, [1.4, 7.5, 12.5], [0, .2, -.5]]]} />
    <Roads round={gone} wet /><Town t={t} weather="night" /><Rain t={t} />
    <Lamp at={[-2.3, 0, 1.9]} /><Lamp at={[2.3, 0, -1.9]} />
    {t < c('ilaw') && <TrafficLight at={[1.25, 0, 1.3]} lamp="red" />}
    {t < c('karatula') && <><Sign at={[.12, 0, 1.6]} text="STOP" /><Sign at={[.75, 0, 2.4]} text="BAWAL" fill="#F4F0E4" ink="#B81E12" s={.8} /></>}
    <Guard at={gone ? [-.62, 0, 3.6] : [-.6, 0, 2.6]} t={t} arms={t < c('lahat') ? 'reach' : 'hips'} face={t < c('lahat') ? 'think' : 'smug'} night />
  </>;
}
function Angry({t, d, c}: P) {
  const her = t >= c('nena') && t < c('panoorin'), calm = t >= c('panoorin');
  const stops: Stop[] = [[0, [0, 2.6, 12], [0, 1.4, 2]], [c('nena'), [-.2, 1.8, 10.4], [-.06, 1.5, 3]], [c('gusto'), [-.45, 1.65, 8.6], [-.4, 1.55, 3.1]],
    [c('panoorin'), [.4, 1.65, 8.8], [.38, 1.55, 3.1]], [d, [.1, 1.9, 10.8], [0, 1.45, 3]]];
  return <><Gold /><Path t={t} stops={stops} /><Roads round /><Town t={t} weather="morning" />
    <Person who="nena" at={[-.66, 0, 3.1]} size={1.12} t={t} face="angry" arms={her ? 'cheer' : 'hips'} shake={her ? 1 : 0} />
    <Guard at={[.66, 0, 3.1]} t={t} face={calm ? 'smug' : t >= c('gusto') ? 'sweat' : 'think'} arms={calm ? 'chin' : 'rest'} />
    <Person who="bata" at={[-1.5, 0, 2.2]} size={.8} t={t} face="angry" /><Person who="amo" at={[1.5, 0, 2.1]} size={1.05} t={t} face="angry" arms="hips" />
    <Person who="hacker" at={[-.1, 0, 1.9]} size={.95} t={t} face="angry" arms="cheer" shake={1} />
  </>;
}
/** Cars going round the island, slowly. */
const ring = (a: number) => ({at: [Math.cos(a) * 2.15, 0, -Math.sin(a) * 2.15] as V, heading: a + Math.PI / 2, gone: a * 2.15});
function Slow({t, d, c}: P) {
  return <><Gold /><Path t={t} stops={[[0, [-6.5, 6.5, 10.5], [0, .8, 0]], [c('kanto'), [-2.5, 2.4, 8.4], [-.6, 1.2, .8]], [c('tumatawid'), [-.6, 1.7, 8], [-1, 1.3, 1.6]], [d, [5.5, 6, 11], [0, .6, 0]]]} /><Roads round /><Town t={t} weather="morning" />
    <RoadCar {...ring(3.7 + t * .24)} driver={{who: 'empleyado', face: 'happy'}} />
    <RoadCar {...ring(.5 + t * .24)} color="#139C90" plate="BRGY 7" driver={{who: 'dealer', face: 'happy'}} />
    <Person who="bata" at={[-2.3 + go(t, 0, d) * 1.5, 0, 3.2]} size={.85} t={t} walk={1} face="happy" />
  </>;
}
/** Behind the wheel: green light, a relaxed driver, and the child they never looked for. */
function Why({t, d, c}: P) {
  const relaxed = t >= c('akala') && t < c('hindi'), shock = t >= c('hindi');
  if (relaxed) return <><Gold /><Path t={t} stops={[[c('akala'), [.55, 1.55, 3.9], [-.12, 1.35, .75]], [c('hindi'), [.2, 1.45, 3.2], [-.15, 1.35, .75]]]} /><Roads /><Town t={t} />
    <TrafficLight at={[1.35, 0, -1.9]} lamp="green" />
    <RoadCar at={[0, 0, .75]} driver={{who: 'empleyado', face: 'sleep'}} />
  </>;
  const lean = Math.sin(t * 1.3) * .012;
  return <><Gold /><Path t={t} fov={62} stops={[[0, [.8 + lean, 1.56, 6.78], [.82, 1.38, 4]], [d, [.82 + lean, 1.53, 6.7], [.82, 1.36, 4]]]} /><Roads /><Town t={t} />
    <TrafficLight at={[1.85, 0, 2]} lamp="green" />
    <Cockpit at={[.8, 0, 6]} t={t} />
    {shock && <Person who="bata" at={[mix(-1, .75, ramp(t, c('hindi'), .5)), 0, 3.6]} size={.85} t={t} walk={2} face="shocked" />}
  </>;
}
function Lesson({t, d, c}: P) {
  const careful = t < c('tumingin'), look = careful && t > c('tumingin') - 1.6 ? Math.sin(t * 5) : 0;
  return <><Gold /><Path t={t} stops={[[0, [-.5, 1.7, 9.4], [0, 1.45, 2]], [c('ikaw'), [0, 1.6, 8], [0, 1.45, 3]], [c('tumingin'), [.3, 1.7, 8.4], [0, 1.45, 3]], [d, [0, 12, 21], [0, 0, -3]]]} /><Roads round /><Town t={t} />
    <Person who="noa" at={[-.62, 0, 3.2]} size={1.12} t={t} face="happy" arms={t < c('ikaw') ? 'rest' : 'reach'} />
    <Person who="bata" at={[.66, 0, 3.3]} size={.85} t={t} keys={[{at: 0, face: careful ? 'think' : 'happy', look}]} />
    <Sign at={[1.55, 0, 2.2]} text="TAWIRAN" s={.8} />
  </>;
}
export const WORLDS: Record<string, (p: P) => React.ReactElement> = {hook: Hook, stop: Stopping, light: Lights, signs: Signs, night: Dark, angry: Angry, slow: Slow, why: Why, lesson: Lesson};
