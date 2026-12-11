// Scenes 1 to 8: the robbery nobody saw, the order to New York, the printer and the timing.
import React from 'react';
import {Fly, Banner, Sticker, Pop, go, jump, grip, here, shaken, cut} from './kit.tsx';
import type {P, Stop, Key, V} from './kit.tsx';
import {ramp, mix} from '../v58-bananacue/kit.tsx';
import {Card, Glow, Cloud, Block, Person, Light, Floor, Wall, Room, Shaft, Pile, Bills, Lantern, Sparks, Debris} from './set.tsx';
import {RB, Cy} from './props/base.tsx';
import {VaultDoor, BoxWall, GoldBars, MoneyBag, Ropes, SecurityCam, Column, FloorSeal} from './props/vault.tsx';
import {Desk, Monitor, Keyboard, Tower, ServerRack, Chair, Cabinet, Printer, Mug, Clock, Binders, Poster, Plant, Window, Can, PizzaBox, Papers, Phone, Donut} from './props/office.tsx';
import {Building, Spire, BankFront, Strata, Fish, Weed} from './props/city.tsx';
import {MapBoard, onRoute, MANILA, Calendar, Firecrackers} from './props/things.tsx';
import {amount} from './art.ts';
import {cross, question, zing, sign} from '../v58-balut/art.ts';
import {NIGHT} from './toon.ts';

// ---------------------------------------------------------------- 1. the money leaves a vault nobody entered
export function Vault({t, c, d}: P) {
  const open = ramp(t, c('nagnakaw') - .1, .8), left = 1 - go(t, c('bangko'), c('pumasok') + .4), wake = c('pumasok');
  const keys: Key[] = [{at: 0, face: 'sleep', arms: 'rest', tilt: 10}, {at: wake, face: 'shocked', arms: 'cheer', tilt: 0, look: -.8}];
  const stops: Stop[] = [[0, [.15, 1.8, 5.8], [0, 1.4, -.6]], [c('nagnakaw') + .5, [0, 1.65, 4.3], [-.05, 1.35, -.8]], ...cut(c('bangko') - .15, [-.75, .95, 2.9], [-.3, .75, 0]),
    [c('pero') - .05, [-.5, .9, 2.5], [-.28, .72, 0]], ...cut(c('pero'), [-.2, 1.95, 4.8], [0, 1.25, -.4]), [wake - .05, [0, 1.75, 4.3], [.1, 1.2, -.2]],
    ...cut(wake, [.5, 1.35, 3.1], [.32, 1.2, .1]), [d, [.42, 1.38, 2.8], [.32, 1.24, .1]]];
  return <>
    <Fly t={t} stops={shaken(t, wake, stops, .05)} />
    <Light back="#0D1230" fill={['#6C7CC8', '#2A1C10', .65]} sun={['#FFD27A', 2.4, [-3, 5, 4]]} rim={['#7FA0FF', 1.3]} shine={.45} />
    <Floor color="#6A5A48" shine={.3} />
    <FloorSeal at={[0, .008, -.15]} r={1.15} />
    <Wall at={[0, 3, -1.9]} size={[7, 6]} color="#27336A" />
    <VaultDoor at={[0, 1.55, -1.65]} s={.76} open={open} spin={open * 5} />
    <BoxWall at={[-1.62, .05, -1.45]} cols={3} rows={11} turn={[0, .35, 0]} />
    <BoxWall at={[1.62, .05, -1.45]} cols={3} rows={11} turn={[0, -.35, 0]} />
    {[-1.12, 1.12].map(x => <Column key={x} at={[x, 0, -1.2]} h={3} r={.11} color="#D8CCB0" />)}
    <Block at={[0, 3.15, -1.2]} size={[2.6, .22, .3]} color="#D8CCB0" />
    <SecurityCam at={[.72, 2.75, -1.05]} look={-.5} t={t} />
    <Glow at={[0, 1.55, -1.35]} size={2.8} color="#FFC24A" strength={.45 * open} />
    <Shaft at={[-.8, 2.3, -.2]} tilt={-.5} color="#FFE2A0" strength={.3} /><Shaft at={[-.25, 2.5, -.4]} tilt={-.5} w={.25} color="#FFE2A0" strength={.22} />
    <pointLight position={[0, 1.2, .3]} color="#FFC866" intensity={2.6} distance={4} />
    <Ropes at={[-.1, 0, -.75]} wide={1.3} />
    <Pile at={[-.42, 0, .2]} w={4} high={4} k={left} s={1.15} />
    <GoldBars at={[-.78, 0, -.4]} n={4} />
    <MoneyBag at={[.02, 0, .5]} s={.9} /><MoneyBag at={[-.9, 0, .35]} s={.75} />
    {t > c('bangko') && left > 0 && <Bills t={t} n={22} at={[-.4, .4, .2]} spread={[.6, 2.8, .5]} speed={1.1} up />}
    <Chair at={[.66, 0, -.15]} turn={-.4} color="#2A5A8A" />
    <Person who="guwardiya" wear={['mustache']} keys={keys} at={[.6, 0, .1]} size={.85} t={t} hop={jump(t, wake, .22)} />
    <Mug at={[.95, 0, .45]} t={t} />
    <Sticker t={t} at={wake} until={wake + .9} where={[.62, 1.45, -.05]} svg={zing} s={1.7} />
    <Banner t={t} at={c('pumasok') + .1} stops={stops} svg={sign('WALANG PUMASOK!', '#E3271C', '#fff')} y={.68} />
  </>;
}

// ---------------------------------------------------------------- 2. ...and lands in the Philippines
export function Mapa({t, c, d}: P) {
  const k = go(t, c('pera'), c('pinas')), arrive = c('pinas');
  const base: V = [0, 1.62, 0], p = onRoute(k), bag: V = [p[0], base[1] + p[1], p[2] + .06];
  const goal: V = [MANILA[0], base[1] + MANILA[1], MANILA[2]];
  const stops: Stop[] = [[0, [-.5, 1.9, 5.4], [-.1, 1.65, 0]], [c('dito') - .05, [-.15, 1.75, 4.6], [0, 1.65, 0]], ...cut(c('dito'), [.7, 1.5, 4.2], [.1, 1.6, 0]),
    [arrive + .3, [goal[0] + .15, goal[1], 2.6], [goal[0] - .06, goal[1], 0]], [d, [goal[0] + .08, goal[1], 2.3], [goal[0] - .08, goal[1], 0]]];
  return <>
    <Fly t={t} stops={shaken(t, arrive, stops, .05)} />
    <Light back="#8ED0F5" fill={['#ffffff', '#c9a870', 1]} sun={['#FFF2CF', 2.2, [-4, 5, 6]]} />
    <Room floor="#B8844C" wall="#F4E4BC" low="#9A6A3C" z={-.7} wide={5} smooth />
    <Window at={[-1.35, 2.3, -.62]} />
    <Poster at={[1.28, 2.5, -.6]} id="world" title="WORLD" sub="money map" color="#2A5A8A" ink="#FFE070" />
    <Desk at={[0, -.18, -.18]} w={2.1} />
    <MapBoard at={base} k={k} />
    {k > 0 && k < 1 && <><MoneyBag at={[bag[0], bag[1] - .12, bag[2]]} s={.62} /><Glow at={bag} size={.6} color="#FFE060" strength={.6} /></>}
    <Sparks t={t} at={arrive} from={[goal[0], goal[1] + .2, .3]} reach={.6} />
    <Glow at={goal} size={.8} color="#FFE060" strength={.55 * ramp(t, arrive, .3)} />
    <Plant at={[-1.05, 0, .1]} s={1.1} />
    <Person who="noa" face={k >= 1 ? 'shocked' : 'think'} arms={k >= 1 ? 'cheer' : 'reach'} at={[-.4, .6, .35]} size={.46} t={t} hop={jump(t, arrive, .15)} />
    <Banner t={t} at={arrive} stops={stops} svg={amount('PILIPINAS!')} y={.6} share={.82} />
  </>;
}

// ---------------------------------------------------------------- 3. how?
export function Paano({t, d}: P) {
  const keys: Key[] = [{at: 0, face: 'shocked', arms: 'cheer'}, {at: .55, face: 'think', arms: 'chin', tilt: -8}];
  return <>
    <Fly t={t} stops={[[0, [0, 1.7, 4.6], [0, 1.45, 0]], [.3, [0, 1.68, 2.9], [0, 1.52, 0]], [d, [0, 1.68, 2.55], [0, 1.54, 0]]]} />
    <Light back="#FFC640" fill={['#fff6e0', '#d98a2a', 1.15]} sun={['#ffffff', 1.9, [-3, 4, 5]]} />
    <Floor color="#E89A2C" plain />
    <group position={[0, 1.6, -.9]} rotation={[0, 0, t * .5]}><Card svg={zing} at={here} s={4.2} opacity={.55} /></group>
    <MoneyBag at={[-.62, .85, -.5]} s={1.1} /><MoneyBag at={[.66, .75, -.55]} s={.95} />
    <Bills t={t} n={14} at={[0, .2, -.4]} spread={[2, 3, .4]} speed={.45} />
    <Person who="noa" keys={keys} at={[0, 0, 0]} t={t} hop={jump(t, 0, .2)} />
    <Sticker t={t} at={.15} where={[-.52, 2.05, .2]} svg={question} s={.62} turn={.2} />
    <Sticker t={t} at={.4} where={[.55, 1.85, .2]} svg={question} s={.45} turn={-.25} />
  </>;
}

// ---------------------------------------------------------------- 4. the hackers get in
export function Hacker({t, c, d}: P) {
  const keys: Key[] = [{at: 0, face: 'think', arms: 'reach', look: -.6}, {at: c('hacker'), face: 'smug', arms: 'chin', look: 0}, {at: c('pasok'), face: 'laugh', arms: 'cheer'},
    {at: c('pasok') + .9, face: 'smug', arms: 'reach', look: -.5}, {at: c('bangladesh'), face: 'laugh', arms: 'hips', look: 0}];
  const stops: Stop[] = [[0, [-.8, 2.6, 5.6], [0, 1.2, 0]], [c('hacker') - .2, [-.1, 1.8, 4.4], [.05, 1.3, 0]], ...cut(c('hacker') - .15, [.35, 1.6, 2.8], [.24, 1.45, 0]),
    [c('pasok') - .05, [.25, 1.6, 2.55], [.22, 1.45, 0]], ...cut(c('pasok'), [-.75, 1.4, 2.6], [-.38, 1.18, .35]), [c('pasok') + 1.1, [-.55, 1.35, 2.3], [-.4, 1.18, .35]],
    ...cut(c('pasok') + 1.15, [1.2, 1.9, 4], [0, 1.3, 0]), [d, [0, 1.75, 4.5], [0, 1.3, 0]]];
  const mail = Math.floor(t * 2.5) % 2 === 0;
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#070A18" fill={['#4858A8', '#0A0A12', .75]} sun={['#7E98FF', 1.1, [4, 5, 3]]} rim={['#4CFF9A', 1.2]} haze={[7, 20]} shine={.2} />
    <Room floor="#2A3052" wall="#333C72" low="#20264C" z={-1.5} wide={4.6} />
    <Window at={[-.78, 2.28, -1.42]} w={.66} h={.86} sky="#6E92F0" blinds />
    <Shaft at={[-.3, 1.5, -.9]} tilt={.62} w={.5} h={2.8} color="#8FB0FF" strength={.28} />
    <Poster at={[.1, 2.45, -1.41]} id="skull" title="1010" sub="NO LIMITS" color="#14182C" ink="#4CFF9A" w={.46} h={.58} />
    <Binders at={[.82, 2.1, -1.3]} n={5} seed={9} />
    <ServerRack at={[1.18, 0, -1]} t={t} turn={-.35} />
    <ServerRack at={[-1.35, 0, -.95]} t={t + 3} turn={.35} />
    <Chair at={[.3, 0, -.62]} />
    <Person who="hacker" wear={['headphones']} keys={keys} at={[.28, .04, -.2]} t={t} light={NIGHT} hop={jump(t, c('pasok'), .15)} />
    <Desk at={[0, 0, .35]} w={2} color="#5A3A28" />
    <Monitor at={[-.52, .78, .38]} kind="code" t={t} s={.88} turn={.22} glow="#52FF98" />
    {/* the clue that pays off later: an unread email blinking on the screen */}
    {mail && <group position={[-.25, 1.34, .62]}><Card svg={sign('✉ 1', '#FFE14D')} at={here} s={.26} /><Glow at={[0, 0, .05]} size={.35} color="#FFE060" strength={.6} /></group>}
    <Monitor at={[.76, .78, .22]} kind="graph" t={t} s={.5} turn={-.5} glow="#50A0FF" />
    <Keyboard at={[.02, .78, .6]} lit="#7CF0C0" />
    <Mug at={[.52, .78, .55]} t={t} />
    <Can at={[-.88, .78, .55]} /><Can at={[-.78, .78, .6]} color="#E8463A" />
    <PizzaBox at={[.88, .78, .5]} />
    <Tower at={[-1.18, 0, .45]} t={t} />
    <pointLight position={[-.2, 1.35, .8]} color="#52FF98" intensity={2.2 + Math.sin(t * 17) * .4} distance={3.2} />
    <Banner t={t} at={.25} until={c('hacker') - .2} stops={stops} svg={sign('2016')} share={.6} />
    <Banner t={t} at={c('bangladesh')} stops={stops} svg={sign('BANGLADESH')} />
  </>;
}

// ---------------------------------------------------------------- 5. cut open: the order travels under the sea to New York
export function Send({t, c, d}: P) {
  const sent = go(t, c('utos') - .2, c('york') + .5), x = mix(-1.5, 2.9, sent);
  const stops: Stop[] = [[0, [-1.5, 1.5, 5.2], [-1.5, 1.2, 0]], [c('utos') - .2, [-1.4, 1.2, 4.2], [-1.4, .9, 0]], [c('york') + .5, [2.7, 1.4, 4.6], [2.7, 1.15, 0]],
    [c('tago') - .05, [2.9, 1.8, 4], [2.9, 1.65, 0]], ...cut(c('tago'), [2.55, 1.5, 2.9], [2.9, 1.45, 0]), [c('ilipat') - .05, [2.7, 1.5, 2.7], [2.9, 1.45, 0]],
    ...cut(c('ilipat'), [2.9, 1.65, 4.4], [2.9, 1.45, 0]), [d, [2.9, 1.62, 3.9], [2.9, 1.5, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, c('bilyon'), stops, .07)} />
    <Light back="#1B2756" fill={['#9CB0F0', '#38261A', 1]} sun={['#C8D6FF', 1.7, [-4, 6, 5]]} haze={[11, 32]} />
    {/* the sea cut open: water, then layers of earth, with the cable on the sea floor */}
    <Block at={[.7, .42, -.62]} size={[12, .86, .2]} color="#1E78B4" glow="#0C3456" />
    <Block at={[.7, .87, -.5]} size={[12, .05, .34]} color="#8CDCF8" glow="#2A6C88" />
    <Strata at={[.7, -.14, -.52]} w={12} h={.3} color="#E0B874" seed={3} pebbles={50} />
    <Strata at={[.7, -.55, -.48]} w={12} h={.46} color="#C98A4A" seed={9} pebbles={44} stone="#E8C89A" wave={.07} />
    <Strata at={[.7, -1.15, -.44]} w={12} h={.6} color="#8E5632" seed={15} pebbles={50} stone="#C8A078" wave={.09} />
    <Strata at={[.7, -1.95, -.4]} w={12} h={.8} color="#5E3822" seed={23} pebbles={34} stone="#8A6A50" />
    <Cy at={[.7, .1, -.28]} r={.04} h={7} turn={[0, 0, Math.PI / 2]} color="#262A34" />
    {[-1.6, -.4, .8, 2, 3.2].map(px => <Cy key={px} at={[px, .1, -.28]} r={.075} h={.16} turn={[0, 0, Math.PI / 2]} color="#E0A830" metal={.8} rough={.3} />)}
    {[0, 1, 2, 3, 4].map(i => {const dir = i % 2 ? -1 : 1; const fx = -2 + (((t * .35 * dir + i * 1.3) % 6) + 6) % 6; return <Fish key={i} at={[fx, .32 + (i % 3) * .17, -.4]} flip={dir < 0} s={.8 + (i % 2) * .35} color={['#FF9A3C', '#FFD43C', '#FF6A7A'][i % 3]} />;})}
    {[-2.2, -.9, .3, 1.3, 2.5, 3.6].map((px, i) => <Weed key={px} at={[px, .03, -.45]} t={t} seed={i} />)}
    {Array.from({length: 12}, (_, i) => <Glow key={i} at={[-4 + ((t * .4 + i * .8) % 9), .25 + (i % 4) * .15, -.3]} size={.09} color="#BFEFFF" strength={.6} />)}
    {/* left shore: the hacker at his desk. right shore: New York */}
    <Strata at={[-1.65, .96, -.62]} w={1.7} h={.12} color="#5C9A48" seed={31} wave={.02} />
    <Desk at={[-1.65, 1.02, -.45]} w={.9} color="#5A3A28" />
    <Monitor at={[-1.85, 1.8, -.4]} kind="code" t={t} s={.4} turn={.3} glow="#52FF98" />
    <Person who="hacker" wear={['headphones']} face={t > c('utos') ? 'laugh' : 'smug'} arms={t > c('utos') ? 'cheer' : 'reach'} at={[-1.4, 1.02, -.12]} size={.55} t={t} light={NIGHT} />
    <Block at={[2.9, .95, -.55]} size={[2.5, .14, .6]} color="#7A7E8C" />
    {[[1.95, .44, 1.35, '#5A6A9A'], [3.95, .4, 1.5, '#8A6A7A'], [1.45, .36, .95, '#7A8AA8'], [4.4, .42, 1.9, '#4A5A88']].map(([bx, w, h, wall], i) =>
      <Building key={i} at={[bx as number, 1, -.95 - (i % 2) * .35]} w={w as number} h={h as number} seed={i + 3} wall={wall as string} lit="#FFDF8A" dark="#1A2444" share={.55} glow={1} />)}
    <Spire at={[2.3, 1, -1.5]} h={2.3} /><Spire at={[3.55, 1, -1.8]} h={1.9} />
    <BankFront at={[2.9, 1.02, -.62]} s={.74} name="NEW YORK VAULT" />
    <VaultDoor at={[2.9, 1.38, -.52]} s={.15} spin={t * 2} label="VAULT" />
    <Glow at={[2.9, 1.4, -.3]} size={1.3} color="#FFD060" strength={.55 * ramp(t, c('tago'), .4)} />
    <Pop t={t} at={c('tago') + .2} until={c('ilipat')} where={[2.42, 1.02, -.05]}><MoneyBag at={here} s={.7} /><MoneyBag at={[.95, 0, 0]} s={.8} /><GoldBars at={[.5, 0, .08]} n={3} s={.8} /></Pop>
    {/* the message on its way */}
    {sent > 0 && sent < 1 && <><Glow at={[x, .14, -.18]} size={.75} color="#7CFFB0" strength={.95} /><Card svg={sign('✉', '#FFE14D')} at={[x, .36, -.1]} s={.36} turn={-.3 + Math.sin(t * 15) * .1} /></>}
    <Sparks t={t} at={c('york') + .5} from={[2.9, 1.1, -.2]} color="#7CFFB0" />
    <Banner t={t} at={c('york')} until={c('ilipat') - .1} stops={stops} svg={sign('NEW YORK')} y={.68} share={.66} />
    <Pop t={t} at={c('ilipat')} where={[2.9, .95, .55]}><Monitor at={here} kind="order" s={1.05} glow="#B0D0FF" /></Pop>
    <Banner t={t} at={c('bilyon')} stops={stops} svg={amount('$1 BILYON!')} y={.5} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 6. they break the printer so no one finds out
export function Imprenta({t, c, d}: P) {
  const broken = c('sinira'), bang = broken + .25, out = go(t, c('papel') - .2, c('mabisto'));
  const stops: Stop[] = [[0, [.7, 2.5, 5.6], [0, 1.25, 0]], [c('papel') - .3, [.2, 1.9, 4.4], [0, 1.25, 0]], ...cut(c('papel') - .25, [-.35, 1.45, 2.4], [-.2, 1.2, .2]),
    [c('mabisto') - .05, [-.25, 1.45, 2.15], [-.2, 1.22, .2]], ...cut(c('mabisto'), [.35, 1.8, 4.2], [.1, 1.35, 0]), [broken - .05, [.2, 1.75, 4], [.1, 1.32, 0]],
    ...cut(broken, [-.2, 1.5, 3.2], [-.02, 1.28, 0]), [d, [0, 1.6, 3.8], [.05, 1.28, 0]]];
  const sneak: Key[] = [{at: 0, face: 'smug', arms: 'chin', look: -.7}, {at: broken - .7, face: 'smug', arms: 'hammerUp'}, {at: broken, face: 'laugh', arms: 'hammerDown'}, {at: broken + .6, face: 'laugh', arms: 'cheer', look: 0}];
  const where: V = [.5, 0, -.4], hand = grip(sneak, t, where, .95, 'r');
  const swing = ramp(t, broken - .05, .18);
  return <>
    <Fly t={t} stops={shaken(t, bang, shaken(t, broken, stops, .09), .08)} />
    <Light back="#DCEBEA" fill={['#ffffff', '#9AA8A0', .95]} sun={['#FFF8E6', 1.8, [-5, 4.5, 3]]} />
    <Room floor="#8FA39C" wall="#DDEBE4" low="#6FA89C" z={-1.3} smooth />
    <Window at={[-.72, 2.25, -1.22]} w={.72} h={.82} />
    <Shaft at={[-.45, 1.7, -.8]} tilt={-.6} w={.6} strength={.24} />
    <Clock at={[.12, 2.55, -1.18]} t={t} />
    <Binders at={[.75, 1.95, -1.12]} n={6} seed={2} />
    <Poster at={[.78, 2.65, -1.2]} id="safe" title="STAY SAFE" sub="check your records" color="#FFD740" w={.52} h={.46} />
    <Cabinet at={[-1.02, 0, -.9]} />
    <Papers at={[-1.02, 1.2, -.85]} n={10} />
    <Plant at={[1.05, 0, -.6]} s={1.15} />
    {t >= broken - .8 && <>
      <Person who="hacker" keys={sneak} at={where} t={t} size={.95} hop={jump(t, broken, .15)} />
      {t < broken + .6 && <group position={[hand[0], hand[1], hand[2] + .06]} rotation={[0, 0, mix(-1.45, .35, swing)]}>
        <Cy at={[-.17, 0, 0]} r={.028} h={.42} turn={[0, 0, Math.PI / 2]} color="#B07838" />
        <RB at={[-.4, 0, 0]} size={[.14, .27, .14]} color="#B8C2CC" metal={.8} rough={.3} />
      </group>}
    </>}
    <Desk at={[-.12, 0, .15]} w={1.25} />
    <Printer at={[-.22, .78, .2]} t={t} shake={t >= broken ? Math.max(.25, 1 - (t - broken) * .5) : 0} />
    <Phone at={[.32, .78, .28]} />
    <Papers at={[-.62, .78, .35]} n={7} />
    {out > 0 && t < broken && <group position={[-.22, 1.2 + out * .36, .12]}><RB at={here} size={[.4, .5, .008]} r={.003} color="#FFFFFF" />{[.16, .09, .02, -.05, -.12].map(y => <RB key={y} at={[0, y, .008]} size={[.28, .022, .002]} r={.001} color="#8A92A0" line={0} />)}</group>}
    <Sticker t={t} at={c('mabisto')} until={broken} where={[.12, 2, .4]} svg={amount('!', '#FF3A2A')} s={.9} />
    {t >= broken && <>
      {[0, 1, 2].map(i => {const u = (t * .7 + i / 3) % 1; return <Cloud key={i} at={[-.22 + Math.sin(i * 3) * .2, 1.3 + u * .9, .15]} size={.2 + u * .4} color="#4A4A52" strength={.75 * (1 - u)} />;})}
      {Array.from({length: 8}, (_, i) => {const u = go(t, broken + i * .08, broken + 1.3 + i * .08); return u > 0 && u < 1 && <group key={i} position={[-.2 + Math.sin(i * 4) * u * 1.1, 1.15 + Math.sin(u * 3.1) * .9 - u * .5, .45]} rotation={[u * 6, u * 4, u * 8 + i]}><RB at={here} size={[.17, .23, .006]} r={.002} color="#fff" line={.004} /></group>;})}
      <pointLight position={[0, 1.3, .5]} color="#FF4020" intensity={Math.max(0, Math.sin(t * 20)) * 3} distance={2.5} />
    </>}
    <Sparks t={t} at={broken} from={[-.15, 1.15, .5]} /><Sparks t={t} at={broken + .2} from={[-.35, 1.25, .5]} color="#FF7A2A" />
    <Debris t={t} at={broken} from={[-.22, 1, .45]} />
    <Sticker t={t} at={bang + .35} where={[-.36, 1.78, .5]} svg={cross} s={.65} />
  </>;
}

// ---------------------------------------------------------------- 7. the employee shrugs it off
export function Kape({t, c, d, say}: P) {
  const line = c('sira') - .1, talking = t >= line && t < c('ako') + .6;
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'rest', look: .8}, {at: line, arms: 'chin', look: .4}, {at: c('kape'), arms: 'holdUp', look: 0, tilt: -5}, {at: c('ako') + .6, face: 'sleep', arms: 'holdUp', tilt: 6}];
  const cup = c('kape') + .25;
  const hold = (p: V): V => [p[0] - .02, p[1] - .07, p[2] + .06];
  return <>
    <Fly t={t} stops={[[0, [-.5, 2, 5], [0, 1.2, 0]], [line - .05, [-.2, 1.75, 4], [0, 1.3, 0]], ...cut(line, [.15, 1.6, 3], [0, 1.45, 0]), [c('kape') - .05, [.1, 1.6, 2.75], [0, 1.45, 0]],
      ...cut(c('kape'), [-.55, 1.45, 3.1], [-.12, 1.35, 0]), [d, [-.25, 1.55, 2.6], [-.08, 1.45, 0]]]} />
    <Light back="#F7D9A6" fill={['#FFE8C4', '#7A4E30', .85]} sun={['#FFB45A', 2.7, [-6, 3.4, 3]]} rim={['#FFE0B0', 1.2]} />
    <Room floor="#9A6A4A" wall="#F2D9B0" low="#C98A52" z={-1.4} smooth />
    <Window at={[-.78, 2.2, -1.32]} w={.7} h={.9} sky="#FFD890" />
    <Shaft at={[-.4, 1.8, -.8]} tilt={-.7} w={.55} color="#FFD9A0" strength={.34} /><Shaft at={[.15, 2.1, -.9]} tilt={-.7} w={.25} color="#FFD9A0" strength={.24} />
    <Clock at={[.15, 2.55, -1.28]} t={t} />
    <Poster at={[.8, 2.3, -1.3]} id="coffee" title="KAPE MUNA" sub="trabaho mamaya" color="#6A3A1E" ink="#FFE0A0" />
    <Cabinet at={[-1.02, 0, -.95]} color="#B89060" />
    {/* the coffee maker */}
    <group position={[-1.02, 1.2, -.9]}><RB at={[0, .19, 0]} size={[.26, .38, .22]} color="#2A2E38" rough={.3} /><Cy at={[0, .09, .15]} r={.08} top={.065} h={.15} color="#6A3A14" rough={.15} /><RB at={[0, .3, .13]} size={[.18, .09, .04]} color="#C8CED8" metal={.85} rough={.3} /></group>
    <Desk at={[.78, 0, -.5]} w={.95} />
    <Printer at={[.74, .78, -.5]} t={t} shake={.12} />
    {[0, 1, 2].map(i => {const u = (t * .45 + i / 3) % 1; return <Cloud key={i} at={[.74 + Math.sin(i * 3) * .1, 1.2 + u * .8, -.4]} size={.15 + u * .35} color="#55555C" strength={.65 * (1 - u)} />;})}
    <Chair at={[-.12, 0, -.55]} color="#2E6A5A" />
    <Person who="empleyado" keys={keys} at={here} t={t} talk={talking ? say : undefined} />
    <Mug at={t >= cup ? hold(grip(keys, t, here, 1, 'l')) : [.55, .79, -.1]} t={t} />
    {t < cup && <Desk at={[.66, 0, -.12]} w={.55} />}
    <Donut at={[.82, .78, -.12]} />
  </>;
}

// ---------------------------------------------------------------- 8. they picked the day when everyone is away
export function Araw({t, c, d}: P) {
  const party = ramp(t, c('chinese') - .25, .5), red = party > .5;
  const first = c('bangladesh') - .75;
  const stops: Stop[] = [[0, [.2, 1.3, 3.1], [.22, 1.05, .4]], [first - .05, [.1, 1.35, 2.9], [.16, 1.1, .4]], ...cut(first, [-.5, 1.8, 4.5], [-.1, 1.6, 0]),
    [c('york') + .3, [0, 1.75, 4.3], [0, 1.65, 0]], [c('holiday'), [.05, 1.65, 4.15], [0, 1.5, 0]], ...cut(c('chinese') - .2, [.6, 1.2, 3.6], [.05, 1.4, 0]), [d, [0, 1.7, 4.8], [0, 1.65, 0]]];
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'chin'}, {at: c('bangladesh'), face: 'think', arms: 'reach', look: -.5}, {at: c('york'), look: .5}, {at: c('pinas'), face: 'smug', arms: 'hips', look: 0},
    {at: c('chinese'), face: 'laugh', arms: 'cheer'}];
  const pillar = red ? '#C8201C' : '#4A5688';
  return <>
    <Fly t={t} stops={stops} />
    <Light back={red ? '#5A0E14' : '#20305A'} fill={red ? ['#FFC080', '#400808', .75] : ['#9FB4F0', '#201830', .8]} sun={[red ? '#FFB050' : '#C8D8FF', 2, [-4, 5, 5]]} rim={[red ? '#FFD060' : '#80A0FF', 1.4]} />
    <Floor color={red ? '#9A2A22' : '#3A4470'} />
    <Wall at={[0, 3, -1.3]} size={[6, 6]} color={red ? '#8A1E1C' : '#2E3A68'} />
    {[-1.05, 1.05].map(x => <Column key={x} at={[x, 0, -.8]} h={2.85} r={.11} color={pillar} />)}
    <RB at={[0, 3.12, -.8]} size={[2.5, .2, .3]} color={pillar} />
    <RB at={[0, 3.3, -.8]} size={[2.8, .09, .5]} color="#E5B850" metal={.8} rough={.3} />
    <Glow at={[0, 1.6, -1]} size={4} color={red ? '#FF8A20' : '#5070FF'} strength={.28} />
    <Pop t={t} at={first} where={[-.38, 2.2, -.2]}><Calendar at={here} top="BANGLADESH" big="WEEKEND" small="walang pasok" turn={.05} s={.98} /></Pop>
    <Pop t={t} at={c('york') - .3} where={[.38, 2.2, -.16]}><Calendar at={here} top="NEW YORK" big="WEEKEND" small="walang pasok" turn={-.05} s={.98} /></Pop>
    <Pop t={t} at={c('pinas')} where={[-.2, 1.45, 0]}><Calendar at={here} top="PILIPINAS" big="HOLIDAY" small="Chinese New Year" band="#E8901E" turn={.03} s={1.02} /></Pop>
    {/* a bank door with its shutter down */}
    <group position={[-.72, 0, -.9]}><RB at={[0, .5, 0]} size={[.62, 1, .08]} color="#8A929E" metal={.6} rough={.4} />{Array.from({length: 9}, (_, i) => <RB key={i} at={[0, .08 + i * .105, .05]} size={[.56, .035, .02]} color="#B8C0CC" metal={.7} rough={.35} line={.003} />)}<Poster at={[0, .72, .08]} id="closed" title="SARADO" color="#fff" ink="#C9362C" w={.36} h={.18} /></group>
    {party > 0 && <>
      {[-.72, -.25, .25, .72].map((x, i) => <Lantern key={i} at={[x, 2.95 - (i % 2) * .14 + (1 - party) * 1.2, -.3]} t={t} seed={i} />)}
      <Firecrackers at={[-.9, 2.5, -.4]} t={t} /><Firecrackers at={[.9, 2.5, -.4]} t={t} />
      {[0, .5, 1, 1.5, 2, 2.5].map((o, i) => <Sparks key={i} t={t} at={c('chinese') + o * .7} from={[(i % 2 ? .6 : -.55), 1.9 + (i % 3) * .3, .2]} color={['#FFD54A', '#FF5A3A', '#7CFFB0'][i % 3]} reach={.6} />)}
    </>}
    <Person who="hacker" wear={['headphones']} keys={keys} at={[.36, 0, .55]} size={.75} t={t} hop={jump(t, c('chinese'), .15)} />
    <Banner t={t} at={c('araw') - .4} until={first - .1} stops={stops} svg={amount('TAMANG ARAW')} y={.55} />
  </>;
}
