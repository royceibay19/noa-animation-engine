// The ten scenes of the balut video. `t` is the time inside the scene, `c(name)` the time a word is said.
import React from 'react';
import {Box, Rod, Card, Person, Glow, Cloud, Fly, flyAt, Air, Ground, Ball, Basket, Hut, Palm, Lamp, Room} from './world.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import {Counter, Water, Banana, Grass, Rocks, Jar, Sack, Crate, Fence, Washing, Horizon, Egg, Motes, DuckEgg, Hammer, Husk} from './props.tsx';
import {weave, thatch, tiled} from './tex.ts';
import type {V} from '../v58-bananacue/kit.tsx';
import {NIGHT} from './toon.ts';
import {candled, egg, broken, duck, cross, check, question, glass, snow, ball, sign, shout, feather, swoosh, zing} from './art.ts';
import {pose, handWorld} from './rig.ts';
import {onScreen} from './frame.ts';
import type {Stop} from './world.tsx';
import type {Key, How as Moves} from './rig.ts';

export type P = {t: number; d: number; c: (name: string) => number};

/** Something that bounces into the picture at time `at`. */
const Pop = ({t, at, until = 999, where, children}: {t: number; at: number; until?: number; where: V; children: React.ReactNode}) => {
  if (t < at || t >= until) return null;
  const u = Math.min(1, (t - at) / .28), s = u < 1 ? Math.sin(u * Math.PI * .7) / Math.sin(Math.PI * .7) : 1;
  return <group position={where} scale={Math.max(.05, s)}>{children}</group>;
};
const here: V = [0, 0, 0];
/** A big sign held in front of the camera, so no camera move can cut it off. */
const Banner = ({t, at, until, stops, svg, y = .66, share = .7}: {t: number; at: number; until?: number; stops: Stop[]; svg: string; y?: number; share?: number}) => {
  const cam = flyAt(t, stops), spot = onScreen(cam.pos, cam.look, 0, y, share);
  return <group position={spot.at} rotation={spot.turn}><Pop t={t} at={at} until={until} where={here}><Card svg={svg} at={here} s={spot.width / .627} /></Pop></group>;
};
const jump = (t: number, at: number, high = .18) => Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - at) / .4)) * Math.PI)) * high;
/** 0 to 1, evenly, between two times. */
const go = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / Math.max(.001, b - a)));
/** Where one of his hands is right now, so a thing can be put in it. */
const grip = (keys: Key[], t: number, at: V, size = 1, hand: 'l' | 'r' = 'l', how: Moves = {}): V => handWorld(at, size, pose(keys, t, how), hand);
/** Little clouds kicked up behind walking feet. */
const Dust = ({t, at, dir = 1, color = '#EAD2AE'}: {t: number; at: V; dir?: number; color?: string}) =>
  <>{[0, 1, 2].map(i => {const u = (t * 2.2 + i / 3) % 1; return <Cloud key={i} at={[at[0] + dir * (.2 + u * .45), at[1] + .05 + u * .12, at[2] + .1]} size={.1 + u * .2} color={color} strength={.75 * (1 - u)} />;})}</>;
/** Something bursting out from a point and falling. */
const Burst = ({t, at, from, svg, n = 9, s = .2}: {t: number; at: number; from: V; svg: string; n?: number; s?: number}) => {
  const u = t - at;
  if (u < 0 || u > 1) return null;
  return <>{Array.from({length: n}, (_, i) => {const a = i * 2.4, v = .5 + (i % 3) * .3;
    return <Card key={i} svg={svg} at={[from[0] + Math.cos(a) * v * u, from[1] + Math.abs(Math.sin(a)) * v * 1.9 * u - u * u * 1.3, from[2] + i * .005]} s={s} turn={i + u * 7} opacity={1 - u * u} />;})}</>;
};

// ---------------------------------------------------------------- 1. he takes the egg from under the duck's nose
export function Hook({t, c, d}: P) {
  const grab = ramp(t, c('itlog') - .05, .35), arrive = c('itlog') - .35;
  const x = mix(1.15, .34, go(t, 0, arrive));
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'chin', lean: -9, look: -.9}, {at: arrive, arms: 'reach', lean: -19, face: 'think'},
    {at: c('itlog') - .05, arms: 'holdUp', lean: 0, face: 'laugh', look: 0}, {at: c('sinadya'), face: 'think', tilt: -9, look: -.7},
    {at: c('huwag'), face: 'smug', tilt: 7, lean: 6, look: 0}, {at: c('mapisa'), face: 'laugh', tilt: -6, lean: -4}];
  const walking = t < arrive ? t * 4.2 : undefined;
  const hand = grip(keys, t, [x, 0, 0]);
  const from: V = [-.3, .3, .62];
  const eggAt = from.map((v, i) => mix(v, hand[i] + (i === 1 ? .1 : 0), grab) + (i === 1 ? Math.sin(Math.PI * grab) * .25 : 0)) as V;
  return <>
    <Fly t={t} stops={[[0, [-.55, .75, 2.2], [-.55, .4, .4]], [.35, [-.55, .75, 2.2], [-.55, .4, .4]], [c('itik'), [0, 1.65, 4.9], [-.05, 1.05, 0]],
      [c('huwag') - .35, [0, 1.65, 4.9], [-.05, 1.05, 0]], [c('huwag') + .25, [.05, 1.55, 4], [.05, 1.35, 0]], [d, [.07, 1.55, 3.6], [.07, 1.37, 0]]]} />
    <Air mood="morning" />
    <Ground color="#A56E42" />
    <Water at={[0, .008, -5.5]} size={[60, 5]} mood="morning" />
    <Water at={[1.15, .008, .55]} size={[1.1, .5]} mood="morning" round />
    <Fence from={-3.6} to={3.6} z={-2.4} h={.62} />
    <Banana at={[-1.35, 0, -1.7]} s={1.15} /><Banana at={[1.75, 0, -2.0]} s={1.3} /><Banana at={[-2.5, 0, -1.2]} />
    <Washing at={[1.05, 0, -2.9]} t={t} />
    <Grass n={90} seed={4} spread={6} clear={1.1} /><Rocks n={28} seed={12} />
    <Jar at={[1.05, 0, -1.2]} s={1.2} /><Jar at={[1.38, 0, -1.0]} s={.85} color="#8A6A4A" /><Sack at={[-1.25, 0, -.8]} turn={.4} />
    <Egg at={[-.78, .2, .62]} scale={[.07, .095, .07]} /><Egg at={[-.62, .19, .72]} scale={[.065, .088, .065]} color="#D3E0CE" turn={[0, 0, .5]} />
    <Horizon t={t} />
    <Glow at={[-3.6, 3.4, -10]} size={7} color="#FFE2A8" strength={.65} />
    <Motes t={t} n={22} />
    <Palm at={[-2.2, 0, -3]} s={1.4} /><Palm at={[1.9, 0, -3.4]} s={1.7} />
    <Hut at={[2.5, 0, -9.5]} wall="#E8C170" roof="#B5523B" s={1.6} /><Hut at={[-3, 0, -10]} wall="#7FB7B0" roof="#7A4A2C" s={1.4} />
    <Cloud at={[-3, 5.4, -12]} size={3} /><Cloud at={[3.5, 6.6, -14]} size={3.6} />
    {/* the nest */}
    <mesh position={[-.55, .07, .35]} castShadow receiveShadow><cylinderGeometry args={[.55, .48, .14, 36]} /><meshStandardMaterial color="#F0C868" map={tiled(thatch(), 5, 1)} bumpMap={tiled(thatch(), 5, 1)} bumpScale={5} /></mesh>
    <mesh position={[-.55, .15, .35]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[.47, .07, 10, 40]} /><meshStandardMaterial color="#D8AC4C" map={tiled(thatch(), 8, 1)} bumpMap={tiled(thatch(), 8, 1)} bumpScale={6} /></mesh>
    {Array.from({length: 26}, (_, i) => <Box key={i} at={[-.55 + Math.cos(i * 2.4) * (.3 + (i % 3) * .1), .15, .35 + Math.sin(i * 2.4) * (.3 + (i % 3) * .1)]} size={[.28, .018, .025]} color={i % 2 ? '#E8C874' : '#BC9440'} turn={[0, i * 1.7, 0]} />)}
    <Card svg={duck(t >= c('itlog') + .1)} at={[-.78, .62 + jump(t, c('itlog') + .1, .3), .2]} s={1.15} turn={t > c('itlog') ? Math.sin(t * 22) * .05 : 0} shadow />
    <Person who="magbabalut" keys={keys} walk={walking} at={[x, 0, 0]} t={t} />
    {walking !== undefined && <Dust t={t} at={[x, 0, 0]} />}
    <Burst t={t} at={c('itlog') + .1} from={[-.7, .65, .5]} svg={feather} n={11} />
    <DuckEgg at={eggAt} w={.22} />
    <Pop t={t} at={c('itlog') + .15} until={c('sinadya')} where={[-.52, 1.45, .35]}><Card svg={shout('KWAK!')} at={here} s={.72} turn={-.12} /></Pop>
    {/* what will not happen: the egg hatching */}
    <Pop t={t} at={c('huwag')} where={[-.28, 1.9, .3]}><Card svg={egg({inside: 'chick'})} at={here} s={.55} /></Pop>
    <Pop t={t} at={c('mapisa')} where={[-.28, 1.9, .4]}><Card svg={cross} at={here} s={.75} /></Pop>
  </>;
}

// ---------------------------------------------------------------- 2. Pateros, the town of balut
const HUTS = Array.from({length: 34}, (_, i) => {
  const col = i % 6, row = Math.floor(i / 6);
  return {x: -5.6 + col * 2.15 + ((i * 37) % 7) / 10 - .3, z: -3.4 - row * 2.1 - ((i * 13) % 5) / 10, order: (i * 17) % 34};
});
const KEPT = [8, 9];
export function Pateros({t, c, d}: P) {
  const many = c('isandaan') - .6, gone = c('dalawa') - .1, dim = ramp(t, c('noong'), 1.6);
  const stop = c('pateros') - .15, x = mix(1.5, .35, go(t, 0, stop));
  const keys: Key[] = [{at: 0, face: 'happy'}, {at: c('pateros'), arms: 'reach', look: -.7, lean: -6}, {at: c('balut'), arms: 'cheer', face: 'laugh', look: 0, lean: 0},
    {at: c('dati') - .1, arms: 'hips', face: 'smug'}, {at: c('noong'), arms: 'chin', face: 'think', look: .5}, {at: c('dalawa'), arms: 'rest', face: 'sweat', look: 0, tilt: 8},
    {at: c('natira'), arms: 'cheer', face: 'shocked', tilt: 0}];
  const stops: Stop[] = [[0, [0, 1.55, 4.3], [0, 1.15, 0]], [c('pateros') - .2, [0, 1.8, 5.2], [0, 1.2, -.5]], [c('dati') + .3, [0, 11, 9.5], [0, .2, -6]],
    [c('noong'), [1.2, 12, 10], [0, .2, -6.5]], [c('dalawa') + .5, [-.2, 7.5, 4.8], [-.2, .5, -6]], [d, [-.2, 5.8, 2.6], [-.2, .8, -5.6]]];
  return <>
    <Fly t={t} stops={stops} />
    <Air mood="morning" to="grey" k={dim} wide={14} />
    <Ground color="#8FBE52" grass />
    <Water at={[0, .008, -1.55]} size={[60, 1.5]} mood={dim > .5 ? 'grey' : 'morning'} />
    <Box at={[0, .005, .6]} size={[40, .02, 2.2]} color="#B9855A" />
    <Rocks n={50} seed={21} spread={7} /><Grass n={110} seed={8} spread={11} clear={1.4} color="#6C9A34" />
    <Fence from={-7} to={-1.4} z={-.55} h={.4} /><Fence from={1.5} to={7} z={-.55} h={.4} />
    {Array.from({length: 12}, (_, i) => <Banana key={i} at={[(i % 2 ? 1 : -1) * (2.2 + (i % 4) * 1.1), 0, -2.9 - i * 1.05]} s={.9 + (i % 3) * .2} />)}
    <Jar at={[1.35, 0, -.2]} s={1.1} /><Sack at={[-1.4, 0, 0]} turn={.3} /><Crate at={[1.7, 0, .3]} turn={-.4} />
    {HUTS.map((h, i) => {
      const keep = KEPT.includes(i);
      const up = keep ? 1 : ramp(t, many + h.order * .045, .3) * (1 - ramp(t, gone + (h.order % 9) * .06, .35));
      if (up <= .01) return null;
      return <group key={i}>
        <Hut at={[h.x, 0, h.z]} wall={['#E8C170', '#7FB7B0', '#E08A6A', '#D9D2BC'][i % 4]} roof={['#B5523B', '#7A4A2C', '#46688A'][i % 3]} s={up * (keep ? 1.2 : 1)} lit={keep && t > gone} />
        {t > c('dati') && (keep || t < gone) && <Card svg={egg()} at={[h.x + .45, 1.75 * up, h.z + .3]} s={.55 * up} />}
      </group>;
    })}
    {Array.from({length: 16}, (_, i) => <Palm key={i} at={[(i % 2 ? 1 : -1) * (3.4 + (i % 5) * 1.3), 0, -2.6 - (i % 8) * 1.7]} s={.8 + (i % 3) * .15} />)}
    <Person who="magbabalut" keys={keys} walk={t < stop ? t * 3.6 : undefined} at={[x, 0, .2]} t={t} hop={jump(t, c('balut'), .25)} />
    {t < stop && <Dust t={t} at={[x, 0, .2]} />}
    <Person who="suki" face={t > c('dalawa') ? 'sweat' : 'happy'} at={[-2.9 + t * .42, 0, -.5]} size={.62} walk={t * 3.4} t={t} seed={2} />
    <Person who="bata" face={t > c('dalawa') ? 'shocked' : 'laugh'} at={[4.2 - t * .55, 0, -.75]} size={.5} walk={t * 4.4} t={t} seed={5} />
    <Basket at={[-.55, t < stop ? Math.abs(Math.sin(t * 11)) * .04 : 0, .45]} s={.95} />
    <Banner t={t} at={c('pateros')} until={c('dati') + .2} stops={stops} svg={sign('PATEROS')} y={.7} />
    <Banner t={t} at={c('noong')} until={c('dalawa')} stops={stops} svg={sign('2019')} share={.55} />
    <Banner t={t} at={c('natira') - .1} stops={stops} svg={sign('2 NA LANG', '#E3271C', '#fff')} y={.42} />
    <Cloud at={[-7, 9, -20]} size={6} strength={.8 - dim * .4} /><Cloud at={[7, 10.5, -22]} size={7} strength={.8 - dim * .4} />
  </>;
}

// ---------------------------------------------------------------- 3. choosing the eggs
export function Pick({t, c, d}: P) {
  const bad = c('bitak'), fly = ramp(t, bad + .55, .5);
  const look = ramp(t, c('pinipili'), c('bitak') - c('pinipili'));
  const spots = [-.52, -.26, 0, .26, .52];
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'hips'}, {at: c('pinipili'), arms: 'reach', face: 'think', lean: -10, look: -.9},
    {at: c('bago') - .1, face: 'happy', lean: -3, look: -.3, arms: 'chin'}, {at: c('walang'), arms: 'reach', face: 'think', lean: 8, look: .8},
    {at: bad, arms: 'cheer', face: 'shocked', lean: 0, look: .6}, {at: bad + .5, arms: 'hammerUp', face: 'angry', lean: 10}, {at: bad + .8, arms: 'hips', face: 'smug', lean: 0, look: 0}];
  return <>
    <Fly t={t} stops={[[0, [0, 2.05, 4.8], [0, 1.2, 0]], [c('pinipili') + .2, [-.2, 1.75, 3.4], [-.05, 1.12, .3]], [c('walang'), [.1, 1.7, 3.2], [.05, 1.1, .3]],
      [bad + .2, [.18, 1.65, 3.1], [.16, 1.2, .4]], [d, [.18, 1.62, 2.9], [.16, 1.22, .4]]]} />
    <Air mood="warm" />
    <Room window="#8FD0FF" />
    <Motes t={t} />
    <Glow at={[.9, 2.2, -1.4]} size={2.6} color="#FFE0A8" strength={.35} />
    <Person who="magbabalut" keys={keys} at={[0, 0, -.25]} t={t} hop={jump(t, bad, .16)} />
    {t >= bad && t < bad + .55 && <Card svg={zing} at={[0, 1.65, -.5]} s={2.2} opacity={.7} />}
    <Counter />
    {spots.map((x, i) => {
      const cracked = i === 3;
      const at: V = cracked ? [x + fly * 1.4, 1.03 + Math.sin(fly * Math.PI) * .6 - fly * .3, .75] : [x, 1.03, .75];
      return <group key={i}>
        <DuckEgg at={at} w={.2} turn={cracked ? -fly * 5 : 0} crack={cracked && t >= bad} />
        {!cracked && <Pop t={t} at={c('bago') + i * .12} where={[x, 1.3, .8]}><Card svg={check} at={here} s={.24} /></Pop>}
      </group>;
    })}
    <Pop t={t} at={bad + .1} until={bad + .75} where={[.26, 1.34, .9]}><Card svg={cross} at={here} s={.42} /></Pop>
    {t >= c('pinipili') && t < bad && <Card svg={glass} at={[mix(-.5, .24, look), 1.1 + Math.sin(t * 4) * .03, .95]} s={.55} />}
  </>;
}

// ---------------------------------------------------------------- 4. into the basket of warm rice husk (cut open)
export function Nest({t, c, d}: P) {
  const warm = ramp(t, c('mainit') - .2, .6), husk = ramp(t, c('ipa') - .5, .9), cold = c('lamigin');
  const put = c('inilalagay');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'holdUp', look: -.7}, {at: put, arms: 'reach', lean: -12}, {at: put + .36, arms: 'holdUp', lean: -3},
    {at: put + .72, arms: 'reach', lean: -12}, {at: put + 1.08, arms: 'holdUp', lean: -3}, {at: c('mainit'), arms: 'cheer', face: 'smug', lean: 0, look: 0},
    {at: c('ipa'), arms: 'hips', face: 'laugh', tilt: 8}, {at: cold - .25, arms: 'cup', face: 'sweat', tilt: -6}, {at: cold + .35, arms: 'cheer', face: 'happy', tilt: 0}];
  const places: V[] = [[-.42, .38, .1], [0, .34, .12], [.42, .39, .1], [-.22, .72, .14], [.22, .7, .12], [0, 1.02, .15]];
  return <>
    <Fly t={t} stops={[[0, [0, 2.3, 5.6], [0, 1.15, 0]], [c('inilalagay'), [0, 2.1, 5], [0, 1, 0]], [c('basket') + .2, [0, 1.25, 3.6], [0, .85, .2]],
      [cold - .3, [.15, 1.2, 3.4], [0, .9, .2]], [d, [0, 1.55, 4.3], [0, 1.1, 0]]]} />
    <Air mood="warm" />
    <Room />
    <Person who="magbabalut" keys={keys} at={[.5, .1, -.45]} size={.95} t={t} hop={jump(t, c('mainit'), .14)} shake={t >= cold - .2 && t < cold + .3 ? .4 : 0} />
    <group scale={.76} position={[-.08, 0, .1]}>
    {/* the basket, with the front cut away so you can see inside */}
    <mesh position={[-.05, .65, .05]}><cylinderGeometry args={[.82, .62, 1.3, 40, 1, true, Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#D2923E" map={tiled(weave(), 8, 6)} bumpMap={tiled(weave(), 8, 6)} bumpScale={4} side={2} roughness={.85} /></mesh>
    {[.08, .36, .64, .92, 1.2, 1.3].map(y => <mesh key={y} position={[-.05, y, .05]} rotation={[Math.PI / 2, 0, Math.PI]}><torusGeometry args={[.625 + y * .152, .03, 8, 40, Math.PI]} /><meshStandardMaterial color="#E0B060" map={thatch()} /></mesh>)}
    {[-.67, .57].map((x, i) => <Rod key={x} at={[x + (i ? .09 : -.09), .65, .05]} r={.035} h={1.33} color="#C9A15A" turn={[0, 0, i ? -.15 : .15]} />)}
    <Box at={[-.05, .06, .05]} size={[1.2, .12, .3]} color="#7A5020" />
    {/* rice husk */}
    <Husk k={husk} />
    {places.map(([x, y, z], i) => {
      const fall = ramp(t, c('inilalagay') + i * .18, .35), shiver = t >= cold - .25 && t < cold + .45 ? Math.sin(t * 60 + i) * .018 : 0;
      return fall <= 0 ? null : <DuckEgg key={i} at={[x - .05 + shiver, mix(2.1, y, fall), z + .14]} w={.22} turn={Math.sin(i * 3) * .25} />;
    })}
    </group>
    <Glow at={[-.12, .5, .45]} size={2.4 + Math.sin(t * 5) * .12} color="#FF8A1E" strength={.55 * warm} />
    <pointLight position={[0, .8, .8]} color="#FF9E3D" intensity={5 * warm} distance={4} />
    <Pop t={t} at={c('ipa')} until={cold} where={[-.2, 1.72, .35]}><Card svg={sign('MAINIT', '#FF8A1E', '#fff')} at={here} s={.72} /></Pop>
    <Pop t={t} at={cold - .1} where={[-.36, 1.68, .4]}><Card svg={snow} at={here} s={.62} /></Pop>
    <Pop t={t} at={cold + .25} where={[-.36, 1.68, .5]}><Card svg={cross} at={here} s={.75} /></Pop>
  </>;
}

// ---------------------------------------------------------------- 5. day and night he watches them
export function Watch({t, c, d}: P) {
  // the sky goes day, night, day, night
  const night = ramp(t, c('gabi') - .25, .45) - ramp(t, c('bantay') + .2, .5) + ramp(t, c('isa') + .2, .5) - ramp(t, c('dalawa') - .5, .4) + ramp(t, c('dalawa') + .35, .5);
  const dark = night > .5;
  const sits = t >= c('bantay') - .1 && t < c('dalawa') - .05, wake = c('dalawa') - .05, doze = c('isa') + .25;
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'hips'}, {at: c('gabi'), arms: 'chin', face: 'think', look: -.7}, {at: c('bantay') - .1, arms: 'lap', face: 'smug', look: .6},
    {at: c('isa') - .2, face: 'think', look: -.5, tilt: 4}, {at: doze, face: 'sleep', tilt: 17, look: 0, lean: 5}, {at: wake, arms: 'cheer', face: 'shocked', tilt: 0, lean: 0},
    {at: wake + .7, arms: 'chin', face: 'sweat', look: .5}];
  const stops: Stop[] = [[0, [-1.2, 1.9, 5], [0, 1.15, 0]], [c('isa'), [0, 1.65, 4.3], [0, 1.1, 0]], [d, [.7, 1.6, 4.2], [.05, 1.35, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Air mood="morning" to="night" k={night} wide={7} />
    <Ground color="#9C6C45" />
    <Hut at={[-1.7, 0, -2.6]} wall="#E8C170" roof="#B5523B" s={1.7} lit={dark} /><Palm at={[1.9, 0, -2.2]} s={1.5} />
    <Hut at={[3.8, 0, -7]} wall="#7FB7B0" roof="#46688A" s={1.5} lit={dark} />
    <Fence from={-3.6} to={3.6} z={-1.75} h={.5} />
    <Banana at={[.85, 0, -2.3]} s={1.25} /><Banana at={[-3, 0, -1.6]} s={1.1} />
    <Grass n={70} seed={15} spread={6} color={dark ? '#4A6A3A' : '#7FA83A'} /><Rocks n={26} seed={31} />
    <Jar at={[1.35, 0, -.6]} s={1.2} /><Sack at={[-1.35, 0, -.75]} s={1.2} turn={.5} /><Crate at={[-1.7, 0, -.2]} turn={.3} />
    <Water at={[-.3, .008, 1.3]} size={[1.5, .55]} mood={dark ? 'night' : 'morning'} round />
    <Horizon t={t} smoke={dark ? '#7A86A8' : '#E8E4E0'} />
    {/* sun and moon take turns */}
    <mesh position={[.9, mix(4.4, 1, night), -6]}><circleGeometry args={[.5, 40]} /><meshBasicMaterial color="#FFE27A" toneMapped={false} transparent opacity={1 - night} /></mesh>
    <mesh position={[.9, mix(1, 4.4, night), -5.9]}><circleGeometry args={[.42, 40]} /><meshBasicMaterial color="#F4F7FF" toneMapped={false} transparent opacity={night} /></mesh>
    <Glow at={[.9, mix(1, 4.4, night), -5.8]} size={2.6} color="#9DB6FF" strength={.7 * night} />
    <Lamp at={[-.75, 0, .25]} on={night} />
    {sits && <Crate at={[.18, 0, -.12]} s={1.05} />}
    <Person who="magbabalut" light={dark ? NIGHT : undefined} keys={keys} sit={sits} at={[.18, 0, 0]} t={t} hop={jump(t, wake, .35)} />
    {t >= wake && t < wake + .5 && <Card svg={zing} at={[.18, 1.55, -.2]} s={2.2} opacity={.75} />}
    <Basket at={[.82, 0, .45]} s={.9} /><Basket at={[-.42, 0, .75]} s={.8} />
    <Banner t={t} at={c('isa')} until={c('dalawa')} stops={stops} svg={sign('1 LINGGO')} y={.74} share={.55} />
    <Banner t={t} at={c('dalawa')} stops={stops} svg={sign('2 LINGGO')} y={.74} share={.55} />
  </>;
}

// ---------------------------------------------------------------- 6. the problem: they all look the same
const ROW = [-.62, -.31, 0, .31, .62];
export function Problem({t, c, d}: P) {
  const smash = c('binasag') + .15, chick = c('sisiw') - .1, empty = c('wala') - .1;
  const smashed = t >= smash;
  const lift = c('binasag') - .5;
  const keys: Key[] = [{at: 0, face: 'sweat', arms: 'chin'}, {at: c('labas'), face: 'think', arms: 'reach', look: -.9, lean: -7}, {at: c('pare') + .6, look: .8, lean: 7, arms: 'hips'},
    {at: chick, face: 'happy', look: -.9, lean: -9, arms: 'reach'}, {at: empty, face: 'think', look: .9, lean: 9, arms: 'chin'},
    {at: lift, arms: 'hammerUp', face: 'angry', look: -.3, lean: 8}, {at: smash - .12, arms: 'hammerDown', lean: -12}, {at: smash + .12, face: 'shocked', arms: 'cheer', lean: 0, look: 0},
    {at: c('sayang'), face: 'laugh', arms: 'cup', tilt: 10}];
  const swing = ramp(t, smash - .12, .2);
  const inHand = grip(keys, t, [0, 0, -.25], 1, 'r');
  const hammerAt: V = [mix(inHand[0], .2, swing), mix(inHand[1] + .08, 1.3, swing), .9];
  return <>
    <Fly t={t} stops={[[0, [0, 1.9, 4.3], [0, 1.25, 0]], [c('labas') - .3, [0, 1.9, 4.3], [0, 1.25, 0]], [c('labas') + .5, [-.65, 1.45, 2.6], [-.5, 1.1, .6]],
      [c('pare') + 1, [.4, 1.45, 2.6], [.3, 1.1, .6]], [chick, [-.31, 1.5, 2.35], [-.31, 1.18, .6]], [empty - .1, [-.31, 1.5, 2.35], [-.31, 1.18, .6]], [empty + .35, [.31, 1.5, 2.35], [.31, 1.18, .6]],
      [c('binasag') - .6, [.31, 1.5, 2.4], [.31, 1.18, .6]], [c('binasag'), [0, 1.75, 3.5], [0, 1.18, .3]], [c('sayang'), [0, 1.75, 3.5], [0, 1.18, .3]], [d, [0, 1.9, 3.5], [0, 1.55, 0]]]} />
    <Air mood="grey" />
    <Room />
    <Lamp at={[-1.05, 0, .2]} on={1} />
    <Person who="magbabalut" light={NIGHT} keys={keys} at={[0, 0, -.25]} t={t} hop={jump(t, smash + .1, .2)} />
    {t >= smash && t < smash + .45 && <Card svg={zing} at={[0, 1.65, -.5]} s={2.3} opacity={.8} />}
    <Counter />
    {ROW.map((x, i) => {
      const inside = i === 1 && t >= chick ? 'chick' : i === 3 && t >= empty ? 'empty' : '';
      const lifted = inside ? ramp(t, i === 1 ? chick : empty, .3) * .18 : 0;
      if (i === 2 && smashed) return <Card key={i} svg={broken} at={[x, 1.07, .8]} s={.55} />;
      return <group key={i}>
        {inside ? <Card svg={egg({inside})} at={[x, 1.03 + lifted, .75]} s={.46} /> : <DuckEgg at={[x, 1.03 + jump(t, c('pare') + i * .12, .1), .75]} w={.2} />}
        {inside && <Glow at={[x, 1.2, .7]} size={.7} color="#8FD0FF" strength={.5} />}
        <Pop t={t} at={c('pare') + .3 + i * .1} until={chick} where={[x, 1.28, .85]}><Card svg={question} at={here} s={.24} /></Pop>
      </group>;
    })}
    {/* the hammer */}
    {t >= lift && t < smash + .12 && <group position={hammerAt} rotation={[0, 0, mix(-1.35, .35, swing)]}>
      <Hammer /></group>}
    {t >= smash - .08 && t < smash + .1 && <Card svg={swoosh} at={[.2, 1.45, .95]} s={.8} />}
    {smashed && t < smash + .5 && <>
      <Glow at={[0, 1.12, .95]} size={1.2} color="#FFF0A0" strength={1 - (t - smash) * 2} />
      {Array.from({length: 18}, (_, i) => {const u = t - smash, a = i * 2.4; return <Box key={i} at={[Math.cos(a) * u * 1.3, 1.1 + Math.abs(Math.sin(a)) * u * 1.7 - u * u * 2.2, .9]} size={[.05, .04, .02]} color={i % 3 ? '#E8EFDF' : '#F9C623'} turn={[i, i, u * 9]} />;})}
    </>}
    <Pop t={t} at={c('sayang')} where={[-.2, 2.35, .2]}><Card svg={shout('SAYANG!')} at={here} s={1} turn={.1} /></Pop>
  </>;
}

// ---------------------------------------------------------------- 7. so how does he know? three wrong guesses
export function How({t, c, d}: P) {
  const shake = c('inalog'), sniff = c('inamoy'), guess = c('hula'), no = c('lalong');
  const phase = t >= no ? 3 : t >= guess ? 2 : t >= sniff ? 1 : t >= shake ? 0 : -1;
  const shaking = phase === 0 && t < c('hindi');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.5}, {at: shake - .15, arms: 'holdUp', face: 'sweat', look: -.8, lean: -5},
    {at: c('hindi'), face: 'angry', lean: 6, look: 0, tilt: -8}, {at: sniff - .1, arms: 'cup', face: 'think', lean: -7, tilt: -10}, {at: c('rin') - .1, face: 'angry', tilt: 10, lean: 5},
    {at: guess - .1, arms: 'cheer', face: 'smug', lean: 0, tilt: 0, look: -.8}, {at: guess + .35, arms: 'reach', lean: -9}, {at: guess + .7, face: 'think', arms: 'cheer', lean: 4},
    {at: no, arms: 'hips', face: 'angry', lean: 0, look: 0}];
  const held = grip(keys, t, [.18, 0, 0], 1, 'l', {shake: shaking ? 1 : 0});
  const eggAt: V = phase === 1 ? [.12, 1.4 + Math.sin(t * 14) * .015, .3] : [held[0], held[1] + .1, .25];
  return <>
    <Fly t={t} stops={[[0, [0, 1.8, 5], [0, 1.2, 0]], [shake - .15, [0, 1.65, 4.3], [0, 1.2, 0]], [shake + .15, [-.25, 1.5, 3], [-.12, 1.25, 0]],
      [sniff - .1, [-.25, 1.5, 3], [-.12, 1.25, 0]], [sniff + .2, [.25, 1.55, 2.5], [.14, 1.4, 0]], [guess - .1, [.25, 1.55, 2.5], [.14, 1.4, 0]],
      [guess + .25, [-.2, 1.7, 3.8], [-.1, 1.2, 0]], [no - .1, [-.2, 1.7, 3.8], [-.1, 1.2, 0]], [no + .25, [0, 2, 5.2], [0, 1.2, 0]], [d, [0, 2, 5.4], [0, 1.2, 0]]]} />
    <Air mood="gold" wide={7} />
    <Ground color="#B0703F" />
    {[-3.6, -1.8, 2.2, 3.9].map((x, i) => <Palm key={x} at={[x, 0, -4 - (i % 2) * 2]} s={1.6} />)}
    <Hut at={[.4, 0, -8]} wall="#E8C170" roof="#B5523B" s={2} />
    <Hut at={[-3.4, 0, -6]} wall="#7FB7B0" roof="#7A4A2C" s={1.5} turn={.35} /><Hut at={[3.6, 0, -6.5]} wall="#E08A6A" roof="#8A5A32" s={1.5} turn={-.35} />
    <Fence from={-4} to={4} z={-3} h={.55} />
    <Banana at={[-1.35, 0, -2.4]} s={1.2} /><Banana at={[1.55, 0, -2.2]} s={1.1} />
    <Grass n={80} seed={19} spread={7} color="#B89A3A" /><Rocks n={34} seed={44} color="#B0845A" />
    <Jar at={[1.2, 0, -.9]} s={1.2} /><Sack at={[-1.3, 0, -1]} s={1.2} turn={.4} /><Crate at={[1.55, 0, -1.5]} s={1.2} turn={-.3} />
    <Water at={[.95, .008, .8]} size={[1.3, .55]} mood="gold" round /><Water at={[-1.4, .008, -.2]} size={[.9, .5]} mood="gold" round />
    <Horizon t={t} leafy="#6A6A34" smoke="#F2CBA0" />
    <Glow at={[-2.6, 1.9, -10]} size={9} color="#FF9A3C" strength={.9} />
    <Glow at={[-2.6, 1.9, -9.8]} size={2.4} color="#FFF0C0" strength={1} />
    <Motes t={t} />
    <Cloud at={[-3.5, 5, -12]} size={3.4} color="#FFE4C0" /><Cloud at={[4, 6.2, -14]} size={4} color="#FFE4C0" />
    <Person who="magbabalut" keys={keys} shake={shaking ? 1 : 0} at={[.18, 0, 0]} t={t} hop={phase === 3 ? jump(t, no, .22) + jump(t, no + .45, .18) : 0} />
    {phase === 3 && <><Dust t={t} at={[-.15, 0, .2]} dir={-1} /><Dust t={t} at={[.5, 0, .2]} /></>}
    {(phase === 0 || phase === 1) && <DuckEgg at={eggAt} w={.22} turn={shaking ? Math.sin(t * 37) * .5 : 0} />}
    {shaking && [-1, 1].map(s => <Box key={s} at={[-.42 + s * .24, 1.2, .2]} size={[.025, .2, .01]} color="#ffffff" turn={[0, 0, s * .35]} />)}
    {phase === 1 && t < c('rin') && Array.from({length: 4}, (_, i) => {const u = (t * 2 + i / 4) % 1; return <Cloud key={i} at={[.18 + Math.sin(i * 3) * .1, 1.38 + u * .2, .4]} size={.12 + u * .12} strength={.8 * (1 - u)} />;})}
    {phase === 2 && <><Card svg={ball} at={[-.55, .86, .5]} s={.85} /><Glow at={[-.55, .88, .55]} size={1.2} color="#B9A2FF" strength={.6 + Math.sin(t * 9) * .2} /></>}
    <Pop t={t} at={0} until={shake - .1} where={[-.6, 2.2, .2]}><Card svg={question} at={here} s={.9} turn={.18} /></Pop>
    <Pop t={t} at={c('hindi')} until={sniff} where={[-.35, 1.35, .7]}><Card svg={cross} at={here} s={.85} /></Pop>
    <Pop t={t} at={c('rin') - .15} until={guess} where={[.1, 1.45, .7]}><Card svg={cross} at={here} s={.7} /></Pop>
    <Pop t={t} at={no} where={here}>
      {[[-.75, 2.35, no], [.1, 2.75, no + .15], [.78, 2.25, no + .3]].map(([x, y, at]) => <Pop key={x} t={t} at={at} where={[x, y, .2]}><Card svg={cross} at={here} s={.8} /></Pop>)}
    </Pop>
    {t >= no && <Person who="bata" keys={[{at: 0, face: 'laugh', arms: 'rest'}, {at: no + .55, arms: 'cheer'}]} walk={t < no + .55 ? t * 6 : undefined} at={[mix(-1.8, -.68, go(t, no, no + .55)), 0, .4]} size={.7} t={t} hop={t >= no + .55 ? Math.abs(Math.sin(t * 9)) * .1 : 0} />}
  </>;
}

// ---------------------------------------------------------------- 8. night: every light off but one
export function Dark({t, c, d}: P) {
  const off = [c('pinatay') + .1, c('pinatay') + .7, c('ilaw') + .2];
  const lit = off.map(at => 1 - ramp(t, at, .12));
  const dim = (3 - lit[0] - lit[1] - lit[2]) / 3;
  const raise = ramp(t, c('itinapat'), .6), shine = ramp(t, c('liwanag'), .7), seen = ramp(t, c('lumitaw') - .1, .5);
  const keys: Key[] = [{at: 0, face: 'think', arms: 'rest'}, {at: off[0] - .3, arms: 'reach', face: 'smug', lean: 11, look: .9}, {at: off[1] - .3, lean: -13, look: -.9},
    {at: off[2] - .2, lean: 9, look: .8, arms: 'hammerUp'}, {at: c('isa'), arms: 'chin', face: 'smug', lean: 0, look: -.6},
    {at: c('itinapat'), arms: 'holdUp', lean: -6, look: -.9}, {at: c('lumitaw'), face: 'shocked', lean: 7, tilt: 9}];
  const held = grip(keys, t, [.22, 0, 0]);
  const eggAt: V = [mix(held[0], -.5, raise), mix(held[1] + .08, 1.52, raise), mix(.2, .42, raise)];
  return <>
    <Fly t={t} stops={[[0, [0, 2.1, 5.6], [0, 1.3, 0]], [c('pinatay'), [0, 2, 5.3], [0, 1.3, 0]], [c('isa'), [-.2, 1.8, 4.4], [-.1, 1.25, 0]],
      [c('itinapat') + .4, [-.3, 1.7, 3.6], [-.2, 1.35, .2]], [c('lumitaw') - .2, [-.45, 1.6, 2.5], [-.46, 1.48, .4]], [d, [-.5, 1.53, 1.65], [-.5, 1.52, .4]]]} />
    <Air mood="warm" to="night" k={dim} />
    <Room window={dim > .5 ? '#243B7A' : '#4A3A5A'} />
    <mesh position={[.84, 2.42, -1.79]}><circleGeometry args={[.15, 40]} /><meshBasicMaterial color="#F4F7FF" toneMapped={false} transparent opacity={dim} /></mesh>
    <Glow at={[.84, 2.42, -1.74]} size={.95} color="#9DB6FF" strength={.65 * dim} />
    <Lamp at={[.95, 0, -.8]} on={lit[0]} /><Lamp at={[-1.15, 0, -.7]} on={lit[1]} /><Lamp at={[1.05, 0, .5]} on={lit[2]} />
    <Lamp at={[-.5, 0, .35]} on={1 + shine * .4} />
    <Basket at={[.85, 0, .05]} /><Basket at={[-1.05, 0, -.1]} s={.9} />
    <Person who="magbabalut" light={dim > .5 ? NIGHT : undefined} keys={keys} at={[.22, 0, 0]} t={t} hop={jump(t, c('lumitaw'), .13)} />
    {seen > 0 ? <Card svg={candled({veins: seen, shadow: seen})} at={eggAt} s={.66} /> : shine > .3 ? <Card svg={candled({veins: 0, shadow: 0})} at={eggAt} s={mix(.4, .66, raise)} /> : <DuckEgg at={eggAt} w={mix(.22, .36, raise)} />}
    <Glow at={[eggAt[0], eggAt[1], .2]} size={1.1 + shine * .9} color="#FF9A2E" strength={.85 * shine} />
  </>;
}

// ---------------------------------------------------------------- 9. what is inside
export function Reveal({t, c, d}: P) {
  const veins = .35 + .65 * ramp(t, c('ugat') - .1, 1), shadow = ramp(t, c('anino') - .5, .6);
  const alive = t >= c('buhay') && t < c('eh') ? Math.pow(Math.max(0, Math.sin((t - c('buhay')) * 9)), 6) : 0;
  const other = ramp(t, c('eh') - .1, .5);
  const tree = ramp(t, c('sanga') - .2, .4) * (1 - ramp(t, c('anino') - .4, .4));
  return <>
    <Fly t={t} stops={[[0, [0, 1.5, 2.5], [0, 1.5, 0]], [c('sanga'), [0, 1.5, 3.6], [0, 1.45, 0]], [c('anino'), [0, 1.45, 2.9], [0, 1.42, 0]],
      [c('buhay') - .1, [0, 1.45, 2.9], [0, 1.42, 0]], [c('buhay') + .4, [0, 1.65, 4.2], [0, 1.45, 0]], [c('eh') - .15, [0, 1.65, 4.2], [0, 1.45, 0]], [c('eh') + .5, [0, 1.65, 4.9], [0, 1.4, 0]], [d, [0, 1.6, 4.5], [0, 1.38, 0]]]} />
    <Air mood="night" />
    {Array.from({length: 40}, (_, i) => <Glow key={i} at={[Math.sin(i * 7.3) * 2.4, ((i * .37 + t * .09) % 4) - .4, -1 - (i % 5) * .3]} size={.07 + (i % 4) * .03} color="#FFB84A" strength={.7} />)}
    {/* a dead tree, to show what the veins look like */}
    {tree > 0 && <group position={[0, .2, -1.2]} scale={tree}>
      <Rod at={[0, .5, 0]} r={.17} top={.1} h={1.4} color="#3A2414" />
      {[[-.42, 1.45, .75, .8], [.46, 1.5, .8, -.8], [-.2, 1.85, .7, .35], [.22, 1.95, .7, -.35], [-.7, 1.95, .5, .2], [.75, 2, .5, -.2], [0, 2.2, .6, 0]].map(([x, y, h, a], i) => <Rod key={i} at={[x, y, 0]} r={.05} top={.015} h={h} color="#3A2414" turn={[0, 0, a]} />)}
    </group>}
    <group position={[mix(0, .46, other), 1.52, 0]} scale={mix(1, .66, other)}>
      <Glow at={[0, 0, -.3]} size={3.2 + alive * .7} color="#FF8A1E" strength={.75} />
      <Card svg={candled({veins, shadow, beat: alive})} at={here} s={1.65} turn={alive * .05} />
    </group>
    {other > 0 && <group position={[mix(-1.8, -.46, other), 1.52, .02]} scale={.66}>
      <Glow at={[0, 0, -.3]} size={2.6} color="#FFC83A" strength={.5} />
      <Card svg={candled({veins: 0, shadow: 0})} at={here} s={1.65} />
    </group>}
    <Pop t={t} at={c('balut')} where={[mix(0, .46, other), mix(2.55, 2.4, other), .2]}><Card svg={sign('BALUT', '#E3271C', '#fff')} at={here} s={mix(1.25, .85, other)} /></Pop>
    <Pop t={t} at={c('buhay')} until={c('eh') - .1} where={[-.5, .75, .4]}><Card svg={check} at={here} s={.55} /></Pop>
    <Pop t={t} at={c('penoy')} where={[-.46, 2.4, .2]}><Card svg={sign('PENOY')} at={here} s={.85} /></Pop>
    <Pop t={t} at={c('eh')} where={here}><Person who="magbabalut" light={NIGHT} keys={[{at: c('eh'), face: 'think', arms: 'chin', look: -.7}, {at: c('walang'), look: .8, tilt: 10}, {at: c('penoy'), face: 'smug', arms: 'cheer', look: 0, tilt: -6}]} at={[0, -.35, .55]} size={.62} t={t} /></Pop>
  </>;
}

// ---------------------------------------------------------------- 10. tonight, when you hear him call
export function Ending({t, c, d}: P) {
  const call = c('sigaw'), close = c('tandaan');
  const walk = ramp(t, 0, c('narinig') + .3), x = mix(-1.3, .15, walk);
  const walking = walk < 1;
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'rest'}, {at: call - .15, arms: 'cup', face: 'shocked', lean: -8, tilt: -8}, {at: call + .55, face: 'laugh', arms: 'cheer', lean: 4, tilt: 6},
    {at: close, arms: 'chin', face: 'think', lean: 0, tilt: 0}, {at: c('sumilip'), arms: 'holdUp', face: 'smug', look: -.7}, {at: c('niyan'), tilt: -8, look: 0}];
  const held = grip(keys, t, [x, 0, 0]);
  const run = go(t, call + .35, call + .95);
  return <>
    <Fly t={t} stops={[[0, [1.2, 4.6, 9], [-.2, 1.1, -1]], [c('narinig'), [0, 1.9, 5.4], [0, 1.2, 0]], [call - .1, [0, 1.8, 5], [.1, 1.25, 0]], [call + .3, [.1, 1.75, 4.3], [.1, 1.3, 0]],
      [close - .1, [.1, 1.75, 4.3], [.1, 1.3, 0]], [c('sumilip'), [0, 1.55, 3], [0, 1.38, 0]], [c('niyan') + .2, [.08, 1.4, 2.35], [.08, 1.38, 0]], [d, [.08, 1.4, 2.2], [.08, 1.38, 0]]]} />
    <Air mood="night" wide={8} />
    <Ground color="#4A4458" />
    <Box at={[0, .012, .2]} size={[30, .024, 1.9]} color="#5A4E5E" />
    <Hut at={[-1.9, 0, -2.3]} wall="#8A6A8A" roof="#4A2A3A" s={1.6} lit /><Hut at={[.4, 0, -3]} wall="#6A7A9A" roof="#2A3A5A" s={1.8} lit /><Hut at={[2.5, 0, -2.2]} wall="#9A7A5A" roof="#4A3020" s={1.5} lit />
    <Palm at={[-.85, 0, -3.6]} s={1.7} /><Palm at={[3.7, 0, -4]} s={1.8} />
    <Fence from={-4} to={-.9} z={-1.25} h={.45} /><Fence from={1.6} to={4} z={-1.25} h={.45} />
    <Banana at={[-1.5, 0, -1.7]} s={1.2} /><Banana at={[1.75, 0, -1.65]} />
    <Grass n={60} seed={27} spread={6} color="#3E5A48" /><Rocks n={30} seed={52} color="#6A6A8A" />
    <Jar at={[1.5, 0, -.65]} s={1.2} /><Sack at={[-1.55, 0, -.75]} turn={.4} /><Crate at={[-1.9, 0, -.35]} turn={.2} />
    <Water at={[-.55, .028, .75]} size={[1.5, .5]} mood="night" round /><Water at={[1.0, .028, .2]} size={[.9, .45]} mood="night" round />
    <Lamp at={[-1.7, 0, -1.1]} on={1} light={false} />
    <Horizon t={t} leafy="#1E3040" roofs="#3A2A40" smoke="#6A769A" />
    <Motes t={t} n={26} color="#D8FF8A" strength={.75} />
    <mesh position={[-1.3, 5.1, -7]}><circleGeometry args={[.5, 40]} /><meshBasicMaterial color="#F4F7FF" toneMapped={false} /></mesh>
    <Glow at={[-1.3, 5.1, -6.9]} size={3.2} color="#9DB6FF" strength={.7} />
    {Array.from({length: 44}, (_, i) => <mesh key={i} position={[Math.sin(i * 5.1) * 9, 3 + ((i * 29) % 44) / 7, -11]}><circleGeometry args={[.025 + (i % 3) * .012, 8]} /><meshBasicMaterial color="#FFF4D8" toneMapped={false} /></mesh>)}
    <Lamp at={[1.15, 0, -.35]} on={1} />
    <Person who="magbabalut" light={NIGHT} keys={keys} walk={walking ? t * 3.4 : undefined} at={[x, 0, 0]} t={t} hop={jump(t, call, .18)} />
    {walking && <Dust t={t} at={[x, 0, 0]} dir={-1} color="#8C86A8" />}
    {t < c('sumilip') && <Basket at={[x - .55, walking ? Math.abs(Math.sin(t * 10)) * .05 : 0, .35]} s={.8} />}
    <Pop t={t} at={call - .05} until={close + .3} where={[.08, 2.42, .3]}><Card svg={shout('BALUUUT!')} at={here} s={1.35 + jump(t, call, .3) + Math.sin(t * 25) * .03} turn={-.07} /></Pop>
    {t >= call + .35 && t < c('sumilip') && <><Person who="suki" light={NIGHT} keys={[{at: 0, face: 'happy'}, {at: call + .95, face: 'laugh', arms: 'cheer'}]} walk={run < 1 ? t * 6.5 : undefined} at={[mix(-1.7, -.46, run), 0, .65]} size={.6} t={t} seed={3} />
      {run < 1 && <Dust t={t} at={[mix(-1.7, -.46, run), 0, .65]} dir={-1} color="#8C86A8" />}</>}
    <Pop t={t} at={c('sumilip')} where={[mix(held[0], -.1, ramp(t, c('sumilip'), .4)), mix(held[1], 1.14, ramp(t, c('sumilip'), .4)), .45]}><Card svg={candled({veins: 1, shadow: 1})} at={here} s={.34} /><Glow at={[0, 0, -.05]} size={.8} color="#FF9A2E" strength={.7} /></Pop>
  </>;
}
