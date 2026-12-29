// Ang Lata ni Lola, shot by shot: each shot begins on a word of the narration. Still cameras and clean cuts,
// with a slow push only where the moment asks for it.
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {Picture, PLATES, clipAt, ease, bump} from './plates.tsx';
import type {Act, Cast, Live, Plan, Words} from './plates.tsx';
import type {Name, Mood} from './cast.tsx';

type Cut = {
  from: number; plate: string; people?: Cast[]; mood?: Mood; dim?: number; tone?: string; bare?: boolean;
  cam?: (u: number, t: number) => Partial<Live>; act?: (t: number, u: number) => Partial<Record<Name, Act>>; over?: (t: number) => React.ReactNode;
};
const MOOD: Record<string, [Mood, string, number]> = {
  hook: ['warm', '#ffb060', .9], solo: ['warm', '#ffb060', .9], letter: ['warm', '#ffc080', .9], care: ['warm', '#ffa850', .9], wide: ['warm', '#ffa850', .92],
  cook: ['warm', '#ffa850', .9], night: ['night', '#7080e0', .8], condo: ['warm', '#ff90a0', .95], struggle: ['day', '#ffb870', .98],
  year: ['night', '#8090ff', .82], dish: ['night', '#ffb060', .9], shelf: ['night', '#ffb060', .9], pry: ['night', '#ffb050', .85], open: ['night', '#ffb050', .85],
};
const who = (name: Name, face: Cast['face'], arms: Cast['arms'], more: Partial<Cast> = {}): Cast => ({who: name, face, arms, ...more});
const push = (from: number, to: number, fx = 540, fy = 760) => (u: number) => ({zoom: from + (to - from) * ease(u), fx, fy});

/** Small things drawn over a shot, in 1080 x 1920 units. */
function Layer({children}: {children: React.ReactNode}) {
  const {width, height} = useVideoConfig();
  return <svg width={width} height={height} viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0}}>{children}</svg>;
}
const label = {fontFamily: "'Arial Black', Arial", fontWeight: 900, textAnchor: 'middle' as const};
const Bubble = ({x, y, s, children}: {x: number; y: number; s: number; children: React.ReactNode}) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <ellipse rx="190" ry="140" fill="#FBF8EE" stroke="#17121F" strokeWidth="11" />
  <circle cx="-80" cy="180" r="28" fill="#FBF8EE" stroke="#17121F" strokeWidth="9" /><circle cx="-120" cy="236" r="16" fill="#FBF8EE" stroke="#17121F" strokeWidth="8" />{children}</g>;
const pop = (t: number, at: number) => ease((t - at) / .22) * (1 + .12 * bump(t, at + .2));
const recording = (t: number, take: number) => <Layer>
  <path d="M60 330 v-90 h90 M930 240 h90 v90 M1020 1480 v90 h-90 M150 1570 h-90 v-90" fill="none" stroke="#fff" strokeWidth="10" />
  <circle cx="110" cy="190" r="20" fill="#E8303A" opacity={t % 1 < .6 ? 1 : .25} /><text x="210" y="206" {...label} fontSize="46" fill="#fff">REC</text>
  <rect x="820" y="160" width="200" height="66" rx="14" fill="#000" opacity=".55" /><text x="920" y="207" {...label} fontSize="40" fill="#FFD92E">TAKE {take}</text></Layer>;
const phone = (x: number, y: number) => <g transform={`translate(${x} ${y}) rotate(-8)`}><rect x="-52" y="-92" width="104" height="184" rx="20" fill="#23232E" stroke="#17121F" strokeWidth="9" />
  <rect x="-38" y="-70" width="76" height="132" rx="8" fill="#8FD6FA" /><circle cx="0" cy="76" r="8" fill="#888" /></g>;

/** The list of shots, timed from the narration. */
function cuts(words: Words): Cut[] {
  const at = (word: string, after = 0) => {
    const w = words.find(x => x.start >= after - .01 && x.text.toLowerCase().replace(/[^a-z0-9'-]/g, '').replace(/^'/, '') === word);
    if (!w) throw new Error(`the narration has no "${word}" after ${after}`);
    return w.start;
  };
  const talking = (t: number) => {const w = words.find(x => t >= x.start && t < x.end); return w ? .2 + .8 * Math.abs(Math.sin((t - w.start) * 15)) : 0;};
  const laughing = (t: number, phase = 0): Act => ({face: Math.floor((t + phase) * 6) % 4 ? 'laugh' : 'happy', dy: -Math.abs(Math.sin((t + phase) * 13)) * 16, tilt: Math.sin((t + phase) * 9) * 5});
  const biskwit = at('lata'), yan = at('yan'), sabi = at('sabi'), care = at('apat'), cook = at('nagluluto') - .5, late = at('ako', cook + .9), feed = at('sinusubuan'), feet = at('hinihilot'), sleep = at('makatulog'),
    sibs = at('ang', sleep), video = at('may', sibs), take = at('tatlong', video), kuya = at('si', take), money = at('manghihiram'), read = at('binasa'), ben = at('kay', read), riza = at('kay', ben + 1), me = at('at', riza),
    closed = at('tatlong', me), ate = at('si', closed), cart = at('ako', ate), umaga = at('turon'), hapon = at('turon', umaga + .5), year = at('isang'), food = at('ako', year), none = at('walang', food), jeep = at('tapos'), rattle = at('at', jeep + .5),
    spoon = at('kinuha'), pry = at('at', spoon + .5), think = at('akala'), under = at('pero'), sit = at('napaupo'), ask = at('ano'), follow = at('i-follow');
  const holding = who('christian', 'sad', 'hold', {holds: 'tin'});
  return [
    {from: 0, plate: 'solo', people: [holding], cam: push(1.12, 1, 540, 700)},
    {from: biskwit, plate: 'solo', people: [holding], cam: (u, t) => ({zoom: 1.75 + .05 * u + .08 * bump(t, biskwit), fx: 540, fy: 1330})},
    {from: yan, plate: 'hook', act: t => ({ben: laughing(t), riza: laughing(t, .23), christian: {tilt: 4}})},
    {from: sabi, plate: 'solo', people: [who('ben', 'smug', 'chin')], cam: push(1.05, 1.14), act: t => ({ben: t > at('uy') ? {...laughing(t), talk: talking(t)} : {talk: talking(t)}})},
    {from: care, plate: 'wide', people: [who('suki', 'happy', 'hold', {sit: true}), who('ale', 'happy', 'hold', {sit: true}), who('pilar', 'happy', 'lap', {sit: true}), who('christian', 'happy', 'rest')], cam: push(1, 1.09)},
    {from: cook, plate: 'cook', people: [who('christian', 'happy', 'reach')], act: t => ({christian: {tilt: Math.sin(t * 7) * 4}}),
      over: t => <Layer>{[0, 1, 2].map(i => {const u = (t * .55 + i / 3) % 1; return <path key={i} d={`M${350 + i * 40} ${1310 - u * 260} q-34 -50 0 -100 q34 -50 0 -100`} fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" opacity={.4 * Math.sin(u * Math.PI)} />;})}</Layer>},
    {from: late, plate: 'night', dim: .92, people: [who('pilar', 'sleep', 'lap', {sit: true}), who('christian', 'flat', 'rest')], act: t => ({christian: {tilt: 7 * ease((t - late) / 1.2)}})},
    {from: feed, plate: 'care'},
    {from: feet, plate: 'night', dim: .95, bare: true, people: [who('pilar', 'happy', 'lap', {sit: true}), who('christian', 'happy', 'reach', {sit: true})], cam: push(1.1, 1.22, 540, 1150),
      act: t => ({pilar: {face: t >= sleep ? 'sleep' : 'happy', tilt: 10 * ease((t - sleep) / .8)}, christian: {dy: Math.sin(t * 6) * 7}})},
    {from: sibs, plate: 'solo', people: [who('christian', 'think', 'chin')], cam: push(1.1, 1.18, 540, 700)},
    {from: video, plate: 'condo', people: [who('riza', 'sad', 'chin')], act: t => ({riza: {talk: talking(t) * .6, tear: ((t - video) * .9) % 1}}), over: t => recording(t, 1)},
    {from: take, plate: 'condo', people: [who('riza', 'sad', 'chin')], act: t => ({riza: {face: t > take + .75 ? 'smug' : 'sad', tear: t > take + .75 ? undefined : .5}}), over: t => recording(t, 3)},
    {from: kuya, plate: 'condo', people: [who('ben', 'happy', 'chin')], cam: push(1, 1.08), act: t => ({ben: {talk: talking(t)}}), over: () => <Layer>{phone(760, 1050)}</Layer>},
    {from: money, plate: 'condo', people: [who('ben', 'sweat', 'chin')], cam: push(1.08, 1.12),
      over: t => <Layer>{phone(760, 1050)}<Bubble x={820} y={310} s={pop(t, money + .15)}><text y="62" {...label} fontSize="180" fill="#2E8A4A">₱</text></Bubble></Layer>},
    {from: read, plate: 'letter', cam: push(1, 1.06, 540, 800), act: t => ({kapitan: {talk: t > read + 2.3 ? talking(t) : 0}})},
    {from: ben, plate: 'solo', people: [who('ben', 'smug', 'cheer')], cam: (u, t) => ({zoom: 1.08 + .08 * bump(t, ben + .6), fx: 540, fy: 700}), act: t => ({ben: {dy: -20 * bump(t, at('karinderya', ben))}})},
    {from: riza, plate: 'solo', people: [who('riza', 'happy', 'cheer')], cam: (u, t) => ({zoom: 1.08 + .08 * bump(t, at('ipon', riza)), fx: 540, fy: 700})},
    {from: me, plate: 'clip'},
    {from: closed, plate: 'struggle', people: [], bare: true, cam: (u, t) => ({zoom: 1.04 + .16 * ease(u) + .05 * bump(t, at('sarado', closed)), fx: 420, fy: 700})},
    {from: ate, plate: 'condo', people: [who('riza', 'shocked', 'cup')], cam: push(1.12, 1), act: t => ({riza: {face: t > at('ubos', ate) ? 'sad' : 'shocked'}})},
    {from: cart, plate: 'struggle', people: [who('christian', 'think', 'hold')], cam: (u) => ({zoom: 1, dx: 150 - 190 * ease(u)}), act: t => ({christian: {walk: (t - cart) * 2.6}})},
    {from: umaga, plate: 'struggle', people: [who('christian', 'happy', 'hold')], cam: () => ({zoom: 1.28, fx: 560, fy: 1100, dx: -40})},
    {from: hapon, plate: 'struggle', people: [who('christian', 'flat', 'hold')], tone: '#ff6020', dim: .86, cam: () => ({zoom: 1.28, fx: 560, fy: 1100, dx: -40}), act: () => ({christian: {tear: undefined, tilt: 5}}),
      over: () => <AbsoluteFill style={{background: '#8a2a60', mixBlendMode: 'soft-light', opacity: .55}} />},
    {from: year, plate: 'year', cam: push(1, 1.05)},
    {from: food, plate: 'dish', people: [], cam: u => ({...push(1.02, 1.16, 420, 1000)(u), photo: [612, 458, 480, 762]})},
    {from: none, plate: 'year', cam: push(1.16, 1, 420, 1100), act: t => ({christian: {tilt: 8 * ease((t - none) / .8)}})},
    {from: jeep, plate: 'year', cam: push(1.18, 1.3, 400, 800), act: t => ({christian: {face: t > at('dyip', jeep) ? 'think' : 'sad'}})},
    {from: rattle, plate: 'shelf', people: [], cam: (u, t) => ({zoom: 1.02 + .12 * ease(u), fx: 620, fy: 960, shake: t > at('kumalansing', rattle) ? Math.sin(t * 46) * 7 * Math.exp(-(t - at('kumalansing', rattle)) * 2.2) : 0})},
    {from: spoon, plate: 'pry', people: [who('christian', 'think', 'lap')],
      cam: (u, t) => ({zoom: 1 + .05 * u, arm: {who: 'christian', hand: [800, 930 - 60 * ease((t - spoon) / .5)], tip: [760, 700 - 60 * ease((t - spoon) / .5)]}})},
    {from: pry, plate: 'pry', people: [who('christian', 'sweat', 'lap')],
      cam: (u, t) => ({zoom: 1.12 + .12 * ease(u), fx: 540, fy: 1200, arm: {who: 'christian', hand: [830, 900 + 22 * Math.sin(t * 9)], tip: [650, 1010 - 8 * Math.sin(t * 9)]}}), act: t => ({christian: {dy: Math.sin(t * 14) * 5}})},
    {from: think, plate: 'pry', people: [who('christian', 'flat', 'lap')], over: t => <Layer><Bubble x={760} y={420} s={pop(t, think + .1)}>
      {[[-80, -30, '#C8382A'], [20, -55, '#2A6A9A'], [-20, 45, '#E8B83A']].map(([x, y, c]) => <g key={c as string} transform={`translate(${x} ${y})`}><circle r="36" fill={c as string} stroke="#17121F" strokeWidth="8" /><circle cx="-9" r="6" fill="#17121F" /><circle cx="9" r="6" fill="#17121F" /></g>)}
      <rect x="66" y="-10" width="70" height="90" rx="8" fill="#8A4AA8" stroke="#17121F" strokeWidth="8" /><path d="M66 16 h70 M66 40 h70 M66 64 h70 M136 70 q46 20 20 46" fill="none" stroke="#5E2A7A" strokeWidth="8" /></Bubble></Layer>},
    {from: under, plate: 'open', people: [who('christian', 'shocked', 'reach')], cam: (u, t) => ({zoom: 1 + .3 * ease(u), fx: 540, fy: 900})},
    {from: sit, plate: 'year', people: [who('christian', 'shocked', 'cup', {sit: true})], cam: (u, t) => ({zoom: 1.2 + .1 * bump(t, sit), fx: 420, fy: 1150}), act: t => ({christian: {dy: -40 * (1 - ease((t - sit) / .25))}})},
    {from: ask, plate: 'open', people: [who('christian', 'shocked', 'reach')], cam: push(1.25, 1.55, 540, 1150)},
    {from: follow, plate: 'open', people: [who('christian', 'smug', 'cheer')], cam: push(1.06, 1), over: t => <Layer><g transform={`translate(540 190) scale(${.82 * pop(t, follow + .1)})`}>
      <rect x="-300" y="-105" width="600" height="190" rx="36" fill="#FFD92E" stroke="#17121F" strokeWidth="14" /><text y="40" {...label} fontSize="120" fill="#17121F">PART 2</text></g></Layer>},
  ];
}

export function Film({now, words}: {now: number; words: Words}) {
  const list = React.useMemo(() => cuts(words), [words]);
  const i = Math.max(0, list.findIndex((c, n) => now >= c.from && !(list[n + 1] && now >= list[n + 1].from)));
  const cut = list[i], end = list[i + 1]?.from ?? words.at(-1)!.end + 1.6;
  if (cut.plate === 'clip') {const c = clipAt(now, words); return <Picture id={c.shot} live={c.live} />;}
  const u = Math.max(0, Math.min(1, (now - cut.from) / (end - cut.from)));
  const [mood, tone, dim] = MOOD[cut.plate], [bg, fg] = PLATES[cut.plate];
  const plan: Plan = {bg, fg: cut.bare ? undefined : fg, lit: 'left', mood: cut.mood ?? mood, tone: cut.tone ?? tone, dim: cut.dim ?? dim,
    people: cut.people ?? STILL[cut.plate]};
  const live: Live = {t: now, zoom: 1, fx: 540, fy: 960, ...cut.cam?.(u, now), act: cut.act?.(now, u) ?? {}};
  return <AbsoluteFill><Picture id={cut.plate} plan={plan} live={live} />{cut.over?.(now)}</AbsoluteFill>;
}

/** Who stands in a plate when a shot does not say otherwise. */
const STILL: Record<string, Cast[]> = {
  hook: [who('ben', 'laugh', 'chin', {turn: 4}), who('riza', 'laugh', 'chin', {turn: -4}), who('christian', 'sad', 'hold', {holds: 'tin'})],
  care: [who('pilar', 'laugh', 'lap', {sit: true, turn: 3}), who('christian', 'happy', 'lap', {holds: 'spoon', flip: true})],
  letter: [who('kapitan', 'think', 'hold', {holds: 'letter'})],
  year: [who('christian', 'sad', 'lap')],
};
