// Ang Tahian ni Lola, Part 1: every line is acted, and every shot has its own camera. Each shot begins on a spoken word.
import React from 'react';
import {Stage, uri} from '../lata2/stage.tsx';
import type {Shot, Person, Box} from '../lata2/stage.tsx';
import type {Name} from '../lata/cast.tsx';
import * as P from '../lata2/props.ts';
import all from './plates/layout.json';
import stitchBg from './plates/t_stitch-bg.png';
import highBg from './plates/t_high-bg.png';
import phoneBg from './plates/t_phone-bg.png';
import phoneFg from './plates/t_phone-fg.png';
import lowBg from './plates/t_low-bg.png';
import lowFg from './plates/t_low-fg.png';
import needleBg from './plates/t_needle-bg.png';
import drawerBg from './plates/t_drawer-bg.png';
import flatBg from './plates/t_flat-bg.png';
import nameBg from './plates/t_name-bg.png';
import name2Bg from './plates/t_name2-bg.png';
import name3Bg from './plates/t_name3-bg.png';
import nblurBg from './plates/t_nanay_blur-bg.png';
import nanayBg from './plates/t_nanay-bg.png';
import fanBg from './plates/t_fan-bg.png';
import threadBg from './plates/t_thread-bg.png';
import doorBg from './plates/t_door-bg.png';
import twoBg from './plates/t_two-bg.png';
import wideBg from './plates/t_wide-bg.png';
import aerialBg from './plates/e_aerial-bg.png';
import frontBg from './plates/e_front-bg.png';
import fopenBg from './plates/e_front_open-bg.png';
import twoOpenBg from './plates/t_two_open-bg.png';
import slamBg from './plates/t_slam-bg.png';

type Words = {text: string; start: number; end: number}[];
type Layout = Record<string, {people: Partial<Record<Name, Box>>; spots?: Record<string, {x: number; y: number; size: number}>}>;
const L = all as unknown as Layout;
const PLATE: Record<string, {bg: string; fg?: string}> = {
  stitch: {bg: stitchBg}, high: {bg: highBg}, phone: {bg: phoneBg, fg: phoneFg}, low: {bg: lowBg, fg: lowFg}, needle: {bg: needleBg}, drawer: {bg: drawerBg}, flat: {bg: flatBg},
  name: {bg: nameBg}, name2: {bg: name2Bg}, name3: {bg: name3Bg}, nblur: {bg: nblurBg}, nanay: {bg: nanayBg}, fan: {bg: fanBg}, thread: {bg: threadBg}, door: {bg: doorBg}, two: {bg: twoBg}, wide: {bg: wideBg}, aerial: {bg: aerialBg}, front: {bg: frontBg}, fopen: {bg: fopenBg}, twoopen: {bg: twoOpenBg}, slam: {bg: slamBg},
};
const INK = '#17121F';
const OLD = 'sepia(.7) saturate(.8) contrast(1.05)';
const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: number, b: number, u: number) => a + (b - a) * ease(u);
const KEY: Record<string, string> = {aerial: 'e_aerial', front: 'e_front', fopen: 'e_front_open', twoopen: 't_two_open'};
const box = (plate: string, name: Name): Box => L[KEY[plate] ?? 't_' + plate].people[name]!;
const person = (plate: string, name: Name, face: Person['face'], more: Partial<Person> = {}): Person => ({who: name, face, box: box(plate, name), ...more});
const shot = (plate: string, people: Person[], more: Partial<Shot> = {}): Shot => ({...PLATE[plate], people, ...more});
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Big = ({x, y, size, children, fill = '#fff'}: {x: number; y: number; size: number; children: string; fill?: string}) =>
  <text x={x} y={y} {...label} fontSize={size} fill={fill} stroke={INK} strokeWidth={size * .16} paintOrder="stroke">{children}</text>;
const finger = (x: number, y: number, rx: number, ry: number, turn = 0) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1B1526" transform={`rotate(${turn} ${x} ${y})`} />;
const dim = (a: number) => <rect x="0" y="0" width="1080" height="1920" fill="#0a0604" opacity={a} />;
const motes = (t: number) => <g fill="#FFE2A8">{Array.from({length: 18}, (_, i) => {
  const x = (i * 211 + t * 12 * (1 + i % 3)) % 1100, y = 1900 - ((i * 337 + t * 22 * (1 + i % 2)) % 1700);
  return <circle key={i} cx={x} cy={y} r={3 + i % 3} opacity={.12 + .1 * Math.sin(t * 1.5 + i)} />;})}</g>;
const defs = <defs><radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0a0604" stopOpacity=".6" /></radialGradient></defs>;
const vignette = <rect x="0" y="0" width="1080" height="1920" fill="url(#vg)" opacity=".55" />;
/** An envelope for a hand to hold, sewn shut. */
const env = (name: string) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="130" viewBox="0 0 200 130"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="6" y="6" width="188" height="118" rx="5" fill="#EFE2C0"/><path d="M8 8 L100 66 L192 8" fill="#E4D4AA"/></g><path d="M20 24 H180" stroke="#C8202C" stroke-width="4" stroke-dasharray="9 6"/><text x="100" y="104" text-anchor="middle" font-family="Arial Black" font-weight="900" font-size="22" fill="#3a2418">${name}</text></svg>`);
/** The old photograph: a small girl reaching up to a hand that is letting go. */
const photo = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360"><rect x="4" y="4" width="292" height="352" fill="#EAD9B0" stroke="${INK}" stroke-width="7"/><rect x="24" y="24" width="252" height="270" fill="#C8B080"/>
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M96 296 L112 190 L156 190 L176 296 Z" fill="#8A7A9A"/><circle cx="134" cy="160" r="30" fill="#B58458"/><path d="M104 140 Q134 110 164 140 Q150 128 134 130 Q116 128 104 140" fill="#1C1216"/><path d="M158 200 Q196 170 206 120" fill="none" stroke-width="12"/><circle cx="208" cy="112" r="11" fill="#B58458"/>
<path d="M290 24 Q250 60 232 76" fill="none" stroke-width="14" stroke="#9A6A44"/><ellipse cx="222" cy="86" rx="20" ry="14" fill="#B58458" transform="rotate(-35 222 86)"/><path d="M206 74 l-14 -10 M212 66 l-8 -14 M222 64 l0 -16 M234 70 l8 -12" fill="none" stroke-width="7"/></g>
<text x="150" y="330" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="22" fill="#5a4630">Bukana, 1998</text></svg>`);

/** Zoom so the point (fx, fy) of the picture lands at (tx, ty). */
const aim = (z: number, fx: number, fy: number, tx = 540, ty = 960) => ({zoom: z, fx: z <= 1.001 ? tx : Math.max(0, Math.min(1080, (tx - z * fx) / (1 - z))), fy: z <= 1.001 ? ty : Math.max(0, Math.min(1920, (ty - z * fy) / (1 - z)))});

type Cut = {from: number; make: (t: number, u: number) => Shot};

function cuts(words: Words): Cut[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/^'/, '');
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const talk = (t: number) => {const w = words.find(x => t >= x.start - .02 && t < x.end); return w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 14)) : 0;};
  const sulat = at('sulat'), noSend = at('walang'), after = at('pagkatapos'), years = at('sampung'), dubai = at('dubai'), notMet = at('hindi', dubai), corner = at('nasa'), dust = at('walang', corner),
    stitched = at('parang'), opened = at('binuksan'), inside = at('sa', opened + .5), count = at('dalawampung', inside), notGlued = at('hindi', count), sewn = at('tinahi', notGlued),
    each = at('bawat'), ramon = at('ramon', each), pasing = at('aling'), kapitan = at('kapitan'), one = at('isa', kapitan), mother = at('nanay', one), left = at('umalis'), noStamp = at('walang', left),
    seal = at('selyo'), postmark = at('tatak'), never = at('kailanman'), took = at('kinuha'), forRamon = at('para', took), touched = at('hinawakan'), knock = at('may', touched),
    knocked = at('kumatok'), him = at('si', knocked), saw = at('nakita'), pale = at('namutla'), giveBack = at('ibalik'), what = at('ano', giveBack), follow = at('i-follow');
  const dino = (plate: string, face: Person['face'], more: Partial<Person> = {}) => person(plate, 'dino', face, more);
  const lit = (s: Shot, t: number, extra: React.ReactNode = null): Shot => ({...s, screen: <g>{defs}{motes(t)}{extra}{vignette}</g>});

  return [
    // 1. Dalawampung sulat ang iniwan ni Lola. The stitched mouth of an envelope, then the camera backs away.
    {from: 0, make: (t, u) => lit(shot('stitch', [], {zoom: mix(2.4, 1.0, (t - .2) / 3.2), fx: 540, fy: 1100}), t,
      <g><Big x={540} y={360} size={150} fill="#FFD92E">{t < sulat ? '20' : '20 SULAT'}</Big>{t >= noSend && <Big x={540} y={1500} size={96} fill="#FF6A5A">WALANG NAIPADALA</Big>}</g>)},
    // 2. Pagkatapos ng libing: high wide, Dino tiny in the big room.
    {from: after, make: (t, u) => lit(shot('high', [dino('high', 'sad', {tilt: -1})], {zoom: mix(1, 1.06, u), fx: 540, fy: 1100}), t)},
    // 3. Sampung taon sa Dubai: Dino with the phone, spools soft in front.
    {from: years, make: (t, u) => lit(shot('phone', [dino('phone', t > notMet ? 'sad' : 'think', {arms: 'hold', tear: t > notMet + 1 ? ease((t - notMet - 1) / 1.2) : undefined,
      hold: {r: {src: P.PHONE, w: 78, h: 140, dy: -10}}, rh: [270, 300], re: [300, 350]})], {zoom: mix(1, 1.12, u), fx: 700, fy: 1100}), t,
      t >= notMet - .4 ? <g transform={`translate(540 520) scale(${ease((t - notMet + .4) / .35)})`}><rect x="-330" y="-90" width="660" height="180" rx="30" fill="#23232E" stroke="#8FD6FA" strokeWidth="8" /><text y="-12" {...label} fontSize="50" fill="#8FD6FA">LOLA</text><text y="50" {...label} fontSize="56" fill="#FF6A5A">14 MISSED CALLS</text></g>
        : <Big x={540} y={500} size={120} fill="#FFD92E">DUBAI</Big>)},
    // 4. Ang lumang makinang panahi: low from the floor, the machine looms.
    {from: corner, make: (t, u) => lit(shot('low', [], {zoom: mix(1, 1.08, u), fx: 400, fy: 1000}), t, t >= dust ? <Big x={540} y={380} size={96} fill="#fff">WALANG ALIKABOK</Big> : null)},
    // 5. Parang tinahi niya hanggang sa huling araw: the one slow push-in, on the needle.
    {from: stitched, make: (t, u) => lit(shot('needle', [], {zoom: mix(1, 1.55, u), fx: 500, fy: 1000}), t)},
    // 6. Binuksan ko ang maliit na drawer: top-down.
    {from: opened, make: (t, u) => lit(shot('drawer', [], {zoom: mix(1, 1.06, u), fx: 540, fy: 960}), t,
      null)},
    // 7. Dalawampung sobre: flat lay.
    {from: inside, make: (t, u) => lit(shot('flat', [], {zoom: mix(1.05, 1.0, u)}), t, t >= count ? <Big x={540} y={330} size={130} fill="#FFD92E">20 SOBRE</Big> : null)},
    //    Hindi dinikit. Tinahi: macro on the stitching.
    {from: notGlued, make: (t, u) => lit(shot('stitch', [], {zoom: mix(1.0, 1.4, u), fx: 540, fy: 1100}), t, <Big x={540} y={380} size={t < sewn ? 100 : 150} fill={t < sewn ? '#fff' : '#FF6A5A'}>{t < sewn ? 'HINDI DINIKIT' : 'TINAHI'}</Big>)},
    // 8. Bawat isa, may pangalan: one name at a time.
    {from: each, make: (t, u) => lit(shot(t >= kapitan ? 'name3' : t >= pasing ? 'name2' : 'name', [], {zoom: mix(1, 1.08, (t - (t >= kapitan ? kapitan : t >= pasing ? pasing : each)) / 2), fx: 540, fy: 1040}), t,
      t >= ramon ? <Big x={540} y={380} size={t >= kapitan ? 130 : t >= pasing ? 110 : 140} fill="#FFD92E">{t >= kapitan ? 'KAPITAN' : t >= pasing ? 'ALING PASING' : 'RAMON'}</Big> : null)},
    // 9. At isa... para sa Nanay ko: rack focus.
    {from: one, make: (t, u) => lit(shot('nblur', [], {zoom: mix(1, 1.05, u), fx: 540, fy: 1000, screen: undefined}), t,
      <g><image href={nanayBg} x="0" y="0" width="1080" height="1920" opacity={ease((t - mother + .5) / .9)} />{t >= mother && <Big x={540} y={380} size={140} fill="#FFD92E">NANAY</Big>}</g>)},
    // 10. Ang Nanay kong umalis: the old photograph.
    {from: at('ang', mother), make: (t, u) => ({...shot('flat', [], {zoom: 1, filter: OLD}), screen: <g>{dim(.75)}
      <g transform={`translate(540 940) rotate(${mix(-6, -2, u)}) scale(${mix(1.35, 1.75, u)})`}><image href={photo} x="-150" y="-180" width="300" height="360" /></g>
      <Big x={540} y={330} size={100} fill="#fff">{t < left ? 'ANG NANAY KO' : '7 TAON PA LANG'}</Big>{vignette}{defs}</g>})},
    // 11. Walang selyo. Walang tatak. Hindi kailanman ipinadala: overhead fan.
    {from: noStamp - 1.1, make: (t, u) => lit(shot('fan', [], {...aim(mix(1.5, 1.8, u), 800, 760, 540, 980)}), t,
      <Big x={540} y={380} size={110} fill={t >= never ? '#FF6A5A' : '#FFD92E'}>{t >= never ? 'HINDI IPINADALA' : t >= postmark - .5 ? 'WALANG TATAK' : 'WALANG SELYO'}</Big>)},
    // 12. Kinuha ko ang una: the envelope in Dino's hand.
    {from: took, make: (t, u) => lit(shot('phone', [dino('phone', 'think', {arms: 'hold', hold: {r: {src: env('RAMON'), w: 150, h: 98, dy: -46}}, rh: [292, 430], re: [316, 396]})],
      {zoom: 1, fx: 540, fy: 1000}), t, <Big x={540} y={300} size={110} fill="#FFD92E">KAY RAMON</Big>)},
    // 13. Hinawakan ko ang sinulid: Dino's hand pinches the thread, and the camera moves in on it.
    {from: touched, make: (t, u) => {
      const k = ease((t - touched) / .55), z = mix(1.0, 2.0, (t - touched) / 1.9), px = mix(900, 548, k), py = mix(1600, 1000, k);
      return lit(shot('thread', [], {zoom: z, fx: 548, fy: 1000}), t, <g>
        <path d="M548 0 V1230" stroke="#C8202C" strokeWidth="9" />
        <path d={`M${mix(1120, 980, k)} 2000 Q${mix(1000, 800, k)} ${mix(1750, 1380, k)} ${px} ${py + 40}`} fill="none" stroke="#1B1526" strokeWidth="64" strokeLinecap="round" />
        <circle cx={px} cy={py} r="78" fill="#1B1526" />
        <ellipse cx={px - 38} cy={py - 70} rx="24" ry="48" fill="#1B1526" transform={`rotate(-12 ${px - 38} ${py - 70})`} /><ellipse cx={px + 34} cy={py - 72} rx="22" ry="46" fill="#1B1526" transform={`rotate(10 ${px + 34} ${py - 72})`} />
        <path d={`M548 ${py - 125} V${py + 60}`} stroke="#E8303C" strokeWidth="9" />
        <Big x={540} y={300} size={110} fill="#FFD92E">SINULID</Big></g>);
    }},
    // 14. May kumatok: from above, Mang Ramon comes up the path to the door.
    {from: knock, make: (t, u) => {
      const walk = ease((t - knock) / .85);
      return lit(shot('aerial', [person('aerial', 'ramon', 'think', {walk: 1, dy: mix(150, -90, walk), dim: 1})], {...aim(mix(1, 1.25, (t - knock) / 1.2), 540, 620, 540, 760)}), t,
        t >= knocked ? <Big x={540} y={1250} size={130} fill="#FFD92E">TOK TOK!</Big> : null);
    }},
    // 15. Si Mang Ramon: at the door, he pushes it open.
    {from: him, make: (t, u) => {
      const open = t >= him + .7;
      return lit(shot(open ? 'fopen' : 'front', [person(open ? 'fopen' : 'front', 'ramon', open ? 'shocked' : 'think', {rh: open ? [330, 330] : [350, 310], re: open ? [340, 380] : [352, 360], dx: open ? 0 : 0})],
        {zoom: mix(1.06, 1.16, u), fx: 640, fy: 1920}), t);
    }},
    // 16. Nakita niya ang sobre sa kamay ko: inside, the open door behind him, the light on his face.
    {from: saw, make: (t, u) => {
      const step = ease((t - saw) / 1.2);
      return lit(shot('twoopen', [dino('twoopen', 'shocked', {arms: 'hold', hold: {r: {src: env('RAMON'), w: 150, h: 98, dy: -46}}, rh: [292, 430], re: [316, 396]}),
        person('twoopen', 'ramon', t >= pale ? 'shocked' : 'think', {dx: mix(0, -150, step), walk: step < 1 ? 1 : 0})], {zoom: mix(1, 1.15, u), fx: 640, fy: 1000}), t);
    }},
    // 17. Namutla siya: pale, then the door is slammed.
    {from: pale + .45, make: (t, u) => lit(shot('slam', [], {zoom: mix(1.0, 1.12, u), fx: 640, fy: 1100, roll: Math.sin(t * 90) * 1.5}), t)},
    {from: pale + .72, make: (t, u) => {
      const left = Math.max(0, 1 - (t - pale - .72) * 3.5);
      return lit(shot('door', [], {zoom: 1.08, fx: 640, fy: 1100, roll: Math.sin(t * 110) * 2.6 * left}), t, <Big x={540} y={1250} size={150} fill="#FF6A5A">BLAG!</Big>);
    }},
    // 16. "Ibalik mo 'yan, iho.": tilted close on Mang Ramon.
    {from: giveBack, make: (t, u) => lit(shot('two', [dino('two', 'shocked', {dim: .6}), person('two', 'ramon', 'sad', {talk: talk(t), rh: [330, 320], re: [350, 390]})],
      {...aim(mix(3.0, 3.3, u), box('two', 'ramon').left + box('two', 'ramon').width * .5, box('two', 'ramon').top + box('two', 'ramon').height * .2, 540, 900), roll: -5}), t)},
    // 17. Ano kaya ang isinulat ni Lola?: pull back, the red thread taut between them.
    {from: what, make: (t, u) => lit(shot('wide', [dino('wide', 'sad'), person('wide', 'ramon', 'sad')], {zoom: mix(1.5, 1.0, u), fx: 540, fy: 1100}), t)},
    // 18. I-follow mo ako para sa Part 2!
    {from: follow, make: t => lit(shot('wide', [dino('wide', 'happy', {talk: talk(t)}), person('wide', 'ramon', 'sad')], {zoom: 1.0, fx: 540, fy: 1100}), t,
      <g transform={`translate(540 360) scale(${ease((t - follow - .1) / .22)})`}><rect x="-300" y="-105" width="600" height="190" rx="36" fill="#FFD92E" stroke={INK} strokeWidth="14" /><text y="40" {...label} fontSize="120" fill={INK}>PART 2</text></g>)},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  let i = 0;
  while (list[i + 1] && now >= list[i + 1].from) i++;
  const c = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.4;
  return <Stage s={c.make(now, Math.max(0, Math.min(1, (now - c.from) / (end - c.from))))} t={now} />;
}
