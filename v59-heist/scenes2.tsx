// Scenes 9 to 17: the word that stopped them, the money in Makati, the casino, the email and the lesson.
import React from 'react';
import {Fly, Banner, Sticker, Pop, go, jump, here, shaken, cut} from './kit.tsx';
import type {P, Stop, Key} from './kit.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import {Card, Glow, Person, Light, Floor, Wall, Room, Shaft, Cash, Pile, Bills, Sparks, Debris} from './set.tsx';
import {RB, Cy} from './props/base.tsx';
import {BoxWall, GoldBars, MoneyBag} from './props/vault.tsx';
import {Desk, Monitor, Keyboard, ServerRack, Chair, Cabinet, Mug, Clock, Binders, Poster, Plant, Window, CeilingLamp, DeskLamp, Papers, Phone, Stamp} from './props/office.tsx';
import {Building, StreetLamp, Tree, Car, Truck, Street, StreetSign, StopSign, Ship, BankFront} from './props/city.tsx';
import {Conveyor, Beacon, CasinoTable, Roulette, Chips, Cards, SlotMachine, Chandelier, Curtain, LawBook, Smartphone, scamScreen, mailScreen} from './props/things.tsx';
import {amount, finger} from './art.ts';
import {cross, question, sign, glass} from '../v58-balut/art.ts';
import {Water, Palm, Hut, Banana, Grass} from '../v58-balut/props.tsx';
import {NIGHT} from './toon.ts';

// ---------------------------------------------------------------- 9. the money is rolling in... and one word stops it
export function Jupiter({t, c, d}: P) {
  const halt = c('jupiter'), roll = Math.min(t, c('pero'));
  const fall = ramp(t, halt - .18, .18);
  const keys: Key[] = [{at: 0, face: 'laugh', arms: 'cheer'}, {at: c('pero'), face: 'think', arms: 'rest', look: -.6}, {at: c('salita'), face: 'sweat', arms: 'chin'}, {at: halt, face: 'shocked', arms: 'cheer'}];
  const stops: Stop[] = [[0, [-.5, 2, 4.8], [0, 1.1, 0]], [c('makuha') + .5, [.2, 1.55, 3.8], [.15, 1.1, 0]], ...cut(c('pero'), [-1, .95, 2.6], [-.35, .75, .3]),
    [c('salita') - .05, [-.7, .95, 2.4], [-.2, .75, .3]], ...cut(c('salita'), [.65, 1.4, 2.4], [.55, 1.3, 0]), [halt - .25, [.62, 1.4, 2.15], [.55, 1.3, 0]],
    ...cut(halt - .2, [0, 1.6, 4.5], [0, 1.45, 0]), [d, [0, 1.55, 3.9], [0, 1.5, 0]]];
  const red = t >= halt;
  return <>
    <Fly t={t} stops={shaken(t, halt, stops, .14)} />
    <Light back={red ? '#3A0606' : '#12203A'} fill={red ? ['#FF9080', '#200404', .75] : ['#90B0E8', '#101420', .8]} sun={[red ? '#FF7050' : '#D0E0FF', 2.2, [-4, 5, 4]]} rim={[red ? '#FF3020' : '#50FFA0', 1.4]} />
    <Floor color={red ? '#6A241E' : '#38445C'} />
    <Wall at={[0, 3, -1.5]} size={[7, 6]} color={red ? '#5A1814' : '#2A3858'} />
    <BoxWall at={[-1.25, .9, -1.3]} cols={4} rows={6} />
    <ServerRack at={[1.28, 0, -1.05]} t={t} turn={-.3} />
    {[0, 1, 2].map(i => <Cy key={i} at={[0, 2.75 - i * .13, -1.3]} r={.035} h={3.4} turn={[0, 0, Math.PI / 2]} color={['#E0A830', '#8A929E', '#C9453A'][i]} metal={.7} rough={.35} />)}
    <Beacon at={[-.55, 3, -1.15]} t={red ? t : 0} /><Beacon at={[.55, 3, -1.15]} t={red ? t + 1 : 0} />
    <Conveyor at={[-.3, 0, .3]} t={roll} />
    <MoneyBag at={[.95, 0, .55]} s={1.1} /><MoneyBag at={[1.2, 0, .2]} s={.9} />
    <Person who="hacker" wear={['headphones']} keys={keys} at={[.6, 0, -.1]} size={.85} t={t} hop={jump(t, halt, .3)} shake={t >= c('salita') && t < halt ? .35 : 0} />
    {t >= halt - .18 && <group position={[-.14, mix(4.6, 1.85, fall), .2]} rotation={[0, 0, Math.sin((t - halt) * 22) * .09 * Math.max(0, 1 - (t - halt))]}><StopSign at={here} r={.58} word="JUPITER" pole /></group>}
    <Debris t={t} at={halt} from={[-.1, .7, .5]} color="#C8564A" n={26} />
    <Glow at={[-.14, 1.85, -.1]} size={4} color="#FF2A14" strength={red ? .3 + Math.sin(t * 12) * .1 : 0} />
    <Banner t={t} at={c('salita') - .05} until={halt - .2} stops={stops} svg={amount('ISANG SALITA...', '#ffffff')} y={.62} />
  </>;
}

// ---------------------------------------------------------------- 10. a street in Makati, and a ship with the same name
export function Barko({t, c, d}: P) {
  const sail = ramp(t, c('barko') - .5, 1);
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: .6}, {at: c('makati'), face: 'smug', arms: 'hips', look: 0}, {at: c('barko'), face: 'think', arms: 'chin', look: .7},
    {at: c('bawal'), face: 'sweat'}, {at: c('jupiter'), face: 'shocked', arms: 'cheer', look: 0}];
  const stops: Stop[] = [[0, [-.7, 2.5, 6.2], [0, 1.35, -.5]], [c('street') - .2, [-.3, 1.9, 4.8], [-.1, 1.5, 0]], ...cut(c('street') - .15, [-.75, 1.4, 4], [-.18, 1.35, 0]),
    [c('barko') - .55, [-.5, 1.5, 4.2], [-.16, 1.33, 0]], ...cut(c('barko') - .5, [.8, 1.35, 3.9], [.06, .95, .4]), [c('bawal'), [.45, 1.3, 3.6], [.04, .95, .4]],
    ...cut(c('jupiter') - .2, [0, 1.75, 4.8], [0, 1.4, 0]), [d, [0, 1.65, 4.4], [0, 1.45, 0]]];
  const car = ((t * .55) % 5) - 2.5;
  return <>
    <Fly t={t} stops={shaken(t, c('jupiter'), stops, .06)} />
    <Light back="#BDE4F4" fill={['#ffffff', '#A89070', 1]} sun={['#FFF0C8', 2.3, [-5, 6, 4]]} />
    <Floor color="#CFC8B8" />
    <Building at={[-1.85, 0, -2.3]} w={.9} h={2.8} seed={11} wall="#D89070" shop="KAINAN" />
    <Building at={[-.85, 0, -2.5]} w={.9} h={2} seed={12} wall="#7FB0C0" shop="BOTIKA" awning="#2A7A5A" />
    <Building at={[.15, 0, -2.9]} w={.85} h={3.9} seed={13} wall="#9CC0A0" />
    <Building at={[1.1, 0, -2.4]} w={.85} h={2.3} seed={14} wall="#E0C488" shop="KAPE BAR" awning="#C9702C" />
    <Building at={[2.05, 0, -2.6]} w={.8} h={3.2} seed={15} wall="#A898C8" />
    <Street z={-1.15} />
    <Car at={[car, 0, -1.1]} color="#E0463A" /><Car at={[-car * 1.2, 0, -1.4]} color="#3A8AE0" turn={Math.PI} s={.9} />
    <Tree at={[-1.35, 0, -.55]} s={1.05} seed={4} /><Tree at={[1.45, 0, -.65]} s={.95} seed={8} />
    <StreetLamp at={[.55, 0, -.55]} />
    <StreetSign at={[-.3, 0, 0]} name="JUPITER" s={1.1} />
    {sail > 0 && <>
      <Water at={[.8, .04, .45]} size={[1.7, 1.1]} mood="morning" />
      <Ship at={[mix(2.6, .24, sail), .1 + Math.sin(t * 3) * .02, .55]} name="JUPITER" s={.55} t={t} />
    </>}
    <Sticker t={t} at={c('bawal')} until={c('jupiter') - .2} where={[.24, .95, .85]} svg={cross} s={.65} />
    <Person who="noa" keys={keys} at={[-.38, 0, .7]} size={.6} t={t} hop={jump(t, c('jupiter'), .18)} />
    <Banner t={t} at={c('bawal')} until={c('jupiter') - .2} stops={stops} svg={sign('BAWAL PADALHAN', '#E3271C', '#fff')} y={.7} />
    <Banner t={t} at={c('jupiter')} stops={stops} svg={amount('PAREHONG PANGALAN!')} y={.74} share={.92} />
  </>;
}

// ---------------------------------------------------------------- 11. New York gets suspicious and blocks most of it
export function Harang({t, c, d}: P) {
  const block = c('naharang');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.7}, {at: c('york') + .5, face: 'shocked', arms: 'reach', lean: -10}, {at: block, face: 'angry', arms: 'cheer', lean: 0, look: 0}];
  const stops: Stop[] = [[0, [.4, 1.9, 4.4], [0, 1.3, 0]], [c('york') + .45, [.2, 1.75, 4], [.05, 1.3, 0]], ...cut(c('york') + .5, [-.1, 1.5, 3], [.1, 1.4, 0]),
    [block - .15, [0, 1.5, 2.8], [.1, 1.4, 0]], ...cut(block - .1, [0, 1.7, 3.9], [0, 1.3, 0]), [d, [0, 1.6, 3.5], [0, 1.35, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, block, stops, .12)} />
    <Light back="#101A28" fill={['#7088B0', '#141008', .7]} sun={['#FFD9A0', 1.9, [-3, 4.5, 4]]} rim={['#6090FF', 1.3]} />
    <Room floor="#3A4A58" wall="#4A647A" low="#30445A" z={-1.4} />
    {/* a wall of security screens */}
    <RB at={[0, 2.18, -1.3]} size={[2.2, .08, .2]} color="#20262E" />
    <Monitor at={[-.7, 2.2, -1.22]} kind="cctv" t={t} s={.68} />
    <Monitor at={[0, 2.2, -1.22]} kind="graph" t={t} s={.68} />
    <Monitor at={[.7, 2.2, -1.22]} kind="cctv" t={t + .5} s={.68} />
    <Clock at={[-.75, 1.8, -1.28]} t={t * 4} />
    <Cabinet at={[1.15, 0, -.85]} color="#5A6A7E" />
    <CeilingLamp at={[.42, 2.45, -.25]} drop={.9} />
    <Shaft at={[.42, 1.4, -.3]} tilt={0} w={1} h={2} color="#FFD890" strength={.26} />
    <Chair at={[.4, 0, -.62]} color="#3A2A4A" />
    <Person who="amo" wear={['mustache']} keys={keys} at={[.36, .04, -.2]} t={t} hop={jump(t, block, .18)} />
    <Desk at={[0, 0, .3]} w={1.9} color="#7A4E2A" />
    <Monitor at={[-.3, .78, .35]} kind={t >= block ? 'error' : 'order'} s={.72} turn={.2} glow="#B0D0FF" />
    <Phone at={[.62, .78, .55]} t={t} />
    <DeskLamp at={[-.88, .78, .45]} />
    <Papers at={[.2, .78, .62]} n={6} />
    {t > c('york') && t < block && <Card svg={glass} at={[-.1 + Math.sin(t * 4) * .07, 1.12, .75]} s={.6} />}
    <Sticker t={t} at={c('york') + .45} until={block} where={[.7, 2.1, .2]} svg={question} s={.55} />
    <Pop t={t} at={block} where={[-.2, 1.2, .8]}><Stamp at={here} text="HARANG!" s={.85} /></Pop>
    <Debris t={t} at={block} from={[-.2, .9, .7]} color="#5FB35A" />
    <Banner t={t} at={.1} until={block - .15} stops={stops} svg={sign('NEW YORK')} share={.6} y={.74} />
  </>;
}

// ---------------------------------------------------------------- 12. but 81 million still gets through
export function Lusot({t, c, d}: P) {
  const pile = go(t, c('nakalusot'), c('piso') + .4);
  const keys: Key[] = [{at: 0, face: 'sweat', arms: 'chin'}, {at: c('nakalusot') + .2, face: 'laugh', arms: 'cheer'}, {at: c('apat'), face: 'shocked', arms: 'cheer'}, {at: c('piso'), face: 'laugh'}];
  const stops: Stop[] = [[0, [0, 3.2, 4.8], [0, 1.6, -.5]], [c('nakalusot') + .5, [-.2, 1.6, 4.1], [0, 1, 0]], ...cut(c('walumpu') - .1, [.6, 1.5, 3.3], [.25, 1.15, .2]),
    [c('apat') - .15, [.4, 1.55, 3.1], [.23, 1.15, .2]], ...cut(c('apat') - .1, [-.4, .8, 3.5], [0, 1.15, 0]), [d, [0, 1.75, 4.9], [0, 1.35, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, c('apat'), shaken(t, c('walumpu'), stops, .08), .1)} />
    <Light back="#7CC8F8" fill={['#ffffff', '#C0A070', .95]} sun={['#FFE0A0', 2.8, [-6, 5, 3]]} />
    <Floor color="#D8CCB4" />
    <BankFront at={[0, 0, -1.7]} s={1.25} name="BANGKO SA MAKATI" />
    <Building at={[-1.65, 0, -2.4]} w={.85} h={3.2} seed={21} wall="#E0A878" />
    <Building at={[1.65, 0, -2.4]} w={.85} h={2.7} seed={22} wall="#88B0C8" />
    <Building at={[-.65, 0, -3.3]} w={.8} h={4.1} seed={23} wall="#B098C8" />
    <Building at={[.7, 0, -3.3]} w={.8} h={3.6} seed={24} wall="#98C0A8" />
    <Truck at={[-.85, 0, -.75]} s={.85} />
    <Tree at={[1.2, 0, -.7]} seed={12} /><StreetLamp at={[-1.4, 0, -.4]} />
    <Shaft at={[-.6, 2.2, -.8]} tilt={-.55} w={.6} color="#FFF0C0" strength={.3} />
    <Bills t={t} n={24} at={[0, .1, .2]} spread={[1.8, 3, 1]} speed={.55} />
    <Pile at={[-.26, 0, .5]} w={5} high={5} k={pile} />
    <MoneyBag at={[-.95, 0, .6]} s={1.2} /><MoneyBag at={[.95, 0, .35]} />
    <Pop t={t} at={c('walumpu')} where={[-.72, 0, .95]}><GoldBars at={here} n={4} /></Pop>
    <Person who="hacker" wear={['shades', 'chain']} keys={keys} at={[.46, 0, .3]} size={.75} t={t} hop={jump(t, c('walumpu'), .25) + jump(t, c('piso'), .2)} />
    <Sparks t={t} at={c('walumpu')} from={[0, 1.9, .6]} /><Sparks t={t} at={c('apat')} from={[-.3, 1.6, .6]} color="#7CFFB0" />
    <Banner t={t} at={c('walumpu')} until={c('apat') - .1} stops={stops} svg={amount('$81 MILYON')} share={.92} />
    <Banner t={t} at={c('apat')} stops={stops} svg={amount('₱4 BILYON!')} share={.95} />
  </>;
}

// ---------------------------------------------------------------- 13. into the casinos, where no law was watching
export function Casino({t, c, d}: P) {
  const gone = go(t, c('inilabas'), c('casino') + 1), ask = c('bakit'), law = c('batas');
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'reach', look: -.4}, {at: c('casino'), face: 'laugh', arms: 'cheer', look: 0}, {at: ask, face: 'smug', arms: 'hips'}, {at: law, face: 'laugh', arms: 'chin'}];
  const deal: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: .5}, {at: c('casino') + .6, face: 'shocked', arms: 'cheer'}, {at: ask, face: 'think', arms: 'chin'}, {at: c('marumi'), face: 'sweat', arms: 'rest'}];
  const guide: Key[] = [{at: 0, face: 'think', arms: 'chin', look: .6}, {at: c('noon'), face: 'happy', arms: 'reach', look: 0}, {at: law, face: 'shocked', arms: 'cheer'}, {at: c('marumi'), face: 'angry', arms: 'hips'}];
  const stops: Stop[] = [[0, [-.7, 1.65, 3.4], [-.25, .95, .3]], [c('casino') - .25, [0, 2.4, 4.4], [0, 1.1, 0]], ...cut(c('casino') - .2, [.15, 2.2, 2.4], [-.05, .75, .35]),
    [c('casino') + 1, [-.1, 2, 2.3], [-.08, .78, .35]], ...cut(c('casino') + 1.05, [.9, 1.7, 3.6], [0, 1.3, -.2]), [ask - .25, [0, 1.9, 4.5], [0, 1.4, 0]],
    ...cut(c('noon') - .1, [-.3, 1.65, 3.5], [-.15, 1.3, 0]), [law - .1, [-.2, 1.7, 3.3], [-.12, 1.3, 0]], ...cut(law - .05, [0, 1.75, 4.5], [0, 1.4, 0]), [d, [.05, 1.7, 3.9], [0, 1.4, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, law, stops, .07)} />
    <Light back="#1C0830" fill={['#B070FF', '#20041A', .75]} sun={['#FFC868', 2.2, [-3, 5, 4]]} rim={['#FF40C0', 1.6]} shine={.45} />
    <Floor color="#5A1456" />
    <Wall at={[0, 3, -1.9]} size={[6, 6]} color="#45186A" />
    <Curtain at={[-1.45, 0, -1.55]} w={.7} h={3.2} /><Curtain at={[1.45, 0, -1.55]} w={.7} h={3.2} />
    <SlotMachine at={[-.72, 0, -1.45]} t={t} turn={.25} /><SlotMachine at={[0, 0, -1.65]} t={t + 1.3} color="#2A5AC8" /><SlotMachine at={[.72, 0, -1.45]} t={t + 2.1} color="#2A9A5A" turn={-.25} />
    <Chandelier at={[0, 2.85, -.7]} t={t} />
    {Array.from({length: 14}, (_, i) => <Glow key={i} at={[-1.4 + (i % 7) * .47, 2.1 + Math.floor(i / 7) * .5, -1.75]} size={.22 + (Math.floor(t * 5 + i) % 3 === 0 ? .2 : 0)} color={['#FFD040', '#FF40B0', '#40D0FF'][(i + Math.floor(t * 3)) % 3]} strength={.85} />)}
    <Shaft at={[Math.sin(t * 1.7) * .7, 2.1, -.6]} tilt={Math.sin(t * 1.7) * .5} w={.5} color="#FF80E0" strength={.24} />
    <Shaft at={[Math.cos(t * 1.3) * .7, 2.1, -.7]} tilt={Math.cos(t * 1.3) * .5} w={.4} color="#80E0FF" strength={.2} />
    <CasinoTable at={[0, 0, .35]} />
    <Roulette at={[-.24, .67, .5]} t={t} s={.72} />
    <Chips at={[.34, .68, .8]} n={Math.round(2 + gone * 9)} color="#E32A2A" /><Chips at={[.54, .68, .54]} n={Math.round(1 + gone * 7)} color="#2A6AE3" /><Chips at={[.32, .68, .32]} n={Math.round(1 + gone * 6)} color="#E8A81E" /><Chips at={[.68, .68, .26]} n={Math.round(1 + gone * 4)} color="#2E9A4A" />
    <Cards at={[.08, .68, 1]} turn={.2} />
    <Pile at={[-.55, .67, .12]} w={3} high={3} k={1 - gone} s={.75} />
    <Sparks t={t} at={c('casino')} from={[0, 1.2, .8]} />
    <Person who="dealer" keys={deal} at={[-.55, 0, -.75]} size={.9} t={t} seed={2} />
    <Person who="hacker" wear={['shades', 'chain']} keys={keys} at={[.42, 0, -.65]} t={t} />
    {t >= ask - .15 && <Person who="noa" keys={guide} at={[-.18, .36, 1.45]} size={.52} t={t} hop={jump(t, ask, .2)} />}
    <Sticker t={t} at={ask} until={c('noon')} where={[-.36, 1.75, 1]} svg={question} s={.55} />
    <Pop t={t} at={law} until={c('marumi')} where={[.34, 1.3, 1.1]}><LawBook at={here} turn={-.15} /><Card svg={cross} at={[0, 0, .15]} s={.75} /></Pop>
    <Banner t={t} at={c('casino')} until={ask - .3} stops={stops} svg={sign('CASINO', '#FFD040')} share={.65} y={.72} />
    <Banner t={t} at={law} until={c('marumi')} stops={stops} svg={sign('WALANG BANTAY', '#E3271C', '#fff')} />
    <Banner t={t} at={c('marumi')} stops={stops} svg={amount('MARUMING PERA', '#9CFF6A')} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 14. only a little came back
export function Nabawi({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'think', arms: 'rest', look: -.6}, {at: c('bahagi'), face: 'sweat', arms: 'chin'}, {at: c('nabawi'), face: 'sweat', arms: 'rest', tilt: 12, look: 0}];
  const stops: Stop[] = [[0, [.4, 2.1, 4.9], [0, 1.1, 0]], [c('nabawi') - .15, [.15, 1.8, 4.2], [-.05, 1.05, 0]], ...cut(c('nabawi') - .1, [-.45, 1.4, 3.2], [0, 1.02, .3]), [d, [-.32, 1.35, 3], [0, 1.02, .3]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#262C34" fill={['#8894A4', '#15181C', .65]} sun={['#C8D4E4', 1.4, [2, 6, 3]]} />
    <Room floor="#626A76" wall="#76808E" low="#545C68" z={-1.6} />
    {/* empty shelves */}
    {[1.5, 1.95, 2.4].map(y => <RB key={y} at={[0, y, -1.4]} size={[2.3, .045, .26]} color="#8A929E" metal={.6} rough={.4} />)}
    {[-1.15, -.38, .38, 1.15].map(x => <RB key={x} at={[x, 1.2, -1.4]} size={[.05, 2.4, .26]} color="#6A727E" metal={.6} rough={.4} />)}
    <Papers at={[-.75, 1.98, -1.35]} n={3} />
    <Cabinet at={[1.2, 0, -.7]} />
    <CeilingLamp at={[-.32, 2.55, .1]} drop={.8} color="#E8F0FF" metal="#5A626E" />
    <Shaft at={[-.32, 1.5, .05]} tilt={0} w={.95} h={2.4} strength={.22} />
    <Desk at={[-.34, 0, .35]} w={.8} color="#5A626E" />
    <Cash at={[-.4, .83, .45]} s={1.25} turn={.4} />
    <Person who="noa" keys={keys} at={[.34, 0, 0]} size={.85} t={t} />
    <Banner t={t} at={c('bahagi') - .15} until={c('nabawi') - .1} stops={stops} svg={sign('KAUNTI LANG')} y={.72} share={.6} />
  </>;
}

// ---------------------------------------------------------------- 15. and how did they get in?
export function PaanoPumasok({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'chin', lean: 0}, {at: c('paano'), face: 'think', lean: -7, tilt: -8}, {at: c('hacker'), face: 'shocked', arms: 'hips', tilt: 6, lean: 5}];
  return <>
    <Fly t={t} stops={[[0, [.5, 1.8, 4.4], [0, 1.4, 0]], [c('hacker') - .1, [.15, 1.7, 3.3], [0, 1.48, 0]], ...cut(c('hacker') - .05, [-.2, 1.5, 2.7], [0, 1.55, 0]), [d, [0, 1.65, 2.4], [0, 1.56, 0]]]} />
    <Light back="#0A0E20" fill={['#4858A0', '#100810', .6]} sun={['#FFA850', 2.3, [-5, 2, 3]]} rim={['#60A0FF', 2]} />
    <Floor color="#222846" />
    {/* a long hall of servers */}
    {[0, 1, 2, 3].map(i => <React.Fragment key={i}><ServerRack at={[-1.05, 0, -.6 - i * .75]} t={t + i} turn={.6} /><ServerRack at={[1.05, 0, -.6 - i * .75]} t={t + i + 2} turn={-.6} /></React.Fragment>)}
    <Glow at={[0, 1.7, -3]} size={3.2} color="#3860FF" strength={.55} />
    <Shaft at={[.6, 2, -.6]} tilt={.5} w={.45} color="#90B0FF" strength={.26} />
    <Person who="noa" keys={keys} at={here} t={t} light={NIGHT} />
    <Sticker t={t} at={c('hacker')} where={[.5, 2.2, .2]} svg={question} s={.6} turn={-.2} />
  </>;
}

// ---------------------------------------------------------------- 16. one email. one click.
export function Email({t, c, d}: P) {
  const click = c('click') + .15, done = t >= click, reach = ramp(t, c('empleyado') - .1, click - c('empleyado'));
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'rest', look: -.4}, {at: c('trabaho'), face: 'think', arms: 'chin'}, {at: c('empleyado'), face: 'happy', arms: 'reach'}, {at: click + .35, face: 'shocked', arms: 'cheer'}];
  const stops: Stop[] = [[0, [0, 1.8, 3.3], [-.1, 1.7, 0]], [c('galing') - .05, [0, 1.75, 3.1], [-.12, 1.7, 0]], ...cut(c('galing'), [.5, 1.9, 4.3], [0, 1.4, 0]),
    [c('empleyado') - .15, [.1, 1.75, 4], [0, 1.42, 0]], ...cut(c('empleyado') - .1, [-.15, 1.7, 3.4], [-.1, 1.45, 0]), [click - .05, [-.18, 1.65, 3], [-.15, 1.52, 0]],
    ...cut(click + .4, [0, 1.85, 4.7], [0, 1.4, -.2]), [d, [0, 1.8, 5], [0, 1.4, -.2]]];
  return <>
    <Fly t={t} stops={shaken(t, click, stops, .12)} />
    <Light back={done ? '#220408' : '#0B1024'} fill={done ? ['#FF7060', '#180204', .65] : ['#5868B0', '#080A14', .65]} sun={[done ? '#FF5040' : '#8EA8FF', 1.2, [4, 5, 3]]} rim={[done ? '#FF3020' : '#7090FF', 1.5]} haze={[7, 20]} />
    <Room floor="#2C3358" wall="#364074" low="#222A52" z={-1.7} />
    <Window at={[-.85, 2.35, -1.62]} w={.66} h={.84} sky="#3A52B8" blinds />
    <Clock at={[0, 2.8, -1.6]} t={t} />
    <Binders at={[.85, 2.3, -1.5]} n={6} seed={5} />
    <Poster at={[.2, 2.15, -1.62]} id="team" title="HIRING" sub="send your CV" color="#F4F0E4" ink="#233A74" w={.44} h={.56} />
    <Cabinet at={[-1.2, 0, -1.15]} color="#5A6488" />
    <Plant at={[1.2, 0, -1]} s={1.1} />
    {done && <group position={[.55, 0, -1.05]}><Person who="hacker" wear={['headphones']} face="laugh" arms="cheer" at={here} size={1.15} t={t} hop={ramp(t, click, .35) * .25} light={NIGHT} /></group>}
    <Chair at={[.42, 0, -.38]} color="#7A2A3A" />
    <Person who="empleyado" keys={keys} at={[.4, 0, .1]} size={.76} t={t} light={NIGHT} hop={jump(t, click + .35, .2)} />
    <Desk at={[0, 0, .45]} w={1.9} color="#5A3A2A" />
    <Keyboard at={[.2, .78, .75]} /><DeskLamp at={[-.82, .78, .5]} /><Mug at={[.72, .78, .62]} t={t} /><Papers at={[-.4, .78, .65]} n={9} />
    <Pop t={t} at={0} where={[-.18, 1.76, .3]}><Smartphone at={here} id={done ? 'mail-on' : 'mail-off'} draw={mailScreen(done)} s={1} turn={.03} /></Pop>
    <pointLight position={[-.1, 1.5, .8]} color={done ? '#FF4030' : '#D8E4FF'} intensity={2.4} distance={3} />
    <Glow at={[-.18, 1.76, .1]} size={2.2} color={done ? '#FF3020' : '#A0C0FF'} strength={.35} />
    {t >= c('empleyado') - .1 && t < click + .4 && <Card svg={finger} at={[mix(.4, -.1, reach), mix(.55, 1.16, reach) - (done ? .04 : 0), .6]} s={.75} turn={.35} />}
    <Sparks t={t} at={click} from={[-.18, 1.45, .6]} color="#FF6040" reach={.9} />
    <Banner t={t} at={click} stops={stops} svg={amount('CLICK!', '#FF4A32')} y={.64} share={.72} />
  </>;
}

// ---------------------------------------------------------------- 17. think before you click
export function Ending({t, c, d}: P) {
  const think = c('isip'), big = c('bilyon');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: c('click'), face: 'think'}, {at: think, face: 'smug', arms: 'chin', look: 0, tilt: -6}, {at: big, face: 'shocked', arms: 'cheer', tilt: 0},
    {at: c('kapalit') + .5, face: 'laugh', arms: 'hips'}];
  const stops: Stop[] = [[0, [.1, 1.7, 3.4], [0, 1.35, 0]], [c('click') - .05, [.1, 1.65, 3.2], [-.02, 1.35, 0]], ...cut(c('click'), [-.55, 1.45, 2.9], [-.12, 1.35, .2]),
    [think - .05, [-.45, 1.45, 2.7], [-.1, 1.35, .2]], ...cut(think, [.25, 1.65, 3.8], [.05, 1.35, 0]), [big - .05, [.15, 1.65, 3.6], [.05, 1.35, 0]],
    ...cut(big, [0, 2.1, 5.4], [0, 1.3, 0]), [d, [0, 1.75, 4.2], [0, 1.3, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F5A65A" fill={['#FFD8B0', '#6A3A50', .85]} sun={['#FF9A3C', 3, [-7, 3, 3]]} rim={['#FFE0A0', 1.7]} haze={[10, 34]} />
    <Floor color="#C98458" plain />
    <Glow at={[-2, 2.2, -7]} size={7} color="#FFD070" strength={.85} />
    <Palm at={[-1.6, 0, -3.2]} s={1.35} /><Palm at={[1.7, 0, -3]} s={1.6} /><Banana at={[1.3, 0, -1.9]} />
    <Building at={[-1.15, 0, -2.4]} w={1.1} h={1.25} seed={51} wall="#E8B870" shop="SARI-SARI STORE" awning="#2A7A8A" />
    <Hut at={[.2, 0, -5]} wall="#E8C170" roof="#B5523B" s={1.5} lit /><Hut at={[1.8, 0, -5.8]} wall="#7FB7B0" roof="#7A4A2C" s={1.5} lit />
    <Street z={-1.2} />
    <Car at={[((t * .35) % 6) - 3, 0, -1.15]} color="#E8B020" />
    <StreetLamp at={[1.05, 0, -.7]} lit />
    <Grass n={40} seed={31} spread={5} clear={1.4} />
    <Plant at={[-.95, 0, -.4]} s={1.1} />
    <Person who="noa" keys={keys} at={[.38, 0, 0]} t={t} hop={jump(t, big, .2)} />
    <Pop t={t} at={.1} until={big} where={[-.24, 1.38, .35]}><Smartphone at={here} id="scam" draw={scamScreen} s={.84} turn={.06} /></Pop>
    <Sticker t={t} at={think} until={big} where={[-.24, 1.38, .5]} svg={cross} s={.8} />
    {t >= big && <><Pile at={[-.45, 0, .5]} w={4} high={4} k={go(t, big, big + .8)} /><MoneyBag at={[-.92, 0, .35]} s={1.1} /><MoneyBag at={[.02, 0, .75]} s={.9} /><Bills t={t} n={14} at={[0, .3, .3]} spread={[1.8, 2.6, .8]} speed={.4} /></>}
    <Banner t={t} at={think} until={big - .1} stops={stops} svg={amount('MAG-ISIP MUNA!')} y={.7} share={.9} />
    <Banner t={t} at={c('kapalit') + .3} stops={stops} svg={sign('FOLLOW FOR MORE', '#FFD040')} y={.7} />
  </>;
}
