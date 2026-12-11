// The fish ball video, city version: the story happens out in the city, with the camera diving in from the sky
// and zooming back out. The cooking close-ups are the same as in the first version.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {captionChunks, captionAt} from '../v58-phase7/stick/captions.ts';
import {Pop, Title, Tag} from '../v58-bananacue/overlays.tsx';
import {buildTimeline} from '../v58-fishball/timeline.ts';
import type {Speech, SceneId} from '../v58-fishball/timeline.ts';
import {CartArms} from '../v58-fishball/scenes.tsx';
import {MinceShot, BoilShot, FryShot, fryIsClose, DipShot} from '../v58-fishball/shots.tsx';
import type {P} from '../v58-fishball/shots.tsx';
import {CityWorld} from './world.tsx';
import {CITY, cameraAt} from './cam.ts';

type Part = (p: P) => React.ReactNode;
/** `zoom` = how far the picture creeps in over the shot, toward the point `at` (percent of the frame). */
type Look = {World: Part; Arms?: Part; Top: Part; zoom: number; at: string};

const Card = ({p, at, until, top, children, size = 27}: {p: P; at: number; until?: number; top: number; children: string; size?: number}) =>
  <Pop t={p.t} at={at} until={until} top={top}><Tag size={size}>{children}</Tag></Pop>;
const Big = ({p, at, until, top, children, size = 50, color}: {p: P; at: number; until?: number; top: number; children: string; size?: number; color?: string}) =>
  <Pop t={p.t} at={at} until={until} top={top}><Title size={size} color={color}>{children}</Title></Pop>;
const Red = ({p, at, until, top, children, size = 30}: {p: P; at: number; until?: number; top: number; children: string; size?: number}) =>
  <Pop t={p.t} at={at} until={until} top={top}><Tag size={size} back="#D7261E" color="#fff">{children}</Tag></Pop>;

const inCity = (id: SceneId): Part => p => <CityWorld id={id} {...p} />;

const SCENES: Record<SceneId, Look> = {
  hook: {World: inCity('hook'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.15} until={p.c('ahas') - .1} top={75} size={66}>FISHBALL…</Big>
    <Big p={p} at={p.c('ahas') - .05} until={p.c('totoo') - .05} top={70} size={58}>{'GAWA SA\nAHAS?!'}</Big>
    <Big p={p} at={p.c('totoo')} top={80} size={60} color="#fff">TOTOO KAYA?</Big>
  </>},
  meet: {World: inCity('meet'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={p.c('boyet')} until={p.c('nena') - .05} top={55} size={56}>SI BOYET!</Big>
    <Card p={p} at={p.c('nena')} until={p.c('siya') + .5} top={65}>ANAK NI ALING NENA</Card>
    <Big p={p} at={p.c('siya') + .6} top={50} size={38}>{'ANG ATING\nFISHBALL VENDOR!'}</Big>
  </>},
  mince: {World: MinceShot, zoom: .07, at: '55% 55%', Top: p => <>
    <Card p={p} at={.15} top={90}>{'1. GILINGIN\nANG ISDA'}</Card>
    <Big p={p} at={p.c('harina')} until={p.c('pampalasa') - .05} top={200} size={46}>+ HARINA</Big>
    <Big p={p} at={p.c('pampalasa')} top={200} size={46}>+ PAMPALASA</Big>
  </>},
  boil: {World: BoilShot, zoom: .07, at: '55% 55%', Top: p => <>
    <Card p={p} at={.15} top={90}>{'2. BILUGIN AT\nPAKULUAN'}</Card>
    <Big p={p} at={p.c('kulo')} top={200} size={46}>PAKULUAN!</Big>
  </>},
  fry: {World: FryShot, Arms: p => fryIsClose(p) ? null : <CartArms {...p} />, zoom: .06, at: '50% 55%', Top: p => <>
    <Card p={p} at={.15} until={p.c('ingat') - .05} top={75}>3. IPRITO</Card>
    <Big p={p} at={p.c('lumobo')} until={p.c('ginto') - .05} top={170} size={50} color="#fff">LUMOBO!</Big>
    <Big p={p} at={p.c('ginto')} until={p.c('ingat') - .05} top={170} size={50}>KULAY GINTO!</Big>
    <Big p={p} at={p.c('ingat')} top={95} size={56} color="#fff">{'INGAT SA\nTALSIK!'}</Big>
  </>},
  dip: {World: DipShot, zoom: .05, at: '50% 50%', Top: p => <>
    <Card p={p} at={.15} until={p.c('isang') - .05} top={80}>4. TUSOK-TUSOK!</Card>
    <Big p={p} at={p.c('matamis')} until={p.c('maanghang') - .05} top={170} size={52}>MATAMIS</Big>
    <Big p={p} at={p.c('maanghang')} until={p.c('suka') - .05} top={170} size={52} color="#FF6A4D">MAANGHANG</Big>
    <Big p={p} at={p.c('suka')} until={p.c('isang') - .05} top={170} size={52} color="#fff">SUKA</Big>
    <Big p={p} at={p.c('isang')} until={p.c('bawal') - .05} top={110} size={50}>{'ISANG SAWSAW\nLANG, HA?'}</Big>
    <Red p={p} at={p.c('bawal')} top={110} size={32}>❌ BAWAL DOUBLE DIP!</Red>
  </>},
  china: {World: inCity('china'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.1} until={p.c('china') - .1} top={75} size={44}>{'SAAN GALING\nANG FISHBALL?'}</Big>
    <Card p={p} at={p.c('china')} until={p.c('tsino') - .75} top={80} size={30}>{'MATAGAL NANG\nKINAKAIN SA CHINA'}</Card>
    <Card p={p} at={p.c('tsino') - .7} top={80}>{'PINANINIWALAANG\nDALA NG MGA TSINO'}</Card>
    <Big p={p} at={p.c('asya')} top={180} size={44}>SA ASYA!</Big>
  </>},
  today: {World: inCity('today'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.15} until={p.c('kariton') - .1} top={90} size={46}>{'PABORITO SA\nPILIPINAS!'}</Big>
    <Card p={p} at={p.c('kariton')} top={70}>SA KARITON</Card>
    <Card p={p} at={p.c('kanto')} top={133}>SA KANTO</Card>
    <Card p={p} at={p.c('paaralan')} top={196}>SA TAPAT NG PAARALAN</Card>
  </>},
  rumor: {World: inCity('rumor'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.1} top={75} size={46}>{"EH 'YUNG TSISMIS\nSA AHAS?"}</Big>
  </>},
  truth: {World: inCity('truth'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.1} top={60} size={58} color="#fff">{'HINDI\nTOTOO!'}</Big>
    <Card p={p} at={p.c('vera')} top={205} size={23}>✔ SINURI NG VERA FILES</Card>
    <Red p={p} at={p.c('walang')} top={265} size={24}>WALANG EBIDENSIYA</Red>
  </>},
  mystery: {World: inCity('mystery'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={p.c('sino') - .2} until={p.c('walang') - .05} top={80} size={42}>{'SINO ANG UNANG\nNAGTINDA?'}</Big>
    <Big p={p} at={p.c('walang')} top={80} size={52} color="#fff">{'WALANG\nNAKAKAALAM!'}</Big>
  </>},
  ask: {World: inCity('ask'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.15} top={55} size={42}>{'ANONG\nSAWSAWAN MO?'}</Big>
    <Red p={p} at={p.c('comment')} top={165}>I-COMMENT MO NA! 👇</Red>
  </>},
};

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), frame = useCurrentFrame(), now = frame / fps, k = width / 540;
  const tl = useMemo(() => buildTimeline(speech), [speech]);
  const chunks = useMemo(() => captionChunks(speech.words), [speech]);
  const found = tl.scenes.findIndex(s => now < s.to), n = found < 0 ? tl.scenes.length - 1 : found, s = tl.scenes[n], look = SCENES[s.id];
  const speaking = tl.words.some(w => now >= w.start && now < w.end);
  const p: P = {t: now - s.from, d: s.to - s.from, c: cue => tl.cues[s.id][cue] - s.from, talk: speaking ? .2 + .65 * Math.abs(Math.sin(now * 17)) : 0};
  const city = CITY.includes(s.id), smooth = (other?: {id: SceneId}) => !other || (city && CITY.includes(other.id));
  const into = smooth(tl.scenes[n - 1]) ? 0 : Math.max(0, 1 - p.t / .28), leaving = smooth(tl.scenes[n + 1]) ? 0 : Math.max(0, 1 - (s.to - now) / .2), move = Math.max(into, leaving);
  // seen from high up, the edges go soft so the city looks like a toy model
  const high = city ? Math.min(1, Math.max(0, (cameraAt(s.id, p.t, p.d, p.c).pos[1] - 7) / 15)) : 0;
  const soft = (edge: 'top' | 'bottom', part: number) => <div style={{position: 'absolute', left: 0, right: 0, [edge]: 0, height: height * part,
    backdropFilter: `blur(${5 * high * k}px)`, maskImage: `linear-gradient(to ${edge === 'top' ? 'bottom' : 'top'}, #000 35%, transparent)`}} />;
  const caption = captionAt(chunks, frame);
  const layer = {position: 'absolute', left: 0, top: 0, width, height} as const;
  return <AbsoluteFill style={{background: '#000'}}>
    {/* the 3D picture and his drawn arms move together, so the hands stay on the food */}
    <div style={{...layer, transform: `scale(${1 + look.zoom * (p.t / p.d) + move * .12}) rotate(${(leaving - into) * 2.5}deg)`, transformOrigin: look.at}}>
      <Stage key={city ? 'city' : s.id} time="sunny" blur={move * 24} width={width} height={height}><look.World {...p} /></Stage>
      {look.Arms && <svg width={width} height={height} viewBox="0 0 540 960" style={{...layer, filter: move ? `blur(${move * 12}px)` : undefined}}><look.Arms {...p} /></svg>}
    </div>
    {high > .02 && <>{soft('top', .2)}{soft('bottom', .15)}</>}
    {move > 0 && <AbsoluteFill style={{opacity: move * .8, background: `conic-gradient(from ${now * 900}deg at 50% 45%, #7a3a06, #ffd36a, #a85a0c, #fff0c4, #7a3a06)`, mixBlendMode: 'screen'}} />}
    <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 960, transform: `scale(${k})`, transformOrigin: '0 0'}}><look.Top {...p} /></div>
    {caption && <div style={{position: 'absolute', left: 0, right: 0, top: '80%', transform: `translateY(-50%) scale(${caption.scale})`, opacity: caption.opacity, textAlign: 'center',
      fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: caption.size * .88 * k, lineHeight: 1.15, color: '#fff',
      WebkitTextStroke: `${10 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px ${10 * k}px rgba(0,0,0,.45)`, padding: `0 ${14 * k}px`, whiteSpace: 'pre-line'}}>{caption.text}</div>}
  </AbsoluteFill>;
}
