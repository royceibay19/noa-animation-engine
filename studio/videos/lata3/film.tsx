// Ang Lata ni Lola, Part 3: every line of the narration is acted. Each shot begins on a spoken word.
import React from 'react';
import {Stage, uri} from '../lata2/stage.tsx';
import type {Shot, Person, Box} from '../lata2/stage.tsx';
import type {Name} from '../lata/cast.tsx';
import type {Point} from '../../lib/rig.ts';
import * as P from '../lata2/props.ts';
import one from '../lata/plates/layout.json';
import two from '../lata2/plates/layout.json';
import three from './plates/layout.json';
import careBg from '../lata/plates/care-bg.png';
import careFg from '../lata/plates/care-fg.png';
import gabiBg from '../lata2/plates/gabi-bg.png';
import gossipBg from '../lata2/plates/gossip-bg.png';
import reopenBg from '../lata2/plates/reopen-bg.png';
import aparadorBg from './plates/aparador-bg.png';
import trioBg from './plates/trio-bg.png';
import mesaBg from './plates/mesa-bg.png';
import mesaFg from './plates/mesa-fg.png';
import tinPng from '../lata/plates/tin.png';

type Words = {text: string; start: number; end: number}[];
type Layout = Record<string, {people: Partial<Record<Name, Box>>; spots?: Record<string, {x: number; y: number; size: number}>}>;
const L = {...(one as unknown as Layout), ...(two as unknown as Layout), ...(three as unknown as Layout)};
const PLATE: Record<string, {bg: string; fg?: string}> = {
  care: {bg: careBg, fg: careFg}, gabi: {bg: gabiBg}, gossip: {bg: gossipBg}, reopen: {bg: reopenBg}, aparador: {bg: aparadorBg}, trio: {bg: trioBg}, mesa: {bg: mesaBg, fg: mesaFg},
};
const WARM = '#ffb060', NIGHT = '#8090ff', DAY = '#ffd090';
const INK = '#17121F';

const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: number, b: number, u: number) => a + (b - a) * ease(u);
const way = (a: Point, b: Point, u: number): Point => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
/** The same place, bigger or smaller, standing on the same floor. */
const scaled = (b: Box, k: number): Box => ({left: b.left - b.width * (k - 1) / 2, top: b.top - b.height * .94 * (k - 1), width: b.width * k, height: b.height * k});
const box = (plate: string, name: Name): Box => L[plate].people[name]!;
const person = (plate: string, name: Name, face: Person['face'], more: Partial<Person> = {}, as: Name = name): Person => ({who: name, face, box: box(plate, as), ...more});
const shot = (plate: string, people: Person[], more: Partial<Shot> = {}): Shot => ({...PLATE[plate], people, ...more});
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Big = ({x, y, size, children, fill = '#fff'}: {x: number; y: number; size: number; children: string; fill?: string}) =>
  <text x={x} y={y} {...label} fontSize={size} fill={fill} stroke={INK} strokeWidth={size * .16} paintOrder="stroke">{children}</text>;
const Thing = ({src, x, y, w, h, turn = 0}: {src: string; x: number; y: number; w: number; h: number; turn?: number}) =>
  <image href={src} x={x - w / 2} y={y - h / 2} width={w} height={h} transform={`rotate(${turn} ${x} ${y})`} />;

// ---- the old photograph: her half (young Lola with a baby), his half (a little boy at her side), and the two together
const TEAR = '200,0 182,40 214,82 188,124 216,168 186,210 204,240';
const PICTURE = `<rect width="400" height="240" fill="#D9C08C"/><rect x="12" y="12" width="376" height="216" fill="#C4A470"/>
  <g stroke="#3A2414" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M84 240 C86 160 112 138 140 138 C168 138 194 160 196 240 Z" fill="#8A6A48"/>
  <circle cx="140" cy="54" r="22" fill="#3A2414"/><circle cx="140" cy="96" r="44" fill="#D8B080"/><path d="M96 92 C98 46 182 46 184 92 C164 70 120 70 96 92 Z" fill="#3A2414"/>
  <path d="M122 94 q8 -7 16 0 M148 94 q8 -7 16 0 M128 114 q14 12 28 0" fill="none"/>
  <ellipse cx="112" cy="178" rx="36" ry="26" fill="#EBDDB8" transform="rotate(-24 112 178)"/><circle cx="96" cy="162" r="19" fill="#D8B080"/><path d="M90 162 h5 M101 160 h5 M94 170 q4 3 8 0" fill="none"/>
  <path d="M86 196 q34 24 82 -2" fill="none"/>
  <path d="M254 240 C256 196 272 184 292 184 C312 184 328 196 330 240 Z" fill="#6A5238"/><circle cx="292" cy="146" r="36" fill="#D8B080"/><path d="M256 142 C254 100 330 100 328 142 C312 126 272 126 256 142 Z" fill="#3A2414"/>
  <path d="M278 148 h9 M297 148 h9 M282 164 q10 8 20 0" fill="none"/></g>`;
const photo = (part: 'hers' | 'his' | 'whole') => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
  <clipPath id="c"><polygon points="${part === 'hers' ? '0,0 ' + TEAR + ' 0,240' : part === 'his' ? '400,0 ' + TEAR + ' 400,240' : '0,0 400,0 400,240 0,240'}"/></clipPath>
  <g clip-path="url(#c)">${PICTURE}${part === 'whole' ? '' : `<polyline points="${TEAR}" fill="none" stroke="#FBF3DC" stroke-width="12"/>`}</g></svg>`);
const HERS = photo('hers'), HIS = photo('his'), WHOLE = photo('whole');
/** An open, nearly empty tin. */
const EMPTY = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="170" viewBox="0 0 200 170"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
  <path d="M16 46 V136 Q100 176 184 136 V46" fill="#A82820"/><path d="M16 122 Q100 162 184 122" fill="none" stroke="#D8A83A" stroke-width="10"/><ellipse cx="100" cy="46" rx="84" ry="34" fill="#D8A83A"/><ellipse cx="100" cy="48" rx="68" ry="24" fill="#3A140C"/></g></svg>`);
const LID = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="190" height="90" viewBox="0 0 190 90"><g stroke="${INK}" stroke-width="6"><ellipse cx="95" cy="45" rx="88" ry="38" fill="#C8952E"/><ellipse cx="95" cy="41" rx="56" ry="22" fill="#A82820"/></g></svg>`);
const BOWL = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M14 46 Q22 112 100 112 Q178 112 186 46 Z" fill="#F4EEDF"/><ellipse cx="100" cy="46" rx="86" ry="24" fill="#D8922A"/><circle cx="74" cy="44" r="9" fill="#7AB83A"/><circle cx="122" cy="48" r="11" fill="#E8701C"/></g></svg>`);
const OLD_TITLE = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="390" viewBox="0 0 300 390"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
  <path d="M8 10 L292 4 L286 382 L12 386 Z" fill="#D8B86A"/></g><rect x="22" y="22" width="256" height="344" fill="none" stroke="#6A4A1A" stroke-width="4"/>
  <circle cx="60" cy="330" r="26" fill="#A8782A" opacity=".45"/><circle cx="240" cy="70" r="20" fill="#A8782A" opacity=".4"/>
  <text x="150" y="70" text-anchor="middle" font-family="Arial Black, Arial" font-size="26" fill="#3A2A0A">TITULO NG LUPA</text><text x="150" y="104" text-anchor="middle" font-family="Arial Black, Arial" font-size="24" fill="#8A1A1A">1975</text>
  <text x="150" y="180" text-anchor="middle" font-family="Arial Black, Arial" font-size="20" fill="#3A2A0A">May-ari:</text><text x="150" y="222" text-anchor="middle" font-family="Arial Black, Arial" font-size="30" fill="#3A2A0A">??????????</text>
  ${[260, 282, 304, 326].map(y => `<path d="M48 ${y} h204" stroke="#6A4A1A" stroke-width="5"/>`).join('')}</svg>`);
const shade = <rect x="0" y="0" width="1080" height="1920" fill="#160c06" opacity=".66" />;
const finger = (x: number, y: number, rx = 40, ry = 40, turn = 0) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1B1526" transform={`rotate(${turn} ${x} ${y})`} />;

type Cut = {from: number; make: (t: number, u: number) => Shot};

function cuts(words: Words): Cut[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, '').replace(/^'/, '');
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const talk = (t: number) => {const w = words.find(x => t >= x.start - .02 && t < x.end); return w ? .25 + .75 * Math.abs(Math.sin((t - w.start) * 14)) : 0;};

  const claim = at('sa'), seat = at('pinaupo'), soup = at('binigyan', seat), me = at('ako', soup), open = at('binuksan'), half = at('kalahati'), flip = at('binaligtad'), fell = at('at', flip), join = at('pinagdikit'),
    burst = at('biglang'), fake = at('peke'), whisper = at('pero', fake), share = at('hahatian', whisper), hug = at('ate', share), gone = at('kinaumagahan'), chase = at('hinabol'),
    slam = at('sa', at('barangay', chase)), shake = at('umiling'), other = at('may', shake), older = at('mas', other), name = at('at', older), notHers = at('hindi', name), notMine = at('hindi', notHers + .4), who = at('kanino'), follow = at('i-follow');

  const sitter = (face: Person['face'], more: Partial<Person> = {}): Person => ({who: 'apo', face, box: scaled(box('care', 'pilar'), 1.14), sit: true, ...more, dy: -84 + (more.dy ?? 0)});
  const host = (face: Person['face'], more: Partial<Person> = {}): Person => person('care', 'christian', face, more);
  const b = box('care', 'christian');
  /** A screen point in the host's drawing units. */
  const card = (x: number, y: number): Point => [(x - b.left) / (b.width / 400), (y - b.top) / (b.width / 400)];
  const table = {x: 440, y: 1330};
  const steam = (t: number, x: number, y: number) => <g>{[0, 1, 2].map(i => {const v = (t * .6 + i / 3) % 1; return <path key={i} d={`M${x - 50 + i * 50} ${y - v * 200} q-26 -40 0 -80 q26 -40 0 -80`} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity={.45 * Math.sin(v * Math.PI)} />;})}</g>;

  return [
    // 1. May dumating na babae, may latang kapareho ng akin. Sa kanya raw ang lupa.
    {from: 0, make: t => {
      const come = ease((t - .1) / 1.4), point = t > claim;
      return shot('gabi', [
        person('gabi', 'christian', 'shocked', {hold: {r: {src: tinPng, w: 170, h: 170, dx: -34, dy: -20}}, rh: [290, 352], re: [322, 388]}),
        person('gabi', 'apo', point ? 'smug' : 'think', {walk: come < 1 ? t * 2.4 : undefined, dx: mix(520, 0, come), lh: [128, 344], le: [80, 390], hold: {l: {src: tinPng, w: 170, h: 170, dx: 34, dy: -20}}, ...(point && {rh: [334, 452], re: [318, 372]})}),
      ], {tone: NIGHT, dim: .92, zoom: point ? mix(1.12, 1.24, (t - claim) / 1.2) : 1.04, fx: 640, fy: 1150,
        front: point ? <g><ellipse cx="640" cy="1690" rx="330" ry="95" fill="none" stroke="#FFD92E" strokeWidth="13" /><Big x={640} y={1715} size={76} fill="#FFD92E">ANG LUPA</Big></g> : null,
        screen: point ? <Big x={540} y={300} size={88} fill="#FFD92E">"AKIN ANG LUPA!"</Big> : null});
    }},
    // 2. Pinaupo ko muna siya at binigyan ng mainit na sabaw.
    {from: seat, make: t => {
      const down = ease((t - seat) / .8), give = ease((t - soup) / .8), hand = way([640, 1080], [table.x + 190, table.y - 20], give);
      return shot('care', [
        sitter(down < 1 ? 'think' : 'happy', {dy: mix(-90, 0, down), over: {l: {to: [160, 388]}, r: {to: [240, 388]}}}),
        host('happy', {over: t > soup ? {r: {to: card(...hand)}} : {l: {to: card(330, 1220)}}}),
      ], {tone: WARM, zoom: mix(1.02, 1.12, give), fy: 1150, front: t > soup ? <g><Thing src={BOWL} x={hand[0] - 150} y={hand[1]} w={290} h={174} />{give >= 1 ? steam(t, table.x + 40, table.y - 100) : null}</g> : null});
    }},
    // 3. "Ako si Marites. Si Mama ang unang anak ni Lola."
    {from: me, make: (t, u) => shot('care', [
      sitter(t > at('unang', me) ? 'sad' : 'happy', {talk: talk(t), lh: [184, 372], le: [96, 372]}),
      host('think', {dim: .7, blur: 3}),
    ], {tone: WARM, zoom: mix(1.3, 1.42, u), fx: 250, fy: 1100})},
    // 4. Binuksan niya ang lata niya. Walang butones, walang sinulid.
    {from: open, make: t => {
      const lift = ease((t - open - .3) / .7), tip = ease((t - at('walang', open)) / .6);
      return shot('care', [
        sitter('sad', {over: {l: {to: [132, 392]}, r: {to: way([262, 330], [332, 230], lift), prop: {src: LID, w: 110, h: 52}}}}),
        host('shocked', {dim: .85}),
      ], {tone: WARM, zoom: mix(1.12, 1.2, tip), fx: 360, fy: 1120,
        front: <g><Thing src={EMPTY} x={table.x - 90} y={table.y - 90} w={250} h={212} turn={mix(0, 22, tip)} />
          {tip >= 1 ? <Big x={table.x - 60} y={table.y - 520} size={66}>WALANG LAMAN</Big> : null}</g>});
    }},
    // 5. Kalahati lang ng lumang litrato: batang Lola, may kargang sanggol.
    {from: half, make: t => {
      const v = (t - half) / .5, baby = t > at('sanggol', half);
      return shot('care', [sitter('sad', {over: {l: {to: [160, 388]}}}), host('think')], {tone: WARM,
        screen: <g>{shade}<g transform={`translate(${mix(540, 540, v)} ${mix(1100, 860, v)}) scale(${mix(.4, 1, v)}) rotate(-3)`}>
          <image href={HERS} x="-330" y="-300" width="1000" height="600" />{baby ? <circle cx="-90" cy="105" r="100" fill="none" stroke="#FFD92E" strokeWidth="14" /> : null}{finger(-330, 150)}</g>
          <Big x={540} y={440} size={66} fill="#FFD92E">{baby ? 'MAY SANGGOL' : 'BATANG LOLA'}</Big></g>});
    }},
    // 6. Binaligtad ko ang sobre ko... at nahulog ang kabilang kalahati.
    {from: flip, make: t => {
      const turn = ease((t - flip - .2) / .7), drop = ease((t - fell) / .8), top = card(700, 1000);
      return shot('care', [
        sitter('shocked', {over: {l: {to: [160, 388]}}}),
        host(t > fell ? 'shocked' : 'think', {over: {l: {to: top, prop: {src: P.ENVELOPE, w: 130, h: 91, rot: 180 * turn}}}}),
      ], {tone: WARM, zoom: mix(1.08, 1.2, drop), fy: 1150,
        front: t > fell ? <Thing src={HIS} x={mix(560, table.x + 60, drop)} y={mix(1040, table.y - 60, drop)} w={340} h={204} turn={mix(70, -8, drop)} /> : null});
    }},
    // 7. Pinagdikit namin. Buo.
    {from: join, make: t => {
      const v = ease((t - join - .1) / .9), done = t > at('buo', join), flash = done ? Math.exp(-(t - at('buo', join)) * 5) : 0, gap = mix(230, 0, v);
      return shot('care', [sitter('shocked'), host('shocked')], {tone: WARM, screen: <g>{shade}
        <g transform="translate(540 880)">{done ? <image href={WHOLE} x="-450" y="-270" width="900" height="540" /> : <g><image href={HERS} x={-450 - gap} y="-270" width="900" height="540" /><image href={HIS} x={-450 + gap} y="-270" width="900" height="540" /></g>}
          {finger(-440 - gap, 180)}{finger(440 + gap, 180)}</g>
        {done ? <Big x={540} y={460} size={130} fill="#FFD92E">BUO!</Big> : null}<rect x="0" y="0" width="1080" height="1920" fill="#fff" opacity={flash * .8} /></g>});
    }},
    // 8. Biglang dumating sina Kuya.
    {from: burst, make: t => {
      const v = ease((t - burst) / .7), jolt = v >= 1 ? Math.exp(-(t - burst - .7) * 8) * Math.sin(t * 50) * .02 : 0;
      return shot('trio', [
        person('trio', 'apo', 'shocked', {arms: 'hold'}),
        person('trio', 'ben', 'shocked', {dx: mix(-520, 0, v), walk: v < 1 ? t * 4 : undefined}),
        person('trio', 'riza', 'shocked', {dx: mix(520, 0, v), walk: v < 1 ? t * 4 : undefined}),
      ], {tone: DAY, zoom: 1.02 + jolt, fy: 1100});
    }},
    // 9. "Peke 'yan!" sigaw ni Ate.
    {from: fake, make: (t, u) => shot('trio', [
      person('trio', 'apo', 'sad', {arms: 'hold', dim: .75}),
      person('trio', 'ben', 'think', {arms: 'hips', dim: .75}),
      person('trio', 'riza', 'shocked', {talk: talk(t), over: {l: {to: [26 + Math.sin(t * 16) * 8, 268]}}, rh: [296, 400], re: [340, 360], tilt: -7}),
    ], {tone: DAY, zoom: mix(1.38, 1.5, u), fx: 830, fy: 1050, screen: <Big x={540} y={330} size={120} fill="#FF5A4A">PEKE 'YAN!</Big>})},
    // 10. Pero may ibinulong si Marites kay Kuya. "Hahatian ko kayo."
    {from: whisper, make: (t, u) => {
      const close = ease((t - whisper) / .7), heard = t > share;
      return shot('gossip', [
        person('gossip', 'apo', 'smug', {talk: t > at('ibinulong', whisper) ? talk(t) : 0, tilt: 9 * close, dx: mix(-20, 60, close), over: {r: {to: way([270, 420], [288, 282], close)}}}, 'suki'),
        person('gossip', 'ben', heard ? 'smug' : 'think', {tilt: -9 * close, dx: mix(20, -60, close), dy: heard ? -Math.abs(Math.sin((t - share) * 9)) * 8 : 0}, 'ale'),
      ], {tone: NIGHT, dim: .86, zoom: mix(1.12, 1.3, u), fy: 1000,
        screen: heard ? <g transform={`translate(540 360) scale(${ease((t - share) / .25)})`}><ellipse rx="390" ry="130" fill="#FBF8EE" stroke={INK} strokeWidth="11" /><text y="20" {...label} fontSize="56" fill="#2E6A3A">HATI TAYO SA LUPA</text></g> : null});
    }},
    // 11. "Ate Marites! Ang tagal ka naming hinintay!"
    {from: hug, make: (t, u) => {
      const v = ease((t - hug) / .6), sway = Math.sin(t * 5) * 5;
      return shot('trio', [
        person('trio', 'apo', 'happy', {arms: 'rest', tilt: sway * .6}),
        person('trio', 'ben', 'laugh', {talk: talk(t), dx: mix(0, 90, v), tilt: 9 * v + sway, rh: way([290, 434], [396, 344], v), re: [340, 352]}),
        person('trio', 'riza', 'happy', {talk: talk(t), dx: mix(0, -90, v), tilt: -9 * v + sway, lh: way([110, 434], [4, 344], v), le: [60, 352]}),
      ], {tone: DAY, zoom: mix(1.1, 1.22, u), fy: 1050, screen: <g>{[0, 1, 2, 3].map(i => {const w = (t * .45 + i * .25) % 1; return <path key={i} transform={`translate(${200 + i * 230} ${560 - w * 300}) scale(${.8 + w * .5})`} opacity={1 - w} d="M0 14 C-30 -26 -62 10 0 54 C62 10 30 -26 0 14 Z" fill="#E8486A" stroke={INK} strokeWidth="6" />;})}</g>});
    }},
    // 12. Kinaumagahan, wala na ang titulo sa aparador.
    {from: gone, make: t => {
      const look = ease((t - gone - .2) / .8), none = t > at('wala', gone), s = L.aparador.spots!.shelf;
      return shot('aparador', [person('aparador', 'christian', none ? 'shocked' : 'think', {rh: way([290, 434], [384, 306], look), re: way([295, 374], [340, 352], look), ...(t > at('titulo', gone) && {lh: [128, 262], le: [80, 340]})})],
        {tone: DAY, dim: .94, zoom: mix(1.02, 1.22, (t - gone) / 3), fx: 620, fy: 1000,
          front: none ? <g><ellipse cx={s.x} cy={s.y} rx="170" ry="85" fill="none" stroke="#FF5A4A" strokeWidth="13" strokeDasharray="30 18" /><Big x={s.x} y={s.y + 18} size={60} fill="#FF5A4A">WALA NA!</Big></g> : null,
          screen: <Big x={540} y={280} size={76} fill="#FFE9A0">KINAUMAGAHAN</Big>});
    }},
    // 13. Hinabol ko sila hanggang sa barangay.
    {from: chase, make: t => {
      const v = (t - chase) / Math.max(1.5, slam - chase), there = box('reopen', 'christian'), far = scaled(there, .7);
      const runner = (name: Name, face: Person['face'], x: number, i: number): Person => ({who: name, face, box: far, walk: (t - chase) * 4.4 + i * .37, dx: x - 420 * v, ...(name === 'ben' && {hold: {l: {src: P.TITLE, w: 74, h: 96, dy: -16, rot: -14}}})});
      return shot('reopen', [runner('riza', 'smug', -40, 1), runner('apo', 'smug', -220, 2), runner('ben', 'sweat', -400, 0), {who: 'christian', face: 'angry', box: there, walk: (t - chase) * 5.2, dx: 300 - 400 * v, lh: [70, 300], le: [80, 380]}],
        {tone: DAY, dim: .96, screen: <Big x={540} y={280} size={70}>PAPUNTA SA BARANGAY</Big>});
    }},
    // 14. "Sa kanya ang lupa!" sabi ni Kuya, sabay bagsak ng titulo sa mesa.
    {from: slam, make: t => {
      const hit = at('bagsak', slam), up = t < hit - .25 ? 1 : 1 - ease((t - hit + .25) / .22), down = t >= hit, bx = box('mesa', 'ben'), k = bx.width / 400;
      const hand: Point = way([316, 392], [322, 236], up), shakeIt = down ? Math.exp(-(t - hit) * 7) * Math.sin((t - hit) * 60) * .025 : 0;
      return shot('mesa', [
        person('mesa', 'kapitan', down ? 'shocked' : 'think', {arms: 'lap'}),
        person('mesa', 'ben', 'smug', {talk: talk(t), tilt: down ? 6 : -4, over: {r: {to: hand, prop: down ? undefined : {src: P.TITLE, w: 80, h: 104, dy: -46, rot: -10}}, l: {to: [116, 372]}}}),
      ], {tone: WARM, zoom: mix(1.04, 1.14, (t - slam) / 3) + shakeIt, fx: 460, fy: 1100,
        front: down ? <g><Thing src={P.TITLE} x={bx.left + 330 * k} y={bx.top + 420 * k} w={220} h={286} turn={74} /><Big x={bx.left + 330 * k} y={bx.top + 250 * k} size={120} fill="#FFD92E">PAK!</Big></g> : null});
    }},
    // 15. Umiling si Kapitan. "May isa pang titulo. Mas luma."
    {from: shake, make: t => {
      const speaking = t > other, out = ease((t - at('pang', other)) / .7), bx = box('mesa', 'kapitan'), k = bx.width / 400;
      return shot('mesa', [
        person('mesa', 'ben', t > older ? 'shocked' : 'think', {arms: 'hips', dim: .75}),
        person('mesa', 'kapitan', 'think', {talk: speaking ? talk(t) : 0, tilt: speaking ? 0 : Math.sin((t - shake) * 12) * 12, over: out > 0 ? {r: {to: way([300, 440], [306, 318], out), prop: {src: OLD_TITLE, w: 104, h: 135, dy: -50, rot: 6}}} : undefined}),
      ], {tone: WARM, zoom: mix(1.3, 1.46, (t - shake) / 4), fx: bx.left + 350 * k, fy: 920, screen: speaking ? null : <Big x={540} y={320} size={110} fill="#FF5A4A">HINDI.</Big>});
    }},
    // 16. At ang pangalang nakasulat doon...
    {from: name, make: t => shot('mesa', [person('mesa', 'kapitan', 'think')], {tone: WARM, screen: <g>{shade}
      <g transform={`translate(540 880) scale(${mix(.7, 1.12, (t - name) / 2)}) rotate(-2)`}><image href={OLD_TITLE} x="-370" y="-481" width="740" height="962" />
        {finger(mix(360, 10, (t - name - .6) / .9), 150, 44, 44)}</g></g>})},
    //     ...hindi kay Marites.
    {from: notHers, make: (t, u) => shot('trio', [person('trio', 'apo', 'shocked', {lh: [140, 300], le: [80, 370]}), person('trio', 'ben', 'shocked', {dim: .6, blur: 3}), person('trio', 'riza', 'shocked', {dim: .6, blur: 3})],
      {tone: NIGHT, zoom: mix(1.55, 1.7, u), fy: 1000, screen: <Big x={540} y={330} size={84}>HINDI KAY MARITES</Big>})},
    //     Hindi rin sa akin.
    {from: notMine, make: (t, u) => shot('gabi', [person('gabi', 'christian', 'sad', {arms: 'hold', tear: ease((t - notMine - .3) / 1)})], {tone: NIGHT, zoom: mix(1.55, 1.72, u), fx: 300, fy: 900, screen: <Big x={540} y={330} size={84}>HINDI RIN SA AKIN</Big>})},
    // 17. Kanino kaya? I-follow mo ako para sa Part 4!
    {from: who, make: t => shot('gabi', [
      person('gabi', 'christian', t < follow ? 'shocked' : 'happy', {talk: talk(t), ...(t < follow ? {lh: [70, 300], rh: [330, 300], le: [76, 380], re: [324, 380]} : {rh: [268, 500], re: [330, 390], lh: [80, 250], le: [66, 340]})}),
    ], {tone: NIGHT, dim: .95, zoom: 1.4, fx: 345, fy: 900,
      screen: t > follow ? <g transform={`translate(540 250) scale(${ease((t - follow - .1) / .22)})`}><rect x="-300" y="-105" width="600" height="190" rx="36" fill="#FFD92E" stroke={INK} strokeWidth="14" /><text y="40" {...label} fontSize="120" fill={INK}>PART 4</text></g> : <Big x={540} y={300} size={110} fill="#FFD92E">KANINO?</Big>})},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  let i = 0;
  while (list[i + 1] && now >= list[i + 1].from) i++;
  const cut = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.4;
  return <Stage s={cut.make(now, Math.max(0, Math.min(1, (now - cut.from) / (end - cut.from))))} t={now} />;
}
