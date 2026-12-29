// Ang Presyo ng Isang Boto? Part 1. Every line is acted out: the pose, hands and what is held change on the spoken word.
// Cartoon illustrations of what the narration says, attributed on screen. Nobody is shown handing or taking money.
import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {draw, SENATORS} from './cast.tsx';
import type {Name} from './cast.tsx';
import {pose, ARMS} from '../../lib/rig.ts';
import type {Key, Point} from '../../lib/rig.ts';
import envelope from './plates/envelope.png';
import senate from './plates/senate.png';
import folders from './plates/folders.png';
import board from './plates/board.png';
import court from './plates/court.png';
import courtFg from './plates/court-fg.png';
import house from './plates/house.png';
import houseFg from './plates/house-fg.png';
import studio from './plates/studio.png';
import studioFg from './plates/studio-fg.png';
import senado from './plates/senado.png';
import senadoFg from './plates/senado-fg.png';
import judgesBg from './plates/judges.png';
import chair0 from './plates/judges-0-chair.png';
import desk0 from './plates/judges-0-desk.png';
import chair1 from './plates/judges-1-chair.png';
import desk1 from './plates/judges-1-desk.png';
import chair2 from './plates/judges-2-chair.png';
import desk2 from './plates/judges-2-desk.png';
import chair3 from './plates/judges-3-chair.png';
import desk3 from './plates/judges-3-desk.png';
import SEATS from './plates/judges.json';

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
Object.assign(ARMS, MORE);

type Words = {text: string; start: number; end: number}[];
type Line = {at?: number; text: string; size: number; y: number; fill?: string; box?: string};
type Item = (x: number, y: number, k: number) => React.ReactNode;
/** One beat of acting, at the second the word is spoken. `l` and `r` are what the hands hold from then on. */
type Act = {at: number; face?: NonNullable<Key['face']>; arms?: string; tilt?: number; lean?: number; look?: number; l?: Item | null; r?: Item | null; shake?: boolean; hop?: boolean};
type Person = {who: Name; x: number; y: number; w: number; acts: Act[]; tag?: string; talks?: boolean; enter?: number; dim?: number};
type Extra = {at: number; until?: number; x: number; y: number; node: React.ReactNode; from?: [number, number]};
type Shot = {from: number; plate: string; fg?: string; rows?: boolean; people?: Person[]; extras?: Extra[]; lines: Line[]; source?: string; shade?: number; zoom?: [number, number]};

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

function shots(words: Words): Shot[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const t = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && clean(x.text) === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after.toFixed(1)}`);
    return w.start;
  };
  const cut = (s: number) => Math.max(0, s - .15);
  const boto = t('boto'), magkano = t('magkano'), ba = t('ba'), sa = t('sa'), day = t('ikalabimpito'), month = t('disyembre'), vote = t('bo-boto'),
    hukom = t('senador', vote), kung = t('kung'), alis = t('tatanggalin'), seat = t('puwesto'), vp = t('bisepresidente'),
    one = t('isang', vp), charge = t('paratang'), wealth = t('yaman'), not = t('hindi', wealth), explain = t('maipaliwanag'),
    deny = t('itinatanggi'), but = t('pero'), before = t('botohan', but), float = t('lumutang'), money = t('pera'),
    said = t('sabi'), cong = t('congressman'), got = t('nakatanggap'), five = t('limang'), voted = t('bumoto'), impeach = t('i-impeach'), against = t('bisepresidente', impeach),
    no = t('hindi', against), deposit = t('i-deposito', no), analyst = t('isang', no), claims = t('nagsabing'), three = t('tatlong'), billion = t('bilyon'), each = t('bawat'),
    none = t('wala'), proof = t('ebidensya'), lacson = t('itinanggi'), ping = t('lacson'), truth = t('totoo'), or = t('o', truth), comment = t('comment'), next = t('abangan');

  const senators: Person[] = (SEATS as number[][][]).flat().map(([cx, desk, wide], i) => {
    const w = wide * 1.08, r = i % 3, stagger = (i % 5) * .07 + Math.floor(i / 5) * .12;
    return {who: SENATORS[i], x: cx - w / 2, y: desk - w * .98, w, acts: [
      {at: 0, face: r === 0 ? 'think' : r === 1 ? 'happy' : 'sad'},
      {at: vote + stagger, arms: 'one', r: hand(ballot('BOTO'), 0, -30), hop: true},
      {at: hukom + .25 + stagger, face: 'think', tilt: r === 0 ? 8 : -8}]};
  });
  const ask: Line[] = [{at: vote, text: 'MANANATILI', size: 104, y: 300}, {at: vote + .12, text: 'O AALISIN?', size: 104, y: 420, fill: GOLD}];
  const fiveLines: Line[] = [{at: said, text: '₱5 MILYON', size: 138, y: 300, fill: GOLD}, {at: said + .12, text: 'AYON KAY REP. TIANGCO', size: 56, y: 425, box: INK},
    {at: no, text: 'HINDI RAW IDINEPOSITO', size: 56, y: 1230, box: INK}];
  const src5 = 'NET25, 16 Dis · Daily Tribune, 15 Dis 2026', srcTop = 'GMA News · NET25, 16 Dis 2026';
  const sara = (acts: Act[]): Person => ({who: 'sara', x: 290, y: 615, w: 500, tag: 'VP SARA DUTERTE', acts});

  return [
    {from: 0, plate: envelope, zoom: [1, 1.07], people: [{who: 'noa', x: 555, y: 620, w: 460, talks: true, acts: [
      {at: 0, face: 'happy', arms: 'one', r: hand(fingers(1, '#C28A5C'))},
      {at: boto, arms: 'right', r: hand(ballot('BOTO'), 0, -50), hop: true},
      {at: magkano, face: 'think', arms: 'chin', r: null, hop: true},
      {at: ba, face: 'shocked', arms: 'shrug'}]}],
      extras: [{at: magkano, x: 420, y: 880, node: coin, from: [420, 1100]}, {at: ba, x: 960, y: 700, node: bubble('?')}],
      lines: [{text: 'MAGKANO', size: 150, y: 330}, {text: 'ANG BOTO?', size: 132, y: 480, fill: GOLD}, {text: 'MGA ALEGASYON', size: 46, y: 580, box: RED}]},
    {from: cut(sa), plate: senate, people: [{who: 'noa', x: 90, y: 690, w: 460, talks: true, enter: -520, acts: [
      {at: 0, face: 'happy'},
      {at: day, arms: 'right', r: hand(calendar, 110, -10), hop: true},
      {at: month, face: 'happy', arms: 'both', l: null, r: hand(calendar, 110, -10)}]}],
      lines: [{text: '17 DISYEMBRE', size: 108, y: 330, fill: GOLD}, {text: '1 PM · BOTOHAN', size: 66, y: 430}], source: srcTop},
    {from: cut(vote), plate: judgesBg, rows: true, people: senators, lines: ask, source: srcTop},
    {from: cut(kung), plate: court, fg: courtFg, people: [sara([
      {at: kung, face: 'think'}, {at: alis, face: 'sad', arms: 'rest', look: -1.5}, {at: seat, face: 'sad', look: 1.5},
      {at: vp, face: 'think', arms: 'heart', look: 0, hop: true}])],
      extras: [{at: alis, x: 170, y: 820, node: tagCard('AALISIN?', RED), from: [-200, 820]}, {at: seat, x: 900, y: 820, node: tagCard('MANANATILI?', '#1f5a8c', 34), from: [1300, 820]}],
      lines: ask, source: srcTop},
    {from: cut(one), plate: folders, people: [{who: 'noa', x: 610, y: 660, w: 430, talks: true, acts: [
      {at: one, face: 'think', arms: 'one', r: hand(fingers(1, '#C28A5C'))},
      {at: charge, arms: 'left', r: null, l: hand(folder, -70, -40), hop: true},
      {at: wealth, face: 'shocked'},
      {at: not, face: 'think', arms: 'shrug', l: null},
      {at: explain, face: 'sad', tilt: 9}]}],
      extras: [{at: wealth, until: not, x: 620, y: 620, node: coin, from: [620, 820]}, {at: explain, x: 930, y: 640, node: bubble('?')}],
      lines: [{text: '1 NA LANG', size: 130, y: 300, fill: GOLD}], source: 'GMA News, 13 Okt 2026'},
    {from: cut(deny), plate: court, fg: courtFg, people: [sara([{at: deny, face: 'angry', arms: 'stop', shake: true, hop: true}])],
      lines: [{at: one, text: '1 NA LANG', size: 130, y: 300, fill: GOLD}, {text: 'ITINATANGGI NI VP SARA', size: 56, y: 1230, box: INK}], source: 'GMA News, 13 Okt 2026'},
    {from: cut(but), plate: envelope, shade: .45, zoom: [1.12, 1.24], people: [{who: 'noa', x: 300, y: 660, w: 480, talks: true, acts: [
      {at: but, face: 'shocked', arms: 'stop', hop: true},
      {at: before, face: 'think', arms: 'right', r: hand(ballot('BOTO'), 0, -50)},
      {at: float, face: 'shocked', arms: 'cup', r: null, tilt: -8, hop: true},
      {at: money, face: 'shocked', arms: 'both', tilt: 0, hop: true}]}],
      extras: [{at: float, x: 540, y: 620, node: mail, from: [540, 1350]}, {at: money, x: 230, y: 800, node: coin}, {at: money + .1, x: 860, y: 860, node: coin}],
      lines: [{text: 'PERO BAGO', size: 96, y: 330}, {text: 'ANG BOTOHAN…', size: 96, y: 445, fill: GOLD}]},
    {from: cut(said), plate: house, fg: houseFg, people: [{who: 'tiangco', x: 290, y: 615, w: 500, talks: true, enter: 620, tag: 'REP. TOBY TIANGCO', acts: [
      {at: said, face: 'happy'},
      {at: cong, arms: 'heart', hop: true},
      {at: got, face: 'think', arms: 'both', hop: true},
      {at: five, l: hand(check, -40, -30), r: hand(check, 40, -30), hop: true},
      {at: voted, arms: 'right', l: null, r: hand(ballot('YES', '#2e7a52', '#fff'), 0, -50), hop: true},
      {at: impeach, face: 'angry', r: hand(ballot('IMPEACH', RED, '#fff'), 0, -50), hop: true},
      {at: against, face: 'think', arms: 'side', r: null},
      {at: no, face: 'sad', arms: 'stops', shake: true},
      {at: deposit, arms: 'both', shake: false, l: hand(check, -40, -30), r: hand(check, 40, -30)}]}],
      extras: [{at: against, until: no, x: 870, y: 700, node: tagCard('VP SARA', INK, 36), from: [1300, 700]}, {at: deposit + .3, x: 170, y: 930, node: cross}, {at: deposit + .4, x: 920, y: 930, node: cross}],
      lines: fiveLines, source: src5},
    {from: cut(analyst), plate: studio, fg: studioFg, people: [{who: 'tiquia', x: 290, y: 615, w: 500, talks: true, tag: 'MALOU TIQUIA', acts: [
      {at: analyst, face: 'think', arms: 'chin'},
      {at: claims, face: 'smug', arms: 'one', r: hand(fingers(1, '#D09A74')), hop: true},
      {at: three, r: hand(fingers(3, '#D09A74')), hop: true},
      {at: billion, face: 'shocked', arms: 'wide', r: null, hop: true},
      {at: each, face: 'smug', arms: 'side'},
      {at: none, face: 'sad', arms: 'shrug', hop: true},
      {at: proof, shake: true}]}],
      extras: [{at: each, until: none, x: 830, y: 690, node: judgeIcons}, {at: each + .2, until: none, x: 970, y: 590, node: bubble('?', 60)},
        {at: proof, x: 860, y: 700, node: sheet(250, 170, '#d9c9a0', <>{label('EBIDENSYA', -20, 30, INK, 200)}{label('WALA', 50, 56, RED)}</>), from: [1300, 700]}],
      lines: [{text: 'HANGGANG', size: 84, y: 260}, {text: '₱3 BILYON?', size: 130, y: 400, fill: GOLD}, {text: 'ALEGASYON NG ISANG ANALYST', size: 44, y: 1230, box: RED},
        {at: none, text: 'WALANG INILABAS NA EBIDENSYA', size: 40, y: 520, box: INK}], source: 'Philstar, 15 Dis 2026'},
    {from: cut(lacson), plate: senado, fg: senadoFg, people: [{who: 'lacson', x: 290, y: 615, w: 500, talks: false, tag: 'SEN. PING LACSON', acts: [
      {at: lacson, face: 'angry', arms: 'stop', shake: true, hop: true},
      {at: ping, face: 'angry', arms: 'stops', shake: true}]}],
      lines: [{text: 'ITINANGGI', size: 120, y: 300, fill: GOLD}, {text: 'ITINANGGI NI SEN. LACSON', size: 54, y: 1230, box: INK}], source: 'Manila Times, 9 Dis · Philstar, 15 Dis 2026'},
    {from: cut(truth), plate: board, people: [{who: 'noa', x: 335, y: 560, w: 410, talks: true, acts: [
      {at: truth, face: 'think', arms: 'right', r: hand(ballot('TOTOO', '#2e7a52', '#fff'), 30, -40), hop: true},
      {at: or, arms: 'both', l: hand(ballot('HINDI', RED, '#fff'), -30, -40), hop: true},
      {at: comment, face: 'happy', arms: 'down', l: null, r: null, hop: true},
      {at: next, face: 'happy', arms: 'cheer', hop: true}]}],
      lines: [{text: 'TOTOO BA?', size: 134, y: 330, fill: GOLD}, {at: comment, text: 'COMMENT BELOW ↓', size: 56, y: 1190, box: INK},
        {at: next, text: 'PART 2 · ABANGAN', size: 60, y: 1300, box: RED}]},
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
