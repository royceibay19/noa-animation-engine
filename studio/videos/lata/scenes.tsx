// The seven scenes of Ang Lata ni Lola. The camera holds still and changes with clean cuts.
import React from 'react';
import {Fly as Move, Banner as Words, Pop, jump, here} from '../../parts/kit.tsx';
import type {P, Key, V} from '../../parts/kit.tsx';
import {Light, Glow, Sparks, Shaft} from '../../parts/set.tsx';
import {Film} from '../../parts/film.tsx';
import {Actor} from './cast.tsx';
export {PlateShot} from './plates.tsx';
export {Film} from './film.tsx';
import {Motes} from '../../parts/props/nature.tsx';
import {Sky} from '../../parts/props/sky.tsx';
import {calm, near} from '../../lib/swoop.ts';
import {headline} from '../../lib/text.ts';
import {Lata, Spoon, Bowl, Candle, Photo, Kariton, Phone, Letter, Table, Hall, Carinderia, Kainan, Corner, RentedRoom} from './things.tsx';

const Fly = (p: React.ComponentProps<typeof Move>) => <Move {...p} sway={0} />;
const Banner = (p: React.ComponentProps<typeof Words>) => <Words {...p} sway={0} />;
const k = (at: number, face: Key['face'], arms: Key['arms']): Key => ({at, face, arms});

// warm, low rooms: little fill, one strong side light that throws long shadows, dust in the air, a soft far wall
const Air = ({t, shaft = '#FFD9A0', strength = .13, soft = [1.22, 2.3]}: {t: number; shaft?: string; strength?: number; soft?: [number, number]}) => <>
  <Shaft at={[-.9, 1.9, -.9]} tilt={.55} w={.55} h={4} color={shaft} strength={strength} />
  <Shaft at={[-.25, 2.1, -1.1]} tilt={.55} w={.25} h={4} color={shaft} strength={strength * .8} />
  <Motes t={t} n={34} color="#FFE0B0" strength={.6} />
  <Film dof={2.4} bloom={.14} threshold={.96} motion={0} vignette={.5} foreground={0} soft={soft} />
</>;
const Warm = ({t}: {t: number}) => <><Light back="#1A0E0A" fill={['#F4E0C8', '#2A1A12', .55]} sun={['#FFC888', 2.5, [-4, 3.2, 2.2]]} rim={['#FFA860', 1.2]} reach={6} haze={[14, 36]} />
  <pointLight position={[1.6, 1.3, .9]} color="#FF9A48" intensity={1.0} distance={5} /><Air t={t} /></>;
const Day = ({t}: {t: number}) => <><Light back="#8CB8D8" fill={['#FFF0E0', '#6A4430', .8]} sun={['#FFD090', 3, [-4, 4, 2.5]]} rim={['#FFD0A0', .8]} reach={9} haze={[20, 48]} /><Air t={t} strength={.07} soft={[1.3, 2.8]} /></>;
const Dim = ({t}: {t: number}) => <><Light back="#070810" fill={['#5868A0', '#1A100C', .45]} sun={['#7888D0', .9, [-3, 3.5, 2]]} rim={['#4A60B0', 1]} reach={6} haze={[12, 30]} />
  <pointLight position={[1.1, 1.5, .4]} color="#FFA048" intensity={2.6} distance={4.5} /><Air t={t} shaft="#8AA0FF" strength={.09} /></>;

// 1. "this, they say, is my inheritance": Christian holds the tin, Ben and Riza laugh
function Hook({t, d, c}: P) {
  const tin = c('tin'), kuya = c('kuya'), thread = c('thread');
  const stops = calm([{at: 0, view: near([0, .98, .4], 3.75)}, {at: kuya - .1, view: near([-.62, 1.25, -.1], 2.9, -1)}, {at: thread - .5, view: near([0, .85, .2], 4.6)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Warm t={t} /><Hall t={t} />
    <Actor who="ben" keys={[k(0, 'laugh', 'reach'), k(kuya, 'laugh', 'holdUp')]} at={[-.64, 0, -.15]} size={.92} turn={.3} t={t} />
    <Actor who="riza" keys={[k(0, 'laugh', 'chin')]} at={[.66, 0, -.18]} size={.88} turn={-.3} t={t} />
    <Actor who="christian" keys={[k(0, 'sweat', 'hold'), k(tin, 'sad', 'hold'), k(thread, 'sweat', 'hold')]} at={[0, 0, .42]} size={.9} t={t} />
    <Lata at={[0, .52, .74]} s={.95} />
    <Banner t={t} at={-1} until={tin - .1} stops={stops} svg={headline('ITO ANG MANA KO?!')} y={.66} share={.9} />
    <Banner t={t} at={tin - .1} until={kuya - .1} stops={stops} svg={headline('LATA NG BISKWIT')} y={.66} share={.86} />
    <Banner t={t} at={thread - .5} stops={stops} svg={headline('HAHAHA!')} y={.66} share={.7} />
  </>;
}
// 2. four years at the carinderia
function Care({t, d, c}: P) {
  const late = c('late'), feed = c('feed'), feet = c('feet'), sleep = c('sleep');
  const night = t >= late - .15, cook = c('cook'), first = t < cook - .15;
  const stops = calm([{at: 0, view: near([0, 1.25, -.5], 5.6)}, {at: cook - .15, view: near([.15, 1.1, -.1], 5)}, {at: feed - .1, view: near([0, 1.02, .2], 3.3, -1)}, {at: feet - .1, view: near([0, .85, .2], 3.8, 1)}, {at: sleep - .3, view: near([-.5, 1.15, .1], 2.7, -1)}]);
  return <>
    <Fly t={t} stops={stops} />
    {night ? <Dim t={t} /> : <Warm t={t} />}
    <Carinderia t={t} night={night} />
    {first ? <>
      {[{who: 'suki' as const, x: -.72, side: -1, off: 0}, {who: 'ale' as const, x: .74, side: 1, off: .35}].map(e => <group key={e.who}>
        <Kainan at={[e.x, 0, .3]} side={e.side} />
        <Actor who={e.who} keys={Array.from({length: 12}, (_, i) => k(i ? i * .55 + e.off : 0, i % 2 ? 'laugh' : 'happy', i % 2 ? 'chin' : 'reach'))} at={[e.x, 0, .35]} size={.66} turn={-e.side * .35} sit t={t} />
      </group>)}
      <Actor who="christian" keys={[k(0, 'happy', 'hold')]} at={[-.42, .2, -1.34]} size={.8} t={t} />
      
      <Actor who="pilar" keys={[k(0, 'happy', 'lap')]} at={[.2, .14, -1.32]} size={.76} t={t} />
    </> : <>
    <Table at={[0, 0, .1]} w={.55} color="#B8322A" />
    {night && <pointLight position={[0, 2.2, .8]} color="#FFC070" intensity={3} distance={5} />}
    <Actor who="pilar" mood={night ? 'night' : 'warm'} keys={[k(0, 'happy', 'lap'), k(feed, 'laugh', 'lap'), k(sleep, 'sleep', 'lap')]} at={[-.55, 0, .1]} size={.82} turn={.45} sit t={t} />
    <Actor who="christian" mood={night ? 'night' : 'warm'} keys={[k(0, 'happy', 'reach'), k(late, 'sad', 'reach'), k(feed, 'happy', 'reach'), k(feet, 'sad', 'lap'), k(sleep, 'happy', 'rest')]} at={t < feet - .1 ? [.55, 0, .12] : [.45, -.12, .45]} size={.9} turn={-.45} t={t} />
    <Bowl at={[0, .73, .2]} />
    {t >= feed && t < feet && <Spoon at={[.02, .92, .3]} turn={.35} />}
    </>}
  </>;
}
// 3. Ate's crying video (three takes) and Kuya who only borrows
function Sibs({t, d, c}: P) {
  const take = c('take'), kuya = c('kuya'), money = c('money');
  const stops = calm([{at: 0, view: near([0, 1.25, .4], 3.4)}, {at: kuya - .15, view: near([0, 1.2, .1], 3.0, 1)}]);
  return <>
    <Fly t={t} stops={stops} />
    <Warm t={t} />
    {t < kuya - .15
      ? <><Hall t={t} /><Phone at={[0, 1.25, .5]} s={1.15} />
          <Banner t={t} at={take - .1} stops={stops} svg={headline('TAKE 3!')} y={.66} share={.6} /></>
      : <><Corner t={t} />
          <Actor who="ben" keys={[k(0, 'smug', 'chin'), k(money, 'happy', 'reach')]} at={[0, 0, .2]} size={1} t={t} />
          <Banner t={t} at={money - .1} stops={stops} svg={headline('PAUTANG!')} y={.66} share={.7} /></>}
  </>;
}
// 4. the captain reads the letter
function LetterScene({t, d, c}: P) {
  const ben = c('ben'), riza = c('riza'), christian = c('christian'), tin = c('tin'), laugh = c('laugh');
  const stops = calm([{at: 0, view: near([0, 1.3, -.8], 5.9)}, {at: ben - .15, view: near([-.66, 1.25, .1], 2.8, -1)}, {at: riza - .15, view: near([.66, 1.2, .1], 2.8, 1)},
    {at: christian - .15, view: near([0, .95, .6], 2.9)}, {at: tin - .1, view: near([0, .72, .65], 2.5)}, {at: laugh - .1, view: near([0, 1.05, .2], 4.8)}]);
  const got = t >= tin - .1;
  return <>
    <Fly t={t} stops={stops} />
    <Warm t={t} /><Hall t={t} />
    <Actor who="kapitan" keys={[k(0, 'think', 'cup'), k(tin, 'happy', 'reach')]} at={[0, .34, -.75]} size={.95} t={t} />
    <mesh position={[0, .17, -.8]} receiveShadow castShadow><boxGeometry args={[1.2, .34, .5]} /><meshStandardMaterial color="#8A5424" /></mesh>
    <Letter at={[.3, 1.12, -.4]} turn={-.12} />
    <Table at={[0, 0, -.4]} w={.9} />
    {t >= ben - .15 && <>
    <Actor who="ben" keys={[k(0, 'happy', 'rest'), k(ben, 'laugh', 'cheer'), k(laugh, 'laugh', 'reach')]} at={[-.68, 0, .08]} size={.86} turn={.3} hop={jump(t, ben, .14)} t={t} />
    <Actor who="riza" keys={[k(0, 'happy', 'rest'), k(riza, 'laugh', 'cheer'), k(laugh, 'laugh', 'chin')]} at={[.68, 0, .08]} size={.82} turn={-.3} hop={jump(t, riza, .14)} t={t} />
    <Actor who="christian" keys={[k(0, 'happy', 'rest'), k(christian, 'think', 'rest'), k(tin, 'shocked', 'hold'), k(laugh, 'sad', 'hold')]} at={[0, 0, .55]} size={.82} t={t} />
    </>}
    {got && <Lata at={[0, .46, .85]} s={.85} />}
    <Banner t={t} at={ben - .15} until={riza - .2} stops={stops} svg={headline('KARINDERYA!')} y={.66} share={.82} />
    <Banner t={t} at={riza - .15} until={christian - .2} stops={stops} svg={headline('IPON!')} y={.66} share={.55} />
    <Banner t={t} at={tin - .1} until={laugh - .1} stops={stops} svg={headline('...LATA?!')} y={.66} share={.7} />
  </>;
}
// 5. three months later: the carinderia closes, Christian pushes a turon cart
function Struggle({t, d, c}: P) {
  const ate = c('ate'), me = c('me'), turon = c('turon');
  const stops = calm([{at: 0, view: near([0, 1.1, -.9], 6)}, {at: ate - .1, view: near([.45, 1.15, .1], 3.2, 1)}, {at: me - .1, view: near([.05, .95, .3], 4.6, -1)}, {at: turon - .1, view: near([.05, .9, .4], 4.0, 1)}]);
  const mine = t >= me - .1;
  return <>
    <Fly t={t} stops={stops} />
    <Day t={t} /><Sky weather="morning" t={t} /><Corner t={t} closed />
    {!mine && <Actor mood="day" who="ben" keys={[k(0, 'sweat', 'chin')]} at={[-.55, 0, -.3]} size={.86} turn={.3} t={t} />}
    {!mine && t >= ate - .1 && <Actor mood="day" who="riza" keys={[k(0, 'shocked', 'cup')]} at={[.45, 0, .1]} size={.86} turn={-.2} t={t} />}
    {mine && <><Actor mood="day" who="christian" keys={[k(0, 'think', 'hold'), k(turon, 'happy', 'hold')]} at={[.5, 0, .12]} size={.95} turn={-.2} t={t} /><Kariton at={[-.24, 0, .42]} turn={.06} /></>}
    <Banner t={t} at={.05} until={ate - .1} stops={stops} svg={headline('3 BUWAN LANG...')} y={.68} share={.84} />
    <Banner t={t} at={ate - .1} until={me - .1} stops={stops} svg={headline('UBOS ANG IPON!')} y={.68} share={.84} />
    <Banner t={t} at={turon - .1} stops={stops} svg={headline('LABAN LANG!')} y={.68} share={.8} />
  </>;
}
// 6. the first anniversary, alone; a jeepney passes and the tin rattles
function Year({t, d, c}: P) {
  const none = c('none'), jeep = c('jeep'), rattle = c('rattle');
  const stops = calm([{at: 0, view: near([0, 1.08, -.5], 4.6)}, {at: none - .1, view: near([-.3, 1.22, -.3], 2.9, -1)}, {at: jeep - .1, view: near([.4, 1.2, -.6], 4)}, {at: rattle - .1, view: near([.62, 1.18, -1.1], 2)}]);
  const shake = t >= rattle && t < rattle + .9 ? Math.sin((t - rattle) * 42) * .025 : 0;
  return <>
    <Fly t={t} stops={stops} />
    <Dim t={t} /><RentedRoom />
    <Photo at={[.05, 1.28, -1.18]} />
    <Candle at={[-.3, 1.045, -1.18]} t={t} />
    <Bowl at={[.34, 1.045, -1.15]} />
    <Lata at={[.66 + shake, 1.045, -1.2]} s={.75} turn={shake * 3} />
    <Actor mood="night" who="christian" keys={[k(0, 'sad', 'lap'), k(none, 'sad', 'rest'), k(jeep, 'think', 'chin'), k(rattle, 'shocked', 'cup')]} at={[-.3, 0, -.3]} size={.9} turn={.2} t={t} />
    <Banner t={t} at={.05} until={none - .1} stops={stops} svg={headline('ISANG TAON...')} y={.66} share={.8} />
    <Banner t={t} at={rattle - .05} stops={stops} svg={headline('KLANG!')} y={.6} share={.6} />
  </>;
}
// 7. he pries it open
function Open({t, d, c}: P) {
  const pry = c('pry'), think = c('think'), under = c('under'), sit = c('sit'), ask = c('ask'), follow = c('follow');
  const open = Math.min(1, Math.max(0, (t - pry - .3) / .9)), glow = Math.min(1, Math.max(0, (t - under) / 1.6));
  const stops = calm([{at: 0, view: near([0, .9, .5], 3)}, {at: pry - .1, view: near([0, .86, .65], 1.7)}, {at: think - .1, view: near([0, 1.1, .2], 3)},
    {at: sit - .1, view: near([0, 1.0, .1], 2.4)}, {at: ask - .1, view: near([0, .95, .5], 3.4)}]);
  const low = t >= sit ? -.2 : 0;
  return <>
    <Fly t={t} stops={stops} />
    <Dim t={t} /><RentedRoom />
    <pointLight position={[-1, 1.8, 1.4]} color="#FFC890" intensity={2.2} distance={5} />
    <Actor mood="night" who="christian" keys={[k(0, 'sad', 'lap'), k(pry, 'sweat', 'reach'), k(think, 'think', 'chin'), k(under, 'shocked', 'hold'), k(sit, 'shocked', 'cheer')]} at={[0, low, .1]} size={.92} t={t} />
    <Table at={[0, 0, .55]} w={.95} />
    <Lata at={[0, .73, .6]} open={open} shine={glow} />
    {t >= pry - .4 && t < think && <Spoon at={[.24, .93, .7]} turn={.5 - open * .6} />}
    <Sparks t={t} at={under} from={[0, 1.1, .8]} reach={.45} />
    <Glow at={[0, 1.1, .4]} size={2} color="#FFC85A" strength={glow * .04} />
    <Banner t={t} at={think - .1} until={under - .1} stops={stops} svg={headline('BUTONES LANG?')} y={.66} share={.84} />
    <Banner t={t} at={sit - .1} until={ask - .1} stops={stops} svg={headline('HA?!')} y={.66} share={.5} />
    <Banner t={t} at={ask - .1} until={follow - .1} stops={stops} svg={headline('ANO ANG LAMAN?')} y={.68} share={.86} />
    <Banner t={t} at={follow - .1} stops={stops} svg={headline('I-FOLLOW: PART 2!')} y={.68} share={.9} />
  </>;
}

/** Which picture belongs to which scene of story.ts. */
export const WORLDS: Record<string, (p: P) => React.ReactNode> = {
  hook: Hook, care: Care, sibs: Sibs, letter: LetterScene, struggle: Struggle, year: Year, open: Open,
};
