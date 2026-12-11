// Scenes 1 to 8: the robbery nobody saw, the order to New York, the printer and the timing.
import React from 'react';
import {Fly, Banner, Sticker, go, jump, grip, here, shaken} from './kit.tsx';
import type {P, Stop, Key, V} from './kit.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import {Card, Glow, Cloud, Block, Pole, Person, Light, Floor, Wall, Room, Shaft, Cash, Pile, Bills, VaultDoor, Tower, Desk, Monitor, Printer, Mug, Lantern, Sparks, Debris} from './set.tsx';
import {amount, map, codeScreen, orderScreen, paper, calendar} from './art.ts';
import {cross, question, zing, sign} from '../v58-balut/art.ts';
import {NIGHT} from './toon.ts';

// ---------------------------------------------------------------- 1. the money leaves a vault nobody entered
export function Vault({t, c, d}: P) {
  const open = ramp(t, c('nagnakaw') - .1, .8), left = 1 - go(t, c('bangko'), c('pumasok') + .4), wake = c('pumasok');
  const keys: Key[] = [{at: 0, face: 'sleep', arms: 'rest', tilt: 10}, {at: wake, face: 'shocked', arms: 'cheer', tilt: 0, look: -.8}];
  const stops: Stop[] = [[0, [.1, 1.7, 5.4], [0, 1.35, -.6]], [c('nagnakaw') + .5, [0, 1.6, 4.1], [-.05, 1.25, -.6]], [c('pero'), [-.15, 1.75, 4.5], [0, 1.2, -.4]],
    [wake + .2, [.35, 1.45, 3.4], [.25, 1.2, .1]], [d, [.38, 1.45, 3.15], [.28, 1.22, .1]]];
  return <>
    <Fly t={t} stops={shaken(t, wake, stops, .05)} />
    <Light back="#0D1230" fill={['#6C7CC8', '#2A1C10', .75]} sun={['#FFD27A', 2.6, [-3, 5, 4]]} rim={['#7FA0FF', 1.3]} />
    <Floor color="#4A3A26" shine={.45} />
    <Wall at={[0, 3, -1.9]} size={[6, 6]} color="#27336A" />
    {[-1.75, 1.75].map(x => <group key={x}>{[.55, 1.05, 1.55, 2.05, 2.55].map(y => <group key={y}><Block at={[x, y - .09, -1.6]} size={[.9, .05, .4]} color="#C69A3C" metal={.5} rough={.4} />
      <Cash at={[x - .2, y - .02, -1.5]} /><Cash at={[x + .17, y - .02, -1.55]} turn={.3} /></group>)}</group>)}
    <VaultDoor at={[0, 1.55, -1.7]} s={.95} open={open} spin={open * 4} />
    <Glow at={[0, 1.55, -1.5]} size={3} color="#FFC24A" strength={.55 * open} />
    <Shaft at={[-.9, 2.2, -.3]} tilt={-.5} color="#FFE2A0" strength={.35} /><Shaft at={[-.35, 2.4, -.5]} tilt={-.5} w={.25} color="#FFE2A0" strength={.25} />
    <pointLight position={[0, 1.2, .3]} color="#FFC866" intensity={3} distance={4} />
    <Pile at={[-.4, 0, .15]} w={4} high={4} k={left} s={1.15} />
    {t > c('bangko') && left > 0 && <Bills t={t} n={18} at={[-.4, .4, .2]} spread={[.5, 2.8, .4]} speed={1.1} up />}
    <Person who="guwardiya" keys={keys} at={[.62, 0, .05]} size={.85} t={t} hop={jump(t, wake, .22)} />
    <Sticker t={t} at={wake} until={wake + .9} where={[.62, 1.45, -.05]} svg={zing} s={1.7} />
    <Banner t={t} at={c('pumasok') - .25} stops={stops} svg={sign('WALANG PUMASOK!', '#E3271C', '#fff')} y={.68} />
  </>;
}

// ---------------------------------------------------------------- 2. ...and lands in the Philippines
export function Mapa({t, c, d}: P) {
  const k = go(t, c('pera'), c('pinas')), arrive = c('pinas');
  const stops: Stop[] = [[0, [0, 1.5, 5.4], [0, 1.45, 0]], [c('dito'), [.05, 1.5, 4.4], [.06, 1.45, 0]], [arrive + .3, [.34, 1.45, 3.05], [.28, 1.43, 0]], [d, [.38, 1.44, 2.85], [.3, 1.43, 0]]];
  // the same curve the map draws, so the bill rides along the line
  const q = (a: number, b: number, c2: number) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c2;
  const w = 2.5 * 2 / 3, sx = (v: number) => (v / 400 - .5) * w, sy = (v: number) => 1.55 + (.5 - v / 600) * 2.5;
  return <>
    <Fly t={t} stops={shaken(t, arrive, stops, .05)} />
    <Light back="#8ED0F5" fill={['#ffffff', '#c9a870', 1.2]} sun={['#FFF2CF', 2, [-4, 6, 5]]} />
    <Floor color="#E5C98E" plain />
    <Card svg={map(k)} at={[0, 1.55, 0]} s={2.5} />
    <Card svg={amount('$$$')} at={[sx(q(92, 210, 305)), sy(q(258, 130, 282)) + .09, .08]} s={.55} turn={Math.sin(t * 9) * .15} />
    <Sparks t={t} at={arrive} from={[sx(305), sy(282), .15]} reach={.6} />
    <Glow at={[sx(305), sy(282), .1]} size={.9} color="#FFE060" strength={.7 * ramp(t, arrive, .3)} />
    <Cloud at={[-1.4, 3.1, -2]} size={1.2} /><Cloud at={[1.5, .3, -1.5]} size={1} />
    <Banner t={t} at={arrive} stops={stops} svg={amount('PILIPINAS!')} y={.58} share={.86} />
  </>;
}

// ---------------------------------------------------------------- 3. how?
export function Paano({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'shocked', arms: 'cheer'}, {at: .55, face: 'think', arms: 'chin', tilt: -8}];
  return <>
    <Fly t={t} stops={[[0, [0, 1.7, 4.6], [0, 1.45, 0]], [.3, [0, 1.68, 2.9], [0, 1.52, 0]], [d, [0, 1.68, 2.55], [0, 1.54, 0]]]} />
    <Light back="#FFC640" fill={['#fff6e0', '#d98a2a', 1.25]} sun={['#ffffff', 1.9, [-3, 4, 5]]} />
    <Floor color="#E89A2C" plain />
    <group position={[0, 1.6, -.8]} rotation={[0, 0, t * .5]}><Card svg={zing} at={here} s={4.2} opacity={.55} /></group>
    <Person who="noa" keys={keys} at={[0, 0, 0]} t={t} hop={jump(t, 0, .2)} />
    <Sticker t={t} at={.15} where={[-.52, 2.05, .2]} svg={question} s={.62} turn={.2} />
    <Sticker t={t} at={.4} where={[.55, 1.85, .2]} svg={question} s={.45} turn={-.25} />
  </>;
}

// ---------------------------------------------------------------- 4. the hackers get in
export function Hacker({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'think', arms: 'reach', look: -.6}, {at: c('hacker'), face: 'smug', arms: 'chin', look: 0}, {at: c('pasok'), face: 'laugh', arms: 'cheer'},
    {at: c('pasok') + .9, face: 'smug', arms: 'reach', look: -.5}, {at: c('bangladesh'), face: 'laugh', arms: 'hips', look: 0}];
  const stops: Stop[] = [[0, [-.7, 2.5, 5.4], [0, 1.15, 0]], [c('hacker') - .2, [0, 1.75, 4.2], [.05, 1.25, 0]], [c('hacker') + .5, [.28, 1.6, 2.9], [.22, 1.4, 0]],
    [c('pasok'), [-.15, 1.55, 3.6], [-.12, 1.22, .2]], [c('bangladesh') - .3, [-.4, 1.4, 2.9], [-.35, 1.2, .4]], [d, [0, 1.75, 4.3], [0, 1.25, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#070A18" fill={['#3A4690', '#0A0A12', .75]} sun={['#7E98FF', 1.1, [4, 5, 3]]} rim={['#4CFF9A', 1.2]} haze={[6, 18]} />
    <Room floor="#232846" wall="#2B3364" low="#1B2044" z={-1.5} wide={4.6} />
    {/* window with the moon behind blinds */}
    <mesh position={[-.85, 2.25, -1.42]}><planeGeometry args={[.7, .9]} /><meshBasicMaterial color="#7FA6FF" toneMapped={false} /></mesh>
    {[1.9, 2.08, 2.26, 2.44, 2.62].map(y => <Block key={y} at={[-.85, y, -1.38]} size={[.76, .06, .03]} color="#141830" />)}
    <Shaft at={[-.35, 1.5, -.9]} tilt={.62} w={.5} h={2.8} color="#8FB0FF" strength={.3} />
    <Person who="hacker" keys={keys} at={[.28, .04, -.2]} t={t} light={NIGHT} hop={jump(t, c('pasok'), .15)} />
    <Desk at={[0, 0, .35]} w={2} color="#4A3426" />
    <Monitor at={[-.5, .78, .45]} svg={codeScreen(t)} s={.95} />
    <Mug at={[.62, .78, .5]} t={t} />
    <Block at={[.08, .8, .6]} size={[.42, .03, .16]} color="#20232E" />
    <pointLight position={[-.2, 1.35, .8]} color="#52FF98" intensity={2.4 + Math.sin(t * 17) * .4} distance={3.2} />
    <Banner t={t} at={.25} until={c('hacker') - .1} stops={stops} svg={sign('2016')} share={.6} />
    <Banner t={t} at={c('bangladesh')} stops={stops} svg={sign('BANGLADESH')} />
  </>;
}

// ---------------------------------------------------------------- 5. cut open: the order travels under the sea to New York
export function Send({t, c, d}: P) {
  const sent = go(t, c('utos') - .2, c('york') + .5), x = mix(-1.5, 2.9, sent);
  const stops: Stop[] = [[0, [-1.5, 1.5, 5.2], [-1.5, 1.2, 0]], [c('utos') - .2, [-1.4, 1.4, 4.6], [-1.4, 1.1, 0]], [c('york') + .5, [2.7, 1.5, 4.8], [2.7, 1.25, 0]],
    [c('tago'), [2.9, 1.75, 3.7], [2.9, 1.55, 0]], [c('ilipat'), [2.9, 1.7, 4.3], [2.9, 1.45, 0]], [d, [2.9, 1.65, 3.9], [2.9, 1.5, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, c('bilyon'), stops, .07)} />
    <Light back="#18224A" fill={['#8FA4E8', '#38261A', .95]} sun={['#B8C8FF', 1.6, [-4, 6, 5]]} haze={[10, 30]} />
    {/* the sea, cut open: water, sand, and the cable on the sea floor */}
    <Block at={[.7, .42, -.55]} size={[12, .84, .3]} color="#1C6FA8" glow="#0A2E4C" />
    <Block at={[.7, .86, -.5]} size={[12, .06, .34]} color="#7FD0F0" glow="#2A6C88" />
    <Block at={[.7, -.2, -.5]} size={[12, .42, .42]} color="#C79A5A" />
    <Block at={[.7, -.75, -.5]} size={[12, .7, .42]} color="#8A5A34" />
    <Block at={[.7, -1.5, -.5]} size={[12, .8, .42]} color="#5A3A24" />
    {Array.from({length: 40}, (_, i) => <Block key={i} at={[-4 + (i * 1.37) % 10, -.2 - (i * .31) % 1.3, -.26]} size={[.09, .06, .03]} color="#D8C8A8" turn={[0, 0, i]} />)}
    <Pole at={[.7, .12, -.3]} r={.045} h={7} color="#20242E" turn={[0, 0, Math.PI / 2]} />
    {Array.from({length: 10}, (_, i) => <Glow key={i} at={[-4 + ((t * .4 + i * .9) % 9), .25 + (i % 4) * .15, -.3]} size={.1} color="#BFEFFF" strength={.6} />)}
    {/* left shore: the hacker. right shore: New York */}
    <Block at={[-1.65, .93, -.45]} size={[1.5, .14, .5]} color="#5C8A44" />
    <Person who="hacker" face={t > c('utos') ? 'laugh' : 'smug'} arms={t > c('utos') ? 'cheer' : 'reach'} at={[-1.65, 1, -.35]} size={.6} t={t} light={NIGHT} />
    <Block at={[2.9, .93, -.45]} size={[2.3, .14, .5]} color="#6A6E7C" />
    {[[1.95, .42, 1.4], [2.4, .36, 2.1], [3.45, .4, 1.75], [3.9, .34, 1.15], [1.45, .3, .9], [4.35, .4, 1.55]].map(([bx, w, h], i) => <Tower key={i} at={[bx, .98, -.9 - (i % 2) * .4]} w={w} h={h} seed={i + 3} />)}
    {/* the vault in the middle of it */}
    <Block at={[2.9, 1.52, -.55]} size={[.78, 1.04, .2]} color="#D8D2C0" />
    <VaultDoor at={[2.9, 1.5, -.42]} s={.27} spin={t} />
    <Glow at={[2.9, 1.5, -.3]} size={1.5} color="#FFD060" strength={.7 * ramp(t, c('tago'), .4)} />
    {/* the message on its way */}
    {sent > 0 && sent < 1 && <><Glow at={[x, .14, -.2]} size={.75} color="#7CFFB0" strength={.95} /><Card svg={paper} at={[x, .34, -.15]} s={.5} turn={-.3 + Math.sin(t * 15) * .1} /></>}
    <Sparks t={t} at={c('york') + .5} from={[2.9, 1.1, -.2]} color="#7CFFB0" />
    <Banner t={t} at={c('york')} until={c('ilipat') - .1} stops={stops} svg={sign('NEW YORK')} y={.68} share={.66} />
    <Banner t={t} at={c('ilipat')} stops={stops} svg={orderScreen} y={.3} share={.74} />
    <Banner t={t} at={c('bilyon')} stops={stops} svg={amount('$1 BILYON!')} y={-.24} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 6. they break the printer so no one finds out
export function Imprenta({t, c, d}: P) {
  const broken = c('sinira'), bang = broken + .25, out = go(t, c('papel') - .2, c('mabisto'));
  const stops: Stop[] = [[0, [.7, 2.5, 5.6], [0, 1.2, 0]], [c('papel'), [-.05, 1.75, 3.7], [-.05, 1.25, 0]], [broken - .3, [.2, 1.75, 4.3], [.1, 1.3, 0]],
    [broken + .3, [.1, 1.65, 4.5], [.05, 1.3, 0]], [d, [0, 1.6, 3.9], [.05, 1.28, 0]]];
  const sneak: Key[] = [{at: 0, face: 'smug', arms: 'chin', look: -.7}, {at: broken - .7, face: 'smug', arms: 'hammerUp'}, {at: broken, face: 'laugh', arms: 'hammerDown'}, {at: broken + .6, face: 'laugh', arms: 'cheer', look: 0}];
  return <>
    <Fly t={t} stops={shaken(t, bang, shaken(t, broken, stops, .09), .08)} />
    <Light back="#DCEBEA" fill={['#ffffff', '#9AA8A0', 1.1]} sun={['#FFF8E6', 1.7, [-5, 4.5, 3]]} />
    <Room floor="#8FA39C" wall="#DDEBE4" low="#6FA89C" z={-1.3} smooth />
    {/* window, filing shelf and a plant, so it reads as an office */}
    <Block at={[-.75, 2.2, -1.2]} size={[.7, .8, .04]} color="#8FD0F4" glow="#3A7AA0" />
    {[-1.1, -.75, -.4].map(x => <Block key={x} at={[x, 2.2, -1.17]} size={[.04, .84, .03]} color="#F4F4F0" />)}
    {[1.79, 2.2, 2.61].map(y => <Block key={y} at={[-.75, y, -1.17]} size={[.74, .04, .03]} color="#F4F4F0" />)}
    {[0, 1, 2, 3, 4].map(i => <Block key={i} at={[.5 + i * .13, 1.78, -1.12]} size={[.1, .32, .14]} color={['#C9453A', '#3A6AB0', '#E0A830', '#4A8A4A', '#8A5AA0'][i]} />)}
    <Block at={[.76, 1.6, -1.12]} size={[.78, .04, .2]} color="#8A6A48" />
    {t >= broken - .8 && <Person who="hacker" keys={sneak} at={[.5, 0, -.4]} t={t} size={.95} hop={jump(t, broken, .15)} />}
    <Shaft at={[-.7, 2, -.7]} tilt={-.6} w={.7} strength={.3} />
    <Desk at={[-.12, 0, .15]} w={1.25} />
    <Printer at={[-.2, .78, .2]} t={t} shake={t >= broken ? Math.max(.25, 1 - (t - broken) * .5) : 0} />
    {out > 0 && t < broken && <Card svg={paper} at={[-.2, 1.2 + out * .38, .3]} s={.9} />}
    <Sticker t={t} at={c('mabisto')} until={broken} where={[.12, 2, .4]} svg={amount('!', '#FF3A2A')} s={.9} />
    {t >= broken && <>
      {[0, 1, 2].map(i => {const u = (t * .7 + i / 3) % 1; return <Cloud key={i} at={[Math.sin(i * 3) * .2, 1.3 + u * .9, .1]} size={.2 + u * .4} color="#4A4A52" strength={.75 * (1 - u)} />;})}
      {Array.from({length: 6}, (_, i) => {const u = go(t, broken + i * .1, broken + 1.3 + i * .1); return u > 0 && u < 1 && <Card key={i} svg={paper} at={[Math.sin(i * 4) * u * 1.1, 1.15 + Math.sin(u * 3.1) * .9 - u * .5, .35]} s={.35} turn={u * 8 + i} />;})}
      <pointLight position={[0, 1.3, .5]} color="#FF4020" intensity={Math.max(0, Math.sin(t * 20)) * 3} distance={2.5} />
    </>}
    <Sparks t={t} at={broken} from={[-.15, 1.15, .5]} /><Sparks t={t} at={broken + .2} from={[-.35, 1.25, .5]} color="#FF7A2A" />
    <Debris t={t} at={broken} from={[-.2, 1, .45]} />
    <Sticker t={t} at={bang + .15} where={[-.34, 1.75, .5]} svg={cross} s={.9} />
  </>;
}

// ---------------------------------------------------------------- 7. the employee shrugs it off
export function Kape({t, c, d, say}: P) {
  const line = c('sira') - .1, talking = t >= line && t < c('ako') + .6;
  const keys: Key[] = [{at: 0, face: 'think', arms: 'rest', look: .8}, {at: line, arms: 'chin', look: .4}, {at: c('kape'), arms: 'holdUp', look: 0, tilt: -5}, {at: c('ako') + .6, face: 'sleep', arms: 'holdUp', tilt: 6}];
  const cup = c('kape') + .25;
  const hold = (p: V): V => [p[0] - .02, p[1] - .07, p[2] + .06];
  return <>
    <Fly t={t} stops={[[0, [-.3, 1.9, 4.6], [0, 1.15, 0]], [line, [-.05, 1.65, 3.6], [0, 1.3, 0]], [c('kape'), [.02, 1.62, 3], [0, 1.4, 0]], [d, [.05, 1.6, 2.6], [-.02, 1.45, 0]]]} />
    <Light back="#F7D9A6" fill={['#FFE8C4', '#7A4E30', .95]} sun={['#FFB45A', 2.7, [-6, 3.4, 3]]} rim={['#FFE0B0', 1.2]} />
    <Room floor="#9A6A4A" wall="#F2D9B0" low="#C98A52" z={-1.4} />
    <Shaft at={[-.55, 1.9, -.7]} tilt={-.7} w={.55} color="#FFD9A0" strength={.38} /><Shaft at={[.05, 2.1, -.9]} tilt={-.7} w={.25} color="#FFD9A0" strength={.28} />
    <Desk at={[.8, 0, -.5]} w={.85} />
    <Printer at={[.8, .78, -.5]} t={t} />
    {[0, 1, 2].map(i => {const u = (t * .45 + i / 3) % 1; return <Cloud key={i} at={[.8 + Math.sin(i * 3) * .1, 1.2 + u * .8, -.4]} size={.15 + u * .35} color="#55555C" strength={.65 * (1 - u)} />;})}
    <Person who="empleyado" keys={keys} at={[0, 0, 0]} t={t} talk={talking ? say : undefined} />
    <Mug at={t >= cup ? hold(grip(keys, t, here, 1, 'l')) : [.5, .79, -.15]} t={t} />
    {t < cup && <Desk at={[.55, 0, -.2]} w={.4} />}
  </>;
}

// ---------------------------------------------------------------- 8. they picked the day when everyone is away
export function Araw({t, c, d}: P) {
  const party = ramp(t, c('chinese') - .25, .5);
  const first = c('bangladesh') - .75;
  const stops: Stop[] = [[0, [.2, 1.3, 3.1], [.22, 1.05, .4]], [first - .2, [.1, 1.4, 3.5], [.12, 1.15, .3]], [first + .4, [0, 1.75, 4.3], [0, 1.6, 0]], [c('holiday'), [.05, 1.65, 4.15], [0, 1.5, 0]],
    [d, [0, 1.7, 4.6], [0, 1.65, 0]]];
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'chin'}, {at: c('bangladesh'), face: 'think', arms: 'reach', look: -.5}, {at: c('york'), look: .5}, {at: c('pinas'), face: 'smug', arms: 'hips', look: 0},
    {at: c('chinese'), face: 'laugh', arms: 'cheer'}];
  return <>
    <Fly t={t} stops={stops} />
    <Light back={party > .5 ? '#5A0E14' : '#20305A'} fill={party > .5 ? ['#FFC080', '#400808', .85] : ['#9FB4F0', '#201830', .9]} sun={[party > .5 ? '#FFB050' : '#C8D8FF', 2, [-4, 5, 5]]} rim={[party > .5 ? '#FFD060' : '#80A0FF', 1.4]} />
    <Floor color={party > .5 ? '#8A1E1A' : '#2E3660'} />
    <Glow at={[0, 1.6, -1]} size={4} color={party > .5 ? '#FF8A20' : '#5070FF'} strength={.35} />
    <Sticker t={t} at={first} where={[-.37, 2.18, -.1]} svg={calendar('BANGLADESH', 'WEEKEND', 'walang pasok')} s={1.22} turn={.05} />
    <Sticker t={t} at={c('york') - .3} where={[.37, 2.18, -.1]} svg={calendar('NEW YORK', 'WEEKEND', 'walang pasok')} s={1.22} turn={-.05} />
    <Sticker t={t} at={c('pinas')} where={[-.18, 1.4, 0]} svg={calendar('PILIPINAS', 'HOLIDAY', 'Chinese New Year', '#E8901E')} s={1.25} turn={.03} />
    {party > 0 && <>
      {[-.7, -.25, .25, .7].map((x, i) => <Lantern key={i} at={[x, 2.98 - (i % 2) * .12 + (1 - party) * 1.2, -.3]} t={t} seed={i} />)}
      {[0, .5, 1, 1.5, 2, 2.5].map((o, i) => <Sparks key={i} t={t} at={c('chinese') + o * .7} from={[(i % 2 ? .6 : -.55), 1.9 + (i % 3) * .3, .2]} color={['#FFD54A', '#FF5A3A', '#7CFFB0'][i % 3]} reach={.6} />)}
    </>}
    <Person who="hacker" keys={keys} at={[.36, 0, .5]} size={.6} t={t} hop={jump(t, c('chinese'), .15)} />
    <Banner t={t} at={c('araw') - .4} until={first - .1} stops={stops} svg={amount('TAMANG ARAW')} y={.55} />
  </>;
}
