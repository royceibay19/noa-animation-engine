// The eight scenes of the halo-halo video. Cast: Tala (host), Kenji (vendor), Buboy and Kikay, and Lola Nena.
import React from 'react';
import {Banner, Sticker, Pop, jump, here, shaken, cut, Fly} from '../../parts/kit.tsx';
import type {P, Stop, Key, V} from '../../parts/kit.tsx';
import {Person, Light, Floor, Wall, Glow, Sparks} from '../../parts/set.tsx';
import {Plant, Window} from '../../parts/props/office.tsx';
import {Building, Tree} from '../../parts/props/city.tsx';
import {Palm, Banana, Grass, Hut, Sack, Crate, Fence} from '../../parts/props/nature.tsx';
import {question} from '../../lib/doodles.ts';
import {headline, note} from '../../lib/text.ts';
import {Store, Counter} from '../../parts/props/store.tsx';
import {HaloHalo} from '../../parts/food/adobo.tsx';
import {HaloBowl, Heap, IceBlock, Crushed, MongoStall, Beans, Tin, IcePlant, Champorado, TOPPINGS} from '../../parts/food/halohalo.tsx';
import type {Topping} from '../../parts/food/halohalo.tsx';
import {Opening} from '../../parts/hook.tsx';

const TOP = .78;
const NENA: V = [0, .24, -.3];
const ALL = Object.fromEntries(TOPPINGS.map(k => [k, 1])) as Record<Topping, number>;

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
const Shop = () => <><Street /><Store at={[0, 0, -.9]} /><Counter at={[0, 0, .22]} tags={false} /></>;

// 1. halo-halo came from the Japanese?!
function Hook({t, d}: P) {
  return <Opening t={t} d={d} who="tala" question="GALING SA HAPON?!">
    <Day />
    <Shop />
    <group position={[-.3, TOP + .01, .42]} scale={1.45}><HaloHalo at={here} /></group>
    <Sparks t={t} at={.1} from={[-.3, 1.35, .55]} reach={.35} />
  </Opening>;
}

// 2. according to a historian; "halo" because you mix it
function Name({t, c, d}: P) {
  const hist = c('historian'), name = c('name'), halo = c('halo'), mix_ = c('mix');
  const host: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: hist, face: 'laugh', arms: 'hips', look: 0}, {at: halo, face: 'happy', arms: 'holdUp'}];
  const stops: Stop[] = [[0, [0, 1.95, 4.8], [0, 1.35, 0]], [name - .1, [0, 1.9, 4.2], [0, 1.3, 0]], ...cut(name, [.1, 1.8, 3.2], [0, 1.2, .2]),
    ...cut(halo - .1, [.0, 1.9, 2.3], [0, 1.0, .34]), [d, [.0, 1.82, 2.05], [0, .98, .34]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop />
    {t < halo - .1 && <Person who="nena" face="happy" arms="hips" at={NENA} t={t} />}
    <HaloBowl at={[0, TOP + .01, .34]} drop={ALL} spin={t > mix_ ? (t - mix_) * 5 : 0} />
    <Person who="tala" keys={host} at={[.68, 0, .55]} size={.72} t={t} hop={jump(t, halo, .14)} />
    <Person who="kikay" face="laugh" arms="reach" at={[-.68, 0, .7]} size={.52} t={t} hop={jump(t, mix_, .18)} />
    <Sparks t={t} at={mix_} from={[0, 1.2, .55]} reach={.45} />
    <Banner t={t} at={.05} until={hist} stops={stops} svg={headline('OO!')} y={.7} share={.5} />
    <Banner t={t} at={hist} until={name} stops={stops} svg={note('SABI NG EKSPERTO')} y={.72} share={.82} />
    <Banner t={t} at={halo - .1} stops={stops} svg={headline('HALO = HALUIN!')} y={.7} share={.84} />
  </>;
}

/** An old Manila corner with plain houses, where the mongo-ya stood. */
function OldCorner({night = false}: {night?: boolean}) {
  return <>
    {night ? <Light back="#141030" fill={['#6A70C0', '#100C18', .7]} sun={['#A8B8FF', 1.3, [-3, 5, 4]]} rim={['#8A70FF', 1.6]} haze={[10, 34]} />
      : <Light back="#FFD49A" fill={['#FFF0D8', '#6A5030', 1]} sun={['#FFC070', 2.4, [-5, 4, 3]]} rim={['#FFE0A0', 1.2]} haze={[10, 34]} />}
    <Floor color={night ? '#4A4468' : '#C0986A'} />
    <Hut at={[-1.9, 0, -2.2]} wall="#C89A5A" roof="#8A6A30" s={1.1} />
    <Hut at={[1.9, 0, -2.6]} wall="#B8884A" roof="#7A5A28" />
    <Palm at={[-2.4, 0, -1.4]} s={1.3} /><Banana at={[1.6, 0, -1]} />
    <Fence from={-2.6} to={2.6} z={-1.7} />
    <Grass n={36} seed={5} spread={6} clear={1.5} />
    <Sack at={[-1.2, 0, -.2]} /><Crate at={[1.2, 0, -.1]} s={.8} />
  </>;
}

// 3. where it began: before the war, the Japanese mongo-ya, ten centavos
function Stall({t, c, d}: P) {
  const before = c('before'), jp = c('japanese'), my = c('mongoya'), beans = c('beans'), ice = c('ice'), sugar = c('sugar'), milk = c('milk'), price = c('price');
  const old = t >= before - .05;
  const host: Key[] = [{at: 0, face: 'think', arms: 'chin', tilt: -8}];
  const kenji: Key[] = [{at: 0, face: 'happy', arms: 'rest'}, {at: jp, face: 'laugh', arms: 'cheer'}, {at: my, face: 'happy', arms: 'reach', look: .4}, {at: price, face: 'laugh', arms: 'holdUp', look: 0}];
  const boy: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.6}, {at: price, face: 'shocked', arms: 'cheer'}];
  const stops: Stop[] = [[0, [.1, 1.6, 3.2], [0, 1.25, 0]], [before - .1, [.05, 1.55, 3], [0, 1.25, 0]], ...cut(before, [0, 2.1, 6], [0, 1.3, 0]),
    ...cut(my, [0, 2.0, 4.6], [0, 1.35, 0]), ...cut(beans - .1, [-.12, 1.75, 3.5], [-.08, 1.2, .2]), [price - .15, [.08, 1.75, 3.6], [.08, 1.2, .2]],
    ...cut(price - .1, [.1, 1.8, 4.4], [.05, 1.25, .2]), [d, [.1, 1.75, 4], [.05, 1.22, .2]]];
  if (!old) return <>
    <Fly t={t} stops={stops} />
    <Light back="#3A2070" fill={['#C8B8FF', '#201438', .9]} sun={['#FFD088', 2, [-3, 5, 4]]} rim={['#C090FF', 1.8]} />
    <Floor color="#4A3470" />
    <Wall at={[0, 3, -1.4]} size={[6, 6]} color="#5A3E90" />
    <Person who="tala" keys={host} at={[0, 0, .1]} t={t} />
    {[[-.6, 2.1], [.1, 2.35], [.7, 2.0]].map(([x, y], i) => <Sticker key={i} t={t} at={.15 + i * .2} where={[x, y, -.3]} svg={question} s={.34} turn={(i % 2 ? -1 : 1) * .2} />)}
    <Banner t={t} at={.05} stops={stops} svg={headline('SAAN NAGSIMULA?')} y={.7} share={.86} />
  </>;
  return <>
    <Fly t={t} stops={stops} />
    <OldCorner />
    <Person who="kenji" keys={kenji} at={[-.1, .22, -.12]} t={t} size={.9} hop={jump(t, jp, .14)} />
    <MongoStall at={[0, 0, 0]} />
    {t >= beans - .1 && <Pop t={t} at={beans - .1} where={[-.55, .81, .2]}><Beans at={here} /></Pop>}
    {t >= ice && <Pop t={t} at={ice} where={[-.18, .81, .24]}><Crushed at={here} /></Pop>}
    {t >= sugar && <Pop t={t} at={sugar} where={[.18, .81, .22]}><Tin at={here} label="ASUKAL" color="#F4F0E4" /></Pop>}
    {t >= milk && <Pop t={t} at={milk} where={[.5, .81, .22]}><Tin at={here} label="GATAS" color="#3A7AC8" /></Pop>}
    {t >= price - .1 && <>
      <Person who="buboy" keys={boy} at={[.62, 0, .72]} size={.55} t={t} hop={jump(t, price, .2)} />
      <Sparks t={t} at={price} from={[.1, 1.7, .5]} reach={.5} />
    </>}
    <Banner t={t} at={before} until={my} stops={stops} svg={headline('BAGO ANG GIYERA')} y={.7} share={.84} />
    <Banner t={t} at={my} until={beans - .1} stops={stops} svg={headline('MONGO-YA')} y={.72} share={.8} />
    <Banner t={t} at={beans - .1} until={ice} stops={stops} svg={headline('MONGGO')} y={.74} share={.62} />
    <Banner t={t} at={ice} until={sugar} stops={stops} svg={headline('YELO')} y={.74} share={.5} />
    <Banner t={t} at={sugar} until={milk} stops={stops} svg={headline('ASUKAL')} y={.74} share={.6} />
    <Banner t={t} at={milk} until={price - .1} stops={stops} svg={headline('GATAS')} y={.74} share={.56} />
    <Banner t={t} at={price - .1} stops={stops} svg={headline('10 SENTIMOS!')} y={.72} share={.84} />
  </>;
}

// 4. where did the ice come from? the 1902 plant
function Ice({t, c, d}: P) {
  const year = c('year'), usa = c('americans'), manila = c('manila');
  const plant = t >= year - .05;
  const kid: Key[] = [{at: 0, face: 'shocked', arms: 'cheer', look: -.5}, {at: year * .6, face: 'think', arms: 'chin'}];
  const stops: Stop[] = [[0, [.05, 1.6, 3], [0, 1.0, .2]], [year - .1, [0, 1.55, 2.6], [0, .98, .2]], ...cut(year, [.2, 2.2, 6.6], [0, 1.45, 0]),
    [usa - .1, [.1, 2.1, 6], [0, 1.45, 0]], ...cut(usa, [-.35, 1.6, 4.4], [-.1, 1.15, .2]), ...cut(manila - .1, [0, 2.4, 7], [0, 1.55, 0]), [d, [0, 2.3, 6.6], [0, 1.52, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    {!plant ? <>
      <Shop />
      <IceBlock at={[-.12, TOP + .01, .34]} s={1.1} />
      <Glow at={[-.12, 1.05, .1]} size={1.1} color="#BFE8FF" strength={.3} />
      <Person who="kikay" keys={kid} at={[.55, 0, .7]} size={.58} t={t} hop={jump(t, .1, .14)} />
      <Sparks t={t} at={.1} from={[-.12, 1.15, .55]} reach={.4} color="#BFE8FF" />
      <Banner t={t} at={.05} stops={stops} svg={headline('SAAN ANG YELO?')} y={.7} share={.86} />
    </> : <>
      <Floor color="#D8C6A4" />
      <Building at={[-2.3, 0, -1.8]} w={1} h={2.2} seed={61} wall="#F2D0A0" /><Building at={[2.3, 0, -1.8]} w={1} h={2.6} seed={64} wall="#A8C8E0" />
      <Palm at={[-1.7, 0, -.4]} s={1.15} /><Palm at={[1.75, 0, -.5]} />
      <Grass n={26} seed={12} spread={6} clear={1.9} />
      <IcePlant at={[0, 0, -.5]} t={t} />
      <Person who="tala" face="happy" arms="reach" at={[-.8, 0, .9]} size={.6} t={t} />
      <Banner t={t} at={year} until={usa} stops={stops} svg={headline('1902')} y={.76} share={.66} />
      <Banner t={t} at={usa} until={manila - .1} stops={stops} svg={headline('MGA AMERIKANO!')} y={.76} share={.82} />
      <Banner t={t} at={manila - .1} stops={stops} svg={headline('SA MAYNILA!')} y={.76} share={.8} />
    </>}
  </>;
}

// 5. then Filipinos added more and more
function Toppings({t, c, d}: P) {
  const at = TOPPINGS.map(k => c(k));
  const drop = Object.fromEntries(TOPPINGS.map((k, i) => [k, t < at[i] - .12 ? undefined : (t - at[i] + .12) / .32])) as Partial<Record<Topping, number>>;
  const names = ['SABA!', 'LANGKA!', 'KAONG!', 'NATA!', 'UBE!', 'LECHE FLAN!'];
  const nena: Key[] = [{at: 0, face: 'happy', arms: 'reach'}, {at: at[0], face: 'laugh', arms: 'cheer'}, {at: at[2], face: 'happy', arms: 'reach'}, {at: at[4], face: 'laugh', arms: 'cheer'}];
  const stops: Stop[] = [[0, [0, 1.95, 4.4], [0, 1.35, 0]], [at[0] - .25, [0, 2.0, 3.6], [0, 1.2, .2]], ...cut(at[0] - .15, [0, 2.05, 2.5], [0, 1.08, .34]),
    [at[5] + .5, [0, 1.95, 2.2], [0, 1.05, .34]], [d, [0, 1.95, 2.2], [0, 1.05, .34]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop />
    {t < at[0] - .15 && <Person who="nena" keys={nena} at={NENA} t={t} />}
    <HaloBowl at={[0, TOP + .01, .34]} drop={drop} />
    {t < at[0] - .15 && <>
    <Person who="tala" face="happy" arms="cheer" at={[-.62, 0, .66]} size={.6} t={t} />
    <Person who="buboy" face="laugh" arms="reach" at={[.62, 0, .68]} size={.5} t={t} />
    </>}
    {TOPPINGS.map((k, i) => <Sparks key={k} t={t} at={at[i] + .15} from={[0, 1.15, .6]} reach={.35} />)}
    <Banner t={t} at={.05} until={at[0] - .15} stops={stops} svg={headline('DINAGDAGAN!')} y={.72} share={.82} />
    {TOPPINGS.map((k, i) => <Banner key={k} t={t} at={at[i] - .1} until={i < 5 ? at[i + 1] - .1 : undefined} stops={stops} svg={headline(names[i])} y={.7} share={i === 5 ? .84 : .62} />)}
  </>;
}

// 6. and the mongo-ya? gone after the war
function Gone({t, c, d}: P) {
  const gone = c('gone');
  const host: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.5}, {at: gone, face: 'sweat', arms: 'rest', look: 0}];
  const stops: Stop[] = [[0, [.1, 1.9, 5], [0, 1.25, 0]], [gone - .1, [.05, 1.85, 4.6], [0, 1.25, 0]], ...cut(gone, [.1, 1.8, 4.3], [.05, 1.2, .2]), [d, [.1, 1.85, 4.8], [.02, 1.22, .1]]];
  return <>
    <Fly t={t} stops={shaken(t, gone, stops, .05)} />
    <OldCorner night />
    <MongoStall at={[-.15, 0, 0]} lit={false} />
    <Glow at={[-.15, 1.4, .3]} size={1.8} color="#8A90FF" strength={.2} />
    <Person who="tala" keys={host} at={[.4, 0, .8]} size={.68} t={t} />
    <Banner t={t} at={.05} until={gone} stops={stops} svg={headline('ANG MONGO-YA?')} y={.72} share={.82} />
    <Banner t={t} at={gone} stops={stops} svg={headline('NAWALA...', '#FF6A4A')} y={.72} share={.76} />
  </>;
}

// 7. which do you eat first, ube or leche flan?
function Ask({t, c, d}: P) {
  const ube = c('ube'), flan = c('flan'), tell = c('comment');
  const stops: Stop[] = [[0, [0, 1.95, 4.4], [0, 1.35, 0]], [ube - .15, [0, 1.9, 4.1], [0, 1.32, 0]], ...cut(ube - .1, [-.42, 1.75, 2.3], [-.4, 1.05, .32]),
    ...cut(flan - .1, [.42, 1.75, 2.3], [.4, 1.05, .32]), [tell - .1, [.4, 1.72, 2.2], [.4, 1.05, .32]], ...cut(tell, [0, 2, 4.9], [0, 1.4, 0]), [d, [0, 1.9, 4.5], [0, 1.38, 0]]];
  const plate = (x: number) => <Crushed at={[x, TOP + .01, .34]} s={1.1} />;
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop />
    {(t < ube - .1 || t >= tell) && <Person who="nena" face={t > tell ? 'laugh' : 'happy'} arms={t > tell ? 'cheer' : 'hips'} at={NENA} t={t} />}
    {plate(-.44)}{plate(.44)}
    <Heap kind="ube" at={[-.44, TOP + .24, .34]} s={1.5} />
    <Heap kind="flan" at={[.44, TOP + .24, .34]} s={1.5} />
    {(t < ube - .1 || t >= tell) && <>
      <Person who="buboy" face="laugh" arms={t > tell ? 'cheer' : 'reach'} at={[-.56, 0, .9]} size={.52} t={t} hop={jump(t, tell, .2)} />
      <Person who="kikay" face="laugh" arms={t > tell ? 'cheer' : 'reach'} at={[.56, 0, .95]} size={.52} t={t} hop={jump(t, tell + .15, .2)} />
    </>}
    {t > tell && <><Sparks t={t} at={tell} from={[-.4, 2.1, .4]} /><Sparks t={t} at={tell + .25} from={[.45, 2.3, .4]} color="#FF8AC0" /></>}
    <Banner t={t} at={.05} until={ube - .1} stops={stops} svg={headline('ANO ANG UNA?')} y={.7} share={.84} />
    <Banner t={t} at={ube - .1} until={flan - .1} stops={stops} svg={headline('UBE?')} y={.68} share={.6} />
    <Banner t={t} at={flan - .1} until={tell} stops={stops} svg={headline('LECHE FLAN?')} y={.68} share={.84} />
    <Banner t={t} at={tell} stops={stops} svg={headline('I-COMMENT MO!')} y={.7} share={.9} />
  </>;
}

// 8. next: champorado and Mexico. follow!
function Next({t, c, d}: P) {
  const mexico = c('mexico'), champ = c('champorado'), follow = c('follow');
  const stops: Stop[] = [[0, [0, 1.9, 4.6], [0, 1.35, 0]], [champ - .15, [0, 1.85, 4], [0, 1.3, 0]], ...cut(champ - .1, [.05, 1.75, 2.2], [0, 1.05, .34]),
    [follow - .15, [.0, 1.72, 2.1], [0, 1.05, .34]], ...cut(follow - .1, [0, 2, 5], [0, 1.4, 0]), [d, [0, 1.9, 4.5], [0, 1.38, 0]]];
  const after = t >= follow - .1;
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop />
    {(t < champ - .1 || after) && <Person who="nena" face="laugh" arms={after ? 'cheer' : 'hips'} at={NENA} t={t} />}
    <Person who="tala" face={after ? 'laugh' : 'smug'} arms={after ? 'cheer' : 'reach'} at={[-.68, 0, .66]} size={.66} t={t} hop={jump(t, follow, .2)} />
    <Pop t={t} at={champ - .1} where={[0, TOP + .02, .34]}><Champorado at={here} s={1.2} /></Pop>
    <Sparks t={t} at={champ} from={[0, 1.2, .55]} reach={.45} />
    {after && <>
      <Person who="kenji" face="laugh" arms="cheer" at={[.7, 0, .5]} size={.64} t={t} hop={jump(t, follow + .1, .2)} />
      <Person who="buboy" face="laugh" arms="cheer" at={[-.26, 0, 1.05]} size={.46} t={t} hop={jump(t, follow + .2, .2)} />
      <Person who="kikay" face="laugh" arms="cheer" at={[.3, 0, 1.05]} size={.46} t={t} hop={jump(t, follow + .3, .2)} />
      <Sparks t={t} at={follow} from={[-.4, 2.1, .4]} />
    </>}
    <Banner t={t} at={.05} until={mexico} stops={stops} svg={headline('SUNOD...')} y={.66} share={.72} />
    <Banner t={t} at={mexico} until={champ - .1} stops={stops} svg={headline('MEXICO?!')} y={.68} share={.78} />
    <Banner t={t} at={champ - .1} until={follow - .1} stops={stops} svg={headline('CHAMPORADO?')} y={.68} share={.86} />
    <Banner t={t} at={follow - .1} stops={stops} svg={headline('I-FOLLOW MO!')} y={.7} share={.9} />
  </>;
}

/** Which picture belongs to which scene of story.ts. */
export const WORLDS: Record<string, (p: P) => React.ReactNode> = {
  hook: Hook, name: Name, stall: Stall, ice: Ice, toppings: Toppings, gone: Gone, ask: Ask, next: Next,
};
