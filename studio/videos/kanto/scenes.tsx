// The nine scenes of the road video: a barangay crossroads that became safer without its traffic light.
import React from 'react';
import {Path, go} from '../../parts/kit.tsx';
import type {P, Stop, Key} from '../../parts/kit.tsx';
import {ramp, mix} from '../../parts/base3d.tsx';
import {Person} from '../../parts/set.tsx';
import {Gold, Night, Lamp} from '../../parts/looks.tsx';
import {Film} from '../../parts/film.tsx';
import {Lines} from '../../parts/props/base.tsx';
import {Roads, TrafficLight, Sign, RoadCar} from '../../parts/props/road.tsx';
import {Cockpit} from '../../parts/props/cars.tsx';
import {House, Tricycle, Jeepney, Banderitas, Wire, Post, Cone} from '../../parts/props/brgy.tsx';
import {Sky, Birds, Motes, Rain} from '../../parts/props/sky.tsx';
import type {Weather} from '../../parts/props/sky.tsx';
import {LeafTree, FallingLeaves, Traffic, Walkers, Dust, Skid, Shock} from '../../parts/props/life.tsx';
import {StreetLamp} from '../../parts/props/city.tsx';
import {Palm, Banana} from '../../parts/props/nature.tsx';
import {lightAt, along} from '../../lib/traffic.ts';
import type {Lamp as Colour} from '../../lib/traffic.ts';
import {NIGHT, GOLDEN} from '../../lib/toon.ts';
import type {V} from '../../parts/base3d.tsx';

// x, z, width, floors, wall, roof, shop name
const HOUSES: [number, number, number, number, string, string, string?][] = [
  [-4.4, -4.1, 3.2, 2, '#35B39A', '#B4503C', 'ALING NENA STORE'], [-8.1, -4.3, 3.4, 2, '#F2A65E', '#8E98A8'], [-12, -4.2, 3.2, 1, '#E8D48A', '#4E8A72'],
  [4.4, -4.1, 3.2, 2, '#E4735C', '#8E98A8', 'BOTIKA'], [8.1, -4.3, 3.4, 2, '#6FA8D8', '#B4503C'], [12, -4.2, 3.2, 1, '#C9A0D8', '#C8742E'],
  [-4.2, -8.6, 3, 3, '#F4D07C', '#8E98A8'], [4.2, -8.6, 3, 2, '#8FCB86', '#B4503C', 'KAINAN'], [-4.4, -13, 3.2, 2, '#A8BCE8', '#C8742E'], [4.4, -13, 3.2, 3, '#F0A0A8', '#4E8A72'],
  [-4.3, -17.6, 3.2, 3, '#7FC4C0', '#B4503C'], [4.3, -17.6, 3.2, 2, '#E8B070', '#8E98A8'], [-8.6, -10, 3.4, 2, '#D8B0A0', '#4E8A72'], [8.6, -10, 3.4, 3, '#B8CC90', '#8E98A8'],
];
/** The barangay around the corner: the same houses in every scene, with its people and traffic going about. */
function Town({t, weather = 'clear', dof = 1, traffic = true}: {t: number; weather?: Weather; dof?: number; traffic?: boolean}) {
  const night = weather === 'night';
  return <>
    <Film bloom={night ? .7 : .28} threshold={night ? .88 : .95} dof={dof} />
    <Sky weather={weather} t={t} />
    {HOUSES.map(([x, z, w, floors, wall, roof, shop], i) => <House key={i} at={[x, 0, z]} w={w} floors={floors} wall={wall} roof={roof} shop={shop} seed={i + 3} night={night} />)}
    {([[-7, -23], [0, -30], [7, -23], [-14, -16], [14, -16]] as const).map(([x, z], i) => <House key={'f' + i} at={[x, 0, z]} w={5} floors={3 + i % 2} wall={['#B8C4D8', '#C8B8C8', '#A8C0C8'][i % 3]} roof="#8E98A8" seed={30 + i} night={night} />)}
    {([[-2.7, -3], [2.6, -6.4], [-2.7, -11], [2.7, -15.2], [-10.5, -2.6], [10.5, -2.6]] as const).map(([x, z], i) => <LeafTree key={i} at={[x, 0, z]} s={1.15} seed={i + 2} t={t} />)}
    <Palm at={[2.9, 0, -2.7]} s={2.1} /><Palm at={[-6.2, 0, -6.6]} s={2.3} /><Banana at={[-2.6, 0, -6.6]} />
    {[-2.35, -8.8, -15.6].map((z, i) => <group key={z}><Post at={[2.15, 0, z]} box={i === 0} /><Post at={[-2.15, 0, z - 1.4]} /></group>)}
    {([[2.15, -2.35, -8.8], [2.15, -8.8, -15.6], [-2.15, -3.75, -10.2], [-2.15, -10.2, -17]] as const).map(([x, a, b], i) => <group key={i}>{[-.4, .4].map(o => <Wire key={o} a={[x + o, 4.7, a]} b={[x + o, 4.7, b]} />)}</group>)}
    <Wire a={[-2.15, 4.4, -3.75]} b={[2.15, 4.4, -2.35]} sag={.3} />
    <Banderitas a={[-2.6, 3.7, -3]} b={[2.6, 3.7, -6.4]} t={t} /><Banderitas a={[2.6, 3.9, -8.8]} b={[-2.6, 3.9, -11]} t={t + 2} />
    <Jeepney at={[-6.4, 0, -2.3]} color="#2F7CD8" /><Tricycle at={[4.6, 0, -2.4]} turn={-.2} />
    <StreetLamp at={[-2.3, 0, -7.6]} lit={night} />
    {traffic && <Traffic t={t} />}
    <Walkers t={t} light={night ? NIGHT : GOLDEN} />
    {!night && <><Birds t={t} /><Motes t={t} /><FallingLeaves t={t} /></>}
  </>;
}
const drive = (points: [number, number][], d: number) => {const p = along(points, d); return {at: [p.x, 0, p.z] as V, heading: p.heading, gone: d};};
const EAST: [number, number][] = [[-22, .75], [22, .75]], WEST: [number, number][] = [[22, -.75], [-22, -.75]];
/** One of the cast, lit by the late sun, with a list of what they do and when. */
const Actor = ({night, size = 1.15, ...p}: {who: 'noa' | 'nena' | 'bata' | 'guwardiya' | 'amo' | 'hacker'; at: V; t: number; keys: Key[]; size?: number; walk?: number; shake?: number; hop?: number; night?: boolean}) =>
  <Person {...p} size={size} wear={p.who === 'guwardiya' ? ['vest'] : []} light={night ? NIGHT : GOLDEN} />;
/** A jump that starts at `from`. */
const hopAt = (t: number, from: number, high = .38) => t > from && t < from + .4 ? Math.sin((t - from) / .4 * Math.PI) * high : 0;

/** One unbroken move: from over the rooftops, down to the near miss, right up to the worried driver, and back out. */
function Hook({t, d}: P) {
  const brake = d * .2, stop = d * .45, crash = go(t, 0, stop), ease = 1 - (1 - crash) ** 2, red = drive(EAST, 17.4 + ease * 2.85);
  const stops: Stop[] = [[0, [8, 13, 19], [0, .5, -5]], [d * .28, [1.6, 3.8, 10.5], [-.4, 1.4, -1]], [d * .42, [.8, 1.5, 7], [-.9, 1.2, 0]],
    [d * .6, [-1.55, 1.55, 4.3], [-1.75, 1.34, .75]], [d * .74, [-1.72, 1.48, 3.8], [-1.8, 1.34, .75]], [d * .9, [-.2, 2.2, 9.6], [-.2, 1.5, -1]], [d, [0, 2.3, 10.5], [-.2, 1.5, -1]]];
  return <><Gold /><Path t={t} stops={stops} shake={stop} /><Roads /><Town t={t} />
    <TrafficLight at={[1.95, 0, -1.95]} lamp={lightAt(t, [[0, 'green'], [d * .12, 'yellow'], [brake, 'red']])} />
    {t > brake && <Skid x0={-3.6} x1={red.at[0] - .9} z={.75} />}
    <RoadCar {...red} driver={{who: 'empleyado', face: t < brake ? 'happy' : t < d * .8 ? 'shocked' : 'sweat'}} brake={t > brake} />
    <RoadCar {...drive([[.8, -14], [.8, 14]], 9.6 + ease * 2.3)} color="#139C90" plate="BRGY 7" driver={{who: 'dealer', face: t < brake ? 'happy' : 'sweat'}} brake={t > brake} />
    <Dust at={[red.at[0] + 1.2, 0, 1.4]} t={t} from={stop - .12} size={1.5} />
    <Dust at={[.8, 0, -.5]} t={t} from={stop - .1} size={1.3} />
    <Actor who="bata" at={[1.95, 0, 2.3]} size={.85} t={t} hop={hopAt(t, stop)}
      keys={[{at: 0, face: 'happy'}, {at: brake, face: 'shocked', arms: 'cheer', lean: -6}, {at: stop + .6, face: 'sweat', arms: 'chin', lean: 0}]} />
    <Shock at={[1.95, 2.35, 2.3]} t={t} from={brake} />
  </>;
}
function Stopping({t, d, c}: P) {
  const hit = .3, pa = c('pa'), drop = 1 - ramp(t, 0, hit);
  return <><Gold /><Path t={t} stops={[[0, [1.6, 1.3, 7.4], [.3, 1.7, 0]], [hit + .5, [.5, 1.9, 9.4], [0, 1.6, 0]], [pa - .3, [.3, 1.9, 9.2], [0, 1.6, 0]], [pa + .35, [-.55, 1.6, 7.2], [-.4, 1.6, 1]], [d, [-.2, 1.8, 8.4], [-.02, 1.6, 0]]]} shake={hit} /><Roads /><Town t={t} />
    <Sign at={[.66, drop * 4, 1.6]} text="STOP" /><Dust at={[.66, 0, 1.6]} t={t} from={hit} size={1} />
    <Cone at={[1.0, 0, 2.4]} />
    <Actor who="guwardiya" at={[-.6, 0, 2.2]} t={t} hop={hopAt(t, pa, .4)}
      keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: hit + .3, face: 'smug', arms: 'holdUp', tilt: -6}, {at: pa, face: 'shocked', arms: 'cheer', look: 1, lean: -8}, {at: pa + .8, face: 'sweat', arms: 'hips', look: 0, lean: 0}]} />
    <RoadCar {...drive(WEST, 17.4 + t * 2.3 + go(t, pa - .2, pa + .6) * 2)} driver={{who: 'empleyado', face: 'happy'}} />
    <Dust at={[-1.2 + (pa - t) * 3, 0, -.4]} t={t} from={pa - .1} size={1.4} />
    <Shock at={[-.6, 2.75, 2.2]} t={t} from={pa} />
  </>;
}
function Lights({t, d, c}: P) {
  const lamp: Colour = lightAt(t, [[0, 'red'], [c('light') + .5, 'yellow'], [c('berde'), 'green']]);
  const rush = c('nagmadali'), far = go(t, rush, d), car = drive(EAST, 21.6 + far * far * 3.4);
  return <><Gold /><Path t={t} stops={[[0, [-.4, 2, 8.6], [.1, 1.7, 0]], [c('light') + .3, [.3, 2.6, 9.2], [.2, 2, -.4]], [rush, [-.6, 1.75, 7.4], [-.25, 1.45, .6]], [c('berde'), [-.3, 1.2, 6], [.2, 1.3, .7]], [d, [1.9, 1.7, 8], [1.5, 1.4, .6]]]} shake={c('berde')} /><Roads /><Town t={t} />
    <TrafficLight at={[1.35, 0, -1.9]} lamp={lamp} />
    {t > c('berde') && <Skid x0={-.6} x1={car.at[0] - .9} z={.75} />}
    <RoadCar {...car} driver={{who: 'dealer', face: t < rush ? 'happy' : t < c('berde') ? 'sweat' : 'smug', wear: t >= c('berde') ? ['shades'] : []}} />
    <Dust at={[car.at[0] - 1.6, 0, 1.3]} t={t} from={c('berde')} size={1.5} color="#D8D0D8" />
    <Dust at={[car.at[0] - 1.6, 0, 1.3]} t={t} from={c('berde') + .4} size={1.1} color="#D8D0D8" />
    <Shock at={[car.at[0] - .2, 2.3, 1.2]} t={t} from={rush} />
  </>;
}
function Signs({t, d}: P) {
  const many: [string, number, number, number, number, number][] = [['STOP', -1.1, 1.7, 1.05, .05, 0], ['BAGAL', -.42, 1.2, .95, -.08, .4], ['BAWAL', .5, 1.6, 1.1, .06, .8], ['ONE WAY', 1.15, 1.2, .95, -.05, 1.2], ['MAG-INGAT', -.95, 2.6, .7, .1, 1.7], ['TAWIRAN', 1.0, 2.5, .75, .08, 2.1], ['STOP', .05, .7, 1.45, -.03, 2.5]];
  const when = (at: number) => at * d / 4.2, last = [...many].reverse().find(m => t >= when(m[5]) + .2);
  return <><Gold /><Path t={t} stops={[[0, [-.6, 1.2, 7.8], [-.2, 2, 0]], [when(1.2), [.2, 1.8, 9.2], [0, 1.9, 0]], [d, [-.3, 3.5, 12.8], [0, 1.6, 0]]]} shake={last ? when(last[5]) + .2 : 0} /><Roads /><Town t={t} />
    {many.map(([text, x, z, s, lean, at], i) => t >= when(at) && <group key={i}>
      <Sign at={[x, (1 - go(t, when(at), when(at) + .2) ** 2) * 4.5, z - .8]} text={text} s={s} lean={lean} fill={text === 'BAWAL' ? '#F4F0E4' : text === 'ONE WAY' ? '#2A64B8' : '#F7D23C'} ink={text === 'ONE WAY' ? '#FFFFFF' : text === 'BAWAL' ? '#B81E12' : '#231A10'} />
      <Dust at={[x, 0, z - .8]} t={t} from={when(at) + .2} size={.8} />
    </group>)}
    <Actor who="guwardiya" at={[0, 0, 2.9]} t={t} keys={[{at: 0, face: 'smug', arms: 'hips'}, {at: when(1.2), face: 'happy', arms: 'cheer'}, {at: when(2.5), face: 'shocked', arms: 'rest', look: -1}, {at: when(3.2), face: 'sweat', arms: 'chin', look: 1}]} />
    <Cone at={[-1.2, 0, 3]} /><Cone at={[1.2, 0, 3]} />
  </>;
}
/** Night, in the rain: the light and the signs fly away, and the island appears. */
function Dark({t, d, c}: P) {
  const round = c('rotonda'), gone = t >= round;
  const away = (from: number) => Math.max(0, t - from);
  const [a, b, e] = [away(c('ilaw')), away(c('karatula')), away(c('karatula') + .25)];
  return <><Night /><Path t={t} stops={[[0, [-.9, 1.3, 7.6], [-.2, 1.9, 0]], [c('ilaw'), [0, 2.1, 9.4], [0, 1.9, 0]], [round - .3, [.8, 1.8, 8.6], [0, 1.6, 0]], [round + .5, [.3, 4.2, 10.5], [0, .8, 0]], [d, [3, 7.5, 12], [0, .2, -.5]]]} shake={round} />
    <Roads round={gone} wet /><Town t={t} weather="night" traffic={false} /><Rain t={t} />
    <Lamp at={[-2.3, 0, 1.9]} /><Lamp at={[2.3, 0, -1.9]} />
    {a < .7 && <group position={[1.25 + a * 4, a * a * 14, 1.3]} rotation={[0, 0, -a * 3]}><TrafficLight at={[0, 0, 0]} lamp={t % .4 < .2 ? 'red' : 'off'} /></group>}
    {b < .7 && <group position={[.12 - b * 4, b * b * 9 + b * 3, 1.6]} rotation={[0, 0, b * 7]}><Sign at={[0, 0, 0]} text="STOP" /></group>}
    {e < .7 && <group position={[.75 + e * 5, e * 8, 2.4]} rotation={[0, 0, -e * 8]}><Sign at={[0, 0, 0]} text="BAWAL" fill="#F4F0E4" ink="#B81E12" s={.8} /></group>}
    <Dust at={[0, 0, 1.2]} t={t} from={round} size={2.6} color="#B8B4E0" /><Dust at={[-1.2, 0, 0]} t={t} from={round + .08} size={1.8} color="#B8B4E0" />
    <Actor who="guwardiya" night at={gone ? [-.62, 0, 3.6] : [-.6, 0, 2.6]} t={t} hop={hopAt(t, round, .35)}
      keys={[{at: 0, face: 'think', arms: 'chin'}, {at: c('tinanggal'), face: 'angry', arms: 'reach', lean: -7}, {at: c('lahat'), face: 'happy', arms: 'cheer', lean: 0}, {at: round + .6, face: 'smug', arms: 'hips'}]} />
  </>;
}
function Angry({t, d, c}: P) {
  const nena = c('nena'), gusto = c('gusto'), calm = c('panoorin');
  const stops: Stop[] = [[0, [1.5, 2.8, 13], [0, 1.4, 2]], [nena, [-.2, 1.8, 10.4], [-.06, 1.5, 3]], [gusto - .15, [-.3, 1.7, 9.8], [-.2, 1.5, 3]], [gusto + .3, [-.66, 1.55, 7.8], [-.55, 1.65, 3.1]],
    [calm - .1, [-.6, 1.55, 7.4], [-.55, 1.65, 3.1]], [calm + .4, [.62, 1.5, 7.8], [.5, 1.6, 3.1]], [d, [.1, 1.9, 10.8], [0, 1.45, 3]]];
  return <><Gold /><Path t={t} stops={stops} shake={gusto} /><Roads round /><Town t={t} weather="morning" />
    <Actor who="nena" at={[-.66, 0, 3.1]} size={1.12} t={t} shake={t >= nena && t < calm ? 1 : 0}
      keys={[{at: 0, face: 'angry', arms: 'hips', lean: 4}, {at: nena, face: 'angry', arms: 'cheer', lean: 9}, {at: gusto, face: 'shocked', arms: 'reach', tilt: 7}, {at: gusto + .7, face: 'angry', arms: 'hips'}, {at: calm, face: 'think', arms: 'chin', lean: 0, tilt: 0, look: 1}]} />
    <Shock at={[-.66, 2.7, 3.1]} t={t} from={nena} mark="!!" />
    <Actor who="guwardiya" at={[.66, 0, 3.1]} t={t}
      keys={[{at: 0, face: 'happy', arms: 'rest'}, {at: nena, face: 'shocked', lean: 7, look: -1}, {at: gusto, face: 'sweat', arms: 'cup'}, {at: calm, face: 'smug', arms: 'reach', lean: -4, look: 0}]} />
    <Actor who="bata" at={[-1.5, 0, 2.2]} size={.8} t={t} keys={[{at: 0, face: 'angry', arms: 'hips'}, {at: calm + .4, face: 'think', arms: 'chin', look: 1}]} />
    <Actor who="amo" at={[1.5, 0, 2.1]} size={1.05} t={t} keys={[{at: 0, face: 'angry', arms: 'hips'}, {at: nena + .3, arms: 'cheer'}, {at: calm + .3, face: 'think', arms: 'chin', look: -1}]} />
    <Actor who="hacker" at={[-.1, 0, 1.9]} size={.95} t={t} shake={t < calm ? 1 : 0} keys={[{at: 0, face: 'angry', arms: 'cheer'}, {at: calm + .2, face: 'think', arms: 'rest', look: 1}]} />
  </>;
}
/** Cars going round the island, slowly. */
const ring = (a: number) => ({at: [Math.cos(a) * 2.15, 0, -Math.sin(a) * 2.15] as V, heading: a + Math.PI / 2, gone: a * 2.15});
function Slow({t, d, c}: P) {
  const nod = c('tumatawid'), child: V = [-2.3 + go(t, 0, d) * 1.6, 0, 3.2];
  return <><Gold /><Path t={t} stops={[[0, [-7.5, 7.5, 11.5], [0, .8, 0]], [c('kanto'), [-2.5, 2.2, 8.2], [-.6, 1.2, .8]], [nod, [-.6, 1.6, 7.6], [-1, 1.3, 1.6]], [c('kumaunti'), [1.8, 2.2, 9], [0, 1.2, 1]], [d, [6, 6.5, 11.5], [0, .6, 0]]]} /><Roads round /><Town t={t} weather="morning" />
    <RoadCar {...ring(3.7 + t * .24)} driver={{who: 'empleyado', face: t > nod ? 'laugh' : 'think'}} brake />
    <RoadCar {...ring(.5 + t * .24)} color="#139C90" plate="BRGY 7" driver={{who: 'dealer', face: 'happy'}} />
    <RoadCar {...ring(2.1 + t * .24)} color="#E8A020" plate="TRB 9" driver={{who: 'amo', face: 'happy'}} />
    <Actor who="bata" at={child} size={.85} t={t} walk={t * 2.2} keys={[{at: 0, face: 'happy'}, {at: nod, face: 'laugh', arms: 'cheer', look: 1}, {at: nod + 1.2, face: 'happy', arms: 'rest'}]} />
    <Actor who="nena" at={[-2.6, 0, 2.3]} size={.95} t={t} keys={[{at: 0, face: 'think', arms: 'chin'}, {at: c('kumaunti'), face: 'shocked', arms: 'rest'}, {at: c('kumaunti') + .9, face: 'laugh', arms: 'cheer'}]} />
    <Shock at={[child[0], 2.4, child[2]]} t={t} from={nod} mark="♥" />
  </>;
}
/** Behind the wheel: green light, a relaxed driver, and the child they never looked for. */
function Why({t, d, c}: P) {
  const relax = c('akala'), child = c('hindi');
  if (t >= relax && t < child) return <><Gold /><Path t={t} stops={[[relax, [.55, 1.55, 3.9], [-.12, 1.35, .75]], [child, [0, 1.42, 2.9], [-.15, 1.38, .75]]]} /><Roads /><Town t={t} />
    <TrafficLight at={[1.35, 0, -1.9]} lamp="green" />
    <RoadCar at={[0, Math.sin(t * 9) * .008, .75]} gone={t * 3} driver={{who: 'empleyado', face: t < relax + .5 ? 'smug' : 'sleep'}} />
  </>;
  const lean = Math.sin(t * 1.3) * .012, stop = child + .45, lurch = ramp(t, child, .35) * .18;
  return <><Gold /><Path t={t} fov={62} shake={stop} stops={[[0, [.8 + lean, 1.58, 6.86], [.82, 1.4, 4]], [relax, [.8, 1.54, 6.72], [.82, 1.37, 4]], [child, [.8, 1.54, 6.72], [.82, 1.37, 4]], [stop, [.8, 1.5, 6.55], [.8, 1.25, 4]], [d, [.82, 1.52, 6.6], [.8, 1.3, 4]]]} /><Roads /><Town t={t} dof={0} />
    <TrafficLight at={[1.85, 0, 2]} lamp="green" />
    <Cockpit at={[.8, -lurch * .2, 6 - lurch]} t={t} />
    {t >= child && <Actor who="bata" at={[mix(-1.4, .75, ramp(t, child, .5)), 0, 3.6]} size={.85} t={t} walk={t < stop ? t * 3 : undefined} keys={[{at: 0, face: 'happy'}, {at: child + .35, face: 'shocked', arms: 'cheer'}]} />}
    <Shock at={[.75, 2.35, 3.6]} t={t} from={stop} mark="!!!" />
  </>;
}
function Lesson({t, d, c}: P) {
  const look = c('tumingin') - 1.8, safe = c('tumingin');
  const cross = go(t, safe + .5, d);
  return <><Gold /><Path t={t} stops={[[0, [-.5, 1.7, 9.4], [0, 1.45, 2]], [c('aral'), [.2, 1.55, 8.4], [-.1, 1.5, 3]], [c('ikaw'), [-.6, 1.55, 7.6], [-.5, 1.6, 3]], [look, [.6, 1.6, 7.6], [.5, 1.3, 3]], [safe, [.3, 1.8, 8.6], [0, 1.45, 3]], [d, [0, 12, 21], [0, 0, -3]]]} /><Roads round /><Town t={t} />
    <Actor who="noa" at={[-.62, 0, 3.2]} size={1.12} t={t} keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: c('aral'), face: 'think', arms: 'chin'}, {at: c('ikaw'), face: 'smug', arms: 'reach', lean: 6}, {at: safe, face: 'laugh', arms: 'cheer', lean: 0}]} />
    <Actor who="bata" at={[.66, 0, 3.3 - cross * 2.4]} size={.85} t={t} walk={cross > 0 ? t * 2.2 : undefined}
      keys={[{at: 0, face: 'think'}, {at: look, look: -1, tilt: -8}, {at: look + .5, look: 1, tilt: 8}, {at: look + 1, look: -1, tilt: -8}, {at: look + 1.5, look: 0, tilt: 0}, {at: safe, face: 'laugh', arms: 'cheer'}]} />
    <Sign at={[1.55, 0, 2.2]} text="TAWIRAN" s={.8} />
  </>;
}
const real = (World: (p: P) => React.ReactElement) => (p: P) => <Lines.Provider value={false}><World {...p} /></Lines.Provider>;
export const WORLDS: Record<string, (p: P) => React.ReactElement> = {hook: real(Hook), stop: real(Stopping), light: real(Lights), signs: real(Signs), night: real(Dark), angry: real(Angry), slow: real(Slow), why: real(Why), lesson: real(Lesson)};
