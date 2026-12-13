// The nine scenes of the adobo video.
import React from 'react';
import {Banner, Sticker, Pop, jump, here, shaken, cut, Fly} from '../../parts/kit.tsx';
import type {P, Stop, Key, V} from '../../parts/kit.tsx';
import {Person, Light, Floor, Wall, Shaft, Glow, Sparks} from '../../parts/set.tsx';
import {RB} from '../../parts/props/base.tsx';
import {Column} from '../../parts/props/vault.tsx';
import {Poster, Plant, Window} from '../../parts/props/office.tsx';
import {Building, Tree} from '../../parts/props/city.tsx';
import {Palm, Banana, Grass, Hut, Jar, Sack, Crate, Fence} from '../../parts/props/nature.tsx';
import {question} from '../../lib/doodles.ts';
import {headline, note} from '../../lib/text.ts';
import {Store, Counter, Bottle, PlaceMap} from '../../parts/props/store.tsx';
import {AdoboBowl, Palayok, OldBook, HaloHalo, Morion} from '../../parts/food/adobo.tsx';
import {Opening} from '../../parts/hook.tsx';
import {Puffs} from '../../parts/base3d.tsx';

const TOP = .78;
const NENA: V = [0, .24, -.3];

const Day = () => <Light back="#9ADCF8" fill={['#FFF8EA', '#B89066', 1.05]} sun={['#FFE2A8', 2.3, [-4, 5.5, 4]]} rim={['#FFF0D0', .9]} haze={[12, 40]} />;
function Street() {
  return <>
    <Floor color="#D8C6A4" />
    <Building at={[-2, 0, -2.6]} w={1} h={2.6} seed={61} wall="#F2A878" shop="BOTIKA" awning="#2A7A5A" />
    <Building at={[-.9, 0, -3.4]} w={1} h={3.6} seed={62} wall="#8CC8C0" />
    <Building at={[.4, 0, -3.8]} w={1.1} h={3} seed={63} wall="#F4D488" />
    <Building at={[1.7, 0, -2.8]} w={1} h={2.2} seed={64} wall="#B8A0E0" shop="KAINAN" />
    <Palm at={[-1.9, 0, -1.5]} s={1.15} /><Banana at={[1.65, 0, -1.2]} />
    <Tree at={[-3, 0, -2]} seed={3} /><Tree at={[2.9, 0, -2.2]} seed={9} />
    <Grass n={26} seed={12} spread={6} clear={1.8} />
  </>;
}
const Shop = ({tags = false}: {tags?: boolean}) => <><Street /><Store at={[0, 0, -.9]} /><Counter at={[0, 0, .22]} tags={tags} /></>;
const Steam = ({t, at, s = 1}: {t: number; at: V; s?: number}) => <Puffs t={t} at={at} n={8} spread={.3 * s} rise={.55 * s} size={.18 * s} strength={.16} />;

// 1. the name is not Filipino?!
function Hook({t, d}: P) {
  return <Opening t={t} d={d} question="HINDI PINOY ANG PANGALAN?!">
    <Day />
    <Shop />
    <AdoboBowl at={[-.3, TOP + .02, .42]} />
    <Steam t={t} at={[-.3, 1.02, .42]} />
  </Opening>;
}

// 2. from the Spanish "adobar"; so is the cooking theirs?
function Name({t, c, d}: P) {
  const word = c('adobar'), mix_ = c('timpla'), eh = c('eh');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'cheer'}, {at: word, face: 'laugh', arms: 'reach', look: -.5}, {at: mix_, face: 'happy', arms: 'hips', look: 0}, {at: eh, face: 'think', arms: 'chin', tilt: -8}];
  const stops: Stop[] = [[0, [.4, 1.8, 3.8], [.1, 1.35, 0]], [word - .1, [.2, 1.8, 3.6], [0, 1.33, .1]], ...cut(word, [0, 1.8, 3.9], [0, 1.35, 0]),
    ...cut(mix_, [-.42, 1.75, 2.5], [-.34, 1.1, .35]), [eh - .1, [-.4, 1.7, 2.35], [-.32, 1.08, .35]], ...cut(eh, [.3, 1.75, 3.1], [.16, 1.32, .2]), [d, [.2, 1.75, 2.85], [.14, 1.34, .2]]];
  const arch = (x: number) => <group key={x}><Column at={[x - .3, 0, -1.25]} h={2.1} r={.07} color="#F4E4C0" /><Column at={[x + .3, 0, -1.25]} h={2.1} r={.07} color="#F4E4C0" />
    <mesh position={[x, 2.1, -1.25]}><torusGeometry args={[.3, .07, 12, 32, Math.PI]} /><meshStandardMaterial color="#F4E4C0" /></mesh></group>;
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F4B060" fill={['#FFF0D0', '#8A4A28', .95]} sun={['#FFD088', 2.4, [-4, 5, 4]]} rim={['#FF9A50', 1.2]} />
    <Floor color="#C8784A" />
    <Wall at={[0, 3, -1.45]} size={[6, 6]} color="#E89A52" />
    {[-.72, .72].map(arch)}
    <Poster at={[0, 2.55, -1.35]} id="espana-adobo" title="ESPAÑA" sub="adobar" color="#C9201C" ink="#FFD840" w={.66} h={.52} />
    <Plant at={[-1.15, 0, -.7]} s={1.2} /><Plant at={[1.15, 0, -.7]} s={1.2} />
    <Person who="noa" keys={keys} at={[.14, .1, -.3]} t={t} hop={jump(t, word, .16)} />
    <Counter at={[0, 0, .24]} tags={false} />
    <Pop t={t} at={word} where={[-.42, TOP + .02, .34]}><AdoboBowl at={here} kind="puti" /></Pop>
    <Bottle at={[-.82, TOP + .15, .3]} color="#E8E0B0" label="SUKA" />
    <Sparks t={t} at={mix_} from={[-.42, 1.15, .55]} reach={.35} />
    <Banner t={t} at={.05} until={word} stops={stops} svg={headline('ESPANYOL!')} y={.66} share={.8} />
    <Banner t={t} at={word} until={mix_} stops={stops} svg={headline('ADOBAR')} y={.66} share={.8} />
    <Banner t={t} at={mix_} until={eh} stops={stops} svg={note('TIMPLAHAN O IBABAD')} y={.64} share={.84} />
    <Banner t={t} at={eh} stops={stops} svg={headline('SA KANILA BA?')} y={.74} share={.8} />
  </>;
}

/** The yard of an old house: where the cooking was done. */
function OldYard({t}: {t: number}) {
  return <>
    <Light back="#FFD49A" fill={['#FFF0D8', '#6A5030', 1]} sun={['#FFC070', 2.4, [-5, 4, 3]]} rim={['#FFE0A0', 1.2]} haze={[10, 34]} />
    <Floor color="#B8905A" plain />
    <Hut at={[-1.5, 0, -2.2]} wall="#C89A5A" roof="#8A6A30" s={1.1} />
    <Hut at={[1.7, 0, -2.8]} wall="#B8884A" roof="#7A5A28" />
    <Palm at={[-2.4, 0, -1.4]} s={1.3} /><Palm at={[2.2, 0, -1.6]} s={1.1} /><Banana at={[1.15, 0, -1]} />
    <Fence from={-2.6} to={2.6} z={-1.7} />
    <Grass n={50} seed={5} spread={6} clear={1.3} />
    <Jar at={[-.95, 0, -.35]} s={1.2} /><Sack at={[.95, 0, -.5]} /><Crate at={[1.25, 0, -.2]} s={.8} />
    <Shaft at={[-.8, 2, -.9]} tilt={-.6} w={.6} color="#FFE0A0" strength={.2} />
    <Glow at={[-2, 2.8, -3]} size={3} color="#FFB040" strength={.35} />
  </>;
}

// 3. no! we were already cooking with vinegar
function Before({t, c, d}: P) {
  const bago = c('bago'), cook = c('luto'), vin = c('suka');
  const keys: Key[] = [{at: 0, face: 'smug', arms: 'hips'}, {at: bago, face: 'laugh', arms: 'cheer'}, {at: cook, face: 'happy', arms: 'reach', look: -.6}, {at: vin, face: 'laugh', arms: 'holdUp', look: 0}];
  const stops: Stop[] = [[0, [.55, 1.55, 2.6], [.36, 1.2, 0]], [bago - .1, [.5, 1.55, 2.75], [.34, 1.18, 0]], ...cut(bago, [0, 2, 5], [0, 1.25, 0]),
    ...cut(cook, [-.6, 1.55, 2.5], [-.2, .8, .25]), [vin - .1, [-.55, 1.5, 2.35], [-.2, .8, .25]], ...cut(vin, [.15, 1.7, 3.3], [.05, 1.15, 0]), [d, [.05, 1.65, 3], [.02, 1.1, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, .05, stops, .05)} />
    <OldYard t={t} />
    <Palayok at={[-.3, 0, .35]} t={t} s={1.15} />
    <Steam t={t} at={[-.3, .66, .35]} s={1.2} />
    <Person who="nena" keys={keys} at={[.42, 0, .05]} size={.85} t={t} hop={jump(t, bago, .16)} />
    <group position={[.18, .24, .55]} scale={1.6}><Bottle at={here} color="#E8E0B0" label="SUKA" /></group>
    <Sparks t={t} at={vin} from={[.18, .5, .7]} reach={.35} />
    <Banner t={t} at={0} until={bago} stops={stops} svg={headline('HINDI!', '#FF4A32')} y={.66} share={.8} />
    <Banner t={t} at={bago} until={vin} stops={stops} svg={headline('BAGO PA SILA!')} y={.66} share={.86} />
    <Banner t={t} at={vin} stops={stops} svg={headline('MAY SUKA NA!')} y={.68} share={.86} />
  </>;
}

// 4. vinegar keeps it; the Spaniards see it and call it adobo
function Vinegar({t, c, d}: P) {
  const keep = c('masira'), ref = c('ref'), came = c('nang'), named = c('tinawag'), adobo = c('adobo');
  const spain = t >= came - .05;
  const nena: Key[] = [{at: 0, face: 'happy', arms: 'reach'}, {at: keep, face: 'smug', arms: 'hips'}, {at: ref, face: 'laugh', arms: 'cheer'}, {at: came, face: 'think', arms: 'chin', look: .6}, {at: adobo, face: 'happy', arms: 'hips', look: 0}];
  const guest: Key[] = [{at: 0, face: 'shocked', arms: 'cheer', look: -.6}, {at: named, face: 'happy', arms: 'reach'}, {at: adobo, face: 'laugh', arms: 'holdUp'}];
  const stops: Stop[] = [[0, [-.55, 1.6, 2.4], [-.25, .85, .3]], [keep - .1, [-.45, 1.6, 2.55], [-.22, .9, .3]], ...cut(keep, [.2, 1.7, 3.5], [.05, 1.2, 0]),
    ...cut(ref, [.5, 1.55, 2.5], [.4, 1.25, .1]), [came - .1, [.45, 1.55, 2.6], [.35, 1.22, .1]], ...cut(came, [0, 2, 5.2], [0, 1.25, 0]), [named - .1, [0, 1.95, 4.8], [0, 1.22, 0]],
    ...cut(adobo, [-.1, 1.75, 4.2], [-.08, 1.1, .1]), [d, [-.1, 1.7, 3.9], [-.08, 1.08, .1]]];
  return <>
    <Fly t={t} stops={stops} />
    <OldYard t={t} />
    <Palayok at={[-.3, 0, .35]} t={t} s={1.15} />
    <Steam t={t} at={[-.3, .66, .35]} s={1.2} />
    <Person who="nena" keys={nena} at={[.42, 0, .05]} size={.85} t={t} hop={jump(t, ref, .14)} />
    {spain && <Person who="amo" wear={['mustache']} keys={guest} at={[-.66, 0, -.05]} size={.82} t={t} hop={jump(t, came, .16)} />}
    {spain && <Morion at={[-.66, 1.45 + jump(t, came, .16), .04]} s={.8} />}
    <Sparks t={t} at={adobo} from={[-.3, .9, .6]} />
    <Banner t={t} at={.1} until={keep} stops={stops} svg={headline('SUKA')} y={.66} share={.7} />
    <Banner t={t} at={keep} until={ref} stops={stops} svg={note('HINDI AGAD PANIS')} y={.74} share={.7} />
    <Banner t={t} at={ref} until={came} stops={stops} svg={headline('WALA PANG REF!')} y={.68} share={.86} />
    <Banner t={t} at={came} until={adobo} stops={stops} svg={note('DUMATING ANG MGA ESPANYOL')} y={.72} share={.74} />
    <Banner t={t} at={adobo} stops={stops} svg={headline('"ADOBO!"')} y={.66} share={.84} />
  </>;
}

// 5. 1613: it is written in a Tagalog dictionary
function Book({t, c, d}: P) {
  const year = c('year'), dict = c('isang'), entry = c('entry'), mean = c('ng');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: entry, face: 'shocked', arms: 'cheer'}, {at: mean, face: 'laugh', arms: 'hips', look: 0}];
  const stops: Stop[] = [[0, [.3, 1.8, 4.2], [0, 1.3, 0]], [year - .05, [.15, 1.75, 3.8], [-.05, 1.3, .1]], ...cut(year, [-.14, 1.7, 3.1], [-.14, 1.28, .3]),
    [dict - .1, [-.14, 1.65, 2.9], [-.16, 1.26, .3]], ...cut(entry, [.02, 1.42, 1.75], [-.03, 1.18, .34]), [mean - .1, [0, 1.4, 1.65], [-.04, 1.18, .34]],
    ...cut(mean, [.25, 1.75, 3.4], [0, 1.3, .2]), [d, [.2, 1.72, 3.15], [0, 1.3, .2]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#5A2E18" fill={['#FFE0B0', '#3A1A0A', .8]} sun={['#FFC060', 2.2, [-3, 5, 4]]} rim={['#FF8A3A', 1.4]} />
    <Floor color="#6A3A1E" />
    <Wall at={[0, 3, -1.4]} size={[6, 6]} color="#8A5A32" />
    <Window at={[1, 2.3, -1.32]} w={.55} h={.8} sky="#FFB860" />
    {[1.45, 2.05].map((y, i) => <group key={y}><RB at={[-.95, y, -1.3]} size={[.9, .05, .2]} color="#4A2410" />
      {Array.from({length: 8}, (_, k) => <RB key={k} at={[-1.3 + k * .1, y + .17 + ((k + i) % 3) * .012, -1.3]} size={[.075, .28 + ((k + i) % 3) * .025, .15]} color={['#8A2A20', '#2A5A4A', '#A87A2A', '#3A3A6A'][(k + i) % 4]} />)}</group>)}
    <Person who="noa" keys={keys} at={[.38, .34, -.3]} t={t} hop={jump(t, entry, .14)} />
    <Counter at={[0, 0, .24]} tags={false} />
    <OldBook at={[-.14, TOP + .3, .34]} s={.9} glow={t >= entry ? 1 : 0} />
    <Glow at={[-.14, 1.2, .1]} size={1.6} color="#FFC040" strength={.3} />
    <Sparks t={t} at={entry} from={[-.14, 1.2, .15]} reach={.7} />
    <Banner t={t} at={year} until={dict} stops={stops} svg={headline('1613')} y={.68} share={.72} />
    <Banner t={t} at={dict} until={entry} stops={stops} svg={note('NAKASULAT NA!')} y={.7} share={.86} />
    <Banner t={t} at={mean} stops={stops} svg={headline('ADOBO NG MGA KATUTUBO')} y={.7} share={.82} />
  </>;
}

// 6. what did we call it before?
function OldName({t, c, d}: P) {
  const old = c('dati'), none = c('walang');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.6}, {at: old, face: 'think', tilt: -10, look: 0}, {at: none, face: 'shocked', arms: 'cheer', tilt: 0}];
  const stops: Stop[] = [[0, [-.5, 1.4, 2.8], [-.34, 1.15, .3]], [old - .05, [-.35, 1.5, 3], [-.26, 1.2, .3]], ...cut(old, [.2, 1.85, 4.3], [0, 1.45, 0]),
    [none - .1, [.1, 1.75, 3.9], [0, 1.45, 0]], ...cut(none, [.45, 1.55, 2.6], [.34, 1.4, 0]), [d, [.34, 1.55, 2.4], [.32, 1.42, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, none, stops, .08)} />
    <Light back="#120A2A" fill={['#7868C8', '#100818', .6]} sun={['#FFD088', 1.8, [-3, 5, 4]]} rim={['#9A70FF', 2]} />
    <Floor color="#2A1E48" />
    <Wall at={[0, 3, -1.6]} size={[6, 6]} color="#34245E" />
    {[-1.15, 1.15].map(x => <Column key={x} at={[x, 0, -1.1]} h={2.8} r={.1} color="#6A58A0" />)}
    <Shaft at={[-.42, 2, -.2]} tilt={0} w={.85} h={3.2} color="#FFE0A0" strength={.34} />
    <Column at={[-.42, 0, .2]} h={.78} r={.13} color="#D8CCB0" />
    <AdoboBowl at={[-.42, .84, .2]} />
    <Glow at={[-.42, 1.1, -.05]} size={1.3} color="#FFC040" strength={.45} />
    <Person who="noa" keys={keys} at={[.36, 0, 0]} size={.92} t={t} hop={jump(t, none, .16)} />
    {[[-.7, 2.1, .45], [.1, 2.35, .3], [.75, 1.95, .35], [-.2, 1.75, .25]].map(([x, y, s], i) => <Sticker key={i} t={t} at={.2 + i * .2} where={[x, y + Math.sin(t * 2 + i) * .04, -.5]} svg={question} s={s} turn={(i % 2 ? -1 : 1) * .2} />)}
    <Banner t={t} at={.05} until={none} stops={stops} svg={headline('ANO ANG DATING TAWAG?')} y={.66} share={.9} />
    <Banner t={t} at={none} stops={stops} svg={headline('WALANG NAKAKAALAM!')} y={.66} share={.92} />
  </>;
}

// 7. with soy sauce or without? comment!
function Ask({t, c, d}: P) {
  const soy = c('toyo'), no = c('wala'), tell = c('comment');
  const noa: Key[] = [{at: 0, face: 'happy', arms: 'reach'}, {at: tell, face: 'laugh', arms: 'cheer'}];
  const stops: Stop[] = [[0, [0, 1.95, 4.4], [0, 1.35, 0]], [soy - .15, [0, 1.9, 4.1], [0, 1.32, 0]], ...cut(soy - .1, [-.42, 1.75, 2.4], [-.4, 1.05, .32]),
    ...cut(no, [.42, 1.75, 2.4], [.4, 1.05, .32]), [tell - .1, [.4, 1.72, 2.3], [.4, 1.05, .32]], ...cut(tell, [0, 2, 4.9], [0, 1.4, 0]), [d, [0, 1.9, 4.5], [0, 1.38, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F8B468" fill={['#FFE0BC', '#7A4A50', .95]} sun={['#FFA840', 2.6, [-6, 3.5, 4]]} rim={['#FFE0A0', 1.4]} haze={[12, 40]} />
    <Shop />
    <Person who="nena" face={t > tell ? 'laugh' : 'happy'} arms={t > tell ? 'cheer' : 'hips'} at={NENA} t={t} />
    <AdoboBowl at={[-.44, TOP + .02, .34]} />
    <AdoboBowl at={[.44, TOP + .02, .34]} kind="puti" />
    <Steam t={t} at={[-.44, 1.02, .34]} /><Steam t={t} at={[.44, 1.02, .34]} />
    {(t < soy - .1 || t >= tell) && <>
      <Person who="noa" keys={noa} at={[-.55, 0, .9]} size={.6} t={t} hop={jump(t, tell, .18)} />
      <Person who="bata" face="laugh" arms={t > tell ? 'cheer' : 'reach'} at={[.55, 0, .95]} size={.52} t={t} hop={jump(t, tell + .15, .2)} />
    </>}
    {t > tell && <><Sparks t={t} at={tell} from={[-.4, 2.1, .4]} /><Sparks t={t} at={tell + .25} from={[.45, 2.3, .4]} color="#FF8AC0" /></>}
    <Banner t={t} at={.05} until={no} stops={stops} svg={headline('MAY TOYO?')} y={.68} share={.82} />
    <Banner t={t} at={no} until={tell} stops={stops} svg={headline('O WALANG TOYO?')} y={.68} share={.84} />
    <Banner t={t} at={tell} stops={stops} svg={headline('I-COMMENT MO!')} y={.7} share={.9} />
  </>;
}

// 8. white adobo, and in Bicol with coconut milk
function Regions({t, c, d}: P) {
  const white = c('puti'), bicol = c('bicol'), milk = c('gata');
  const map = t >= bicol - .2 && t < milk - .05;
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: bicol - .2, face: 'laugh', arms: 'cheer', look: .5}, {at: milk, face: 'shocked', arms: 'holdUp', look: 0}];
  const stops: Stop[] = [[0, [-.35, 1.8, 3], [-.2, 1.2, .3]], [white, [-.4, 1.75, 2.6], [-.3, 1.1, .32]], ...cut(bicol - .2, [0, 1.85, 5], [0, 1.45, 0]),
    ...cut(milk - .05, [.35, 1.75, 2.5], [.3, 1.1, .34]), [d, [.3, 1.7, 2.35], [.28, 1.08, .34]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#BDE8F4" fill={['#FFFFFF', '#B89A70', 1.05]} sun={['#FFF0C8', 2.1, [-4, 5, 5]]} />
    <Floor color="#C89458" />
    <Wall at={[0, 3, -1.2]} size={[6, 6]} color="#F4E4BC" smooth />
    <Window at={[-1.35, 2.4, -1.1]} /><Plant at={[1.15, 0, -.7]} s={1.2} />
    {map ? <>
      <PlaceMap at={[0, 1.85, -.4]} pins={[{name: 'BICOL', x: .26, y: -.2, on: true}]} />
      <Person who="noa" keys={keys} at={[-.55, 0, .35]} size={.65} t={t} />
    </> : <>
      <Person who="noa" keys={keys} at={[.02, .1, -.3]} t={t} />
      <Counter at={[0, 0, .24]} tags={false} />
      <AdoboBowl at={[-.45, TOP + .02, .34]} kind="puti" />
      <Pop t={t} at={milk - .05} where={[.45, TOP + .02, .34]}><AdoboBowl at={here} kind="gata" /></Pop>
    </>}
    <Sparks t={t} at={milk} from={[.45, 1.2, .55]} reach={.4} />
    <Banner t={t} at={.05} until={bicol - .2} stops={stops} svg={headline('ADOBONG PUTI')} y={.76} share={.72} />
    <Banner t={t} at={bicol - .2} until={milk - .05} stops={stops} svg={headline('SA BICOL...')} y={.72} share={.8} />
    <Banner t={t} at={milk - .05} stops={stops} svg={headline('MAY GATA!')} y={.76} share={.7} />
  </>;
}

// 9. next: where does "halo-halo" come from? follow!
function Next({t, c, d}: P) {
  const halo = c('halo'), follow = c('follow');
  const stops: Stop[] = [[0, [0, 1.9, 4.6], [0, 1.35, 0]], [halo - .15, [0, 1.85, 4.2], [0, 1.3, 0]], ...cut(halo - .1, [.1, 1.65, 2.2], [0, 1.13, .34]),
    [follow - .15, [.05, 1.6, 2.05], [0, 1.13, .34]], ...cut(follow - .1, [0, 2, 5], [0, 1.4, 0]), [d, [0, 1.9, 4.5], [0, 1.38, 0]]];
  const after = t >= follow - .1;
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop />
    <Person who="nena" face="laugh" arms={after ? 'cheer' : 'hips'} at={NENA} t={t} />
    <Pop t={t} at={halo - .1} where={[0, TOP + .02, .34]}><HaloHalo at={here} s={1.25} /></Pop>
    <Sparks t={t} at={halo} from={[0, 1.4, .55]} reach={.5} />
    {after && <>
      <Person who="noa" face="laugh" arms="cheer" at={[-.55, 0, .9]} size={.6} t={t} hop={jump(t, follow, .2)} />
      <Person who="bata" face="laugh" arms="cheer" at={[.55, 0, .95]} size={.52} t={t} hop={jump(t, follow + .2, .2)} />
      <Sparks t={t} at={follow} from={[-.4, 2.1, .4]} />
    </>}
    <Banner t={t} at={.05} until={halo - .1} stops={stops} svg={headline('SUNOD...')} y={.66} share={.76} />
    <Banner t={t} at={halo - .1} until={follow - .1} stops={stops} svg={headline('HALO-HALO?')} y={.68} share={.86} />
    <Banner t={t} at={follow - .1} stops={stops} svg={headline('I-FOLLOW MO!')} y={.7} share={.9} />
  </>;
}

/** Which picture belongs to which scene of story.ts. */
export const WORLDS: Record<string, (p: P) => React.ReactNode> = {
  hook: Hook, name: Name, before: Before, vinegar: Vinegar, book: Book, oldname: OldName, ask: Ask, regions: Regions, next: Next,
};
