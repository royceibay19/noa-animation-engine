// Ang Lata ni Lola, Part 4: every line of the narration is acted. Each shot begins on a spoken word.
import React from 'react';
import {Stage} from '../lata2/stage.tsx';
import type {Shot, Person, Box} from '../lata2/stage.tsx';
import type {Name} from '../lata/cast.tsx';
import type {Point} from '../../lib/rig.ts';
import * as P from '../lata2/props.ts';
import {HERS, BOWL, oldTitle, baby, MONEY, COINS, LADLE, key, BOX} from './art.ts';
import one from '../lata/plates/layout.json';
import two from '../lata2/plates/layout.json';
import three from '../lata3/plates/layout.json';
import four from './plates/layout.json';
import careBg from '../lata/plates/care-bg.png';
import careFg from '../lata/plates/care-fg.png';
import pryBg from '../lata/plates/pry-bg.png';
import gabiBg from '../lata2/plates/gabi-bg.png';
import trioBg from '../lata3/plates/trio-bg.png';
import mesaBg from '../lata3/plates/mesa-bg.png';
import mesaFg from '../lata3/plates/mesa-fg.png';
import ulanBg from './plates/ulan-bg.png';
import gateBg from './plates/gate-bg.png';
import gateshutBg from './plates/gateshut-bg.png';
import tinPng from '../lata/plates/tin.png';

type Words = {text: string; start: number; end: number}[];
type Layout = Record<string, {people: Partial<Record<Name, Box>>; spots?: Record<string, {x: number; y: number; size: number}>}>;
const L = {...(one as unknown as Layout), ...(two as unknown as Layout), ...(three as unknown as Layout), ...(four as unknown as Layout)};
const PLATE: Record<string, {bg: string; fg?: string}> = {
  care: {bg: careBg, fg: careFg}, pry: {bg: pryBg}, gabi: {bg: gabiBg}, trio: {bg: trioBg}, mesa: {bg: mesaBg, fg: mesaFg}, ulan: {bg: ulanBg}, gate: {bg: gateBg}, gateshut: {bg: gateshutBg},
};
const WARM = '#ffb060', NIGHT = '#8090ff', DAY = '#ffd090';
const OLD = 'sepia(.62) saturate(.85) contrast(1.04)';
const INK = '#17121F';

const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: number, b: number, u: number) => a + (b - a) * ease(u);
const way = (a: Point, b: Point, u: number): Point => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
const scaled = (b: Box, k: number): Box => ({left: b.left - b.width * (k - 1) / 2, top: b.top - b.height * .94 * (k - 1), width: b.width * k, height: b.height * k});
const box = (plate: string, name: Name): Box => L[plate].people[name]!;
const person = (plate: string, name: Name, face: Person['face'], more: Partial<Person> = {}, as: Name = name): Person => ({who: name, face, box: box(plate, as), ...more});
const shot = (plate: string, people: Person[], more: Partial<Shot> = {}): Shot => ({...PLATE[plate], people, ...more});
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Big = ({x, y, size, children, fill = '#fff'}: {x: number; y: number; size: number; children: string; fill?: string}) =>
  <text x={x} y={y} {...label} fontSize={size} fill={fill} stroke={INK} strokeWidth={size * .16} paintOrder="stroke">{children}</text>;
const Thing = ({src, x, y, w, h, turn = 0}: {src: string; x: number; y: number; w: number; h: number; turn?: number}) =>
  <image href={src} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${turn} ${x} ${y})`} />;
const shade = <rect x="0" y="0" width="1080" height="1920" fill="#160c06" opacity=".72" />;
const finger = (x: number, y: number, rx: number, ry: number) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1B1526" />;
const rain = (t: number) => <g stroke="#CFE0FF" strokeWidth="4" strokeLinecap="round" opacity=".5">
  {Array.from({length: 110}, (_, i) => {const x = (i * 197) % 1180, y = ((i * 331) % 2000 + t * 1900) % 2000 - 80; return <path key={i} d={`M${x} ${y} l-14 62`} />;})}</g>;
/** A point of the screen in a character's drawing units. */
const card = (b: Box, x: number, y: number): Point => [(x - b.left) / (b.width / 400), (y - b.top) / (b.width / 400)];

type Cut = {from: number; make: (t: number, u: number) => Shot};

function cuts(words: Words): Cut[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/^'/, '');
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const talk = (t: number) => {const w = words.find(x => t >= x.start - .02 && t < x.end); return w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 14)) : 0;};

  const one_ = at('isang'), hidden = at('natatakpan'), lift = at('inalis'), rosario = at('rosario'), sit = at('napaupo'), mama = at('si', sit + .8), told = at('ikinuwento'), year = at('noong'),
    noHome = at('walang', year + 2), noRice = at('walang', noHome + .5), cry = at('may', noRice), left = at('iniwan'), promise = at('babalikan'), back = at('nang'), gone = at('wala', back),
    grew = at('lumaki'), thought = at('akala'), why = at('kaya', thought), free = at('kaya', why + 1), wait = at('hinihintay'), quiet = at('tahimik'), ate = at('si', quiet),
    serve = at('ipinagsandok'), eat = at('kain', serve), notice = at('doon'), half = at('kalahating', notice), other = at('nasa'), floor = at('at', other), what = at('ano'), follow = at('i-follow');

  const sitter = (face: Person['face'], more: Partial<Person> = {}): Person => ({who: 'apo', face, box: scaled(box('care', 'pilar'), 1.14), sit: true, ...more, dy: -84 + (more.dy ?? 0)});
  const host = (face: Person['face'], more: Partial<Person> = {}): Person => person('care', 'christian', face, more);
  const table = {x: 440, y: 1330};
  const steam = (t: number, x: number, y: number) => <g>{[0, 1, 2].map(i => {const v = (t * .6 + i / 3) % 1; return <path key={i} d={`M${x - 50 + i * 50} ${y - v * 200} q-26 -40 0 -80 q26 -40 0 -80`} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity={.45 * Math.sin(v * Math.PI)} />;})}</g>;
  const past = (s: Shot, t: number, extra: React.ReactNode = null, rainy = false): Shot => ({...s, filter: OLD, screen: <g>{rainy ? rain(t) : null}{extra}</g>});
  /** Young Lola in the rain with the baby in her arms. */
  const mother = (face: Person['face'], crying: boolean, more: Partial<Person> = {}): Person => {
    return person('ulan', 'dalaga', face, {arms: 'hold', over: {l: {to: [158, 392], prop: {src: baby(crying), w: 132, h: 112, dx: 40, dy: -8, grip: false}}, r: {to: [252, 410]}}, ...more});
  };

  return [
    // 1. Dalawang titulo, isang lupa. At ang pangalan sa luma, natatakpan pa.
    {from: 0, make: t => {
      const near = ease((t - hidden + .9) / .9);
      return shot('mesa', [person('mesa', 'kapitan', 'think', {arms: 'lap'})], {tone: WARM, screen: <g>{shade}
        <g opacity={1 - near * .8}><Thing src={P.TITLE} x={300} y={920} w={420} h={546} turn={-6} /></g>
        <g transform={`translate(${mix(780, 540, near)} 920) scale(${mix(1, 1.6, near)}) rotate(${mix(5, 0, near)})`}><image href={oldTitle('??????????')} x="-210" y="-273" width="420" height="546" />{finger(0, 40, 130, 46)}</g>
        <Big x={540} y={420} size={90} fill="#FFD92E">{t < one_ ? 'DALAWANG TITULO' : t < hidden ? 'ISANG LUPA' : 'KANINONG PANGALAN?'}</Big></g>});
    }},
    // 2. Inalis ni Kapitan ang daliri.
    {from: lift, make: t => {
      const away = ease((t - at('ang', lift) + .1) / 1.1), seen = away > .85;
      return shot('mesa', [person('mesa', 'kapitan', 'think', {arms: 'lap'})], {tone: WARM, screen: <g>{shade}
        <g transform={`translate(540 900) scale(${mix(1.6, 1.95, (t - lift) / 3)})`}><image href={oldTitle('ROSARIO')} x="-210" y="-273" width="420" height="546" />
          {away < .98 ? finger(mix(0, 330, away), mix(40, 190, away), 130, 46) : null}{seen ? <ellipse cx="0" cy="30" rx="140" ry="42" fill="none" stroke="#D8322A" strokeWidth="9" /> : null}</g></g>});
    }},
    //    "Rosario."
    {from: rosario, make: (t, u) => shot('mesa', [person('mesa', 'kapitan', 'sad', {talk: talk(t), over: {r: {to: [306, 318], prop: {src: oldTitle('ROSARIO'), w: 104, h: 135, dy: -50, rot: 6}}}})],
      {tone: WARM, zoom: mix(1.34, 1.46, u), fx: box('mesa', 'kapitan').left + 420, fy: 920, screen: <Big x={540} y={330} size={130} fill="#FFD92E">ROSARIO</Big>})},
    // 3. Napaupo si Marites.  "Si Mama 'yan."
    {from: sit, make: t => {
      const drop = ease((t - sit) / .45), bump = drop >= 1 ? Math.exp(-(t - sit - .45) * 9) * Math.sin((t - sit) * 30) * 16 : 0, speaks = t >= mama;
      return shot('care', [sitter('shocked', {dy: mix(-130, 0, drop) + bump, talk: speaks ? talk(t) : 0, tear: speaks ? ease((t - mama - .4) / 1) : undefined,
        rh: speaks ? [238, 372] : way([290, 434], [222, 258], drop), re: speaks ? [318, 372] : [346, 330]}), host('shocked', {dim: .8, blur: 2})],
      {tone: WARM, zoom: speaks ? mix(1.3, 1.42, (t - mama) / 2) : mix(1.04, 1.12, drop), fx: speaks ? 250 : 420, fy: 1060});
    }},
    // 4. Ikinuwento ni Kapitan.
    {from: told, make: (t, u) => shot('mesa', [
      person('mesa', 'apo', 'sad', {arms: 'hold', dim: .82}, 'ben'),
      person('mesa', 'kapitan', 'sad', {talk: talk(t), rh: [352 + Math.sin(t * 4) * 14, 330 + Math.sin(t * 6) * 10], re: [344, 390]}),
    ], {tone: WARM, zoom: mix(1.08, 1.2, u), fy: 1050})},
    //    Noong 1975, walang-wala si Lola.
    {from: year, make: (t, u) => past(shot('ulan', [mother(t > at('walang-wala', year) ? 'sad' : 'think', false)], {tone: NIGHT, dim: .9, zoom: mix(1, 1.14, u), fy: 1150}), t,
      <g transform={`translate(540 330) scale(${ease((t - at('1975', year) + .2) / .3)})`}><rect x="-230" y="-105" width="460" height="180" rx="30" fill="#FBF3DC" stroke={INK} strokeWidth="13" /><text y="30" {...label} fontSize="128" fill={INK}>1975</text></g>, true)},
    // 5. Walang bahay.
    {from: noHome, make: (t, u) => past(shot('ulan', [mother('sad', false, {tilt: Math.sin(t * 3) * 2})], {tone: NIGHT, dim: .86, zoom: mix(1.08, 1.02, u), fy: 1150}), t,
      <Big x={540} y={330} size={104}>WALANG BAHAY</Big>, true)},
    //    Walang bigas.
    {from: noRice, make: (t, u) => {
      const c = L.ulan.spots!.can;
      return past(shot('ulan', [mother('sad', false, {dim: .7})], {tone: NIGHT, zoom: mix(1.9, 2.15, u), fx: c.x, fy: c.y}), t,
        <g><rect width="1080" height="1920" fill="#0c1020" opacity=".55" />
        <g stroke={INK} strokeWidth="12" strokeLinejoin="round"><ellipse cx="540" cy="1150" rx="390" ry="70" fill="#141a2a" opacity=".6" stroke="none" />
          <path d="M360 640 L330 1090 Q540 1160 750 1090 L720 640 Z" fill="#9AA0AA" /><path d="M349 760 Q540 815 731 760 M338 960 Q540 1025 742 960" fill="none" /><ellipse cx="540" cy="640" rx="180" ry="52" fill="#C8CCD4" /></g>
        {[[250, 1180], [300, 1215], [820, 1195], [865, 1160], [770, 1235]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="14" ry="8" fill="#F4F0E0" stroke={INK} strokeWidth="4" />)}
        <Big x={540} y={420} size={104}>WALANG BIGAS</Big></g>, true);
    }},
    //    May sanggol na umiiyak sa gutom.
    {from: cry, make: (t, u) => {
      const b = box('ulan', 'dalaga'), k = b.width / 400, bx = b.left + 198 * k, by = b.top + 384 * k;
      return past(shot('ulan', [mother('sad', true, {tear: ease((t - cry - .6) / 1.2)})], {tone: NIGHT, zoom: mix(1.5, 1.66, u), fx: bx, fy: by + 420}), t,
        <g transform={`translate(${790 + Math.sin(t * 38) * 7} 390) rotate(9)`}><Big x={0} y={0} size={104} fill="#FFD92E">UHAAA!</Big></g>, true);
    }},
    // 6. Iniwan niya ito sa isang pamilya.
    {from: left, make: t => {
      const give = ease((t - at('ito', left) + .3) / 1.1), young = box('gate', 'dalaga'), wife = box('gate', 'ale'), uy = young.width / 400, wy = wife.width / 400;
      const start: Point = [young.left + 250 * uy, young.top + 392 * uy], end: Point = [wife.left + 190 * wy, wife.top + 392 * wy], p = way(start, end, give);
      const man: Person = {who: 'suki', face: 'think', box: wife, dx: 210, dy: -10, dim: .7, arms: 'rest'};
      return past(shot('gate', [man, person('gate', 'ale', give > .9 ? 'happy' : 'think', {over: {l: {to: card(wife, ...way([wife.left + 90 * wy, wife.top + 410 * wy], [end[0] - 60, end[1]], give))}}}),
        person('gate', 'dalaga', 'sad', {over: {r: {to: card(young, p[0] - 60 * give, p[1])}}, tear: ease((t - left - .8) / 1.4)})],
        {tone: DAY, dim: .95, zoom: mix(1.02, 1.14, (t - left) / 3), fy: 1150, front: <Thing src={baby(false)} x={p[0]} y={p[1] - 30} w={250} h={212} />}), t);
    }},
    //    "Babalikan kita," sabi niya.
    {from: promise, make: (t, u) => past(shot('gate', [person('gate', 'ale', 'sad', {dim: .7, blur: 3, over: {l: {to: [160, 392], prop: {src: baby(false), w: 132, h: 112, dx: 30, grip: false}}}}),
      person('gate', 'dalaga', 'sad', {talk: t < at('sabi', promise) ? talk(t) : 0, tear: ease((t - promise) / 1.2), rh: [244, 370], re: [330, 372]})],
      {tone: DAY, zoom: mix(1.55, 1.7, u), fx: box('gate', 'dalaga').left + 200, fy: 1060}), t, <Big x={540} y={320} size={92} fill="#FFF0C0">"BABALIKAN KITA"</Big>)},
    // 7. Nang bumalik siyang may dalang pera... wala na sila.
    {from: back, make: t => {
      const come = ease((t - back) / 1.5), empty = t >= gone, drop = ease((t - gone - .2) / .8), b = box('gateshut', 'dalaga'), k = b.width / 400;
      const hand: Point = [b.left + 300 * k - 480 * (1 - come), b.top + 340 * k], fall: Point = [hand[0] + 40 * drop, hand[1] + drop * (b.top + 552 * k - hand[1])];
      return past(shot('gateshut', [person('gateshut', 'dalaga', empty ? 'shocked' : 'happy', {walk: come < 1 ? t * 2.6 : undefined, dx: -480 * (1 - come),
        rh: way([300, 340], [290, 434], drop), re: way([338, 372], [295, 374], drop), tear: empty ? ease((t - gone - .5) / 1) : undefined})],
        {tone: NIGHT, dim: .86, zoom: empty ? mix(1.1, 1.3, (t - gone) / 1.3) : 1.04, fy: 1150,
          front: <g><Thing src={MONEY} x={fall[0]} y={fall[1]} w={190} h={107} turn={drop * 160} />{empty ? null : <Thing src={MONEY} x={hand[0] + 24} y={hand[1] - 26} w={190} h={107} turn={16} />}</g>}), t,
        empty ? <Big x={540} y={330} size={104}>WALA NA SILA</Big> : null);
    }},
    // 8. "Lumaki si Mama na walang-wala," sabi ni Marites.
    {from: grew, make: (t, u) => shot('care', [sitter('sad', {talk: t < at('sabi', grew) ? talk(t) : 0, rh: [240, 372], re: [320, 372]}), host('sad', {dim: .7, blur: 3})],
      {tone: WARM, zoom: mix(1.3, 1.44, u), fx: 250, fy: 1060})},
    // 9. "Akala niya, hindi siya minahal."
    {from: thought, make: (t, u) => shot('care', [sitter('sad', {talk: talk(t), tear: ease((t - thought - .3) / 1.2), lh: [160, 392], le: [96, 376], rh: [250, 392], re: [312, 376]}), host('sad', {dim: .7, blur: 3})],
      {tone: WARM, zoom: mix(1.42, 1.55, u), fx: 250, fy: 1090, front: <Thing src={HERS} x={205} y={1255} w={360} h={216} turn={-5} />})},
    // 10. Kaya pala nagbukas si Lola ng karinderya.
    {from: why, make: t => {
      const give = ease((t - why - .4) / 1.1), lola = scaled(box('care', 'christian'), .86), hand = way([700, 1150], [table.x + 100, table.y - 40], give);
      return shot('care', [
        {who: 'suki', face: give > .8 ? 'happy' : 'sad', box: scaled(box('care', 'pilar'), 1.1), sit: true, dy: -70},
        {who: 'pilar', face: 'happy', box: lola, over: {l: {to: card(lola, hand[0] + 90, hand[1])}}},
      ], {tone: DAY, zoom: mix(1.02, 1.14, (t - why) / 2.6), fy: 1120, front: <g><Thing src={BOWL} x={hand[0]} y={hand[1]} w={300} h={180} />{give >= 1 ? steam(t, table.x + 90, table.y - 130) : null}</g>,
        screen: <Big x={540} y={300} size={70} fill="#FFF0C0">KARINDERYA NI LOLA</Big>});
    }},
    //     Kaya pala walang gutom na pinaaalis.
    {from: free, make: (t, u) => {
      const lola = scaled(box('care', 'christian'), .86), wave = Math.sin(t * 13) * 26;
      return shot('care', [
        {who: 'suki', face: 'happy', box: scaled(box('care', 'pilar'), 1.1), sit: true, dy: -70, over: {r: {to: [326, 300], prop: {src: COINS, w: 78, h: 46, dy: -18}}}},
        {who: 'pilar', face: 'laugh', box: lola, lh: [66 + wave, 270], le: [70, 370]},
      ], {tone: DAY, zoom: mix(1.14, 1.24, u), fy: 1100, front: <Thing src={BOWL} x={table.x + 100} y={table.y - 40} w={300} h={180} />, screen: <Big x={540} y={300} size={96} fill="#FFD92E">"LIBRE NA 'YAN"</Big>});
    }},
    // 11. Hinihintay niyang pumasok ang anak niya.
    {from: wait, make: (t, u) => shot('gabi', [person('gabi', 'pilar', 'sad', {arms: 'hold', tilt: mix(0, 7, (t - wait) / 1.2), tear: ease((t - wait - 1) / 1.4)}, 'christian')],
      {tone: NIGHT, dim: .9, zoom: mix(1.1, 1.5, u), fx: 300, fy: 1000, screen: t > at('anak', wait) ? <Big x={540} y={340} size={90} fill="#FFF0C0">ANG ANAK NIYA</Big> : null})},
    // 12. Tahimik sina Kuya.
    {from: quiet, make: (t, u) => {
      const bow = ease((t - quiet - .2) / .8);
      return shot('trio', [person('trio', 'apo', 'sad', {arms: 'hold', dim: .75}), person('trio', 'ben', 'sad', {arms: 'hold', tilt: 14 * bow, dy: 14 * bow}), person('trio', 'riza', 'sad', {arms: 'hold', tilt: -14 * bow, dy: 14 * bow})],
        {tone: NIGHT, dim: .86, zoom: mix(1.04, 1.14, u), fy: 1100});
    }},
    //     Si Ate, hindi makatingin.
    {from: ate, make: (t, u) => {
      const turn = ease((t - at('hindi', ate)) / .6);
      return shot('trio', [person('trio', 'apo', 'sad', {arms: 'hold', dim: .6, blur: 3}), person('trio', 'ben', 'sad', {dim: .6, blur: 3}), person('trio', 'riza', 'sweat', {tilt: 17 * turn, dx: 40 * turn, rh: way([290, 434], [250, 262], turn), re: [350, 340]})],
        {tone: NIGHT, zoom: mix(1.55, 1.68, u), fx: 880, fy: 1100});
    }},
    // 13. Ipinagsandok ko si Marites.
    {from: serve, make: t => {
      const scoop = t < at('ko', serve) + .35, give = ease((t - at('si', serve)) / .8), b = box('care', 'christian'), hand = way([720, 1150], [table.x + 190, table.y - 20], give);
      return shot('care', [sitter(give > .8 ? 'happy' : 'sad'), host('happy', {over: scoop ? {r: {to: card(b, 640 + Math.sin(t * 8) * 60, 1090), prop: {src: LADLE, w: 46, h: 92, dy: 36, rot: Math.sin(t * 8) * 18}}} : {r: {to: card(b, ...hand)}}})],
        {tone: WARM, zoom: mix(1.04, 1.14, (t - serve) / 2), fy: 1150, front: <g><Thing src={BOWL} x={scoop ? 600 : hand[0] - 150} y={scoop ? 1270 : hand[1]} w={290} h={174} />{give >= 1 ? steam(t, table.x + 40, table.y - 100) : null}</g>});
    }},
    //     "Kain ka muna, Ate."
    {from: eat, make: (t, u) => shot('care', [sitter('happy', {tear: ease((t - eat - .6) / 1), dim: .85}), host('happy', {talk: talk(t), rh: [330, 330], re: [356, 396]})],
      {tone: WARM, zoom: mix(1.28, 1.4, u), fx: 780, fy: 1050, front: <g><Thing src={BOWL} x={table.x + 40} y={table.y - 20} w={290} h={174} />{steam(t, table.x + 40, table.y - 100)}</g>})},
    // 14. Doon ko napansin ang kalahating susi sa ilalim ng lata ko.
    {from: notice, make: t => {
      const up = ease((t - notice) / .8), found = t >= half;
      if (!found) return shot('pry', [person('pry', 'christian', t > at('napansin', notice) ? 'shocked' : 'think', {over: {l: {to: way([150, 420], [156, 320], up), prop: {src: tinPng, w: 130, h: 130, dx: 40, rot: 24 * up}}, r: {to: way([250, 420], [262, 320], up)}}})],
        {tone: WARM, zoom: mix(1.04, 1.18, up), fy: 1000});
      const pop = ease((t - half) / .4);
      return shot('pry', [person('pry', 'christian', 'shocked')], {tone: WARM, screen: <g>{shade}
        <g transform={`translate(540 940) scale(${mix(.6, 1, pop)})`}><circle r="380" fill="#A82820" stroke={INK} strokeWidth="14" /><circle r="318" fill="#C8CCD4" stroke={INK} strokeWidth="9" />
          <rect x="-250" y="-70" width="500" height="150" rx="16" fill="#EBDDB8" opacity=".75" transform="rotate(-9)" /><Thing src={key('left')} x={150} y={0} w={760} h={304} turn={-9} />
          <circle cx="-30" cy="0" r="245" fill="none" stroke="#FFD92E" strokeWidth="13" strokeDasharray="42 24" />{finger(-360, 90, 52, 52)}{finger(360, 90, 52, 52)}</g>
        <Big x={540} y={420} size={88} fill="#FFD92E">KALAHATING SUSI</Big><Big x={540} y={310} size={60}>SA ILALIM NG LATA</Big></g>});
    }},
    // 15. Nasa lata niya ang kabila.
    {from: other, make: t => {
      const v = ease((t - at('ang', other) + .5) / .9), done = v >= 1, flash = done ? Math.exp(-(t - at('ang', other) - .4) * 5) : 0, gap = mix(230, 0, v);
      return shot('care', [sitter('shocked'), host('shocked')], {tone: WARM, screen: <g>{shade}<g transform="translate(540 900)">
        {done ? <image href={key('whole')} x="-450" y="-180" width="900" height="360" /> : <g><image href={key('left')} x={-450 - gap} y="-180" width="900" height="360" /><image href={key('right')} x={-450 + gap} y="-180" width="900" height="360" /></g>}
        {finger(-420 - gap, 130, 50, 50)}{finger(420 + gap, 130, 50, 50)}</g>
        <Big x={540} y={480} size={96} fill="#FFD92E">{done ? 'BUO ANG SUSI!' : 'ANG KABILA'}</Big><rect x="0" y="0" width="1080" height="1920" fill="#fff" opacity={flash * .7} /></g>});
    }},
    //     At may kahong nakabaon sa sahig.
    {from: floor, make: t => {
      const pry = ease((t - floor - .2) / .9), shine = t > at('nakabaon', floor);
      return shot('care', [host('shocked')], {tone: WARM, screen: <g>
        <rect width="1080" height="1920" fill="#3a2416" />
        {Array.from({length: 40}, (_, i) => {const x = (i % 5) * 270 - 90, y = Math.floor(i / 5) * 270 - 40; return <rect key={i} x={x} y={y} width="262" height="262" rx="10" fill={(i % 5 + Math.floor(i / 5)) % 2 ? '#B8803C' : '#E0C084'} />;})}
        <rect width="1080" height="1920" fill="#2a1406" opacity=".38" />
        <path d="M250 700 L820 686 L846 1250 L232 1266 Z" fill="#241408" stroke={INK} strokeWidth="14" />
        <image href={BOX} x={mix(330, 320, pry)} y="790" width="440" height="323" />
        <g transform={`translate(${mix(0, 520, pry)} ${mix(0, -360, pry)}) rotate(${22 * pry} 540 970)`}><rect x="262" y="702" width="556" height="548" rx="12" fill="#E0C084" stroke={INK} strokeWidth="14" /></g>
        {finger(mix(800, 960, pry), mix(1190, 700, pry), 56, 56)}
        {shine ? <g stroke="#FFF0A0" strokeWidth="14" strokeLinecap="round">{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${330 + i * 105} 770 l${(i - 2) * 18} -70`} />)}</g> : null}
        <Big x={540} y={470} size={92} fill="#FFD92E">ANG KAHON</Big></g>});
    }},
    // 16. Ano kaya ang huling sulat ni Lola?
    {from: what, make: (t, u) => shot('care', [sitter('think', {over: {l: {to: [178, 392]}}}), host('think', {talk: 0, rh: [262, 330], re: [334, 392]})],
      {tone: NIGHT, dim: .86, zoom: mix(1.06, 1.22, u), fy: 1100, front: <Thing src={BOX} x={table.x + 60} y={table.y - 90} w={330} h={242} />, screen: <Big x={540} y={320} size={92} fill="#FFD92E">ANG HULING SULAT</Big>})},
    //     I-follow mo ako para sa Part 5!
    {from: follow, make: t => shot('gabi', [person('gabi', 'christian', 'happy', {talk: talk(t), rh: [268, 500], re: [330, 390], lh: [80, 250], le: [66, 340]})],
      {tone: NIGHT, dim: .95, zoom: 1.4, fx: 345, fy: 900,
        screen: <g transform={`translate(540 250) scale(${ease((t - follow - .1) / .22)})`}><rect x="-300" y="-105" width="600" height="190" rx="36" fill="#FFD92E" stroke={INK} strokeWidth="14" /><text y="40" {...label} fontSize="120" fill={INK}>PART 5</text></g>})},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  let i = 0;
  while (list[i + 1] && now >= list[i + 1].from) i++;
  const c = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.4;
  return <Stage s={c.make(now, Math.max(0, Math.min(1, (now - c.from) / (end - c.from))))} t={now} />;
}
