// The twelve scenes of the turon video.
import React from 'react';
import {Fly, Banner, Sticker, Pop, go, jump, grip, here, shaken, cut} from '../../parts/kit.tsx';
import type {P, Stop, Key, V} from '../../parts/kit.tsx';
import {ramp, mix, Puffs} from '../../parts/base3d.tsx';
import {Card, Glow, Block, Person, Light, Floor, Wall, Shaft, Lantern, Sparks} from '../../parts/set.tsx';
import {RB, Cy, Orb} from '../../parts/props/base.tsx';
import {Column} from '../../parts/props/vault.tsx';
import {Poster, Plant, Window} from '../../parts/props/office.tsx';
import {Building, StreetLamp, Tree, Car, Street, StreetSign} from '../../parts/props/city.tsx';
import {Palm, Banana, Grass} from '../../parts/props/nature.tsx';
import {amount} from '../../lib/art.ts';
import {question, zing, sign} from '../../lib/doodles.ts';
import {TuronPlate, Turon} from '../../parts/food/turon.tsx';
import {TuronPile, LeafPlate, BananaCueTray} from '../../parts/food/food.tsx';
import {Slice, Turron, Lumpia, Monggo} from '../../parts/food/dishes.tsx';
import {Store, Counter, SabaBunch, RipeSaba, Knife, SugarBowl, Langka, Stove, PlaceMap, Stall, School} from '../../parts/props/store.tsx';

const TOP = .78;                       // the height of the counter
const NENA: V = [0, .24, -.3];         // behind the counter, so her hands rest on it

const yellow = (text: string) => amount(text);
const card = (text: string) => sign(text, '#FFF4D8');

/** A bright afternoon on the street. */
const Day = () => <Light back="#9ADCF8" fill={['#FFF8EA', '#B89066', 1.05]} sun={['#FFE2A8', 2.3, [-4, 5.5, 4]]} rim={['#FFF0D0', .9]} haze={[12, 40]} />;
/** Houses, trees and the road around the store. */
function Neighbourhood({t, car = true}: {t: number; car?: boolean}) {
  return <>
    <Floor color="#D8C6A4" />
    <Building at={[-2, 0, -2.6]} w={1} h={2.6} seed={61} wall="#F2A878" shop="BOTIKA" awning="#2A7A5A" />
    <Building at={[-.9, 0, -3.4]} w={1} h={3.6} seed={62} wall="#8CC8C0" />
    <Building at={[.4, 0, -3.8]} w={1.1} h={3} seed={63} wall="#F4D488" />
    <Building at={[1.7, 0, -2.8]} w={1} h={2.2} seed={64} wall="#B8A0E0" shop="KAINAN" />
    <Palm at={[-1.9, 0, -1.5]} s={1.15} /><Banana at={[1.65, 0, -1.2]} />
    <Tree at={[-3, 0, -2]} seed={3} /><Tree at={[2.9, 0, -2.2]} seed={9} />
    {car && <><Street z={-1.85} /><Car at={[((t * .5) % 7) - 3.5, 0, -1.8]} color="#E8463A" /></>}
    <Grass n={26} seed={12} spread={6} clear={1.8} />
  </>;
}
/** The store with its counter. */
const Shop = ({t, tags = true}: {t: number; tags?: boolean}) => <><Neighbourhood t={t} car={false} /><Store at={[0, 0, -.9]} /><Counter at={[0, 0, .22]} tags={tags} /></>;
const Steam = ({t, at, s = 1}: {t: number; at: V; s?: number}) => <Puffs t={t} at={at} n={8} spread={.3 * s} rise={.55 * s} size={.18 * s} strength={.16} />;

// ---------------------------------------------------------------- 1. the name is Spanish?!
export function Hook({t, c, d}: P) {
  const es = c('spanish'), other = c('ibang'), how = c('paano');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: -.5}, {at: es, face: 'shocked', arms: 'cheer', look: 0}, {at: other, face: 'laugh', arms: 'hips'}, {at: how, face: 'think', arms: 'chin', tilt: -8}];
  const stops: Stop[] = [[0, [-.45, 1.5, 2.1], [-.28, .95, .35]], [es - .45, [-.35, 1.65, 2.5], [-.22, 1, .35]], ...cut(es - .4, [.15, 1.9, 4.5], [0, 1.45, 0]),
    [other - .05, [.1, 1.8, 4.1], [0, 1.4, 0]], ...cut(other, [-.45, 1.75, 2.9], [-.12, 1.1, .35]), [how - .05, [-.35, 1.75, 3], [-.1, 1.12, .35]],
    ...cut(how, [.35, 1.6, 3.5], [.14, 1.3, .3]), [d, [.28, 1.6, 3.25], [.14, 1.32, .3]]];
  return <>
    <Fly t={t} stops={shaken(t, es, stops, .06)} />
    <Day />
    <Shop t={t} />
    <TuronPlate at={[-.3, TOP + .03, .34]} turn={-.2} scale={.4} />
    <Steam t={t} at={[-.34, 1.05, .34]} />
    <Glow at={[-.34, 1, .2]} size={1.3} color="#FFC83C" strength={.35} />
    <Sparks t={t} at={other} from={[-.34, 1.15, .6]} />
    <Person who="noa" keys={keys} at={[.46, 0, .72]} size={.78} t={t} hop={jump(t, es, .18) + jump(t, .1, .1)} />
    <Sticker t={t} at={how} where={[.74, 1.85, .8]} svg={question} s={.45} turn={-.2} />
    <Banner t={t} at={.15} until={es - .45} stops={stops} svg={yellow('TURON!')} y={.6} share={.75} />
    <Banner t={t} at={es} until={other - .05} stops={stops} svg={yellow('PANGALANG ESPANYOL?!')} y={.74} share={.92} />
    <Banner t={t} at={other} until={how - .05} stops={stops} svg={yellow('IBANG-IBA!')} y={.55} share={.8} />
    <Banner t={t} at={how} stops={stops} svg={yellow('PAANO NANGYARI?')} y={.7} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 2. meet Aling Nena
export function Meet({t, c, d}: P) {
  const nena = c('nena');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'rest'}, {at: nena, face: 'laugh', arms: 'cheer'}, {at: nena + 1, face: 'happy', arms: 'hips'}];
  const stops: Stop[] = [[0, [-1.1, 2.4, 6.6], [0, 1.5, -.3]], [nena - .05, [-.2, 1.95, 4.9], [0, 1.5, -.2]], ...cut(nena, [.2, 1.65, 3], [0, 1.45, -.2]), [d, [.05, 1.65, 2.7], [0, 1.47, -.2]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop t={t} />
    <Person who="nena" keys={keys} at={NENA} t={t} hop={jump(t, nena, .12)} />
    <TuronPile at={[-.56, TOP + .02, .3]} />
    <BananaCueTray at={[.58, TOP + .02, .3]} />
    <Sparks t={t} at={nena} from={[0, 2, .2]} />
    <Banner t={t} at={nena} stops={stops} svg={yellow('SI ALING NENA!')} y={.66} share={.88} />
  </>;
}

// ---------------------------------------------------------------- 3. pick ripe saba and slice it lengthwise
export function SliceIt({t, c, d}: P) {
  const ripe = c('hinog'), chop = c('hiwa');
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'hips'}, {at: ripe, face: 'laugh', arms: 'holdUp'}, {at: chop - .2, face: 'happy', arms: 'lap'}];
  const stops: Stop[] = [[0, [.6, 2, 4.4], [0, 1.35, 0]], [ripe - .2, [.2, 1.85, 3.8], [0, 1.3, 0]], ...cut(ripe - .15, [-.6, 1.9, 1.9], [-.46, .85, .32]),
    [chop - .35, [-.45, 1.85, 1.75], [-.42, .85, .32]], ...cut(chop - .3, [.12, 2.15, 1.9], [.1, .83, .34]), [d, [.16, 2, 1.65], [.12, .83, .34]]];
  const cuts = Math.min(3, Math.max(0, Math.floor((t - chop) / .35) + 1));
  const stroke = t > chop - .3 ? Math.abs(Math.sin((t - chop) * Math.PI / .35)) : 1;
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop t={t} />
    <Person who="nena" keys={keys} at={NENA} t={t} />
    <SabaBunch at={[-.5, TOP + .02, .32]} />
    <Glow at={[-.5, .98, .2]} size={.9} color="#FFD030" strength={.4 * ramp(t, ripe, .3)} />
    <Block at={[.2, TOP + .025, .34]} size={[.76, .045, .52]} color="#D8AC6C" />
    {[0, 1, 2].map(i => i < cuts
      ? <group key={i} position={[.1, TOP + .075, .19 + i * .15]}><Slice at={here} turn={.1 * (i - 1)} /></group>
      : <RipeSaba key={i} at={[.1, TOP + .095, .19 + i * .15]} turn={.1 * (i - 1)} s={1.25} />)}
    <Knife at={[.4, TOP + .1 + stroke * .13, .19 + Math.min(2, Math.max(0, cuts - 1)) * .15]} turn={.08} />
    <Banner t={t} at={c('una')} until={chop - .35} stops={stops} svg={card('1. HINOG NA SABA')} y={.68} share={.74} />
    <Banner t={t} at={chop} stops={stops} svg={yellow('HIWAIN NANG PAHABA')} y={.66} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 4. roll in brown sugar, add langka
export function Sugar({t, c, d}: P) {
  const sweet = c('sugar'), jack = c('langka'), rolled = ramp(t, sweet, 1.2);
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'lap'}, {at: sweet, face: 'laugh', arms: 'reach'}, {at: jack - .2, face: 'happy', arms: 'lap'}];
  const stops: Stop[] = [[0, [-.4, 2.3, 3], [0, 1.1, .1]], [sweet - .2, [-.45, 2, 2.1], [-.3, .85, .32]], ...cut(sweet - .15, [-.3, 2.15, 1.55], [-.2, .84, .34]),
    [jack - .25, [-.15, 2.05, 1.5], [-.1, .84, .34]], ...cut(jack - .2, [.35, 2.05, 1.75], [.2, .86, .34]), [d, [.28, 1.9, 1.6], [.18, .86, .34]]];
  const sx = mix(.22, -.34, ramp(t, sweet - .2, .5)) + mix(0, .56, ramp(t, jack - .55, .45));
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop t={t} />
    <Person who="nena" keys={keys} at={NENA} t={t} />
    <SugarBowl at={[-.44, TOP + .02, .32]} />
    <LeafPlate at={[.2, TOP + .02, .34]} r={.3} />
    {[0, 1, 2].map(i => <group key={i} position={[sx, TOP + .09 + Math.sin(Math.min(1, rolled) * Math.PI) * .17, .22 + i * .12]} rotation={[rolled * Math.PI * 4, 0, 0]}>
      <Slice at={here} turn={.1 * (i - 1)} />
      {rolled > .4 && Array.from({length: 20}, (_, k) => <Orb key={k} at={[-.2 + (k % 10) * .044, .028, ((k * 7) % 10) * .009 - .04]} r={.009} color={k % 3 ? '#A9601A' : '#E8AA4E'} line={0} />)}
    </group>)}
    {t > sweet && t < sweet + 1.3 && <Sparks t={t} at={sweet} from={[-.4, 1.05, .45]} color="#D98A2A" reach={.32} />}
    {t > jack && Array.from({length: 12}, (_, i) => {const fall = go(t, jack + i * .07, jack + .35 + i * .07);
      return fall > 0 && <Orb key={i} at={[.08 + (i % 4) * .08, mix(1.7, TOP + .13, fall * fall), .22 + Math.floor(i / 4) * .12]} r={1} scale={[.055, .02, .024]} color={i % 2 ? '#FFC400' : '#FFDC50'} line={0} rough={.35} />;})}
    <Langka at={[.72, TOP + .02, .26]} />
    <Banner t={t} at={.15} until={jack - .25} stops={stops} svg={card('2. BROWN SUGAR')} y={.68} share={.72} />
    <Banner t={t} at={jack} stops={stops} svg={yellow('+ LANGKA!')} y={.64} share={.8} />
  </>;
}

// ---------------------------------------------------------------- 5. wrap it like lumpia
export function Wrap({t, c, d}: P) {
  const start = c('balot'), like = c('parang'), sweet = c('matamis');
  const fold = ramp(t, start, like - start);
  const hands: Key[] = Array.from({length: 14}, (_, i) => ({at: i * .38, arms: i % 2 ? 'lap' as const : 'rest' as const}));
  const keys: Key[] = t < like ? [{at: 0, face: 'happy'}, ...hands] : [{at: 0, arms: 'lap'}, {at: like, face: 'smug', arms: 'chin'}, {at: sweet, face: 'laugh', arms: 'cheer'}];
  const stops: Stop[] = [[0, [.5, 2.1, 3.9], [0, 1.25, 0]], [start - .05, [.25, 2, 3.3], [0, 1.2, 0]], ...cut(start, [0, 2.2, 1.7], [0, .86, .34]),
    [like - .1, [-.05, 2, 1.5], [0, .86, .34]], ...cut(like - .05, [-.35, 1.7, 3], [0, 1.4, -.1]), [d, [-.1, 1.65, 2.8], [0, 1.43, -.1]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Shop t={t} />
    <Person who="nena" keys={keys} at={NENA} t={t} hop={jump(t, sweet, .14)} />
    <LeafPlate at={[0, TOP + .02, .34]} r={.36} />
    <RB at={[0, TOP + .075, .3]} size={[.44, .012, .44]} r={.004} turn={[0, Math.PI / 4, 0]} color="#F4E0AE" />
    {fold < .5 && <><Slice at={[-.02, TOP + .108, .28]} turn={.04} /><Slice at={[.03, TOP + .122, .33]} turn={-.07} /></>}
    <mesh position={[0, TOP + .12, mix(.54, .3, fold)]} rotation={[0, 0, Math.PI / 2]} scale={[.35 + fold * .65, 1, .35 + fold * .65]} castShadow><capsuleGeometry args={[.062, .44, 10, 24]} /><meshStandardMaterial color="#EBD39C" roughness={.8} /></mesh>
    <SugarBowl at={[-.68, TOP + .02, .26]} />
    <LeafPlate at={[.66, TOP + .02, .3]} r={.25} turn={1.45} />
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[.66, TOP + .1, .14 + i * .1]} rotation={[0, .1, Math.PI / 2]} castShadow><capsuleGeometry args={[.036, .24, 8, 16]} /><meshStandardMaterial color="#EBD39C" roughness={.75} /></mesh>)}
    <Sparks t={t} at={sweet} from={[0, 2, .2]} color="#FF8AC0" />
    <Banner t={t} at={.2} until={like - .1} stops={stops} svg={card('3. IBALOT SA WRAPPER')} y={.68} share={.82} />
    <Banner t={t} at={like} until={sweet - .05} stops={stops} svg={yellow('PARANG LUMPIA...')} y={.68} share={.84} />
    <Banner t={t} at={sweet} stops={stops} svg={yellow('PERO MATAMIS!')} y={.68} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 6. fry until golden. careful, it's hot!
export function Fry({t, c, d}: P) {
  const drop = c('prito'), crisp = c('malutong'), gold = c('ginto'), syrup = c('karamel'), hot = c('ingat');
  const cook = ramp(t, drop + .3, gold - drop);
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'holdUp'}, {at: drop, face: 'smug', arms: 'lap'}, {at: crisp, face: 'laugh', arms: 'cheer'}, {at: syrup, face: 'happy', arms: 'chin'}, {at: hot, face: 'sweat', arms: 'cheer', lean: -8}];
  const stops: Stop[] = [[0, [.4, 2.2, 4], [0, 1.25, 0]], [drop - .05, [.15, 2.2, 3], [0, 1.1, .1]], ...cut(drop, [0, 2.5, 1.65], [0, 1.02, .3]),
    [crisp - .15, [.1, 2.3, 1.5], [0, 1.02, .3]], ...cut(crisp - .1, [-.55, 1.75, 3.1], [0, 1.35, 0]), [gold - .1, [-.35, 1.75, 2.9], [0, 1.35, 0]],
    ...cut(gold - .05, [.3, 2.05, 1.5], [0, 1.02, .3]), [hot - .15, [-.15, 2.3, 1.6], [0, 1.02, .3]], ...cut(hot - .1, [0, 1.8, 3.6], [0, 1.35, 0]), [d, [0, 1.75, 3.2], [0, 1.4, 0]]];
  const pale = [235, 211, 156], brown = [196, 112, 30];
  const skin = `rgb(${pale.map((v, i) => Math.round(mix(v, brown[i], cook))).join()})`;
  return <>
    <Fly t={t} stops={shaken(t, hot, stops, .1)} />
    <Light back="#F2B878" fill={['#FFE4C0', '#6A3A20', .85]} sun={['#FFC070', 2.2, [-5, 4.5, 3]]} rim={['#FF8A3A', 1.5]} />
    <Floor color="#9A5A3A" />
    <Wall at={[0, 3, -1.4]} size={[6, 6]} color="#F2C68A" />
    <Window at={[-.8, 2.25, -1.32]} w={.7} h={.8} sky="#FFD890" />
    <Poster at={[.75, 2.25, -1.3]} id="turon-menu" title="TURON" sub="₱15 lang!" color="#C9362C" ink="#FFE9A0" />
    {[-.95, -.55, .55, .95].map((x, i) => <group key={x} position={[x, 1.55, -1.25]}><Cy at={[0, 0, 0]} r={.13 + (i % 2) * .03} h={.05} turn={[Math.PI / 2, 0, 0]} color="#3A3A44" metal={.6} /><RB at={[0, .22, 0]} size={[.035, .22, .02]} color="#6A3E1E" /></group>)}
    <Shaft at={[-.45, 1.8, -.7]} tilt={-.65} w={.5} color="#FFD9A0" strength={.3} />
    <Person who="nena" keys={keys} at={[-.12, .24, -.35]} t={t} hop={jump(t, hot, .18)} />
    <Counter at={[0, 0, .2]} tags={false} />
    <Stove at={[0, TOP, .28]} t={t} hot={t > drop ? 1.2 : .5} />
    {[0, 1, 2].map(i => {const u = ramp(t, drop + i * .2, .35), bob = Math.sin(t * 8 + i * 2) * .008, at: V = [-.15 + i * .15, mix(1.65, TOP + .27, u) + bob, .27 + (i % 2) * .04];
      return u > 0 && (t < gold
        ? <mesh key={i} position={at} rotation={[Math.PI / 2, 0, .1 * (i - 1)]} castShadow><capsuleGeometry args={[.047, .27, 10, 20]} /><meshStandardMaterial color={skin} roughness={.45} /></mesh>
        : <Turon key={i} at={at} turn={[t < syrup ? 0 : i, Math.PI / 2 + .1 * (i - 1), 0]} scale={.36} seed={i + 1} />);})}
    {[0, 1, 2].map(i => <Sparks key={i} t={t} at={drop + .3 + i * .2} from={[-.15 + i * .15, 1.12, .4]} color="#FFE08A" reach={.35} n={16} />)}
    <Sparks t={t} at={hot} from={[0, 1.2, .5]} color="#FF9A2A" reach={.7} />
    {t > syrup && t < hot && Array.from({length: 18}, (_, i) => {const u = (t * 1.1 + i * .31) % 1; return <Orb key={i} at={[Math.sin(i * 4) * .28, mix(1.65, 1.05, u), .3 + Math.cos(i * 3) * .18]} r={.012} color="#B96A12" line={0} />;})}
    <Steam t={t} at={[0, 1.2, .28]} s={t > hot ? 1.7 : 1.1} />
    <pointLight position={[0, 1.4, .7]} color="#FF8A20" intensity={2 + Math.sin(t * 15) * .5} distance={2.5} />
    <Banner t={t} at={.2} until={crisp - .15} stops={stops} svg={card('4. IPRITO!')} y={.68} share={.6} />
    <Banner t={t} at={crisp} until={syrup - .1} stops={stops} svg={yellow(t < gold ? 'MALUTONG!' : 'KULAY GINTO!')} y={.66} share={.84} />
    <Banner t={t} at={syrup} until={hot - .15} stops={stops} svg={yellow('KARAMEL!')} y={.66} share={.78} />
    <Banner t={t} at={hot} stops={stops} svg={amount('INGAT! MAINIT!', '#FF4A32')} y={.7} share={.92} />
  </>;
}

// ---------------------------------------------------------------- 7. the name comes from turrón
export function Name({t, c, d}: P) {
  const es = c('turron'), nut = c('almendras'), only = c('hiniram'), ours = c('saging');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin'}, {at: es, face: 'happy', arms: 'reach', look: -.5}, {at: only, face: 'smug', arms: 'hips', look: 0}, {at: ours, face: 'laugh', arms: 'cheer'}];
  const stops: Stop[] = [[0, [.4, 1.8, 3.6], [.15, 1.35, 0]], [es - .05, [.2, 1.8, 3.9], [0, 1.35, 0]], ...cut(es, [-.3, 1.85, 3.5], [-.14, 1.3, .3]),
    [nut - .1, [-.4, 1.75, 2.9], [-.28, 1.2, .35]], [only - .1, [-.42, 1.72, 2.75], [-.28, 1.2, .35]], ...cut(only - .05, [0, 1.85, 4.2], [0, 1.4, 0]),
    [ours - .1, [0, 1.8, 4], [0, 1.4, 0]], ...cut(ours - .05, [.35, 1.8, 3.3], [.22, 1.28, .3]), [d, [.3, 1.75, 3.05], [.22, 1.27, .3]]];
  const arch = (x: number) => <group key={x}><Column at={[x - .3, 0, -1.25]} h={2.1} r={.07} color="#F4E4C0" /><Column at={[x + .3, 0, -1.25]} h={2.1} r={.07} color="#F4E4C0" />
    <mesh position={[x, 2.1, -1.25]}><torusGeometry args={[.3, .07, 12, 32, Math.PI]} /><meshStandardMaterial color="#F4E4C0" /></mesh></group>;
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F4B060" fill={['#FFF0D0', '#8A4A28', .95]} sun={['#FFD088', 2.4, [-4, 5, 4]]} rim={['#FF9A50', 1.2]} />
    <Floor color="#C8784A" />
    <Wall at={[0, 3, -1.45]} size={[6, 6]} color="#E89A52" />
    {[-.72, .72].map(arch)}
    <Poster at={[0, 2.5, -1.35]} id="espana" title="ESPAÑA" sub="turrón" color="#C9201C" ink="#FFD840" w={.66} h={.52} />
    <Plant at={[-1.15, 0, -.7]} s={1.2} /><Plant at={[1.15, 0, -.7]} s={1.2} />
    <Person who="noa" keys={keys} at={[.08, .1, -.3]} t={t} hop={jump(t, ours, .16)} />
    <Counter at={[0, 0, .24]} tags={false} />
    <Pop t={t} at={es} where={[-.45, TOP + .02, .34]}><group scale={1.1}><Turron /></group></Pop>
    <Sparks t={t} at={nut} from={[-.45, 1.2, .55]} reach={.35} />
    <Pop t={t} at={only} where={[.45, TOP + .02, .34]}><TuronPile at={here} /></Pop>
    <Banner t={t} at={es} until={nut - .1} stops={stops} svg={yellow('TURRÓN')} y={.68} share={.74} />
    <Banner t={t} at={nut} until={only - .1} stops={stops} svg={card('MAY ALMENDRAS')} y={.66} share={.74} />
    <Banner t={t} at={only} until={ours - .1} stops={stops} svg={yellow('PANGALAN LANG!')} y={.68} share={.9} />
    <Banner t={t} at={ours} stops={stops} svg={yellow('SAGING ANG LAMAN!')} y={.66} share={.9} />
  </>;
}

// ---------------------------------------------------------------- 8. the wrapping may come from lumpia
export function Lumpiang({t, c, d}: P) {
  const roll = c('lumpia'), china = c('tsino');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin'}, {at: roll, face: 'happy', arms: 'reach', look: -.5}, {at: china, face: 'laugh', arms: 'hips', look: 0}];
  const stops: Stop[] = [[0, [-.5, 1.9, 4.2], [0, 1.35, 0]], [roll - .05, [-.2, 1.75, 3.5], [0, 1.25, 0]], ...cut(roll, [-.4, 1.65, 2.3], [-.35, 1.03, .35]),
    [china - .15, [-.3, 1.6, 2.2], [-.3, 1.03, .35]], ...cut(china - .1, [.2, 1.85, 4.3], [0, 1.5, 0]), [d, [0, 1.8, 3.8], [0, 1.5, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#8A1418" fill={['#FFC890', '#400808', .85]} sun={['#FFC060', 2.3, [-4, 5, 5]]} rim={['#FFD060', 1.5]} />
    <Floor color="#8A2A20" />
    <Wall at={[0, 3, -1.4]} size={[6, 6]} color="#B02A24" />
    {[-1.05, 1.05].map(x => <Column key={x} at={[x, 0, -.95]} h={2.8} r={.1} color="#D8201C" />)}
    <RB at={[0, 3.05, -.95]} size={[2.5, .18, .28]} color="#E5B850" metal={.8} rough={.3} />
    {[-.68, -.24, .24, .68].map((x, i) => <Lantern key={x} at={[x, 2.55 - (i % 2) * .15, -.7]} t={t} seed={i} />)}
    <Person who="noa" keys={keys} at={[.1, .1, -.3]} t={t} />
    <Counter at={[0, 0, .24]} tags={false} />
    <group position={[-.45, TOP + .02, .34]} scale={1.1}><Lumpia /></group>
    <Pop t={t} at={roll} where={[.45, TOP + .02, .34]}><TuronPile at={here} /></Pop>
    <Sparks t={t} at={china} from={[0, 2, .2]} />
    <Banner t={t} at={.2} until={china - .1} stops={stops} svg={card('HANGO SA LUMPIA?')} y={.68} share={.76} />
    <Banner t={t} at={china} stops={stops} svg={yellow('IMPLUWENSIYANG TSINO')} y={.72} share={.84} />
  </>;
}

// ---------------------------------------------------------------- 9. it has other names
export function Names({t, c, d}: P) {
  const bat = c('batangas'), sag = c('sagimis'), mal = c('malabon'), mon = c('monggo'), val = c('valencia');
  const table = t >= mal - .1;
  const keys: Key[] = [{at: 0, face: 'happy', arms: 'reach', look: .6}, {at: sag, face: 'laugh', arms: 'cheer', look: 0}, {at: mal, face: 'think', arms: 'chin'}, {at: mon, face: 'shocked', arms: 'cheer'}, {at: val, face: 'laugh', arms: 'hips'}];
  const stops: Stop[] = [[0, [-.4, 1.85, 5.4], [0, 1.4, 0]], [bat - .05, [-.15, 1.85, 5], [0, 1.45, 0]], [sag - .15, [.15, 1.8, 4.7], [0, 1.42, 0]], ...cut(sag - .1, [0, 1.75, 5.2], [0, 1.35, 0]),
    ...cut(mal - .1, [0, 1.9, 4.1], [0, 1.35, 0]), [mon - .15, [-.2, 1.85, 3.7], [-.15, 1.3, .3]], ...cut(mon - .1, [-.4, 1.75, 2.9], [-.27, 1.2, .35]),
    [val - .15, [-.36, 1.72, 2.75], [-.26, 1.2, .35]], ...cut(val - .1, [.4, 1.78, 3], [.26, 1.24, .35]), [d, [.2, 1.85, 3.6], [.12, 1.28, .2]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#BDE8F4" fill={['#FFFFFF', '#B89A70', 1.05]} sun={['#FFF0C8', 2.1, [-4, 5, 5]]} />
    <Floor color="#C89458" />
    <Wall at={[0, 3, -1.2]} size={[6, 6]} color="#F4E4BC" smooth />
    <Window at={[-1.35, 2.4, -1.1]} /><Plant at={[1.15, 0, -.7]} s={1.2} />
    {!table ? <>
      <PlaceMap at={[0, 1.85, -.4]} pins={[{name: 'CAVITE', x: -.32, y: .22, on: t >= bat + .5}, {name: 'BATANGAS', x: -.24, y: -.2, on: t >= bat}, {name: 'QUEZON', x: .3, y: -.02, on: t >= bat + 1}]} />
      <Person who="noa" keys={keys} at={[-.55, 0, .35]} size={.65} t={t} hop={jump(t, sag, .15)} />
      <Sparks t={t} at={sag} from={[0, 1.9, .2]} />
      <Banner t={t} at={.15} until={sag - .1} stops={stops} svg={card('MAY IBA PANG PANGALAN!')} y={.74} share={.86} />
      <Banner t={t} at={sag} stops={stops} svg={yellow('SAGIMIS!')} y={.68} share={.84} />
    </> : <>
      <Poster at={[0, 2.5, -1.12]} id="malabon" title="MALABON" sub="iba ang tawag!" color="#2A6AC8" ink="#FFF2C0" w={.72} h={.52} />
      <Person who="noa" keys={keys} at={[0, .1, -.3]} t={t} hop={jump(t, mon, .15)} />
      <Counter at={[0, 0, .24]} tags={false} />
      <Pop t={t} at={mal} where={[-.45, TOP + .02, .34]}>{t >= mon - .2 ? <group scale={1.1}><Monggo /></group> : <LeafPlate at={here} r={.26} />}</Pop>
      <Pop t={t} at={mal + .15} where={[.45, TOP + .02, .34]}><TuronPile at={here} /></Pop>
      <Sparks t={t} at={val} from={[.45, 1.25, .55]} reach={.4} />
      <Banner t={t} at={mon} until={val - .1} stops={stops} svg={yellow('TURON = MONGGO')} y={.66} share={.9} />
      <Banner t={t} at={val} stops={stops} svg={yellow('SAGING = VALENCIA!')} y={.66} share={.9} />
    </>}
  </>;
}

// ---------------------------------------------------------------- 10. everyone's merienda today
export function Today({t, c, d}: P) {
  const corner = c('kanto'), market = c('palengke'), school = c('paaralan');
  const place = t >= school - .15 ? 3 : t >= market - .1 ? 2 : t >= corner - .1 ? 1 : 0;
  const stops: Stop[] = [[0, [-.9, 2.3, 5.8], [0, 1.4, -.3]], [corner - .15, [-.2, 1.85, 4.4], [0, 1.3, 0]], ...cut(corner - .1, [.5, 1.7, 4.2], [0, 1.4, 0]),
    [market - .15, [.2, 1.7, 3.9], [0, 1.4, 0]], ...cut(market - .1, [-.5, 1.75, 4.2], [0, 1.3, 0]), [school - .2, [-.2, 1.7, 3.9], [0, 1.3, 0]],
    ...cut(school - .15, [.3, 1.5, 4.6], [0, 1.35, 0]), [d, [0, 1.7, 4], [0, 1.3, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Day />
    <Neighbourhood t={t} car={place === 1} />
    {place === 0 && <>
      <Store at={[0, 0, -.9]} /><Counter at={[0, 0, .22]} />
      <Person who="nena" face="laugh" arms="cheer" at={NENA} t={t} />
      <TuronPile at={[0, TOP + .02, .32]} />
      <Person who="empleyado" face="happy" arms="reach" at={[-.52, 0, .85]} size={.62} t={t} hop={jump(t, c('merienda'), .15)} />
      <Person who="bata" face="laugh" arms="cheer" at={[.52, 0, .9]} size={.53} t={t} hop={jump(t, c('merienda') + .15, .2)} />
    </>}
    {place === 1 && <>
      <StreetSign at={[-.5, 0, -.3]} name="KANTO" sub="TURON DITO!" s={1.05} />
      <Stall at={[.3, 0, -.35]} name="TURON" s={.9} />
      <Person who="guwardiya" wear={['mustache']} face="laugh" arms="holdUp" at={[.1, 0, .55]} size={.75} t={t} />
      <StreetLamp at={[1.05, 0, -.5]} />
    </>}
    {place === 2 && <>
      <Stall at={[-.55, 0, -.4]} name="PALENGKE" /><Stall at={[.7, 0, -.9]} name="PRUTAS" />
      <Person who="nena" face="happy" arms="hips" at={[.42, 0, .35]} size={.72} t={t} />
      <Person who="amo" face="laugh" arms="reach" at={[-.4, 0, .7]} size={.65} t={t} />
    </>}
    {place === 3 && <>
      <School at={[-.1, 0, -.9]} s={1.15} />
      <Person who="bata" face="laugh" arms="cheer" at={[-.42, 0, .55]} size={.75} t={t} hop={jump(t, school + .2, .22)} />
      <Person who="noa" face="happy" arms="holdUp" at={[.45, 0, .45]} size={.75} t={t} />
      <TuronPile at={[.12, .02, .95]} scale={.8} />
    </>}
    <Banner t={t} at={c('merienda')} until={corner - .15} stops={stops} svg={yellow('PABORITONG MERIENDA!')} y={.72} share={.92} />
    <Banner t={t} at={corner} until={market - .15} stops={stops} svg={card('SA KANTO')} y={.72} share={.62} />
    <Banner t={t} at={market} until={school - .2} stops={stops} svg={card('SA PALENGKE')} y={.72} share={.68} />
    <Banner t={t} at={school} stops={stops} svg={card('SA PAARALAN')} y={.72} share={.68} />
  </>;
}

// ---------------------------------------------------------------- 11. who made the first one? nobody knows
export function Mystery({t, c, d}: P) {
  const who = c('sino'), none = c('walang');
  const keys: Key[] = [{at: 0, face: 'think', arms: 'chin', look: -.6}, {at: who, face: 'think', tilt: -10, look: 0}, {at: none, face: 'shocked', arms: 'cheer', tilt: 0}];
  const stops: Stop[] = [[0, [-.6, 1.3, 2.6], [-.38, 1.15, .3]], [who - .05, [-.4, 1.45, 2.9], [-.3, 1.2, .3]], ...cut(who, [.3, 1.85, 4.3], [0, 1.45, 0]),
    [none - .1, [.1, 1.75, 3.8], [0, 1.45, 0]], ...cut(none - .05, [.45, 1.55, 2.6], [.34, 1.4, 0]), [d, [.34, 1.55, 2.4], [.32, 1.42, 0]]];
  return <>
    <Fly t={t} stops={shaken(t, none, stops, .08)} />
    <Light back="#120A2A" fill={['#7868C8', '#100818', .6]} sun={['#FFD088', 1.8, [-3, 5, 4]]} rim={['#9A70FF', 2]} />
    <Floor color="#2A1E48" />
    <Wall at={[0, 3, -1.6]} size={[6, 6]} color="#34245E" />
    {[-1.15, 1.15].map(x => <Column key={x} at={[x, 0, -1.1]} h={2.8} r={.1} color="#6A58A0" />)}
    <Shaft at={[-.42, 2, -.2]} tilt={0} w={.85} h={3.2} color="#FFE0A0" strength={.34} />
    <Column at={[-.42, 0, .2]} h={.78} r={.13} color="#D8CCB0" />
    <TuronPile at={[-.42, .86, .2]} scale={.9} />
    <Glow at={[-.42, 1.1, -.05]} size={1.3} color="#FFC040" strength={.45} />
    <Person who="noa" keys={keys} at={[.36, 0, 0]} size={.92} t={t} hop={jump(t, none, .16)} />
    {[[-.7, 2.2, .45], [.1, 2.45, .3], [.75, 2.05, .35], [-.2, 1.8, .25]].map(([x, y, s], i) => <Sticker key={i} t={t} at={who + i * .18} where={[x, y + Math.sin(t * 2 + i) * .04, -.5]} svg={question} s={s} turn={(i % 2 ? -1 : 1) * .2} />)}
    <Banner t={t} at={who} until={none - .05} stops={stops} svg={yellow('SINO ANG UNA?')} y={.72} share={.88} />
    <Banner t={t} at={none} stops={stops} svg={yellow('WALANG NAKAKAALAM!')} y={.7} share={.92} />
  </>;
}

// ---------------------------------------------------------------- 12. with langka, or without?
export function Ask({t, c, d}: P) {
  const with_ = c('langka'), without = c('wala'), tell = c('comment');
  const noa: Key[] = [{at: 0, face: 'happy', arms: 'reach'}, {at: with_, face: 'laugh', arms: 'holdUp', look: -.5}, {at: without, face: 'think', arms: 'chin', look: .5}, {at: tell, face: 'laugh', arms: 'cheer', look: 0}];
  const stops: Stop[] = [[0, [0, 1.95, 4.4], [0, 1.4, 0]], [with_ - .1, [0, 1.9, 4.1], [0, 1.35, 0]], ...cut(with_ - .05, [-.45, 1.75, 2.3], [-.42, 1.02, .32]),
    [without - .1, [-.4, 1.7, 2.2], [-.4, 1.02, .32]], ...cut(without - .05, [.45, 1.75, 2.3], [.42, 1.02, .32]), [tell - .15, [.4, 1.7, 2.2], [.4, 1.02, .32]],
    ...cut(tell - .1, [0, 2.1, 5.2], [0, 1.45, 0]), [d, [0, 1.9, 4.5], [0, 1.4, 0]]];
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#F8B468" fill={['#FFE0BC', '#7A4A50', .95]} sun={['#FFA840', 2.6, [-6, 3.5, 4]]} rim={['#FFE0A0', 1.4]} haze={[12, 40]} />
    <Shop t={t} tags={false} />
    <Person who="nena" face={t > tell ? 'laugh' : 'happy'} arms={t > tell ? 'cheer' : 'hips'} at={NENA} t={t} />
    <TuronPile at={[-.46, TOP + .02, .32]} />
    {t >= with_ - .1 && <group position={[-.46, TOP + .26, .34]}>{[0, 1, 2, 3, 4].map(i => <Orb key={i} at={[-.12 + i * .06, .03 + (i % 2) * .03, 0]} r={1} scale={[.05, .018, .022]} color="#FFC400" line={.003} />)}</group>}
    <TuronPile at={[.46, TOP + .02, .32]} />
    {(t < with_ - .05 || t >= tell - .1) && <>
      <Person who="noa" keys={noa} at={[-.55, 0, .9]} size={.6} t={t} hop={jump(t, tell, .18)} />
      <Person who="bata" face="laugh" arms={t > tell ? 'cheer' : 'reach'} at={[.55, 0, .95]} size={.52} t={t} hop={jump(t, tell + .2, .22)} />
    </>}
    {t > tell && <><Sparks t={t} at={tell} from={[-.4, 2.1, .4]} /><Sparks t={t} at={tell + .35} from={[.45, 2.3, .4]} color="#FF8AC0" /></>}
    <Banner t={t} at={with_} until={without - .05} stops={stops} svg={yellow('MAY LANGKA?')} y={.68} share={.84} />
    <Banner t={t} at={without} until={tell - .1} stops={stops} svg={yellow('O WALA?')} y={.68} share={.7} />
    <Banner t={t} at={tell} stops={stops} svg={yellow('I-COMMENT MO!')} y={.74} share={.9} />
  </>;
}

/** Which picture belongs to which scene of story.ts. */
export const WORLDS: Record<string, (p: P) => React.ReactNode> = {
  hook: Hook, meet: Meet, slice: SliceIt, sugar: Sugar, wrap: Wrap, fry: Fry, name: Name, lumpia: Lumpiang, names: Names, today: Today, mystery: Mystery, ask: Ask,
};
