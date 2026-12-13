// The nine scenes of the champorado video. Cast: Migo and Tatay Ramon at home, Lupita the cacao seller in old Mexico, the captain of the galleon.
// The camera holds still and changes with clean cuts. It only glides when the story arrives somewhere new, and at the very end (calm, lib/swoop.ts).
import React from 'react';
import {Fly as Move, Banner as Words, Sticker, Pop, jump, here} from '../../parts/kit.tsx';
import type {P, Stop, Key, V} from '../../parts/kit.tsx';
import {Light, Glow, Sparks} from '../../parts/set.tsx';
import {Person3D} from '../../parts/person3d.tsx';
import {Sky} from '../../parts/props/sky.tsx';
import {Champorado} from '../../parts/food/halohalo.tsx';
import {Kitchen, Table, Chair} from '../../parts/places/kitchen.tsx';
import {Plaza, Stall, Basket, Sack, Crate} from '../../parts/places/mexico.tsx';
import {Galleon, Sea, Islands, deck} from '../../parts/places/galleon.tsx';
import {calm, near} from '../../lib/swoop.ts';
import {headline, note} from '../../lib/text.ts';
import {cross} from '../../lib/doodles.ts';
import {KitchenFamily, MarketCrowd, ShipCrew} from '../../parts/crowds.tsx';
import {BeanRain, PayBeans, Corn, ChocoPot, StickyRice, Tuyo, Pancit, RainOutside, heart} from './things.tsx';

// no hand-held sway in this video
const Fly = (p: React.ComponentProps<typeof Move>) => <Move {...p} sway={0} />;
const Banner = (p: React.ComponentProps<typeof Words>) => <Words {...p} sway={0} />;

/** The whole kitchen from above, seen on arriving and on leaving. */
const HOUSE: [V, V] = [[-2.5, 10.8, 9], [0, 0, -.8]];
function Home({t, family = true, rain = true, children}: {t: number; family?: boolean; rain?: boolean; children?: React.ReactNode}) {
  return <>
    <Light back="#1C2A40" fill={['#D8E0FF', '#5A3A24', .9]} sun={['#FFD090', 2.2, [1.5, 4, 3.5]]} rim={['#8AB0FF', 1]} reach={7} haze={[16, 40]} />
    <Kitchen t={t} />
    {rain && <RainOutside t={t} />}
    {family && <KitchenFamily t={t} />}
    <Table />
    {children}
  </>;
}
const Cook = ({t, keys, at = [-.38, 0, -.22] as V, turn = .3}: {t: number; keys: Key[]; at?: V; turn?: number}) => <Person3D who="ramon" keys={keys} at={at} size={.95} turn={turn} t={t} />;
const Kid = ({t, keys, at = [.46, 0, .95] as V, turn = -.25, hop}: {t: number; keys: Key[]; at?: V; turn?: number; hop?: number}) => <Person3D who="migo" keys={keys} at={at} size={.66} turn={turn} hop={hop} t={t} />;
const hold = (face: Key['face'], arms: Key['arms']): Key[] => [{at: 0, face, arms}];

// 1. your champorado has to do with old money?!
function Hook({t, d, c}: P) {
  const link = c('link'), money = c('money');
  const stops = calm([{at: 0, view: [[0, 1.7, 4.5], [.06, 1.04, .7]]}, {at: money - .2, view: [[0, 1.66, 3.9], [.02, 1.0, .65]], move: 1.2}]);
  const kid: Key[] = [{at: 0, face: 'shocked', arms: 'cheer'}, {at: link, face: 'think', arms: 'chin'}, {at: money, face: 'shocked', arms: 'cheer'}];
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t} family={false} rain={false}>
      <Champorado at={[-.16, .8, .5]} s={1.15} />
      <BeanRain t={t} from={money} at={[-.45, .8, .5]} high={1.7} />
      <Kid t={t} keys={kid} at={[.38, 0, .96]} hop={jump(t, .05, .14) + jump(t, money, .12)} />
    </Home>
    <Sparks t={t} at={.05} from={[-.16, 1.25, .7]} reach={.45} />
    <Sparks t={t} at={money} from={[-.45, 1.2, .6]} reach={.45} />
    <Banner t={t} at={-1} until={money - .1} stops={stops} svg={headline('CHAMPORADO MO?!')} y={.66} share={.9} />
    <Banner t={t} at={money - .1} stops={stops} svg={headline('DATING PERA?!')} y={.66} share={.9} />
  </>;
}
// 2. rainy morning: Migo is hungry, Tatay cooks
function Rain({t, d, c}: P) {
  const hungry = c('hungry'), tatay = c('tatay'), ask = c('ask'), far = c('far');
  const stops = calm([{at: 0, view: HOUSE}, {at: .5, view: near([.05, 1.0, .35], 4.6), move: 1.8},
    {at: ask - .1, view: near([.3, 1.05, .8], 3.2, 1)}, {at: far - .1, view: near([-.38, 1.25, -.22], 3.0, -1)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t}>
      <Chair at={[-.55, 0, -.42]} />
      <Cook t={t} keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: far, face: 'happy', arms: 'hips'}]} />
      <ChocoPot at={[-.02, .8, .3]} t={t} s={.8} />
      <Kid t={t} keys={[{at: 0, face: 'think', arms: 'cup'}, {at: hungry, face: 'sweat', arms: 'cup'}, {at: ask, face: 'think', arms: 'chin'}, {at: far, face: 'shocked', arms: 'rest'}]} />
    </Home>
    <Banner t={t} at={.05} until={hungry - .1} stops={stops} svg={headline('MAULAN...')} y={.7} share={.66} />
    <Banner t={t} at={ask - .1} until={far - .1} stops={stops} svg={headline('PINOY BA TALAGA?')} y={.7} share={.86} />
    <Banner t={t} at={far - .1} stops={stops} svg={headline('GALING SA MALAYO!')} y={.7} share={.88} />
  </>;
}
// 3. old Mexico: cacao beans were money, and a thick drink with corn
function Mexico({t, d, c}: P) {
  const mexico = c('mexico'), beans = c('beans'), money = c('money'), drink = c('drink'), thick = c('thick');
  const stops = calm([{at: 0, view: [[4, 14, 12.5], [0, 0, -4]]}, {at: .4, view: near([-.2, .95, .5], 3.6), move: 1.8},
    {at: money - .1, view: near([.05, 1.0, .25], 4.4)}, {at: drink - .1, view: near([1.0, .85, .45], 3.8, 1)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#8CC4EC" fill={['#FFF4DC', '#8A5A38', 1]} sun={['#FFD090', 2.5, [-4, 5, 4]]} rim={['#FFB060', 1]} reach={9} haze={[20, 48]} />
    <Sky weather="morning" t={t} />
    <Plaza t={t} />
    <MarketCrowd t={t} />
    <Stall at={[-.45, 0, -.35]} t={t} />
    <Basket at={[-.12, .7, -.3]} />
    <Crate at={[.04, 0, .72]} />
    <Basket at={[.04, .36, .72]} beans />
    <Basket at={[-.78, .7, -.33]} />
    <Person3D who="lupita" keys={[{at: 0, face: 'happy', arms: 'hips'}, {at: money, face: 'laugh', arms: 'holdUp'}]} at={[-.5, 0, .32]} size={.82} turn={.35} t={t} />
    <Person3D who="migo" keys={[{at: 0, face: 'happy', arms: 'rest'}, {at: money - .2, face: 'happy', arms: 'reach'}, {at: drink, face: 'think', arms: 'chin'}]} at={[.62, 0, .2]} size={.62} turn={-.45} t={t} />
    <PayBeans t={t} from={money} a={[.48, .66, .42]} b={[-.3, .98, .45]} />
    <Cup at={[-1.28, .86, .28]} />
    <Pop t={t} at={drink} where={[1.15, 0, .5]}><ChocoPot at={here} t={t} s={1.25} /></Pop>
    <Pop t={t} at={thick + .9} where={[1.55, .2, .7]}><Corn at={here} s={1.25} turn={-.35} /></Pop>
    <Sparks t={t} at={beans} from={[.04, .95, .85]} reach={.35} />
    <Banner t={t} at={mexico - .1} until={beans - .1} stops={stops} svg={headline('LUMANG MEXICO')} y={.72} share={.84} />
    <Banner t={t} at={beans - .1} until={money - .1} stops={stops} svg={headline('BUTO NG KAKAW')} y={.72} share={.84} />
    <Banner t={t} at={money - .1} until={drink - .1} stops={stops} svg={headline('PAMBAYAD!')} y={.72} share={.8} />
    <Banner t={t} at={drink - .1} until={thick - .1} stops={stops} svg={headline('INIINOM DIN!')} y={.72} share={.82} />
    <Banner t={t} at={thick - .1} stops={stops} svg={headline('CHAMPURRADO')} y={.72} share={.86} />
  </>;
}
/** A little clay cup held out. */
const Cup = ({at}: {at: V}) => <group position={at}>
  <mesh castShadow><cylinderGeometry args={[.08, .06, .13, 24]} /><meshStandardMaterial color="#C8683A" roughness={.5} /></mesh>
  <mesh position={[0, .067, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.07, 24]} /><meshStandardMaterial color="#4A2008" roughness={.2} /></mesh>
</group>;

/** Where a spot on the turned ship is in the world. */
const onShip = (x: number, z: number, up: number): V => [x * Math.cos(-.32) + z * Math.sin(-.32), deck(x) + up, -x * Math.sin(-.32) + z * Math.cos(-.32)];
// 4. the cacao rides the galleon, Acapulco to Manila
function Ship({t, d, c}: P) {
  const cacao = c('cacao'), ship = c('ship'), years = c('years'), from = c('from'), to = c('to');
  const stops = calm([{at: 0, view: [[8, 14.5, 15], [-.5, .6, -2.5]]}, {at: .4, view: near(onShip(.05, .36, .6), 6, 0), move: 2},
    {at: from - .2, view: [[7, 10, 12], [-.3, .9, -1.5]], move: 2}]);
  return <>
    <Fly t={t} stops={stops} />
    <Light back="#8CC4EC" fill={['#FFFFFF', '#2A5A7A', .9]} sun={['#FFE0A8', 2.6, [-4, 5, 5]]} rim={['#FFD0A0', 1]} reach={7} haze={[18, 46]} />
    <Sky weather="clear" t={t} />
    <Glow at={[3, 4.4, -8]} size={6} color="#FFE080" strength={.5} />
    <Galleon t={t} turn={-.32}>
      <ShipCrew t={t} />
      <Person3D who="kapitan" keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: years, face: 'laugh', arms: 'holdUp'}]} at={[.7, deck(.7), .34]} size={.62} turn={.15} t={t} />
      <Person3D who="migo" keys={[{at: 0, face: 'happy', arms: 'rest'}, {at: ship, face: 'shocked', arms: 'cheer'}, {at: to, face: 'laugh', arms: 'cheer'}]} at={[.1, deck(.1), .36]} size={.5} turn={.25} t={t} />
      <Sack at={[-.55, deck(-.55), .36]} s={.62} /><Sack at={[-.3, deck(-.3), .46]} s={.5} />
      <BeanRain t={t} from={cacao - .3} at={[-.42, deck(-.42) + .26, .42]} n={18} high={.7} />
    </Galleon>
    <Islands t={t} />
    <Sea t={t} />
    <Banner t={t} at={cacao - .1} until={years - .1} stops={stops} svg={headline('SAKAY SA GALYON')} y={.72} share={.86} />
    <Banner t={t} at={years - .1} until={from - .1} stops={stops} svg={headline('200+ TAON')} y={.72} share={.76} />
    <Banner t={t} at={from - .1} until={to - .1} stops={stops} svg={headline('ACAPULCO...')} y={.72} share={.8} />
    <Banner t={t} at={to - .1} stops={stops} svg={headline('MAYNILA!')} y={.72} share={.8} />
  </>;
}
// 5. no corn dough here? sticky rice instead
function Bigas({t, d, c}: P) {
  const none = c('noProblem'), rice = c('rice'), clever = c('clever');
  const stops = calm([{at: 0, view: near([.4, 1.05, .4], 3.6, 1)}, {at: rice - .2, view: near([.15, 1.05, .4], 3.8)}, {at: clever - .2, view: near([-.3, 1.2, -.1], 3.4, -1)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t} family={false}>
      <Chair at={[-.55, 0, -.42]} />
      <Cook t={t} keys={[{at: 0, face: 'think', arms: 'chin'}, {at: none, face: 'smug', arms: 'hips'}, {at: rice, face: 'happy', arms: 'reach'}, {at: clever, face: 'laugh', arms: 'cheer'}]} />
      {t < rice - .2 && <><Corn at={[.55, 1.0, .5]} s={1.2} turn={-.4} /><Corn at={[.76, .97, .44]} s={1.05} turn={.3} /></>}
      <Pop t={t} at={rice - .2} where={[.42, .8, .48]}><StickyRice at={here} /></Pop>
    </Home>
    <Sticker t={t} at={none - .4} until={rice - .2} where={[.64, 1.04, .72]} svg={cross} s={.55} />
    <Sparks t={t} at={rice} from={[-.2, 1.2, .6]} reach={.45} />
    <Sparks t={t} at={clever} from={[-.38, 1.9, .1]} reach={.6} />
    <Banner t={t} at={.05} until={none - .1} stops={stops} svg={headline('WALANG MASA NG MAIS?')} y={.72} share={.86} />
    <Banner t={t} at={none - .1} until={rice - .1} stops={stops} svg={headline('WALANG PROBLEMA!')} y={.72} share={.88} />
    <Banner t={t} at={rice - .1} until={clever - .1} stops={stops} svg={headline('MALAGKIT NA BIGAS!')} y={.72} share={.88} />
    <Banner t={t} at={clever - .1} stops={stops} svg={headline('DISKARTE!')} y={.72} share={.82} />
  </>;
}
// 6. why dried fish? salty against bitter makes it sweeter
function Salt({t, d, c}: P) {
  const tuyo = c('tuyo'), salt = c('salt'), bitter = c('bitter'), sweet = c('sweet');
  const kid: V = [.95, 0, .72];
  const stops = calm([{at: 0, view: near([.55, .95, .65], 3.8, 1)}, {at: tuyo + .5, view: near([.15, .88, .55], 2.6)}, {at: sweet - .4, view: near([.8, .92, .7], 3.2, 1)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t} family={false}>
      <Chair at={[-.55, 0, -.42]} />
      <Cook t={t} keys={hold('happy', 'reach')} />
      <Pop t={t} at={tuyo - .2} where={[.28, .8, .55]}><Tuyo at={here} s={1.15} /></Pop>
      <Champorado at={[-.38, .8, .45]} s={1.3} />
      <Kid t={t} keys={[{at: 0, face: 'think', arms: 'chin'}, {at: tuyo, face: 'shocked', arms: 'reach'}, {at: bitter, face: 'think', arms: 'chin'}, {at: sweet - .2, face: 'laugh', arms: 'cheer'}]} at={kid} turn={-.4} hop={jump(t, sweet, .14)} />
    </Home>
    <Sparks t={t} at={salt} from={[.28, 1.1, .6]} reach={.3} color="#FFFFFF" />
    <Sparks t={t} at={sweet} from={[-.38, 1.15, .6]} reach={.4} />
    <Banner t={t} at={tuyo - .1} until={salt - .1} stops={stops} svg={headline('BAKIT MAY TUYO?')} y={.72} share={.86} />
    <Banner t={t} at={salt - .1} until={bitter - .1} stops={stops} svg={headline('ALAT...')} y={.72} share={.56} />
    <Banner t={t} at={bitter - .1} until={sweet - .3} stops={stops} svg={headline('VS. PAIT')} y={.72} share={.64} />
    <Banner t={t} at={sweet - .3} stops={stops} svg={headline('MAS MATAMIS!')} y={.72} share={.84} />
  </>;
}
// 7. the best part: somebody cooked it for you
function Love({t, d, c}: P) {
  const best = c('best'), cooked = c('cooked');
  const stops = calm([{at: 0, view: near([-.3, .95, .45], 2.8)}, {at: cooked - .2, view: near([.6, 1.1, .95], 3.6)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t} family={false}>
      <Champorado at={[-.3, .8, .45]} s={1.4} />
      <Cook t={t} keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: cooked, face: 'laugh', arms: 'reach'}]} at={t < cooked - .2 ? [-.38, 0, -.22] : [.22, 0, .98]} turn={.35} />
      <Kid t={t} keys={[{at: 0, face: 'happy', arms: 'cup'}, {at: cooked, face: 'laugh', arms: 'cheer'}]} at={[.95, 0, 1.0]} turn={-.45} />
    </Home>
    {[[.2, 1.55, 1.15], [.66, 1.8, 1.1], [1.1, 1.45, 1.2]].map(([x, y, z], i) => <Sticker key={i} t={t} at={cooked + i * .18} where={[x, y, z]} svg={heart} s={.34} turn={(i - 1) * .25} />)}
    <Glow at={[.6, 1.2, .4]} size={2.4} color="#FFB060" strength={.22} />
    <Banner t={t} at={best - .2} until={cooked - .1} stops={stops} svg={headline('ALAM MO BA?')} y={.72} share={.86} />
    <Banner t={t} at={cooked - .1} stops={stops} svg={headline('MAY NAGLUTO PARA SA ’YO')} y={.72} share={.88} />
  </>;
}
// 8. who cooks champorado at your house?
function Ask({t, d, c}: P) {
  const who = c('who'), comment = c('comment');
  const stops = calm([{at: 0, view: near([.05, 1.0, .4], 6)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t}>
      <Chair at={[-.55, 0, -.42]} />
      <Cook t={t} keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: comment, face: 'laugh', arms: 'cheer'}]} />
      <Champorado at={[-.05, .8, .38]} s={1.15} />
      <Kid t={t} keys={[{at: 0, face: 'happy', arms: 'holdUp'}, {at: comment, face: 'laugh', arms: 'cheer'}]} hop={jump(t, comment, .18)} />
    </Home>
    <Sparks t={t} at={comment} from={[-.4, 2.1, .4]} />
    <Banner t={t} at={.05} until={comment - .1} stops={stops} svg={headline('SINO ANG NAGLULUTO SA INYO?')} y={.7} share={.88} />
    <Banner t={t} at={comment - .1} stops={stops} svg={headline('I-COMMENT MO!')} y={.7} share={.9} />
  </>;
}
// 9. next: where does the word "pancit" come from?
function Next({t, d, c}: P) {
  const pancit = c('pancit'), follow = c('follow');
  const stops = calm([{at: 0, view: near([.35, 1.0, .7], 3.8, 1)}, {at: pancit - .3, view: near([-.1, .92, .5], 2.6)}, {at: follow - .1, view: HOUSE, move: 1.8}]);
  return <>
    <Fly t={t} stops={stops} />
    <Home t={t}>
      <Chair at={[-.55, 0, -.42]} />
      <Cook t={t} keys={[{at: 0, face: 'happy', arms: 'reach'}, {at: follow, face: 'laugh', arms: 'cheer'}]} />
      <Pop t={t} at={pancit - .3} where={[-.1, .8, .5]}><Pancit at={here} s={1.3} /></Pop>
      <Kid t={t} keys={[{at: 0, face: 'think', arms: 'chin'}, {at: pancit, face: 'shocked', arms: 'reach'}, {at: follow, face: 'laugh', arms: 'cheer'}]} at={[.55, 0, .92]} hop={jump(t, follow, .2)} />
    </Home>
    <Sparks t={t} at={pancit} from={[-.1, 1.2, .6]} reach={.45} />
    <Sparks t={t} at={follow} from={[.4, 2.1, .4]} color="#FF8AC0" />
    <Banner t={t} at={.05} until={pancit - .1} stops={stops} svg={headline('SUNOD...')} y={.68} share={.7} />
    <Banner t={t} at={pancit - .1} until={follow - .1} stops={stops} svg={headline('SAAN GALING ANG "PANCIT"?')} y={.68} share={.88} />
    <Banner t={t} at={follow - .1} stops={stops} svg={headline('I-FOLLOW MO!')} y={.7} share={.9} />
  </>;
}

/** Which picture belongs to which scene of story.ts. */
export const WORLDS: Record<string, (p: P) => React.ReactNode> = {
  hook: Hook, rain: Rain, mexico: Mexico, ship: Ship, bigas: Bigas, tuyo: Salt, love: Love, ask: Ask, next: Next,
};
