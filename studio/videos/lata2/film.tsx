// Ang Lata ni Lola, Part 2: every line of the narration is acted. Each shot begins on a spoken word.
import React from 'react';
import {Stage, uri} from './stage.tsx';
import type {Shot, Person, Box} from './stage.tsx';
import {draw} from '../lata/cast.tsx';
import type {Name} from '../lata/cast.tsx';
import {pose} from '../../lib/rig.ts';
import type {Point} from '../../lib/rig.ts';
import * as P from './props.ts';
import one from '../lata/plates/layout.json';
import two from './plates/layout.json';
import hookBg from '../lata/plates/hook-bg.png';
import hookFg from '../lata/plates/hook-fg.png';
import soloBg from '../lata/plates/solo-bg.png';
import letterBg from '../lata/plates/letter-bg.png';
import letterFg from '../lata/plates/letter-fg.png';
import openBg from '../lata/plates/open-bg.png';
import openFg from '../lata/plates/open-fg.png';
import yearBg from '../lata/plates/year-bg.png';
import yearFg from '../lata/plates/year-fg.png';
import wideBg from '../lata/plates/wide-bg.png';
import wideFg from '../lata/plates/wide-fg.png';
import shutBg from '../lata/plates/struggle-bg.png';
import tinPng from '../lata/plates/tin.png';
import writeBg from './plates/write-bg.png';
import writeFg from './plates/write-fg.png';
import wakeBg from './plates/wake-bg.png';
import coffeeBg from './plates/coffee-bg.png';
import coffeeFg from './plates/coffee-fg.png';
import cardsBg from './plates/cards-bg.png';
import cardsFg from './plates/cards-fg.png';
import wreathBg from './plates/wreath-bg.png';
import porchshutBg from './plates/porchshut-bg.png';
import porchBg from './plates/porch-bg.png';
import gossipBg from './plates/gossip-bg.png';
import supperBg from './plates/supper-bg.png';
import supperFg from './plates/supper-fg.png';
import reopenBg from './plates/reopen-bg.png';
import sinkBg from './plates/sink-bg.png';
import sinkFg from './plates/sink-fg.png';
import counterBg from './plates/counter-bg.png';
import counterFg from './plates/counter-fg.png';
import gabiBg from './plates/gabi-bg.png';
import ulamPng from './plates/ulam.png';

type Words = {text: string; start: number; end: number}[];
type Layout = Record<string, {people: Partial<Record<Name, Box>>; spots?: Record<string, {x: number; y: number; size: number}>}>;
const L = {...(one as unknown as Layout), ...(two as unknown as Layout)};
const PLATE: Record<string, {bg: string; fg?: string}> = {
  hook: {bg: hookBg, fg: hookFg}, solo: {bg: soloBg}, letter: {bg: letterBg, fg: letterFg}, open: {bg: openBg, fg: openFg}, year: {bg: yearBg, fg: yearFg}, wide: {bg: wideBg, fg: wideFg}, shut: {bg: shutBg},
  write: {bg: writeBg, fg: writeFg}, wake: {bg: wakeBg}, coffee: {bg: coffeeBg, fg: coffeeFg}, cards: {bg: cardsBg, fg: cardsFg}, wreath: {bg: wreathBg}, porchshut: {bg: porchshutBg}, porch: {bg: porchBg},
  gossip: {bg: gossipBg}, supper: {bg: supperBg, fg: supperFg}, reopen: {bg: reopenBg}, sink: {bg: sinkBg, fg: sinkFg}, counter: {bg: counterBg, fg: counterFg}, gabi: {bg: gabiBg},
};
const WARM = '#ffb060', NIGHT = '#8090ff', DAY = '#ffd090';

const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: number, b: number, u: number) => a + (b - a) * ease(u);
const way = (a: Point, b: Point, u: number): Point => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
const box = (plate: string, name: Name): Box => L[plate === 'shut' ? 'struggle' : plate].people[name]!;
/** `as` borrows the place another character was measured for. */
const person = (plate: string, name: Name, face: Person['face'], more: Partial<Person> = {}, as: Name = name): Person => {
  const b = box(plate, as);
  return {who: name, face, box: plate === 'write' ? {...b, top: b.top - 260} : plate === 'sink' ? {...b, top: b.top - 130} : b, ...more};
};
const shot = (plate: string, people: Person[], more: Partial<Shot> = {}): Shot => {
  const p = ['wake', 'coffee', 'cards'].includes(plate) ? L[plate].spots!.photo : undefined;
  return {...PLATE[plate], people, ...(p && {behind: <image href={portrait()} x={p.x - p.size * .36} y={p.y - p.size * 1.02} width={p.size * .72} height={p.size * .94} preserveAspectRatio="xMidYMid slice" />}), ...more};
};
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Big = ({x, y, size, children, fill = '#fff'}: {x: number; y: number; size: number; children: string; fill?: string}) =>
  <text x={x} y={y} {...label} fontSize={size} fill={fill} stroke="#17121F" strokeWidth={size * .16} paintOrder="stroke">{children}</text>;
const Thing = ({src, x, y, w, h, turn = 0}: {src: string; x: number; y: number; w: number; h: number; turn?: number}) =>
  <image href={src} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${turn} ${x} ${y})`} />;
const Button = ({x, y, i, r = 30}: {x: number; y: number; i: number; r?: number}) => <g transform={`translate(${x} ${y})`}>
  <circle r={r} fill={P.BUTTONS[i % P.BUTTONS.length]} stroke="#17121F" strokeWidth="6" /><circle cx={-r * .25} r={r * .13} fill="#17121F" /><circle cx={r * .25} r={r * .13} fill="#17121F" /></g>;
const Spool = ({x, y}: {x: number; y: number}) => <g transform={`translate(${x} ${y})`} stroke="#17121F" strokeWidth="6"><rect x="-30" y="-36" width="60" height="72" rx="8" fill="#8A4AA8" />
  <path d="M-30 -16 h60 M-30 2 h60 M-30 20 h60" stroke="#5E2A7A" /><rect x="-38" y="-46" width="76" height="14" rx="6" fill="#B8823C" /><rect x="-38" y="32" width="76" height="14" rx="6" fill="#B8823C" /></g>;
/** A close look at a paper, with one line circled when it is named. */
const paper = (src: string, u: number, mark = 0) => <g>
  <rect x="0" y="0" width="1080" height="1920" fill="#160c06" opacity=".58" />
  <g transform={`translate(540 860) scale(${mix(.55, 1, u)}) rotate(-2)`}><image href={src} x="-370" y="-481" width="740" height="962" />
    {mark > 0 ? <ellipse cx="0" cy="124" rx="250" ry="64" fill="none" stroke="#D8222A" strokeWidth="16" strokeDasharray="1050" strokeDashoffset={1050 * (1 - ease(mark))} /> : null}
    <circle cx="-372" cy="40" r="46" fill="#1B1526" /><circle cx="372" cy="40" r="46" fill="#1B1526" /></g></g>;
/** Lola's picture, for the counter. */
const portrait = () => uri(draw('pilar', pose([{at: 0, face: 'happy', arms: 'lap'}], .4), 'warm', 'left')
  .replace('width="800" height="1200" viewBox="0 0 400 600">', 'width="480" height="640" viewBox="70 0 260 347" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="400" height="600" fill="#D8C4A0"/>'));

type Cut = {from: number; make: (t: number, u: number) => Shot};

function cuts(words: Words): Cut[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, '').replace(/^'/, '');
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const talk = (t: number) => {const w = words.find(x => t >= x.start - .02 && t < x.end); return w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 14)) : 0;};
  const laugh = (t: number, phase = 0): Partial<Person> => ({face: Math.floor((t + phase) * 6) % 4 ? 'laugh' : 'happy', dy: -Math.abs(Math.sin((t + phase) * 13)) * 9, tilt: Math.sin((t + phase) * 9) * 4});

  const tin: Person['hold'] = {l: {src: tinPng, w: 200, h: 200, dx: 66, dy: -20}};
  const remove = at('pero'), envelope = at('at', at('sinulid', remove)), letter = at('sulat'), apo = at('apo'), right = at('tama'), nights = at('tatlong', right), coffee = at('ako', nights), cards = at('si', coffee), selfie = at('si', cards + 1),
    lola2 = at('ang', selfie), land = at('pero', lola2), yours = at("sa'yo", land), unfold = at('binuklat'), title = at('titulo'), name = at('pangalan'), run = at('tumakbo'), kap = at('totoo'), news = at('kumalat'), knock = at('biglang'),
    ben = at('bunso'), riza = at('bunso', ben + .6), before = at('dati'), notout = at('hindi', before), plates = at('naglagay'), dish = at('paboritong'), eat = at('sumubo'), kuya = at('si', eat + .5), reopen = at('binuksan'),
    washer = at('si', reopen), server = at('si', washer + .5), tinback = at('at', server), woman = at('pero', tinback), hers = at('may', at('karinderya', woman)), claim = at('ako', hers), who = at('sino'), follow = at('i-follow');

  const six = [0, 1, 2, 3, 4, 5];
  const glow = L.open.spots!.glow;                      // the mouth of the tin on the table
  const mouth = {x: 540, y: glow.y - 20};
  const laid = (i: number): Point => [100 + (i % 3) * 92, 1215 + Math.floor(i / 3) * 92];
  /** A screen point in a character's drawing units. */
  const card = (b: Box, x: number, y: number): Point => [(x - b.left) / (b.width / 400), (y - b.top) / (b.width / 400)];
  const spot = (i: number): Point => {const p = L.supper.spots!['p' + i]; return [p.x, p.y - 20];};
  const ulam = () => <g>{[0, 1, 2].map(i => <Thing key={i} src={ulamPng} x={spot(i)[0]} y={spot(i)[1]} w={310} h={310} />)}</g>;

  return [
    // 1. Lata lang ang mana ko, kaya tinawanan nila ako.
    {from: 0, make: t => shot('hook', [
      person('hook', 'ben', 'laugh', {...laugh(t), rh: [384, 330], re: [330, 352]}),
      person('hook', 'riza', 'laugh', {...laugh(t, .23), lh: [16, 330], le: [70, 352]}),
      person('hook', 'christian', 'sad', {arms: 'hold', hold: tin, tilt: 8 * ease((t - at('tinawanan')) / .6)}),
    ], {tone: WARM, zoom: mix(1, 1.08, t / remove), fy: 800})},
    // 2. Pero tinanggal ko ang mga butones at sinulid...
    {from: remove, make: (t, u) => {
      const v = (t - remove - .4) / Math.max(1.5, envelope - remove - .6), gone = Math.max(0, Math.min(6, Math.floor(v * 7))), f = v * 7 - Math.floor(v * 7), moving = gone < 6 && v > 0;
      const hand: Point = moving ? [mix(mouth.x, laid(gone)[0], f), mix(mouth.y, laid(gone)[1], f) - Math.sin(f * Math.PI) * 120] : [mouth.x - 40, mouth.y - 40];
      return shot('open', [person('open', 'christian', 'think', {tilt: 5, over: {l: {to: card(box('open', 'christian'), ...hand)}}})], {tone: WARM, zoom: 1.04 + .05 * u, fy: 1200,
        front: <g>{six.filter(i => i >= gone).map(i => <Button key={i} x={mouth.x - 80 + (i % 3) * 80} y={mouth.y - 8 + (i % 2) * 24} i={i} />)}
          {six.filter(i => i < gone).map(i => i === 2 || i === 4 ? <Spool key={i} x={laid(i)[0]} y={laid(i)[1]} /> : <Button key={i} x={laid(i)[0]} y={laid(i)[1]} i={i} r={36} />)}
          {moving ? (gone === 2 || gone === 4 ? <Spool x={hand[0]} y={hand[1] + 40} /> : <Button x={hand[0]} y={hand[1] + 30} i={gone} r={36} />) : null}</g>});
    }},
    // 3. at may sobre sa ilalim.
    {from: envelope, make: t => {
      const v = (t - envelope - .3) / .9, b = box('open', 'christian'), y = mix(mouth.y + 20, mouth.y - 230, v);
      return shot('open', [person('open', 'christian', 'shocked', {over: {l: {to: card(b, mouth.x - 120, y)}, r: {to: card(b, mouth.x + 120, y)}}})], {tone: WARM, zoom: mix(1.1, 1.24, v), fy: 1150,
        front: <g><Thing src={P.ENVELOPE} x={mouth.x} y={y} w={260} h={182} turn={-4} />{six.map(i => <Button key={i} x={laid(i)[0]} y={laid(i)[1]} i={i} r={36} />)}</g>});
    }},
    // 4. Sulat ni Lola.
    {from: letter, make: (t, u) => {
      const open = ease((t - at('lola', letter) + .1) / .5);
      return shot('solo', [person('solo', 'christian', 'sad', {lh: way([150, 370], [112, 372], open), rh: way([250, 370], [288, 372], open), tear: ease((t - letter - .8) / 1),
        hold: {l: {src: open > .3 ? P.LETTER : P.ENVELOPE, w: open > .3 ? 150 : 140, h: open > .3 ? 195 : 98, dx: open > .3 ? 88 : 62, dy: -26}}})], {tone: WARM, zoom: mix(1.15, 1.3, u), fy: 900});
    }},
    // 5. Lola: "Apo, sa burol ko, alam kong ikaw ang hindi aalis sa tabi ko."
    {from: apo, make: (t, u) => shot('write', [person('write', 'pilar', t > at('hindi', apo) ? 'happy' : 'sad', {sit: true, talk: talk(t), tilt: 4,
      over: {r: {to: [262 + Math.sin(t * 11) * 9, 372 + Math.cos(t * 7) * 4], prop: {src: P.PEN, w: 30, h: 96, dy: -30, rot: 24}}, l: {to: [150, 376]}}})],
      {tone: NIGHT, dim: .88, zoom: mix(1.02, 1.14, u), fy: 850})},
    // 6. Tama siya. Tatlong gabi akong nagbantay sa kabaong niya.
    {from: right, make: t => {
      const each = Math.max(.6, (coffee - nights) / 3), n = t < nights ? 0 : Math.min(2, Math.floor((t - nights) / each));
      return shot('wake', [person('wake', 'christian', n === 2 ? 'sleep' : 'sad', {arms: 'hold', tilt: 6 + n * 4, dy: n * 8})], {tone: NIGHT, dim: .9 - n * .06, zoom: mix(1, 1.12, (t - right) / (coffee - right)), fx: 600, fy: 1000,
        screen: <g><rect x="0" y="0" width="1080" height="1920" fill="#141640" opacity={n * .13} />
          <rect x="300" y="150" width="480" height="110" rx="55" fill="#141228" opacity=".88" /><circle cx="370" cy="205" r="30" fill="#FFE9A0" /><circle cx="384" cy="195" r="26" fill="#141228" />
          <Big x={590} y={226} size={52}>{['UNANG GABI', 'IKALAWA', 'IKATLO'][n]}</Big></g>});
    }},
    // 7. Ako ang nagtimpla ng kape sa mga nakiramay.
    {from: coffee, make: (t, u) => {
      const pour = ease((t - coffee - .3) / .5), give = ease((t - at('sa', coffee)) / .6), tip = pour * (1 - give);
      return shot('coffee', [
        person('coffee', 'christian', 'happy', {tilt: 3, over: {l: {to: way([160, 372], [250, 362], tip), prop: {src: P.CUP, w: 62, h: 62, dy: -6, dx: 14}}, r: {to: way([300, 340], [318, 286], tip), prop: {src: P.THERMOS, w: 96, h: 136, dy: -10, dx: 8, rot: -52 * tip}}}}),
        person('coffee', 'ale', give > .5 ? 'happy' : 'sad', {over: give > .5 ? {l: {to: [140, 340], prop: {src: P.CUP, w: 62, h: 62, dy: -16}}} : undefined, tilt: -4 * give}),
      ], {tone: WARM, zoom: mix(1.04, 1.12, u), fy: 1150, front: tip > .8 ? (() => {
        const b = box('coffee', 'christian'), k = b.width / 400, x = b.left + 268 * k, y = b.top + 316 * k;
        return <path d={`M${x + 8 * k} ${y - 26 * k} Q${x - 6 * k} ${y} ${x + 4 * k} ${b.top + 352 * k}`} fill="none" stroke="#6A3A1A" strokeWidth={7 * k} strokeLinecap="round" />;
      })() : null});
    }},
    // 8. Si Kuya Ben, naglaro ng baraha.
    {from: cards, make: (t, u) => {
      const beat = ((t - cards) * 2.2) % 1, down = beat < .55 ? ease(beat / .55) : 1 - ease((beat - .55) / .45);
      return shot('cards', [
        person('cards', 'ben', beat > .5 ? 'laugh' : 'smug', {over: {l: {to: [130, 340], prop: {src: P.FAN, w: 110, h: 84, dy: -30}}, r: {to: way([306, 250], [286, 372], down), prop: {src: P.CARD, w: 44, h: 60, dy: -26, rot: -20 + 24 * down}}}}),
        person('cards', 'suki', beat > .5 ? 'shocked' : 'think', {over: {l: {to: [190, 350], prop: {src: P.FAN, w: 110, h: 84, dy: -30}}}}),
      ], {tone: WARM, zoom: mix(1.04, 1.14, u), fy: 1100, front: beat > .5 && beat < .8 ? <Big x={470} y={1010} size={80} fill="#FFD92E">PAK!</Big> : null});
    }},
    // 9. Si Ate Riza, nag-selfie sa mga bulaklak.
    {from: selfie, make: (t, u) => {
      const snap = at('bulaklak', selfie), flash = t > snap ? Math.exp(-(t - snap) * 6) : 0;
      return shot('wreath', [person('wreath', 'riza', 'smug', {rh: [352, 236], re: [352, 320], lh: [96, 262], le: [66, 360], tilt: -8, hold: {r: {src: P.PHONE, w: 62, h: 112, dy: -30, rot: 14}}})],
        {tone: WARM, zoom: mix(1.02, 1.1, u), fy: 850, screen: <g><rect x="0" y="0" width="1080" height="1920" fill="#fff" opacity={flash} /></g>});
    }},
    // 10. Lola: "Ang karinderya, sa Kuya mo. Pero ang lupang kinatatayuan nito... sa'yo."
    {from: lola2, make: (t, u) => shot('write', [person('write', 'pilar', 'happy', {sit: true, talk: talk(t), over: {l: {to: [150, 376]}, r: {to: [262, 372], prop: {src: P.PEN, w: 30, h: 96, dy: -30, rot: 24}}}})], {tone: NIGHT, dim: .9, zoom: mix(1.1, 1.18, u), fy: 850})},
    {from: land, make: (t, u) => shot('shut', [], {tone: DAY, zoom: mix(1, 1.12, u), fy: 1300,
      screen: <g><ellipse cx="540" cy="1530" rx={mix(120, 500, (t - land) / .8)} ry={mix(40, 190, (t - land) / .8)} fill="#FFD92E" fillOpacity=".3" stroke="#FFD92E" strokeWidth="14" />
        <Big x={540} y={1550} size={110} fill="#FFD92E">ANG LUPA</Big></g>})},
    {from: yours, make: (t, u) => shot('write', [person('write', 'pilar', 'happy', {sit: true, talk: talk(t), over: {r: {to: [216, 326]}, l: {to: [150, 376]}}})], {tone: WARM, zoom: mix(1.3, 1.45, u), fy: 800})},
    // 11. Binuklat ko ang papel. Titulo ng lupa. Pangalan ko ang nakasulat!
    {from: unfold, make: t => {
      const v = ease((t - unfold - .2) / .8);
      return shot('solo', [person('solo', 'christian', 'think', {lh: way([170, 372], [104, 370], v), rh: way([230, 372], [296, 370], v), hold: {l: {src: P.TITLE, w: mix(80, 176, v), h: 228, dx: mix(30, 96, v), dy: -34}}})], {tone: WARM, zoom: 1.2, fy: 900});
    }},
    {from: title, make: t => shot('solo', [person('solo', 'christian', 'shocked', {arms: 'hold'})], {tone: WARM, screen: paper(P.TITLE, (t - title) / .4)})},
    {from: name, make: t => shot('solo', [person('solo', 'christian', 'shocked', {arms: 'hold'})], {tone: WARM, screen: paper(P.TITLE, 1, (t - name - .15) / .7)})},
    // 12. Tumakbo ako kay Kapitan.
    {from: run, make: t => {
      const v = (t - run) / (kap - run);
      return shot('shut', [person('shut', 'christian', 'sweat', {walk: (t - run) * 4.6, dx: 260 - 880 * v, hold: {l: {src: P.TITLE, w: 66, h: 86, dy: -20, rot: -12}}})],
        {tone: DAY, dim: .96, middle: <g stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".7">{[0, 1, 2].map(i => <path key={i} d={`M${980 - 700 * v + i * 20} ${1080 + i * 130} h${90 + i * 20}`} />)}</g>,
          screen: <Big x={540} y={260} size={64}>PAPUNTA KAY KAPITAN</Big>});
    }},
    // 13. Kapitan: "Totoo 'yan, iho. Sa'yo ang lupa."
    {from: kap, make: (t, u) => {
      const nod = at('iho', kap);
      return shot('letter', [person('letter', 'kapitan', t > at("sa'yo", kap) ? 'happy' : 'think', {talk: talk(t), dy: t > nod && t < nod + .7 ? Math.abs(Math.sin((t - nod) * 9)) * 10 : 0,
        lh: [124, 372], rh: [276, 372], le: [86, 366], re: [314, 366], hold: {l: {src: P.TITLE, w: 120, h: 156, dx: 76, dy: -46, rot: -2}}})], {tone: WARM, zoom: mix(1.02, 1.12, u), fy: 800});
    }},
    // 14. Kumalat ang balita. Biglang may kumatok.
    {from: news, make: (t, u) => shot('gossip', [
      person('gossip', 'suki', 'shocked', {tilt: 12, rh: [300, 258], re: [330, 350]}),
      person('gossip', 'ale', Math.floor(t * 3) % 2 ? 'shocked' : 'think', {tilt: -12, lh: [128, 262], le: [80, 350], talk: .2 + .6 * Math.abs(Math.sin(t * 12))}),
    ], {tone: DAY, zoom: mix(1, 1.1, u), fy: 900, screen: <g transform={`translate(540 420) scale(${ease((t - news) / .3)})`}><ellipse rx="400" ry="150" fill="#FBF8EE" stroke="#17121F" strokeWidth="11" /><text y="22" {...label} fontSize="52" fill="#8A1A1A">SA KANYA ANG LUPA!</text></g>})},
    {from: knock, make: t => {
      const first = at('kumatok', knock), hit = t > first - .1 && ((t - first) * 3.2 + 1) % 1 < .3;
      return shot('porchshut', [
        person('porchshut', 'ben', 'happy', {dx: 90, rh: hit ? [300, 236] : [322, 262], re: [330, 340]}),
        person('porchshut', 'riza', 'happy', {tilt: Math.sin(t * 3) * 3, arms: 'hold'}),
      ], {tone: DAY, zoom: hit ? 1.035 : 1.02, fy: 900, screen: t > first - .1 ? <g><Big x={300 + (hit ? -8 : 0)} y={620} size={130} fill="#FFD92E">TOK!</Big>{t > first + .25 ? <Big x={760} y={470} size={130} fill="#FFD92E">TOK!</Big> : null}</g> : null});
    }},
    // 15. Ben: "Bunso! May dala akong prutas!"
    {from: ben, make: (t, u) => shot('porch', [
      person('porch', 'riza', 'smug', {dim: .8}),
      person('porch', 'ben', 'happy', {talk: talk(t), dy: -8 * Math.abs(Math.sin(t * 6)), lh: way([130, 380], [128, 318], (t - ben) / .5), rh: way([270, 380], [272, 318], (t - ben) / .5), hold: {l: {src: P.BASKET, w: 196, h: 150, dx: 72, dy: -6}}}),
    ], {tone: DAY, zoom: mix(1.3, 1.42, u), fx: 360, fy: 1000})},
    // 16. Riza: "Bunso, miss na miss kita! May cake ako!"
    {from: riza, make: (t, u) => {
      const cake = t > at('may', riza) - .2;
      return shot('porch', [
        person('porch', 'ben', 'happy', {dim: .8, arms: 'hold', hold: {l: {src: P.BASKET, w: 176, h: 136, dx: 66, dy: -10}}}),
        person('porch', 'riza', 'laugh', {talk: talk(t), tilt: Math.sin(t * 7) * 5, ...(cake ? {lh: [128, 326], rh: [272, 326], le: [86, 360], re: [314, 360], hold: {l: {src: P.CAKE, w: 190, h: 147, dx: 72, dy: -34}}}
          : {lh: [34, 292], rh: [366, 292], le: [80, 340], re: [320, 340]})}),
      ], {tone: DAY, zoom: mix(1.3, 1.42, u), fx: 720, fy: 1000});
    }},
    // 17. Dati, ni isang tawag, wala.
    {from: before, make: t => {
      const page = Math.max(0, Math.min(11, Math.floor((t - before) * 6))), none = at('wala', before);
      return shot('year', [person('year', 'christian', 'sad', {lh: [150, 366], le: [92, 376], hold: {l: {src: P.PHONE, w: 64, h: 115, dx: 8, dy: -30, rot: -6}}, tilt: 7})], {tone: NIGHT, dim: .86, zoom: 1.12, fx: 380, fy: 1100,
        screen: <g><g transform="translate(790 560) rotate(4)"><rect x="-190" y="-170" width="380" height="350" rx="24" fill="#FBF8EE" stroke="#17121F" strokeWidth="10" /><rect x="-190" y="-170" width="380" height="90" rx="24" fill="#C8382A" />
          <text y="-106" {...label} fontSize="52" fill="#fff">{['ENE', 'PEB', 'MAR', 'ABR', 'MAY', 'HUN', 'HUL', 'AGO', 'SET', 'OKT', 'NOB', 'DIS'][page]}</text><text y="96" {...label} fontSize="140" fill="#17121F">{page + 1}</text></g>
          {t > none - .1 ? <g transform={`translate(300 420) scale(${ease((t - none + .1) / .2)})`}><rect x="-250" y="-110" width="500" height="200" rx="34" fill="#17121F" opacity=".92" /><text y="-10" {...label} fontSize="72" fill="#fff">TAWAG: 0</text><text y="56" {...label} fontSize="28" fill="#9a9ab8">walang missed call</text></g> : null}</g>});
    }},
    // 18. Hindi ko sila pinalayas. Naglagay ako ng tatlong plato sa mesa.
    {from: notout, make: t => shot('supper', [
      person('supper', 'ben', 'sweat', {arms: 'hold'}), person('supper', 'riza', 'sweat', {arms: 'hold'}),
      person('supper', 'christian', 'happy', {rh: [342 + Math.sin(t * 8) * 26, 262], re: [340, 350], lh: [70, 330], le: [80, 372]}),
    ], {tone: WARM, zoom: 1.02, fy: 1100})},
    {from: plates, make: t => {
      const each = Math.max(.4, (dish - plates - .3) / 3), n = Math.max(0, Math.min(2, Math.floor((t - plates) / each))), v = ease(((t - plates) / each - n) / .7);
      const hand = way([540, 1000], spot(n), v);
      return shot('supper', [
        person('supper', 'ben', 'think', {arms: 'hold'}), person('supper', 'riza', 'think', {arms: 'hold'}),
        person('supper', 'christian', 'happy', {tilt: (n - 1) * 5, over: {[n === 2 ? 'r' : 'l']: {to: card(box('supper', 'christian'), ...hand)}}}),
      ], {tone: WARM, zoom: 1.02, fy: 1100, front: <g>{[0, 1, 2].filter(i => i <= n).map(i => {const p = i < n || v >= 1 ? spot(i) : hand; return <Thing key={i} src={ulamPng} x={p[0]} y={p[1]} w={310} h={310} />;})}</g>});
    }},
    // 19. Christian: "Paboritong ulam ni Lola 'to. Kain muna tayo."
    {from: dish, make: (t, u) => shot('supper', [
      person('supper', 'ben', 'sad', {arms: 'hold', dim: .85}), person('supper', 'riza', 'sad', {arms: 'hold', dim: .85}),
      person('supper', 'christian', 'happy', {talk: talk(t), lh: [106, 340], rh: [294, 340], le: [80, 360], re: [320, 360]}),
    ], {tone: WARM, zoom: mix(1.14, 1.24, u), fy: 1000, front: ulam()})},
    // 20. Sumubo si Ate... at umiyak.
    {from: eat, make: (t, u) => {
      const up = ease((t - eat) / .6), cry = at('umiyak', eat);
      return shot('supper', [
        person('supper', 'ben', 'sad', {arms: 'hold'}), person('supper', 'christian', 'sad', {arms: 'hold'}),
        person('supper', 'riza', t > cry ? 'sad' : up > .8 ? 'shocked' : 'happy', {rh: way([282, 420], [218, 262], up), re: [330, 350], tear: t > cry ? ((t - cry) * .8) % 1 : undefined, tilt: t > cry ? 8 : 0,
          hold: {r: {src: P.SPOON, w: 44, h: 72, dy: -18, rot: -40 * up}}}),
      ], {tone: WARM, zoom: mix(1.45, 1.55, u), fx: 830, fy: 1000, front: ulam()});
    }},
    //     Si Kuya, hindi makatingin.
    {from: kuya, make: (t, u) => {
      const v = ease((t - kuya - .2) / .8);
      return shot('supper', [
        person('supper', 'riza', 'sad', {arms: 'hold', dim: .7}), person('supper', 'christian', 'sad', {arms: 'hold', dim: .7}),
        person('supper', 'ben', 'sad', {arms: 'lap', tilt: -16 * v, dy: 26 * v}),
      ], {tone: NIGHT, zoom: mix(1.45, 1.6, u), fx: 250, fy: 1000, front: ulam()});
    }},
    // 21. Binuksan ko ulit ang karinderya.
    {from: reopen, make: t => {
      const v = ease((t - reopen - .25) / 1.1), edge = mix(1500, 700, v);
      return shot('reopen', [person('reopen', 'christian', 'happy', {lh: way([120, 330], [96, 200], v), rh: way([280, 330], [304, 200], v), le: [60, 290], re: [340, 290]})], {tone: DAY, zoom: mix(1, 1.08, (t - reopen) / 2), fy: 900,
        behind: v < 1 ? <g><clipPath id="shutter"><rect x="120" y="690" width="840" height={Math.max(0, edge - 690)} /></clipPath><g clipPath="url(#shutter)"><rect x="120" y="690" width="840" height="900" fill="#8d96a0" />
          {Array.from({length: 26}, (_, i) => <path key={i} d={`M120 ${edge - i * 44} h840`} stroke="#4a5058" strokeWidth="9" />)}</g><rect x="120" y={edge - 16} width="840" height="24" fill="#c8a23a" stroke="#17121F" strokeWidth="6" /></g> : null,
        screen: v >= 1 ? <g transform={`translate(540 260) scale(${ease((t - reopen - 1.35) / .25)})`}><rect x="-300" y="-90" width="600" height="160" rx="30" fill="#2E8A4A" stroke="#17121F" strokeWidth="12" /><text y="22" {...label} fontSize="76" fill="#fff">BUKAS NA!</text></g> : null});
    }},
    // 22. Si Kuya, tagahugas ng pinggan.
    {from: washer, make: (t, u) => shot('sink', [person('sink', 'ben', 'sweat', {tilt: 5, over: {l: {to: [150, 326], prop: {src: P.PLATE, w: 92, h: 58, dx: 34, grip: false}}, r: {to: [196 + Math.cos(t * 9) * 24, 322 + Math.sin(t * 9) * 16], prop: {src: P.SPONGE, w: 62, h: 44, grip: false}}}})],
      {tone: WARM, zoom: mix(1.06, 1.16, u), fy: 1150, front: <g>{[0, 1, 2, 3, 4, 5, 6].map(i => {const v = (t * .7 + i * .143) % 1; return <circle key={i} cx={420 + (i * 97) % 280} cy={1260 - v * 330} r={14 + (i % 3) * 9} fill="#fff" opacity={.75 * (1 - v)} stroke="#8FD6FA" strokeWidth="4" />;})}</g>})},
    //     Si Ate, tagasilbi.
    {from: server, make: t => {
      const v = (t - server) / Math.max(1.2, tinback - server);
      return shot('wide', [
        person('wide', 'suki', 'happy', {sit: true, arms: 'cup'}), person('wide', 'ale', 'happy', {sit: true, arms: 'hold'}),
        person('wide', 'riza', 'sweat', {walk: v < .7 ? t * 2.4 : undefined, dx: mix(200, -90, v / .7), lh: [106, 344], rh: [294, 344], le: [80, 380], re: [320, 380], hold: {l: {src: P.TRAY, w: 228, h: 92, dx: 94, dy: -22}}}, 'christian'),
      ], {tone: WARM, zoom: mix(1.1, 1.22, v), fy: 1100});
    }},
    // 23. At ang lata? Nasa tabi ng litrato ni Lola.
    {from: tinback, make: t => {
      const v = ease((t - at('nasa', tinback)) / 1), top = L.counter.spots!.top, photo = L.counter.spots!.photo;
      const x = top.x + 30, y = mix(top.y - 420, top.y - 90, v);
      return shot('counter', [person('counter', 'christian', 'happy', {tilt: -6 * v, over: {l: {to: card(box('counter', 'christian'), x + 130, y + 20)}}})], {tone: WARM, zoom: mix(1.05, 1.22, (t - tinback) / 3), fx: 480, fy: 1150,
        front: <g><image href={portrait()} x={photo.x - photo.size * .34} y={photo.y - photo.size * .98} width={photo.size * .68} height={photo.size * .9} preserveAspectRatio="xMidYMid slice" /><Thing src={tinPng} x={x} y={y} w={340} h={340} /></g>});
    }},
    // 24. Pero kinagabihan, may babaeng dumating sa karinderya.
    {from: woman, make: t => {
      const v = (t - woman - .5) / Math.max(1.5, hers - woman - .8);
      return shot('gabi', [
        person('gabi', 'christian', v > .5 ? 'shocked' : 'happy', {tilt: 4 * ease(v)}),
        person('gabi', 'apo', 'think', {walk: v < 1 ? t * 2.2 : undefined, dx: mix(560, 0, v), dim: .5 + .42 * ease(v)}),
      ], {tone: NIGHT, dim: .88, zoom: mix(1, 1.08, v), fx: 620, fy: 1000});
    }},
    // 25. May dala siyang lata... kaparehong-kapareho ng akin.
    {from: hers, make: (t, u) => {
      const up = ease((t - hers - .1) / .6), mine = ease((t - at('kaparehong-kapareho', hers)) / .6);
      return shot('gabi', [
        person('gabi', 'christian', 'shocked', mine > 0 ? {lh: way([120, 420], [170, 340], mine), rh: way([280, 420], [300, 340], mine), hold: {r: {src: tinPng, w: 190, h: 190, dx: -40, dy: -20}}} : {}),
        person('gabi', 'apo', 'think', {lh: way([150, 420], [100, 340], up), rh: way([250, 420], [230, 340], up), hold: {l: {src: tinPng, w: 190, h: 190, dx: 40, dy: -20}}}),
      ], {tone: NIGHT, dim: .92, zoom: mix(1.18, 1.32, u), fy: 1050});
    }},
    // 26. "Ako ang unang apo ni Lola. At akin ang lupang 'to."
    {from: claim, make: (t, u) => {
      const point = t > at('at', claim);
      return shot('gabi', [
        person('gabi', 'christian', 'shocked', {arms: 'hold', dim: .6, blur: 3}),
        person('gabi', 'apo', point ? 'smug' : 'think', {talk: talk(t), ...(point ? {rh: [320, 440], re: [330, 370], lh: [180, 300], le: [100, 370]} : {rh: [220, 340], re: [320, 372]})}),
      ], {tone: NIGHT, zoom: mix(1.5, 1.66, u), fx: 790, fy: 1000});
    }},
    // 27. Sino kaya siya? I-follow mo ako para sa Part 3!
    {from: who, make: t => shot('gabi', [
      person('gabi', 'christian', t < follow ? 'shocked' : 'happy', {talk: talk(t), ...(t < follow ? {lh: [112, 352], rh: [288, 352], le: [80, 390], re: [320, 390], hold: {l: {src: tinPng, w: 140, h: 140, dx: 30, dy: -40}, r: {src: tinPng, w: 140, h: 140, dx: -30, dy: -40}}} : {rh: [268, 500], re: [330, 390], lh: [80, 250], le: [66, 340]})}),
    ], {tone: NIGHT, dim: .95, zoom: 1.4, fx: 345, fy: 900,
      screen: t > follow ? <g transform={`translate(540 250) scale(${ease((t - follow - .1) / .22)})`}><rect x="-300" y="-105" width="600" height="190" rx="36" fill="#FFD92E" stroke="#17121F" strokeWidth="14" /><text y="40" {...label} fontSize="120" fill="#17121F">PART 3</text></g> : null})},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  let i = 0;
  while (list[i + 1] && now >= list[i + 1].from) i++;
  const cut = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.4;
  return <Stage s={cut.make(now, Math.max(0, Math.min(1, (now - cut.from) / (end - cut.from))))} t={now} />;
}
