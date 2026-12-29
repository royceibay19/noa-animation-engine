// Ang Lata ni Lola, Part 5 (Ang Huling Sulat): the finale. Every plate and prop is new 3D; each shot begins on a spoken word.
import React from 'react';
import {Stage, uri} from '../lata2/stage.tsx';
import type {Shot, Person, Box} from '../lata2/stage.tsx';
import {draw} from '../lata/cast.tsx';
import type {Name} from '../lata/cast.tsx';
import {pose} from '../../lib/rig.ts';
import type {Point} from '../../lib/rig.ts';
import {baby} from '../lata4/art.ts';
import five from './plates/layout.json';
import boxBg from './plates/f_box-bg.png';
import boxFg from './plates/f_box-fg.png';
import boxcBg from './plates/f_boxc-bg.png';
import boxcFg from './plates/f_boxc-fg.png';
import fourBg from './plates/f_four-bg.png';
import fourFg from './plates/f_four-fg.png';
import shutBg from './plates/f_shut-bg.png';
import openBg from './plates/f_open-bg.png';
import shrineBg from './plates/f_shrine-bg.png';
import shrineFg from './plates/f_shrine-fg.png';
import titleBg from './plates/f_title-bg.png';
import keyL from './plates/key_l.png';
import keyR from './plates/key_r.png';
import keyW from './plates/key.png';
import letterPng from './plates/letter.png';
import platePng from './plates/plate.png';

type Words = {text: string; start: number; end: number}[];
type Layout = Record<string, {people: Partial<Record<Name, Box>>; spots?: Record<string, {x: number; y: number; size: number}>}>;
const L = five as unknown as Layout;
const PLATE: Record<string, {bg: string; fg?: string}> = {
  box: {bg: boxBg, fg: boxFg}, boxc: {bg: boxcBg, fg: boxcFg}, four: {bg: fourBg, fg: fourFg}, shut: {bg: shutBg}, open: {bg: openBg}, shrine: {bg: shrineBg, fg: shrineFg}, title: {bg: titleBg},
};
const GLOW = '#ffc878';
const INK = '#17121F';
const OLD = 'sepia(.62) saturate(.85) contrast(1.04)';
const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: number, b: number, u: number) => a + (b - a) * ease(u);
const box = (plate: string, name: Name): Box => L['f_' + plate].people[name]!;
const person = (plate: string, name: Name, face: Person['face'], more: Partial<Person> = {}, as: Name = name): Person => ({who: name, face, box: box(plate, as), ...more});
const shot = (plate: string, people: Person[], more: Partial<Shot> = {}): Shot => ({...PLATE[plate], people, ...more});
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Big = ({x, y, size, children, fill = '#fff'}: {x: number; y: number; size: number; children: string; fill?: string}) =>
  <text x={x} y={y} {...label} fontSize={size} fill={fill} stroke={INK} strokeWidth={size * .16} paintOrder="stroke">{children}</text>;
const Thing = ({src, x, y, w, h, turn = 0}: {src: string; x: number; y: number; w: number; h: number; turn?: number}) =>
  <image href={src} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${turn} ${x} ${y})`} />;
const portrait = () => uri(draw('pilar', pose([{at: 0, face: 'happy', arms: 'lap'}], .4), 'warm', 'left')
  .replace('width="800" height="1200" viewBox="0 0 400 600">', 'width="480" height="640" viewBox="70 0 260 347" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="400" height="600" fill="#D8C4A0"/>'));
/** Sparks that burst from a point and fall. */
const sparks = (x: number, y: number, s: number) => <g>{Array.from({length: 26}, (_, i) => {
  const a = i / 26 * Math.PI * 2 + i, v = 120 + (i * 53) % 240, r = Math.min(1, s / 1.6);
  return <circle key={i} cx={x + Math.cos(a) * v * r} cy={y + Math.sin(a) * v * r + 300 * r * r} r={(i % 3 + 2) * 3 * (1 - r)} fill={i % 2 ? '#FFE9A0' : '#FFB030'} opacity={1 - r} />;})}</g>;
/** Dust and light specks that drift in the warm air. */
const motes = (t: number) => <g fill="#FFE2A8">{Array.from({length: 22}, (_, i) => {
  const x = (i * 211 + t * 14 * (1 + i % 3)) % 1100, y = 1900 - ((i * 337 + t * 26 * (1 + i % 2)) % 1700);
  return <circle key={i} cx={x} cy={y} r={3 + i % 4} opacity={.14 + .12 * Math.sin(t * 1.5 + i)} />;})}</g>;
const steam = (t: number, x: number, y: number) => <g>{[0, 1, 2].map(i => {const v = (t * .6 + i / 3) % 1; return <path key={i} d={`M${x - 50 + i * 50} ${y - v * 200} q-26 -40 0 -80 q26 -40 0 -80`} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity={.4 * Math.sin(v * Math.PI)} />;})}</g>;
const vignette = <rect x="0" y="0" width="1080" height="1920" fill="url(#vg)" />;
const defs = <defs><radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#1a0a02" stopOpacity=".55" /></radialGradient></defs>;

type Cut = {from: number; make: (t: number, u: number) => Shot};

function cuts(words: Words): Cut[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/^'/, '');
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const talk = (t: number) => {const w = words.find(x => t >= x.start - .02 && t < x.end); return w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 14)) : 0;};
  const joined = at('pinagdikit'), opened = at('bumukas'), inside = at('loob'), letter = at('sulat'), photo = at('larawan'), read = at('binasa'), dear = at('mahal'),
    notMana = at('hindi', dear), test = at('pagsubok'), land = at('lupa', test), kind = at('pinakamabait'), rosario = at('rosario'), sorry = at('patawarin'), home = at('nakauwi'),
    open_ = at('bukas', home), hungry = at('gutom', open_), cried = at('napaiyak'), came = at('lumapit'), pardon = at('patawad'), enemy = at('kaaway'), fam = at('pamilya'),
    next_ = at('kinabukasan'), four = at('apat'), cook = at('nagluto'), arrange = at('nag-ayos'), serve = at('nagsilbi'), me = at('ako', serve), shutter = at('shutter'),
    old = at('matandang'), free = at('libre'), above = at('itaas'), sign = at('karatula'), lola = at('lola'), thanks = at('salamat'), thingify = at('thingify'), tag = at('bawat');
  const marites = (plate: string, face: Person['face'], more: Partial<Person> = {}) => person(plate, 'apo', face, more);
  const glow = (s: Shot, t: number, extra: React.ReactNode = null): Shot => ({...s, screen: <g>{defs}{motes(t)}{extra}{vignette}</g>});


  return [
    // 1. Pinagdikit namin ang dalawang kalahating susi.
    {from: 0, make: t => {
      const u = ease((t - .3) / (joined + 1.6 - .3)), flash = t > joined + 1.7 ? Math.max(0, 1 - (t - joined - 1.7) * 2) : 0;
      return glow(shot('boxc', [marites('boxc', 'think', {dim: .8}), person('boxc', 'christian', 'think', {dim: .8})], {tone: GLOW, zoom: 1.12, fx: 540, fy: 1000}), t,
        <g><Thing src={keyL} x={mix(150, 400, u)} y={mix(560, 760, u)} w={760} h={760} turn={mix(-18, 0, u)} /><Thing src={keyR} x={mix(930, 680, u)} y={mix(560, 760, u)} w={760} h={760} turn={mix(18, 0, u)} />
          <circle cx="540" cy="760" r={80 + flash * 240} fill="#FFE9A0" opacity={flash * .7} /></g>);
    }},
    // 2. Bumukas ang kahon. Sparks, the lid swings open.
    {from: opened, make: (t, u) => glow(shot('box', [marites('box', 'shocked', {dim: .78}), person('box', 'christian', 'shocked', {dim: .78})], {tone: GLOW, zoom: mix(1.0, 1.16, u), fx: 540, fy: 1000}), t,
      <g>{sparks(540, 860, (t - opened) * 1.4)}<Big x={540} y={330} size={104} fill="#FFD92E">BUMUKAS!</Big></g>)},
    // 3. Sa loob: isang sulat.
    {from: inside, make: (t, u) => glow(shot('box', [marites('box', 'sad', {dim: .7}), person('box', 'christian', 'sad', {dim: .7})], {tone: GLOW, zoom: mix(1.3, 1.5, u), fx: 540, fy: 1010}), t,
      <g><Thing src={letterPng} x={540} y={mix(1200, 880, (t - letter + .4) / .9)} w={mix(300, 480, (t - letter + .4) / .9)} h={mix(300, 480, (t - letter + .4) / .9)} />
        <Big x={540} y={330} size={104} fill="#FFD92E">{t < letter ? 'SA LOOB' : 'ISANG SULAT'}</Big></g>)},
    //    At larawan ng sanggol.
    {from: photo, make: (t, u) => glow(shot('box', [marites('box', 'sad', {dim: .7}), person('box', 'christian', 'sad', {dim: .7})], {tone: GLOW, zoom: 1.4, fx: 540, fy: 1010}), t,
      <g filter={undefined}><g transform={`translate(540 900) rotate(${mix(-14, -4, u)}) scale(${mix(.5, 1.5, u)})`}><rect x="-130" y="-110" width="260" height="220" fill="#F4EAD0" stroke={INK} strokeWidth="9" /><image href={baby(false)} x="-110" y="-90" width="220" height="187" style={{filter: OLD}} /></g>
        <Big x={540} y={330} size={104} fill="#FFD92E">ISANG SANGGOL</Big></g>)},
    // 4. Binasa ni Marites.  "Mahal kong mga apo..."
    {from: read, make: (t, u) => {
      const speaks = t >= dear;
      return glow(shot('box', [marites('box', speaks ? 'sad' : 'think', {talk: speaks ? talk(t) : 0, dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'sad', {dim: .7})],
        {tone: GLOW, zoom: mix(1.1, 1.2, u), fx: 420, fy: 1050}), t, speaks ? <Big x={540} y={330} size={66} fill="#FFD92E">MAHAL KONG MGA APO</Big> : null);
    }},
    // 5. "Hindi mana ang lata. Pagsubok ito."
    {from: notMana, make: (t, u) => glow(shot('box', [marites('box', 'sad', {talk: talk(t), dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'sad', {dim: .7})],
      {tone: GLOW, zoom: mix(1.2, 1.32, u), fx: 420, fy: 1050}), t, <Big x={540} y={330} size={t < test ? 70 : 110} fill="#FFD92E">{t < test ? 'HINDI MANA ANG LATA' : 'PAGSUBOK ITO'}</Big>)},
    //    "Ang lupa ay hindi para sa pinakamalakas, kundi para sa pinakamabait."
    {from: land, make: (t, u) => glow(shot('box', [marites('box', 'sad', {talk: talk(t), dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'sad', {dim: .7})],
      {tone: GLOW, zoom: mix(1.3, 1.42, u), fx: 420, fy: 1050}), t, <g><Big x={540} y={300} size={62} fill="#fff">{t < kind - 1.2 ? 'HINDI ANG PINAKAMALAKAS' : 'KUNDI ANG'}</Big>{t >= kind - 1.2 && <Big x={540} y={420} size={100} fill="#FFD92E">PINAKAMABAIT</Big>}</g>)},
    // 6. "Rosario, anak ko, patawarin mo ako."  (1975, sepia)
    {from: rosario, make: (t, u) => {
      const s = shot('box', [marites('box', 'sad', {talk: talk(t), tear: ease((t - rosario - 1) / 1.5), dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'sad', {dim: .7})],
        {tone: GLOW, zoom: mix(1.4, 1.55, u), fx: 420, fy: 1000});
      return glow(s, t, <g><g transform={`translate(780 560) rotate(5) scale(${ease((t - rosario) / .6)})`}><rect x="-130" y="-110" width="260" height="220" fill="#F4EAD0" stroke={INK} strokeWidth="9" /><image href={baby(false)} x="-110" y="-90" width="220" height="187" style={{filter: OLD}} /></g>
        <Big x={540} y={330} size={120} fill="#FFD92E">ROSARIO</Big></g>);
    }},
    //    "Kung nabasa mo ito, nakauwi ka na."
    {from: at('kung'), make: (t, u) => glow(shot('box', [marites('box', 'sad', {talk: talk(t), tear: 1, dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'sad', {dim: .7})],
      {tone: GLOW, zoom: mix(1.5, 1.62, u), fx: 420, fy: 1000}), t, <Big x={540} y={330} size={84} fill="#FFD92E">NAKAUWI KA NA</Big>)},
    // 7. "Ang lupa ay para sa sinumang magpapanatiling bukas ng karinderya para sa mga gutom."
    {from: at('ang', home + .6), make: (t, u) => glow(shot('box', [marites('box', 'sad', {talk: talk(t), tear: 1, dim: .96, over: {l: {to: [150, 330], prop: {src: letterPng, w: 150, h: 190, dy: -80}}}}), person('box', 'christian', 'think', {dim: .7})],
      {tone: GLOW, zoom: mix(1.2, 1.1, u), fx: 420, fy: 1050}), t, <Big x={540} y={330} size={64} fill="#FFD92E">ANG LUPA AY PARA SA</Big>)},
    {from: open_, make: (t, u) => glow(shot('open', [person('open', 'ben', 'think'), person('open', 'apo', 'think'), person('open', 'riza', 'think'), person('open', 'christian', 'think')],
      {tone: GLOW, zoom: mix(1.05, 1.18, u), fy: 1100}), t, <g><Big x={540} y={250} size={80} fill="#fff">KARINDERYA</Big><Big x={540} y={380} size={100} fill="#FFD92E">{t < hungry ? 'BUKAS' : 'PARA SA GUTOM'}</Big></g>)},
    // 8. Napaiyak si Marites.
    {from: cried, make: (t, u) => glow(shot('box', [marites('box', 'sad', {tear: ease((t - cried) / 1.2), dim: .96, tilt: Math.sin(t * 5) * 1.5}), person('box', 'christian', 'sad', {dim: .7})],
      {tone: GLOW, zoom: mix(1.3, 1.5, u), fx: 420, fy: 950}), t)},
    //    Lumapit sina Kuya at Ate.
    {from: came, make: (t, u) => {
      const k = ease((t - came) / 1.2);
      return glow(shot('four', [person('four', 'ben', 'sad', {dx: mix(-300, 0, k), walk: k < 1 ? 1 : 0}), marites('four', 'sad', {tear: 1}), person('four', 'riza', 'sad', {dx: mix(300, 0, k), walk: k < 1 ? 1 : 0}), person('four', 'christian', 'sad')],
        {tone: GLOW, zoom: mix(1, 1.1, u), fy: 1100}), t);
    }},
    // 9. "Patawad," sabi ni Kuya.
    {from: pardon, make: (t, u) => glow(shot('four', [person('four', 'ben', 'sad', {talk: talk(t), rh: [168, 360], re: [180, 340]}), marites('four', 'sad', {tear: 1, dim: .8}), person('four', 'riza', 'sad', {dim: .8}), person('four', 'christian', 'sad', {dim: .8})],
      {tone: GLOW, zoom: mix(1.4, 1.55, u), fx: box('four', 'ben').left + 330, fy: 1050}), t, <Big x={540} y={330} size={120} fill="#FFD92E">PATAWAD</Big>)},
    //    "Pera lang ang nakita namin."
    {from: at('pera'), make: (t, u) => glow(shot('four', [person('four', 'ben', 'sad', {talk: talk(t), tilt: -3}), marites('four', 'sad', {tear: 1, dim: .8}), person('four', 'riza', 'sad', {dim: .8}), person('four', 'christian', 'sad', {dim: .8})],
      {tone: GLOW, zoom: mix(1.55, 1.4, u), fx: box('four', 'ben').left + 330, fy: 1050}), t)},
    // 10. "Hindi ko kayo kaaway," sabi ni Marites.
    {from: at('hindi', pardon + 2), make: (t, u) => glow(shot('four', [person('four', 'ben', 'sad', {dim: .8}), marites('four', 'happy', {talk: talk(t), tear: .6, rh: [318, 380]}), person('four', 'riza', 'sad', {dim: .8}), person('four', 'christian', 'sad', {dim: .8})],
      {tone: GLOW, zoom: mix(1.4, 1.55, u), fx: box('four', 'apo').left + 300, fy: 1050}), t)},
    //     "Pamilya tayo."
    {from: fam, make: (t, u) => glow(shot('four', [person('four', 'ben', 'happy', {tilt: 3}), marites('four', 'happy', {talk: talk(t)}), person('four', 'riza', 'happy', {tilt: -3}), person('four', 'christian', 'happy')],
      {tone: GLOW, zoom: mix(1.1, 1.3, u), fy: 1050}), t, <Big x={540} y={330} size={130} fill="#FFD92E">PAMILYA</Big>)},
    // 11. Kinabukasan, apat kaming nagbukas ng karinderya.
    {from: next_, make: (t, u) => glow(shot('shut', [person('shut', 'ben', 'happy'), person('shut', 'apo', 'happy'), person('shut', 'riza', 'happy'), person('shut', 'christian', 'happy', {talk: talk(t)})],
      {tone: '#ffd8a0', zoom: mix(1, 1.15, u), fy: 1200}), t, <Big x={540} y={250} size={100} fill="#FFD92E">KINABUKASAN</Big>)},
    {from: four, make: (t, u) => glow(shot('open', [person('open', 'ben', 'happy', {arms: 'hold'}), person('open', 'apo', 'happy'), person('open', 'riza', 'happy', {arms: 'hold'}), person('open', 'christian', 'happy', {talk: talk(t)})],
      {tone: '#ffe0b0', zoom: mix(1, 1.2, u), fy: 1200}), t)},
    // 12. Nagluto si Kuya. Nag-ayos si Ate. Si Marites ang nagsilbi. Ako ang nagbukas ng shutter.
    {from: cook, make: (t, u) => glow(shot('four', [person('four', 'ben', 'happy', {arms: 'hold', rh: [160 + Math.sin(t * 7) * 12, 400], re: [170, 360]}), marites('four', 'happy', {dim: .8}), person('four', 'riza', 'happy', {dim: .8}), person('four', 'christian', 'happy', {dim: .8})],
      {tone: '#ffe0b0', zoom: mix(1.45, 1.55, u), fx: box('four', 'ben').left + 330, fy: 1150, front: steam(t, box('four', 'ben').left + 520, 1160)}), t, <Big x={540} y={300} size={80}>NAGLUTO SI KUYA</Big>)},
    {from: arrange, make: (t, u) => glow(shot('four', [person('four', 'ben', 'happy', {dim: .8}), marites('four', 'happy', {dim: .8}), person('four', 'riza', 'happy', {rh: [250 + Math.sin(t * 5) * 16, 392], re: [300, 360]}), person('four', 'christian', 'happy', {dim: .8})],
      {tone: '#ffe0b0', zoom: mix(1.45, 1.55, u), fx: box('four', 'riza').left + 300, fy: 1150}), t, <Big x={540} y={300} size={80}>NAG-AYOS SI ATE</Big>)},
    {from: serve - .5, make: (t, u) => glow(shot('four', [person('four', 'ben', 'happy', {dim: .8}), marites('four', 'happy', {talk: 0, arms: 'hold', rh: [250, 400], re: [270, 360], hold: {r: {src: platePng, w: 150, h: 150, dy: 20}}}), person('four', 'riza', 'happy', {dim: .8}), person('four', 'christian', 'happy', {dim: .8})],
      {tone: '#ffe0b0', zoom: mix(1.45, 1.55, u), fx: box('four', 'apo').left + 300, fy: 1150}), t, <Big x={540} y={300} size={72}>MARITES ANG NAGSILBI</Big>)},
    {from: me, make: (t, u) => glow(shot('shut', [person('shut', 'ben', 'happy', {dim: .8}), person('shut', 'apo', 'happy', {dim: .8}), person('shut', 'riza', 'happy', {dim: .8}), person('shut', 'christian', 'happy', {talk: talk(t), rh: [320, 150], re: [350, 280]})],
      {tone: '#ffd8a0', zoom: mix(1.7, 1.9, u), fx: box('shut', 'christian').left + 230, fy: 1150}), t, <Big x={540} y={250} size={72}>AKO ANG NAGBUKAS</Big>)},
    {from: shutter + .2, make: (t, u) => glow(shot('open', [person('open', 'ben', 'happy', {dim: .85}), person('open', 'apo', 'happy', {dim: .85}), person('open', 'riza', 'happy', {dim: .85}), person('open', 'christian', 'happy')],
      {tone: '#ffe8b8', zoom: mix(1.3, 1.15, u), fy: 1150}), t, <Big x={540} y={250} size={110} fill="#FFD92E">BUKAS NA!</Big>)},
    // 13. Isang matandang gutom ang unang pumasok.
    {from: old, make: (t, u) => {
      const k = ease((t - old) / 2.2);
      return glow(shot('open', [person('open', 'suki', 'think', {dim: .8}), person('open', 'kapitan', 'sad', {walk: k < 1 ? 1 : 0, dx: mix(-700, -120, k), dim: 1}, 'ben'), person('open', 'apo', 'happy', {dim: .8}), person('open', 'riza', 'happy', {dim: .8}), person('open', 'christian', 'happy', {dim: .8})],
        {tone: '#ffe0b0', zoom: 1.25, fy: 1150}), t);
    }},
    //    Libre ang plato niya.
    {from: free, make: (t, u) => {
      const wave = Math.sin((t - free) * 9) * 12;
      return glow(shot('four', [person('four', 'kapitan', 'happy', {tear: ease((t - free - .4) / 1), dim: 1}, 'ben'), marites('four', 'happy', {arms: 'hold', rh: [190, 400], re: [230, 370], hold: {r: {src: platePng, w: 170, h: 170, dy: 20}}}), person('four', 'riza', 'happy', {dim: .8}), person('four', 'christian', 'happy', {dim: .8})],
        {tone: '#ffe0b0', zoom: mix(1.3, 1.45, u), fx: box('four', 'apo').left + 100, fy: 1100}), t, <g><Big x={540} y={300} size={130} fill="#FFD92E">LIBRE!</Big><Thing src={platePng} x={540 + wave} y={1380} w={240} h={240} turn={wave} /></g>);
    }},
    // 14. Sa itaas, may bagong karatula.  The camera lifts to the sign.
    {from: above, make: (t, u) => glow(shot('open', [person('open', 'ben', 'happy', {dim: .8}), person('open', 'apo', 'happy', {dim: .8}), person('open', 'riza', 'happy', {dim: .8}), person('open', 'christian', 'happy', {dim: .8})],
      {tone: '#ffe8b8', zoom: mix(1.2, 1.7, u), fx: 540, fy: mix(1150, 330, u)}), t)},
    //    Karinderya nina Pilar at Rosario.
    {from: at('karinderya', sign), make: (t, u) => glow(shot('open', [], {tone: '#ffe8b8', zoom: mix(1.45, 1.55, u), fx: 540, fy: 380}), t)},
    // 15. Lola, nakauwi na ang anak mo.
    {from: lola, make: (t, u) => {
      const p = L.f_shrine.spots!.photo;
      return glow(shot('shrine', [person('shrine', 'christian', 'happy', {talk: talk(t), tear: ease((t - lola) / 1.5), dx: -250, rh: [150, 390], re: [170, 350]})],
        {tone: '#ffd8a0', zoom: mix(1.05, 1.2, u), fx: 540, fy: 900,
          behind: <image href={portrait()} x={p.x - p.size * .36} y={p.y - p.size * 1.02} width={p.size * .72} height={p.size * .94} preserveAspectRatio="xMidYMid slice" />}), t);
    }},
    // 16. Salamat sa panonood.
    {from: thanks, make: (t, u) => glow(shot('shrine', [person('shrine', 'christian', 'happy', {talk: talk(t), dx: -250})], {tone: '#ffd8a0', zoom: mix(1.2, 1.1, u), fx: 540, fy: 900}), t,
      <Big x={540} y={330} size={72} fill="#FFD92E">SALAMAT SA PANONOOD</Big>)},
    // 17. Ito ang Thingify. Bawat Kuwento, May Hiwaga.
    {from: thingify, make: (t, u) => glow(shot('title', [], {zoom: mix(1.08, 1, u), fx: 540, fy: 800}), t,
      <g opacity={ease((t - thingify) / .8)}></g>)},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  let i = 0;
  while (list[i + 1] && now >= list[i + 1].from) i++;
  const c = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.4;
  return <Stage s={c.make(now, Math.max(0, Math.min(1, (now - c.from) / (end - c.from))))} t={now} />;
}
