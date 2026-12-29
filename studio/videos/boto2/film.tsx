// Ang Presyo ng Isang Boto? Part 2: ang hatol. Every line is acted out. The result and the count come from tally.json, never from guesswork.
// Cartoon illustrations of what the narration says, attributed on screen. Nobody is shown handing or taking money.
import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {draw, SENATORS} from '../boto/cast.tsx';
import type {Name} from '../boto/cast.tsx';
import {pose, ARMS} from '../../lib/rig.ts';
import type {Key, Point} from '../../lib/rig.ts';
import envelope from '../boto/plates/envelope.png';
import senate from '../boto/plates/senate.png';
import folders from '../boto/plates/folders.png';
import board from '../boto/plates/board.png';
import checks from '../boto/plates/checks.png';
import court from '../boto/plates/court.png';
import courtFg from '../boto/plates/court-fg.png';
import house from '../boto/plates/house.png';
import houseFg from '../boto/plates/house-fg.png';
import studio from '../boto/plates/studio.png';
import studioFg from '../boto/plates/studio-fg.png';
import senado from '../boto/plates/senado.png';
import senadoFg from '../boto/plates/senado-fg.png';
import judgesBg from '../boto/plates/judges.png';
import chair0 from '../boto/plates/judges-0-chair.png';
import desk0 from '../boto/plates/judges-0-desk.png';
import chair1 from '../boto/plates/judges-1-chair.png';
import desk1 from '../boto/plates/judges-1-desk.png';
import chair2 from '../boto/plates/judges-2-chair.png';
import desk2 from '../boto/plates/judges-2-desk.png';
import chair3 from '../boto/plates/judges-3-chair.png';
import desk3 from '../boto/plates/judges-3-desk.png';
import SEATS from '../boto/plates/judges.json';
import TALLY from './tally.json';

// more things an arm can do: [left elbow, left hand, right elbow, right hand]
const MORE: Record<string, [Point, Point, Point, Point]> = {
  one: [[105, 374], [110, 434], [330, 340], [336, 236]],
  stop: [[105, 374], [110, 434], [340, 360], [352, 262]],
  stops: [[60, 360], [48, 262], [340, 360], [352, 262]],
  shrug: [[76, 390], [34, 318], [324, 390], [366, 318]],
  both: [[72, 372], [58, 296], [328, 372], [342, 296]],
  wide: [[60, 350], [2, 290], [340, 350], [398, 290]],
  heart: [[105, 374], [110, 434], [318, 400], [222, 356]],
  side: [[105, 374], [110, 434], [344, 336], [404, 292]],
  down: [[105, 374], [110, 434], [322, 420], [318, 520]],
  left: [[72, 372], [58, 296], [295, 374], [290, 434]],
  right: [[105, 374], [110, 434], [328, 372], [342, 296]],
};
Object.assign(ARMS, {
  ...MORE,
  glasses: [[105, 374], [110, 434], [326, 300], [292, 200]],
  scratch: [[105, 374], [110, 434], [336, 220], [262, 74]],
  clasp: [[140, 402], [188, 414], [260, 402], [212, 414]],
  pointUp: [[105, 374], [110, 434], [330, 310], [346, 120]],
  open: [[64, 380], [20, 420], [336, 380], [380, 420]],
  chin2: [[105, 374], [110, 434], [300, 394], [230, 300]],
  back: [[150, 430], [196, 452], [250, 430], [204, 452]],
});

type Words = {text: string; start: number; end: number}[];
type Line = {at?: number; text: string; size: number; y: number; fill?: string; box?: string};
type Item = (x: number, y: number, k: number) => React.ReactNode;
/** One beat of acting, at the second the word is spoken. `l` and `r` are what the hands hold from then on. */
type Act = {at: number; face?: NonNullable<Key['face']>; arms?: string; tilt?: number; lean?: number; look?: number; l?: Item | null; r?: Item | null; shake?: boolean; hop?: boolean};
type Person = {who: Name; x: number; y: number; w: number; acts: Act[]; tag?: string; talks?: boolean; enter?: number; dim?: number};
type Extra = {at: number; until?: number; x: number; y: number; node: React.ReactNode; from?: [number, number]};
type Shot = {late?: Person[]; from: number; plate: string; fg?: string; rows?: boolean; people?: Person[]; extras?: Extra[]; lines: Line[]; source?: string; shade?: number; zoom?: [number, number]};

const INK = '#0b0812', GOLD = '#FFD92E', RED = '#c5221c';
const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const font = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};

// ---- things held in the hand or shown beside someone, all centred on (0, 0)
const label = (text: string, y: number, size: number, fill = INK, wide?: number) =>
  <text {...font} x="0" y={y} fontSize={size} fill={fill} textLength={wide} lengthAdjust="spacingAndGlyphs">{text}</text>;
const sheet = (w: number, h: number, fill: string, children: React.ReactNode) =>
  <g><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="10" fill={fill} stroke={INK} strokeWidth="6" />{children}</g>;
const ballot = (text: string, fill = '#FBF8EE', ink = INK) => sheet(132, 96, fill, label(text, 12, 34, ink, text.length > 4 ? 108 : undefined));
const check = sheet(176, 100, '#E4F2E8', <>{label('TSEKE', -16, 26, '#1c3a5a')}{label('₱2,500,000', 14, 26, '#1c3a5a', 140)}{label('ILUSTRASYON', 38, 15, '#6a7a88')}</>);
const calendar = <g>{sheet(190, 180, '#FBF8EE', <><rect x="-95" y="-90" width="190" height="54" fill={RED} />{label('DISYEMBRE', -52, 28, '#fff', 160)}{label('17', 62, 100)}</>)}</g>;
const folder = <g><rect x="-86" y="-74" width="70" height="24" rx="6" fill="#d9a02a" stroke={INK} strokeWidth="6" />{sheet(184, 128, '#d9a02a', <>{label('ARTICLE II', -6, 28, INK, 150)}{label('YAMAN', 34, 30, INK)}</>)}</g>;
const coin = <g><circle r="56" fill="#F2C14E" stroke={INK} strokeWidth="7" /><circle r="40" fill="none" stroke="#B8861E" strokeWidth="5" />{label('₱', 24, 66, '#6a4a0a')}</g>;
const mail = <g>{sheet(190, 128, '#c8a06a', <path d="M-95 -64 L0 12 L95 -64" fill="none" stroke={INK} strokeWidth="5" />)}<circle cy="8" r="22" fill="#9c1f1a" stroke={INK} strokeWidth="5" /></g>;
const bubble = (text: string, size = 78) => <g><circle r="72" fill="#fff" stroke={INK} strokeWidth="7" /><circle cx="-70" cy="78" r="16" fill="#fff" stroke={INK} strokeWidth="5" />{label(text, size * .36, size)}</g>;
const tagCard = (text: string, fill: string, size = 40) => sheet(text.length * size * .72 + 44, size * 1.8, fill, label(text, size * .36, size, '#fff', text.length * size * .72));
const cross = <path d="M-60 -50 L60 50 M60 -50 L-60 50" stroke={RED} strokeWidth="22" strokeLinecap="round" />;
const judgeIcons = sheet(300, 120, '#fff', [-90, 0, 90].map(x => <g key={x} transform={`translate(${x} 4)`}><circle cy="-22" r="22" fill="#C28A5C" stroke={INK} strokeWidth="5" /><path d="M-32 46 L-22 0 H22 L32 46 Z" fill="#7A1420" stroke={INK} strokeWidth="5" /></g>));
/** `n` fingers standing up from a hand. */
const fingers = (n: number, skin: string): React.ReactNode => <g>{Array.from({length: n}, (_, i) => {const x = (i - (n - 1) / 2) * 17;
  return <g key={i}><path d={`M${x} -6 L${x * 1.5} -56`} stroke={INK} strokeWidth="21" strokeLinecap="round" /><path d={`M${x} -6 L${x * 1.5} -56`} stroke={skin} strokeWidth="13" strokeLinecap="round" /></g>;})}</g>;
const hand = (node: React.ReactNode, dx = 0, dy = 0): Item => (x, y, k) => <g transform={`translate(${x + dx * k} ${y + dy * k}) scale(${k})`}>{node}</g>;


/** The twenty senator-judges as dots: green = guilty, red = not guilty, grey = not counted. The line marks the 14 needed. */
const tally = (g: number, n: number, pending: boolean): React.ReactNode => {
  const dots = Array.from({length: 20}, (_, i) => i < g ? '#2e9a5a' : i >= 20 - n ? RED : '#5a5666');
  return <g>{sheet(940, 330, '#14101c', <>
    {dots.map((c, i) => <circle key={i} cx={-428 + (i % 10) * 95} cy={-70 + Math.floor(i / 10) * 100} r="36" fill={c} stroke="#fff" strokeWidth="5" />)}
    {label(pending ? 'GUILTY ?    NOT GUILTY ?' : `GUILTY ${g}   NOT GUILTY ${n}   ABSTAIN ${20 - g - n}`, 128, 44, '#fff', 860)}
    {label('14 ANG KAILANGAN PARA MA-CONVICT', 190, 34, GOLD, 760)}
  </>)}</g>;
};
const arrow = <path d="M-40 0 H30 M10 -26 L40 0 L10 26" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />;
const notEqual = <g>{label('≠', 50, 150, '#fff')}</g>;

function shots(words: Words): Shot[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const t = (prefix: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text).startsWith(prefix));
    if (!w) throw new Error(`the narration has no "${prefix}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const cut = (x: number) => Math.max(0, x - .15);
  const {outcome, guilty, notGuilty} = TALLY as {outcome: string; guilty: number; notGuilty: number};
  const pending = outcome === 'pending', convicted = outcome === 'convicted';
  const wait = t('tapos'), naging = t('naging'), noong = t('noong'), voted = t('nagbotohan'), vp = t('presidente'), one = t('isang', vp), wealth = t('yaman'),
    need = t('labing-apat'), argued = t('pinagtalunan'), ruling = t('hatol', argued), guiltyAt = t('guilty', ruling), notAt = t('not', guiltyAt),
    mean = t('ibig'), out = t('aalisin'), nominate = t('magnonomina'), congress = t('kongreso'), chamber = t('kamara'), senateAt = t('senado', chamber),
    labin = t('labinlima'), remember = t('tandaan'), crim = t('kriminal'), claims = t('alegasyon'), proven = t('napatutunayan'), agree = t('sang-ayon'), comment = t('comment'), follow = t('sundan'), next = t('abangan');
  const src = 'Rappler · Manila Times, 17 Dis 2026';
  const draft: Line[] = pending ? [{at: 0, text: 'DRAFT: WALA PANG OPISYAL NA HATOL', size: 40, y: 1560, box: RED}] : [];
  const senators: Person[] = (SEATS as number[][][]).flat().map(([cx, desk, wideSeat], i) => {
    const w = wideSeat * 1.08, stagger = (i % 5) * .08 + Math.floor(i / 5) * .12;
    return {who: SENATORS[i], x: cx - w / 2, y: desk - w * .98, w, acts: [
      {at: 0, face: 'think'},
      {at: voted + stagger, arms: 'one', r: hand(ballot('BOTO'), 0, -30), hop: true},
      {at: vp + stagger, face: i % 2 ? 'happy' : 'think'}]};
  });

  // ---- the grandfather talks the whole time and never holds one pose: a new gesture on nearly every phrase
  const skin = '#B07C52', fing = (n: number) => hand(fingers(n, skin));
  const ELDER: Act[] = [
    {at: wait, face: 'happy', arms: 'clasp', tilt: 0, look: 0},
    {at: t('paghihintay'), face: 'smug', arms: 'hips', tilt: 4},
    {at: t('ano'), face: 'think', arms: 'shrug', tilt: -6, look: 1},
    {at: naging, face: 'think', arms: 'chin2', look: -1, tilt: 5},
    {at: t('boto', naging), face: 'shocked', arms: 'both', tilt: 0, look: 0, hop: true},
    {at: noong, face: 'happy', arms: 'pointUp', lean: 2},
    {at: voted, face: 'happy', arms: 'wide', lean: -2, hop: true},
    {at: t('impeachment'), face: 'think', arms: 'chin', tilt: -5},
    {at: t('sara', vp), face: 'smug', arms: 'hips', tilt: 4},
    {at: one, face: 'think', arms: 'one', r: fing(1), lean: 0, tilt: -4, look: 1},
    {at: t('paratang', one), face: 'think', arms: 'left', r: null, l: hand(folder, -70, -40), hop: true, look: -1},
    {at: t('pinagbotohan', one), face: 'sad', arms: 'left', lean: -3, tilt: 6},
    {at: wealth, face: 'think', arms: 'shrug', l: null, lean: 1, tilt: -6, look: 1},
    {at: t('hindi', wealth), face: 'sweat', arms: 'chin2', tilt: 4, look: -1},
    {at: t('maipaliwanag'), face: 'think', arms: 'stops', tilt: -4, look: 0},
    {at: need, face: 'happy', arms: 'holdUp', lean: 0, tilt: 0, hop: true, look: 0},
    {at: t('kailangan', need), face: 'happy', arms: 'right', r: hand(ballot('14', GOLD), 0, -50), tilt: -3, hop: true},
    {at: t('para', need), face: 'smug', arms: 'right', tilt: 4},
    {at: t('ma-convict', need), face: 'think', arms: 'chin', r: null, tilt: -4},
    {at: argued, face: 'sweat', arms: 'shrug', tilt: 7, look: 1},
    {at: t('ilang', argued), face: 'think', arms: 'both', tilt: -5, look: -1},
    {at: t('boto', argued), face: 'smug', arms: 'hips', tilt: 3, look: 0},
    {at: ruling, face: 'shocked', arms: 'cup', tilt: 0, hop: true},
    {at: guiltyAt, face: 'sad', arms: 'right', r: hand(ballot(pending ? '?' : convicted ? 'GUILTY' : 'NOT GUILTY', convicted ? '#2e9a5a' : RED, '#fff'), 0, -50), hop: true, tilt: -3},
    {at: labin, face: 'happy', arms: 'holdUp', r: null, l: fing(5), hop: true, tilt: 3},
    {at: t('bumoto', labin), face: 'think', arms: 'side', l: null, tilt: -3},
    {at: t('apat', labin), face: 'sad', arms: 'holdUp', l: fing(4), tilt: 4, hop: true},
    {at: t('not', t('apat', labin)), face: 'sad', arms: 'side', l: null, tilt: -3},
    {at: t('isa', t('apat', labin)), face: 'think', arms: 'holdUp', l: fing(1), tilt: 3, hop: true},
    {at: t('nag-abstain', labin), face: 'think', arms: 'shrug', l: null, tilt: -5, look: 1},
    {at: mean, face: 'think', arms: 'chin2', tilt: 4, look: 0},
    {at: out, face: 'sad', arms: 'stop', tilt: -4},
    {at: t('puwesto'), face: 'sad', arms: 'hips', tilt: 3},
    {at: nominate, face: 'think', arms: 'right', r: hand(tagCard('PANGULO', INK, 34), 40, -70), hop: true, tilt: -3, look: 0},
    {at: t('bagong', nominate), face: 'happy', arms: 'one', r: fing(1), tilt: 4},
    {at: t('bise-presidente', nominate), face: 'smug', arms: 'heart', r: null, tilt: -3},
    {at: congress, face: 'think', arms: 'side', tilt: 2, look: 1},
    {at: t('kailangan', congress), face: 'think', arms: 'stop', tilt: -4, look: 0},
    {at: t('aprubahan'), face: 'happy', arms: 'both', hop: true, tilt: 3},
    {at: chamber, face: 'happy', arms: 'side', look: 1, tilt: -2},
    {at: senateAt, face: 'happy', arms: 'stops', look: 0, tilt: 3, hop: true},
    {at: remember, face: 'think', arms: 'both', l: hand(tagCard('IMPEACHMENT', INK, 30), -60, -60), r: hand(tagCard('KRIMINAL', RED, 30), 60, -60), hop: true, tilt: 0},
    {at: t('hatol', remember), face: 'think', tilt: -5, look: 1},
    {at: t('hindi', remember), face: 'think', tilt: 5, look: -1},
    {at: crim, face: 'sad', arms: 'shrug', l: null, r: null, tilt: -4, look: 0},
    {at: claims, face: 'think', arms: 'glasses', tilt: 3},
    {at: t('pera', claims), face: 'think', arms: 'cup', tilt: -3},
    {at: t('botong', claims), face: 'sad', arms: 'hips', tilt: 4},
    {at: t('hindi', t('botong', claims)), face: 'sad', arms: 'stops', shake: true, tilt: 0},
    {at: proven, face: 'think', arms: 'stop', hop: true, tilt: -3},
    {at: agree, face: 'think', arms: 'scratch', tilt: 4, look: 1},
    {at: t('ka', agree), face: 'think', arms: 'shrug', tilt: -5, look: -1},
    {at: t('resulta'), face: 'smug', arms: 'chin2', tilt: 4, look: 0},
    {at: comment, face: 'happy', arms: 'down', hop: true, tilt: 0},
    {at: t('sa', comment + .8), face: 'smug', arms: 'clasp', tilt: 3},
    {at: follow, face: 'happy', arms: 'side', tilt: -3, look: 1},
    {at: t('natin', follow), face: 'happy', arms: 'hips', tilt: 3, look: 0},
    {at: next, face: 'happy', arms: 'cheer', hop: true, tilt: 0},
  ];
  /** the narrator for a shot that starts at `from`: the whole track, with empty hands at the cut */
  const lolo = (x: number, y: number, w: number, from: number): Person => ({who: 'lolo', x, y, w, talks: true,
    acts: [{at: from - 9, l: null, r: null}, ...[...ELDER].sort((a, b) => a.at - b.at).map(a => ({...a})), ]});
  const sara = (acts: Act[]): Person => ({who: 'sara', x: 290, y: 615, w: 500, tag: 'VP SARA DUTERTE', acts});

  return [
    {from: 0, plate: senate, people: [lolo(90, 690, 460, 0)],
      extras: [{at: naging, x: 800, y: 760, node: bubble('?')}],
      lines: [{text: 'ANG HATOL', size: 150, y: 340, fill: GOLD}, {text: '17 DISYEMBRE · SENADO', size: 52, y: 450}, ...draft]},
    {from: cut(noong), plate: judgesBg, rows: true, people: senators, late: [lolo(770, 1262, 270, cut(noong))], lines: [{at: noong, text: 'NAGBOTOHAN', size: 112, y: 300}, {at: noong + .12, text: 'ANG MGA SENATOR-JUDGE', size: 62, y: 420, fill: GOLD}, ...draft], source: src},
    {from: cut(one), plate: folders, people: [lolo(610, 660, 430, cut(one))],
      extras: [{at: wealth + 1.2, x: 930, y: 640, node: bubble('?')}],
      lines: [{text: '1 PARATANG', size: 130, y: 300, fill: GOLD}, {at: wealth, text: 'YAMAN NA HINDI RAW MAIPALIWANAG', size: 40, y: 1230, box: INK}, ...draft], source: 'GMA News, 13 Okt 2026'},
    {from: cut(need), plate: board, people: [lolo(335, 560, 410, cut(need))],
      lines: [{text: '14 BOTO', size: 150, y: 330, fill: GOLD}, {text: 'ANG KAILANGAN PARA MA-CONVICT', size: 46, y: 440}, ...draft,
        {at: argued, text: '14 O 15 O 16? PINAGTALUNAN', size: 44, y: 1230, box: INK}], source: src},
    {from: cut(ruling), plate: board, people: [lolo(40, 880, 300, cut(ruling))],
      extras: [{at: labin, x: 540, y: 680, node: tally(pending ? 0 : guilty, pending ? 0 : notGuilty, pending), from: [540, 960]}],
      lines: [{text: pending ? 'ANG HATOL: ???' : convicted ? 'GUILTY' : 'HINDI NA-CONVICT', size: pending ? 100 : 130, y: 330, fill: convicted ? '#5be08a' : GOLD}, ...draft], source: src},
    {from: cut(mean), plate: court, fg: courtFg, late: [lolo(730, 1010, 310, cut(mean))], people: [sara([
      {at: mean, face: 'sad'}, {at: out, face: 'sad', look: -1.5, tilt: -6}])],
      extras: [{at: out, x: 540, y: 520, node: tagCard(pending ? 'AALISIN?' : convicted ? 'AALISIN SA PUWESTO' : 'MANANATILI SA PUWESTO', convicted ? RED : '#1f5a8c', 44), from: [540, 380]}],
      lines: [{text: convicted || pending ? 'ALIS SA PUWESTO' : 'MANANATILI SI VP SARA', size: 80, y: 300, fill: GOLD}, ...draft], source: src},
    {from: cut(nominate), plate: senate, people: [lolo(90, 690, 460, cut(nominate))],
      extras: [{at: nominate, x: 700, y: 640, node: tagCard('PANGULO NOMINA', '#1f5a8c', 38), from: [1300, 640]},
        {at: congress, x: 700, y: 760, node: tagCard('MULA SA KONGRESO', INK, 36), from: [1300, 760]},
        {at: chamber, x: 700, y: 880, node: tagCard('KAMARA', '#2e7a52', 40), from: [1300, 880]},
        {at: senateAt, x: 700, y: 1000, node: tagCard('SENADO', RED, 40), from: [1300, 1000]}],
      lines: [{text: 'BAGONG BISE PRESIDENTE', size: 76, y: 300, fill: GOLD}, {at: congress, text: 'KAILANGAN ANG APRUBA', size: 56, y: 420}, ...draft], source: src},
    {from: cut(remember), plate: checks, people: [lolo(300, 600, 470, cut(remember))],
      extras: [{at: crim - .4, x: 540, y: 540, node: notEqual}],
      lines: [{text: 'HINDI ITO', size: 100, y: 300}, {at: crim - .4, text: 'HATOL SA KASONG KRIMINAL', size: 58, y: 420, fill: GOLD},
        {at: claims, text: 'ALEGASYON SA PERA: HINDI PA NAPATUTUNAYAN', size: 40, y: 1230, box: INK}, ...draft], source: src},
    {from: cut(agree), plate: board, people: [lolo(335, 560, 410, cut(agree))],
      extras: [{at: follow, x: 160, y: 960, node: coin, from: [-100, 960]}, {at: follow + .5, x: 400, y: 960, node: coin, from: [-100, 960]}, {at: follow + 1, x: 640, y: 960, node: coin, from: [-100, 960]}],
      lines: [{text: 'SANG-AYON KA BA?', size: 104, y: 330, fill: GOLD}, {at: comment, text: 'COMMENT BELOW ↓', size: 56, y: 1190, box: INK},
        {at: follow, text: 'PART 3 · SUNDAN ANG PERA', size: 54, y: 1300, box: RED}, ...draft]},
  ];
}

const ROWS = [[chair0, desk0], [chair1, desk1], [chair2, desk2], [chair3, desk3]];

export function Film({now, words}: {now: number; words: Words}) {
  const list = shots(words), found = list.findIndex((s, i) => now < (list[i + 1]?.from ?? 1e9)), s = list[found];
  const end = list[found + 1]?.from ?? words[words.length - 1].end + .7, time = now - s.from;
  const [z0, z1] = s.zoom ?? (s.fg || s.rows ? [1, 1] : [1, 1.05]), zoom = z0 + (z1 - z0) * ease(time / (end - s.from));
  const speaking = words.find(w => now >= w.start && now < w.end);

  const person = (p: Person, i: number) => {
    const past = p.acts.filter(a => a.at <= now), act = past[past.length - 1] ?? p.acts[0];
    // the newest thing said about each hand is what it holds
    const holds = (side: 'l' | 'r') => [...past].reverse().find(a => a[side] !== undefined)?.[side];
    const keys = p.acts.map(a => ({at: a.at - s.from, face: a.face, arms: a.arms, tilt: a.tilt, lean: a.lean, look: a.look})) as Key[];
    const coming = p.enter !== undefined && time < 1;
    const q = pose(keys, time, {seed: p.who.length + i, walk: coming ? time * 3 : undefined});
    const x = p.x + (coming ? p.enter! * (1 - ease(time)) : 0);
    const shaking = [...past].reverse().find(a => a.shake !== undefined);
    const tilt = q.tilt + (shaking?.shake && now - shaking.at < 1.8 ? Math.sin((now - shaking.at) * 12) * 10 : 0);
    const since = now - act.at, jump = act.hop && since >= 0 && since < .35 ? Math.sin(since / .35 * Math.PI) * p.w * .05 : 0;
    const talk = p.talks ? (speaking ? .25 + .75 * Math.abs(Math.sin((now - speaking.start) * 14)) : 0) : undefined;
    const svg = draw(p.who, {...q, tilt, blink: (time + p.who.length * .7 + i) % 3.1 < .11}, 'warm', 'left', talk);
    const unit = p.w / 400, y = p.y - jump, k = p.w / 500;
    const at = (h: Point): Point => [x + h[0] * unit, y + (h[1] + q.bob) * unit];
    const l = holds('l'), r = holds('r'), grow = .7 + .3 * ease((now - act.at) / .2);
    return <g key={p.who + i}>
      {s.rows ? null : <ellipse cx={x + p.w / 2} cy={p.y + p.w * 1.405} rx={p.w * .24} ry={p.w * .04} fill="#000" opacity=".5" />}
      <image href={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)} x={x} y={y} width={p.w} height={p.w * 1.5} style={{filter: `brightness(${p.dim ?? .96})`}} />
      {l ? l(...at(q.lh), k * grow) : null}
      {r ? r(...at(q.rh), k * grow) : null}
    </g>;
  };

  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <AbsoluteFill style={{transform: `scale(${zoom})`}}><Img src={s.plate} style={{width: '100%', height: '100%'}} /></AbsoluteFill>
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: 'absolute'}}>
      <defs><linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".65" /><stop offset=".34" stopColor="#000" stopOpacity="0" /></linearGradient></defs>
      <rect width="1080" height="1920" fill="url(#top)" />
      {s.shade ? <rect width="1080" height="1920" fill="#000" opacity={s.shade} /> : null}
      {s.rows ? ROWS.map(([chair, desk], r) => <g key={r}>
        <image href={chair} width="1080" height="1920" />
        {s.people!.slice(r * 5, r * 5 + 5).map((p, i) => person(p, r * 5 + i))}
        <image href={desk} width="1080" height="1920" />
      </g>) : null}
      {!s.rows && s.fg ? s.people?.map((p, i) => <g key={i}>{person(p, i)}</g>) : null}
      {s.fg ? <image href={s.fg} width="1080" height="1920" /> : null}
      {s.late?.map((p, i) => person(p, 40 + i))}
      {!s.rows && !s.fg ? s.people?.map(person) : null}
      {s.extras?.map((e, i) => {
        if (now < e.at || (e.until !== undefined && now >= e.until)) return null;
        const u = ease((now - e.at) / .35), [fx, fy] = e.from ?? [e.x, e.y];
        return <g key={i} transform={`translate(${fx + (e.x - fx) * u} ${fy + (e.y - fy) * u + Math.sin((now - e.at) * 3) * 6}) scale(${.5 + .5 * u})`}>{e.node}</g>;
      })}
      {s.people?.filter(p => p.tag).map(p => {
        const wide = p.tag!.length * 26 + 40, cx = Math.min(1060 - wide / 2, p.x + p.w / 2), cy = p.y + p.w * .04;
        if (p.enter !== undefined && time < 1) return null;
        return <g key={p.tag}><rect x={cx - wide / 2} y={cy - 34} width={wide} height="48" rx="8" fill="#fff" stroke={INK} strokeWidth="4" />
          <text {...font} x={cx} y={cy} fontSize="28" fill={INK} textLength={wide - 36} lengthAdjust="spacingAndGlyphs">{p.tag}</text></g>;
      })}
      {s.lines.map((l, i) => {
        const since = now - (l.at ?? s.from + i * .12);
        if (since < 0) return null;
        const pop = 1 + .12 * Math.max(0, 1 - since / .18), wide = Math.min(1000, l.text.length * l.size * .74 + 60);
        return <g key={i} transform={`translate(540 ${l.y}) scale(${pop})`} opacity={Math.min(1, since / .1)}>
          {l.box ? <rect x={-wide / 2} y={-l.size * 1.02} width={wide} height={l.size * 1.45} rx="14" fill={l.box} opacity=".92" /> : null}
          <text {...font} fontSize={l.size} fill={l.fill ?? '#fff'} stroke={l.box ? 'none' : INK} strokeWidth={l.size * .14} paintOrder="stroke"
            textLength={l.text.length * l.size * .74 > 960 ? 940 : undefined} lengthAdjust="spacingAndGlyphs">{l.text}</text>
        </g>;
      })}
      <rect x="230" y="70" width="620" height="50" rx="25" fill="#000" opacity=".55" />
      <text {...font} x="540" y="104" fontSize="26" fill="#fff">KARTUN NA ILUSTRASYON · HINDI AKTUWAL</text>
      {s.source ? <g><rect x="90" y="1630" width="900" height="60" rx="12" fill="#000" opacity=".66" />
        <text {...font} x="540" y="1671" fontSize="29" fill="#e8e8f0" textLength={s.source.length > 44 ? 850 : undefined} lengthAdjust="spacingAndGlyphs">Source: {s.source}</text></g> : null}
    </svg>
  </AbsoluteFill>;
}
