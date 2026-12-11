// Scenes 9 to 17: the word that stopped them, the money in Makati, the casino, the email and the lesson.
import React from 'react';
import {Fly, Banner, Sticker, go, jump, grip, here, shaken} from './kit.tsx';
import type {P, Stop, Key} from './kit.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import {Card, Glow, Cloud, Block, Pole, Person, Light, Floor, Wall, Room, Shaft, Cash, Pile, Bills, VaultDoor, Tower, Desk, Monitor, Wheel, Chips, Sparks, Debris} from './set.tsx';
import {amount, stop, streetSign, ship, codeScreen, emailScreen, finger, phoneLink, orderScreen} from './art.ts';
import {cross, question, zing, sign, glass} from '../v58-balut/art.ts';
import {Water, Palm, Hut, Banana, Grass} from '../v58-balut/props.tsx';
import {NIGHT} from './toon.ts';

// ---------------------------------------------------------------- 9. the money is rolling in... and one word stops it
export function Jupiter({t, c, d}: P) {
  const halt = c('jupiter'), roll = Math.min(t, c('pero'));
  const fall = ramp(t, halt - .18, .18);
  const keys: Key[] = [{at: 0, face: 'laugh', arms: 'cheer'}, {at: c('pero'), face: 'think', arms: 'rest', look: -.6}, {at: c('salita'), face: 'sweat', arms: 'chin'}, {at: halt, face: 'shocked', arms: 'cheer'}];
  const stops: Stop[] = [[0, [-.4, 1.9, 4.6], [0, 1.05, 0]], [c('makuha') + .5, [.2, 1.5, 3.6], [.15, 1.05, 0]], [c('salita'), [0, 1.7, 4.2], [0, 1.35, 0]], [halt + .2, [0, 1.55, 4.4], [0, 1.4, 0]], [d, [0, 1.55, 3.8], [0, 1.5, 0]]];
  const red = t >= halt;
  return <>
    <Fly t={t} stops={shaken(t, halt, stops, .14)} />
    <Light back={red ? '#3A0606' : '#12203A'} fill={red ? ['#FF9080', '#200404', .8] : ['#90B0E8', '#101420', .85]} sun={[red ? '#FF7050' : '#D0E0FF', 2.3, [-4, 5, 4]]} rim={[red ? '#FF3020' : '#50FFA0', 1.4]} />
    <Floor color={red ? '#5A1A16' : '#2A3448'} />
    {/* the conveyor of money heading for the hacker */}
    <Block at={[-.3, .5, .3]} size={[3.2, .09, .42]} color="#30343E" />
    {[-1.4, -.6, .2, 1].map(x => <Block key={x} at={[x, .24, .3]} size={[.08, .5, .3]} color="#22252C" />)}
    {Array.from({length: 9}, (_, i) => <Cash key={i} at={[-1.9 + ((roll * .75 + i * .36) % 2.4), .6, .3]} turn={Math.sin(i * 4) * .3} />)}
    <Person who="hacker" keys={keys} at={[.6, 0, -.05]} size={.85} t={t} hop={jump(t, halt, .3)} shake={t >= c('salita') && t < halt ? .35 : 0} />
    {t >= halt - .18 && <group position={[-.12, mix(4.4, 1.85, fall), .15]} rotation={[0, 0, Math.sin((t - halt) * 22) * .09 * Math.max(0, 1 - (t - halt))]}><Card svg={stop('JUPITER')} at={here} s={2.1} /></group>}
    <Debris t={t} at={halt} from={[-.1, .7, .4]} color="#C8564A" n={26} />
    <Glow at={[-.12, 1.85, 0]} size={4} color="#FF2A14" strength={red ? .35 + Math.sin(t * 12) * .12 : 0} />
    <Banner t={t} at={c('salita') - .1} until={halt - .15} stops={stops} svg={amount('ISANG SALITA...', '#ffffff')} y={.55} />
  </>;
}

// ---------------------------------------------------------------- 10. a street in Makati, and a ship with the same name
export function Barko({t, c, d}: P) {
  const sail = ramp(t, c('barko') - .5, 1);
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: .6}, {at: c('makati'), face: 'smug', arms: 'hips', look: 0}, {at: c('barko'), face: 'think', arms: 'chin', look: .7},
    {at: c('bawal'), face: 'sweat'}, {at: c('jupiter'), face: 'shocked', arms: 'cheer', look: 0}];
  const stops: Stop[] = [[0, [-.5, 2.3, 5.8], [0, 1.3, -.5]], [c('street') + .1, [-.2, 1.75, 3.7], [-.15, 1.6, 0]], [c('barko') - .5, [0, 1.7, 4.2], [0, 1.4, 0]],
    [c('barko') + .5, [.15, 1.4, 3.6], [.15, 1.15, 0]], [c('jupiter') - .2, [0, 1.7, 4.8], [0, 1.4, 0]], [d, [0, 1.65, 4.4], [0, 1.45, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, c('jupiter'), stops, .06)} />
    <Light back="#BDE4F4" fill={['#ffffff', '#A89070', 1.15]} sun={['#FFF0C8', 2.2, [-5, 6, 4]]} />
    <Floor color="#B9B3A6" />
    {[[-2.2, .8, 3.4, '#C9876A'], [-1.2, .6, 2.3, '#7FA8B8'], [1.9, .8, 2.9, '#D8C08A'], [.9, .55, 1.9, '#9A8AC0'], [-.1, .7, 3.8, '#8FB89A']].map(([x, w, h, wall], i) =>
      <Tower key={i} at={[x as number, 0, -3.4 - (i % 2)]} w={w as number} h={h as number} seed={i + 11} wall={wall as string} lit="#EAF6FF" dark="#5A7898" share={.35} glow={.25} />)}
    <Sticker t={t} at={c('street') - .2} where={[-.28, 1.95, 0]} svg={streetSign} s={1.5} />
    {sail > 0 && <>
      <Water at={[.75, .02, .35]} size={[1.5, 1]} mood="morning" />
      <Card svg={ship} at={[mix(2.4, .36, sail), .72 + Math.sin(t * 3) * .03, .45]} s={1.3} turn={Math.sin(t * 2.4) * .04} />
    </>}
    <Sticker t={t} at={c('bawal')} until={c('jupiter') - .1} where={[.4, 1.02, .65]} svg={cross} s={.75} />
    <Person who="noa" keys={keys} at={[-.4, 0, .6]} size={.62} t={t} hop={jump(t, c('jupiter'), .18)} />
    <Sticker t={t} at={c('jupiter')} where={[.36, 1.38, .5]} svg={amount('=')} s={1} turn={1.57} />
    <Banner t={t} at={c('bawal')} until={c('jupiter') - .1} stops={stops} svg={sign('BAWAL PADALHAN', '#E3271C', '#fff')} y={.7} />
    <Banner t={t} at={c('jupiter')} stops={stops} svg={amount('PAREHONG PANGALAN!')} y={.74} share={.92} />
  </>;
}

// ---------------------------------------------------------------- 11. New York gets suspicious and blocks most of it
export function Harang({t, c, d}: P) {
  const block = c('naharang');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.7}, {at: c('york') + .5, face: 'shocked', arms: 'reach', lean: -10}, {at: block, face: 'angry', arms: 'cheer', lean: 0, look: 0}];
  const stops: Stop[] = [[0, [.2, 1.8, 4], [0, 1.2, 0]], [c('york') + .5, [.1, 1.6, 3.5], [.02, 1.35, 0]], [block - .1, [0, 1.65, 3.9], [0, 1.3, 0]], [d, [0, 1.6, 3.5], [0, 1.35, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, block, stops, .12)} />
    <Light back="#101A28" fill={['#7088B0', '#141008', .75]} sun={['#FFD9A0', 1.9, [-3, 4.5, 4]]} rim={['#6090FF', 1.3]} />
    <Room floor="#33424E" wall="#40586A" low="#2C3E4C" z={-1.4} />
    {/* a hanging lamp makes a pool of light */}
    <Pole at={[.35, 2.85, -.2]} r={.01} h={.8} color="#15181E" /><Pole at={[.35, 2.42, -.2]} r={.22} top={.07} h={.16} color="#C9A040" />
    <Shaft at={[.35, 1.4, -.25]} tilt={0} w={1} h={2} color="#FFD890" strength={.32} />
    <pointLight position={[.35, 2.2, .2]} color="#FFD080" intensity={4} distance={3.5} />
    <Person who="guwardiya" keys={keys} at={[.36, .04, -.2]} t={t} hop={jump(t, block, .18)} />
    <Desk at={[0, 0, .3]} w={1.9} color="#6A4426" />
    <Monitor at={[-.28, .78, .4]} svg={orderScreen} s={.75} glow="#B0D0FF" />
    {t > c('york') && t < block && <Card svg={glass} at={[-.1 + Math.sin(t * 4) * .07, 1.12, .75]} s={.6} />}
    <Sticker t={t} at={c('york') + .45} until={block} where={[.7, 2.1, .2]} svg={question} s={.55} />
    <Sticker t={t} at={block} where={[-.22, 1.22, .75]} svg={stop('HARANG!')} s={.95} turn={-.12} />
    <Debris t={t} at={block} from={[-.22, .9, .7]} color="#5FB35A" />
    <Banner t={t} at={.1} until={block - .15} stops={stops} svg={sign('NEW YORK')} share={.6} y={.68} />
  </>;
}

// ---------------------------------------------------------------- 12. but 81 million still gets through
export function Lusot({t, c, d}: P) {
  const pile = go(t, c('nakalusot'), c('piso') + .4);
  const keys: Key[] = [{at: 0, face: 'sweat', arms: 'chin'}, {at: c('nakalusot') + .2, face: 'laugh', arms: 'cheer'}, {at: c('apat'), face: 'shocked', arms: 'cheer'}, {at: c('piso'), face: 'laugh'}];
  const stops: Stop[] = [[0, [0, 3.2, 4.6], [0, 1.7, -.5]], [c('nakalusot') + .5, [-.2, 1.6, 4], [0, .95, 0]], [c('walumpu') + .3, [.15, 1.8, 4.6], [0, 1.35, 0]], [c('apat'), [0, 1.25, 3.7], [0, 1.05, 0]], [d, [0, 1.7, 4.7], [0, 1.35, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, c('apat'), shaken(t, c('walumpu'), stops, .08), .1)} />
    <Light back="#7CC8F8" fill={['#ffffff', '#C0A070', 1.1]} sun={['#FFE0A0', 2.8, [-6, 5, 3]]} />
    <Floor color="#CFC3AC" />
    {[[-1.9, .8, 3.8, '#E0A878'], [-.95, .6, 2.5, '#88B0C8'], [1.15, .7, 3.3, '#E8D090'], [2.1, .8, 2.4, '#B098C8'], [.1, .65, 1.9, '#98C0A8']].map(([x, w, h, wall], i) =>
      <Tower key={i} at={[x as number, 0, -2.8 - (i % 2) * .8]} w={w as number} h={h as number} seed={i + 21} wall={wall as string} lit="#F4FBFF" dark="#5880A8" share={.35} glow={.25} />)}
    <Shaft at={[-.6, 2.2, -.8]} tilt={-.55} w={.6} color="#FFF0C0" strength={.35} />
    <Bills t={t} n={22} at={[0, .1, .2]} spread={[1.8, 3, 1]} speed={.55} />
    <Pile at={[-.22, 0, .45]} w={5} high={5} k={pile} s={1} />
    <Person who="hacker" keys={keys} at={[.52, 0, .2]} size={.75} t={t} hop={jump(t, c('walumpu'), .25) + jump(t, c('piso'), .2)} />
    <Sparks t={t} at={c('walumpu')} from={[0, 1.9, .6]} /><Sparks t={t} at={c('apat')} from={[-.3, 1.6, .6]} color="#7CFFB0" />
    <Banner t={t} at={c('walumpu')} until={c('apat') - .1} stops={stops} svg={amount('$81 MILYON')} share={.92} />
    <Banner t={t} at={c('apat')} stops={stops} svg={amount('₱4 BILYON!')} share={.95} />
  </>;
}

// ---------------------------------------------------------------- 13. into the casinos, where no law was watching
export function Casino({t, c, d}: P) {
  const gone = go(t, c('inilabas'), c('casino') + 1), ask = c('bakit'), law = c('batas');
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'reach', look: -.4}, {at: c('casino'), face: 'laugh', arms: 'cheer', look: 0}, {at: ask, face: 'smug', arms: 'hips'}, {at: law, face: 'laugh', arms: 'chin'}];
  const guide: Key[] = [{at: 0, face: 'think', arms: 'chin', look: .6}, {at: c('noon'), face: 'happy', arms: 'reach', look: 0}, {at: law, face: 'shocked', arms: 'cheer'}, {at: c('marumi'), face: 'angry', arms: 'hips'}];
  const stops: Stop[] = [[0, [-.6, 1.6, 3.4], [-.25, .95, .3]], [c('casino') - .2, [0, 2.3, 4.2], [0, 1, 0]], [c('casino') + .7, [.2, 2.5, 2.7], [0, .8, .35]],
    [ask - .2, [0, 1.8, 4.3], [0, 1.25, 0]], [c('noon'), [-.3, 1.65, 3.5], [-.22, 1.3, 0]], [law, [0, 1.75, 4.4], [0, 1.35, 0]], [d, [.05, 1.7, 3.9], [0, 1.4, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, law, stops, .07)} />
    <Light back="#1C0830" fill={['#B070FF', '#20041A', .8]} sun={['#FFC868', 2.2, [-3, 5, 4]]} rim={['#FF40C0', 1.6]} />
    <Floor color="#4A0E48" />
    <Wall at={[0, 3, -1.9]} size={[6, 6]} color="#3A1458" />
    {Array.from({length: 18}, (_, i) => <Glow key={i} at={[-1.5 + (i % 6) * .6, 2.1 + Math.floor(i / 6) * .45, -1.75]} size={.3 + (Math.floor(t * 5 + i) % 3 === 0 ? .22 : 0)} color={['#FFD040', '#FF40B0', '#40D0FF'][(i + Math.floor(t * 3)) % 3]} strength={.9} />)}
    <Shaft at={[Math.sin(t * 1.7) * .7, 2.1, -.6]} tilt={Math.sin(t * 1.7) * .5} w={.5} color="#FF80E0" strength={.3} />
    <Shaft at={[Math.cos(t * 1.3) * .7, 2.1, -.7]} tilt={Math.cos(t * 1.3) * .5} w={.4} color="#80E0FF" strength={.26} />
    {/* the table */}
    <Pole at={[0, .62, .35]} r={.92} h={.09} color="#157A44" sides={48} />
    <Pole at={[0, .58, .35]} r={.97} h={.07} color="#7A4A1E" sides={48} />
    <Pole at={[0, .28, .35]} r={.14} h={.56} color="#3A220C" />
    <Wheel at={[-.2, .72, .45]} t={t} s={.8} />
    <Chips at={[.34, .68, .75]} n={Math.round(2 + gone * 9)} color="#E32A2A" /><Chips at={[.52, .68, .5]} n={Math.round(1 + gone * 7)} color="#2A6AE3" /><Chips at={[.3, .68, .3]} n={Math.round(1 + gone * 6)} color="#E8A81E" />
    <Pile at={[-.55, .67, .2]} w={3} high={3} k={1 - gone} s={.75} />
    <Sparks t={t} at={c('casino')} from={[0, 1.2, .8]} />
    <Person who="hacker" keys={keys} at={[.42, 0, -.65]} t={t} />
    {t >= ask - .15 && <Person who="noa" keys={guide} at={[-.2, .36, 1.45]} size={.52} t={t} hop={jump(t, ask, .2)} />}
    <Sticker t={t} at={ask} until={c('noon')} where={[-.38, 1.75, 1]} svg={question} s={.55} />
    <Banner t={t} at={c('casino')} until={ask - .1} stops={stops} svg={sign('CASINO', '#FFD040')} share={.65} />
    <Banner t={t} at={law} until={c('marumi')} stops={stops} svg={sign('WALANG BANTAY', '#E3271C', '#fff')} />
    <Banner t={t} at={c('marumi')} stops={stops} svg={amount('MARUMING PERA', '#9CFF6A')} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 14. only a little came back
export function Nabawi({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'think', arms: 'rest', look: -.6}, {at: c('bahagi'), face: 'sweat', arms: 'chin'}, {at: c('nabawi'), face: 'sweat', arms: 'rest', tilt: 12, look: 0}];
  const stops: Stop[] = [[0, [0, 2, 4.8], [0, 1, 0]], [d, [-.1, 1.5, 3.5], [-.08, .95, .1]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#262C34" fill={['#8894A4', '#15181C', .7]} sun={['#C8D4E4', 1.3, [2, 6, 3]]} />
    <Room floor="#59616C" wall="#6E7884" low="#4C545E" z={-1.6} />
    <Shaft at={[-.35, 1.7, -.1]} tilt={0} w={.95} h={3.2} strength={.28} />
    <Cash at={[-.32, .06, .45]} s={1.3} turn={.4} />
    <Person who="noa" keys={keys} at={[.18, 0, 0]} size={.85} t={t} />
    <Banner t={t} at={c('bahagi') - .15} stops={stops} svg={sign('KAUNTI LANG')} y={.72} share={.6} />
  </>;
}

// ---------------------------------------------------------------- 15. and how did they get in?
export function PaanoPumasok({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'chin', lean: 0}, {at: c('paano'), face: 'think', lean: -7, tilt: -8}, {at: c('hacker'), face: 'shocked', arms: 'hips', tilt: 6, lean: 5}];
  return <>
    <Fly t={t} stops={[[0, [.3, 1.75, 4.3], [0, 1.4, 0]], [d, [0, 1.65, 2.5], [0, 1.55, 0]]]} />
    <Light back="#0A0E20" fill={['#4858A0', '#100810', .65]} sun={['#FFA850', 2.4, [-5, 2, 3]]} rim={['#60A0FF', 2]} />
    <Floor color="#1C2038" plain />
    <Glow at={[0, 1.7, -1]} size={3.2} color="#3860FF" strength={.4} />
    <Shaft at={[.6, 2, -.6]} tilt={.5} w={.45} color="#90B0FF" strength={.28} />
    <Person who="noa" keys={keys} at={[0, 0, 0]} t={t} light={NIGHT} />
    <Sticker t={t} at={c('hacker')} where={[.5, 2.2, .2]} svg={question} s={.6} turn={-.2} />
  </>;
}

// ---------------------------------------------------------------- 16. one email. one click.
export function Email({t, c, d}: P) {
  const click = c('click') + .15, done = t >= click, reach = ramp(t, c('empleyado') - .1, click - c('empleyado'));
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'rest', look: -.4}, {at: c('trabaho'), face: 'think', arms: 'chin'}, {at: c('empleyado'), face: 'happy', arms: 'reach'}, {at: click + .35, face: 'shocked', arms: 'cheer'}];
  const stops: Stop[] = [[0, [0, 1.8, 3.2], [-.1, 1.7, 0]], [c('galing'), [0, 1.75, 4.2], [0, 1.4, 0]], [c('empleyado'), [-.15, 1.7, 3.5], [-.12, 1.45, 0]], [click, [-.2, 1.7, 3.1], [-.18, 1.55, 0]], [click + .5, [0, 1.8, 4.6], [0, 1.35, -.2]], [d, [0, 1.8, 4.9], [0, 1.35, -.2]]];
  return <>
    <Fly t={t} stops={shaken(t, click, stops, .12)} />
    <Light back={done ? '#220408' : '#0B1024'} fill={done ? ['#FF7060', '#180204', .7] : ['#5868B0', '#080A14', .7]} sun={[done ? '#FF5040' : '#8EA8FF', 1.2, [4, 5, 3]]} rim={[done ? '#FF3020' : '#7090FF', 1.5]} haze={[7, 20]} />
    <Room floor="#242A48" wall="#2C3460" low="#1C2244" z={-1.7} />
    {done && <group position={[.5, 0, -1]}><Person who="hacker" face="laugh" arms="cheer" at={here} size={1.15} t={t} hop={ramp(t, click, .35) * .25} light={NIGHT} /></group>}
    <Person who="empleyado" keys={keys} at={[.4, 0, .1]} size={.76} t={t} light={NIGHT} hop={jump(t, click + .35, .2)} />
    <Sticker t={t} at={0} where={[-.17, 1.8, .25]} svg={emailScreen(done)} s={1.35} />
    <pointLight position={[-.1, 1.5, .8]} color={done ? '#FF4030' : '#D8E4FF'} intensity={2.6} distance={3} />
    <Glow at={[-.17, 1.8, .1]} size={2.2} color={done ? '#FF3020' : '#A0C0FF'} strength={.4} />
    {t >= c('empleyado') - .1 && t < click + .4 && <Card svg={finger} at={[mix(.4, -.1, reach), mix(.55, 1.2, reach) - (done ? .04 : 0), .5]} s={.8} turn={.35} />}
    <Sparks t={t} at={click} from={[-.17, 1.5, .55]} color="#FF6040" reach={.9} />
    <Banner t={t} at={click} stops={stops} svg={amount('CLICK!', '#FF4A32')} y={.7} share={.75} />
  </>;
}

// ---------------------------------------------------------------- 17. think before you click
export function Ending({t, c, d}: P) {
  const think = c('isip'), big = c('bilyon');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: c('click'), face: 'think'}, {at: think, face: 'smug', arms: 'chin', look: 0, tilt: -6}, {at: big, face: 'shocked', arms: 'cheer', tilt: 0},
    {at: c('kapalit') + .5, face: 'laugh', arms: 'hips'}];
  const stops: Stop[] = [[0, [.1, 1.7, 3.3], [0, 1.35, 0]], [think, [.15, 1.65, 3.8], [.05, 1.35, 0]], [big, [0, 1.8, 4.6], [0, 1.25, 0]], [d, [0, 1.75, 4.1], [0, 1.3, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F5A65A" fill={['#FFD8B0', '#6A3A50', .95]} sun={['#FF9A3C', 3, [-7, 3, 3]]} rim={['#FFE0A0', 1.7]} haze={[10, 34]} />
    <Floor color="#B9764A" plain />
    <Glow at={[-2, 2.2, -7]} size={7} color="#FFD070" strength={.85} />
    <Palm at={[-1.6, 0, -2.4]} s={1.35} /><Palm at={[1.7, 0, -3]} s={1.6} /><Banana at={[1.15, 0, -1.4]} />
    <Hut at={[-1.9, 0, -6]} wall="#E8C170" roof="#B5523B" s={1.5} lit /><Hut at={[1.6, 0, -7.5]} wall="#7FB7B0" roof="#7A4A2C" s={1.5} lit />
    <Grass n={50} seed={31} spread={5} clear={1} />
    <Person who="noa" keys={keys} at={[.38, 0, 0]} t={t} hop={jump(t, big, .2)} />
    <Sticker t={t} at={.1} until={big} where={[-.25, 1.38, .35]} svg={phoneLink} s={1.3} turn={.06} />
    <Sticker t={t} at={think} until={big} where={[-.25, 1.38, .45]} svg={cross} s={.82} />
    {t >= big && <><Pile at={[-.45, 0, .5]} w={4} high={4} k={go(t, big, big + .8)} /><Bills t={t} n={12} at={[0, .3, .3]} spread={[1.8, 2.6, .8]} speed={.4} /></>}
    <Banner t={t} at={think} until={big - .1} stops={stops} svg={amount('MAG-ISIP MUNA!')} y={.68} share={.9} />
    <Banner t={t} at={c('kapalit') + .3} stops={stops} svg={sign('FOLLOW FOR MORE', '#FFD040')} y={.7} />
  </>;
}
