// The turon video, city version: the story happens out in the city, with the camera diving in from the sky
// and zooming back out. The cooking close-ups are the same as in the first version.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {captionChunks, captionAt} from '../v58-phase7/stick/captions.ts';
import {Pop, Title, Tag} from '../v58-bananacue/overlays.tsx';
import {buildTimeline} from '../v58-turon/timeline.ts';
import type {Speech, SceneId} from '../v58-turon/timeline.ts';
import {StallArms, WrapScene, WrapArms} from '../v58-turon/scenes.tsx';
import {SliceShot, SugarShot, FryShot, fryIsClose} from '../v58-turon/shots.tsx';
import type {P} from '../v58-turon/shots.tsx';
import {CityWorld} from './world.tsx';
import {CITY, cameraAt} from './cam.ts';

type Part = (p: P) => React.ReactNode;
/** `zoom` = how far the picture creeps in over the shot, toward the point `at` (percent of the frame). */
type Look = {World: Part; Arms?: Part; Top: Part; zoom: number; at: string};

const Card = ({p, at, until, top, children, size = 27}: {p: P; at: number; until?: number; top: number; children: string; size?: number}) =>
  <Pop t={p.t} at={at} until={until} top={top}><Tag size={size}>{children}</Tag></Pop>;
const Big = ({p, at, until, top, children, size = 50, color}: {p: P; at: number; until?: number; top: number; children: string; size?: number; color?: string}) =>
  <Pop t={p.t} at={at} until={until} top={top}><Title size={size} color={color}>{children}</Title></Pop>;

const inCity = (id: SceneId): Part => p => <CityWorld id={id} {...p} />;

const SCENES: Record<SceneId, Look> = {
  hook: {World: inCity('hook'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.15} until={p.c('spanish') - .1} top={90} size={80}>TURON</Big>
    <Big p={p} at={p.c('spanish')} until={p.c('ibang') - .1} top={85} size={52}>{'PANGALANG\nESPANYOL?!'}</Big>
    <Big p={p} at={p.c('ibang')} until={p.c('paano') - .1} top={105} size={62} color="#fff">IBANG-IBA!</Big>
    <Big p={p} at={p.c('paano')} top={90} size={52}>{'PAANO\nNANGYARI?'}</Big>
  </>},
  meet: {World: inCity('meet'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={p.c('nena')} top={75} size={44}>{'SI ALING\nNENA!'}</Big>
  </>},
  slice: {World: SliceShot, zoom: .08, at: '55% 55%', Top: p => <>
    <Card p={p} at={p.c('una')} top={90}>{'1. PUMILI NG\nHINOG NA SABA'}</Card>
    <Big p={p} at={p.c('hiwa')} top={200} size={40}>{'HIWAIN NANG\nPAHABA'}</Big>
  </>},
  sugar: {World: SugarShot, zoom: .07, at: '45% 55%', Top: p => <>
    <Card p={p} at={.15} top={90}>{'2. IGULONG SA\nBROWN SUGAR'}</Card>
    <Big p={p} at={p.c('langka')} top={200} size={48}>+ LANGKA!</Big>
  </>},
  wrap: {World: WrapScene, Arms: WrapArms, zoom: .07, at: '50% 55%', Top: p => <>
    <Card p={p} at={.15} top={36} size={24}>{'3. IBALOT SA\nLUMPIA WRAPPER'}</Card>
    <Big p={p} at={p.c('parang')} until={p.c('matamis') - .05} top={690} size={36} color="#fff">PARANG LUMPIA…</Big>
    <Big p={p} at={p.c('matamis')} top={685} size={44}>PERO MATAMIS!</Big>
  </>},
  fry: {World: FryShot, Arms: p => fryIsClose(p) ? null : <StallArms {...p} />, zoom: .08, at: '60% 60%', Top: p => <>
    <Card p={p} at={.15} until={p.c('ingat') - .05} top={80}>4. IPRITO</Card>
    <Big p={p} at={p.c('ginto')} until={p.c('karamel') - .05} top={170} size={44}>{'MALUTONG AT\nKULAY GINTO'}</Big>
    <Big p={p} at={p.c('karamel')} until={p.c('ingat') - .05} top={175} size={52}>KARAMEL!</Big>
    <Big p={p} at={p.c('ingat')} top={110} size={60} color="#fff">{'INGAT!\nMAINIT!'}</Big>
  </>},
  name: {World: inCity('name'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.1} until={p.c('turron') - .1} top={85} size={42}>{'SAAN GALING\nANG PANGALAN?'}</Big>
    <Card p={p} at={p.c('turron')} until={p.c('hiniram') - .05} top={85} size={30}>{'TURRÓN\nmatamis ng Espanya'}</Card>
    <Big p={p} at={p.c('almendras')} until={p.c('hiniram') - .05} top={190} size={34} color="#fff">MAY ALMENDRAS</Big>
    <Big p={p} at={p.c('hiniram')} top={80} size={42}>{'PANGALAN LANG\nANG HINIRAM!'}</Big>
    <Card p={p} at={p.c('saging')} top={200}>SAGING ANG LAMAN!</Card>
  </>},
  lumpia: {World: inCity('lumpia'), zoom: 0, at: '50% 50%', Top: p => <>
    <Card p={p} at={p.c('lumpia')} top={85}>{'PINANINIWALAANG\nHANGO SA LUMPIA'}</Card>
    <Big p={p} at={p.c('tsino')} top={195} size={36}>{'IMPLUWENSIYANG\nTSINO'}</Big>
    <Pop t={p.t} at={p.c('lumpia') + .2} top={715}><div style={{display: 'flex', gap: 120}}><Tag size={22}>LUMPIA</Tag><Tag size={22} back="#FFE14D">TURON</Tag></div></Pop>
  </>},
  names: {World: inCity('names'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.1} until={p.c('batangas') - .1} top={85} size={44}>{'MAY IBA PA\nITONG PANGALAN!'}</Big>
    <Card p={p} at={p.c('batangas')} until={p.c('malabon') - .1} top={85} size={25}>{'BATANGAS • CAVITE • QUEZON'}</Card>
    <Big p={p} at={p.c('sagimis')} until={p.c('malabon') - .1} top={155} size={66}>SAGIMIS</Big>
    <Card p={p} at={p.c('malabon')} top={85} size={30}>SA MALABON:</Card>
    <Big p={p} at={p.c('monggo')} until={p.c('valencia') - .1} top={160} size={42} color="#fff">{'TURON =\nMONGGO'}</Big>
    <Big p={p} at={p.c('valencia')} top={160} size={44}>{'MAY SAGING =\nVALENCIA!'}</Big>
  </>},
  today: {World: inCity('today'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={p.c('merienda') - .4} until={p.c('kanto') - .1} top={70} size={44}>{'PABORITONG\nMERIENDA!'}</Big>
    <Card p={p} at={p.c('kanto')} top={50} size={22}>SA KANTO</Card>
    <Card p={p} at={p.c('palengke')} top={104} size={22}>SA PALENGKE</Card>
    <Card p={p} at={p.c('paaralan')} top={158} size={22}>SA TAPAT NG PAARALAN</Card>
  </>},
  mystery: {World: inCity('mystery'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={p.c('sino') - .2} until={p.c('walang') - .05} top={90} size={48}>{'SINO ANG UNANG\nGUMAWA?'}</Big>
    <Big p={p} at={p.c('walang')} top={95} size={52} color="#fff">{'WALANG\nNAKAKAALAM!'}</Big>
  </>},
  ask: {World: inCity('ask'), zoom: 0, at: '50% 50%', Top: p => <>
    <Big p={p} at={.2} top={80} size={44}>{'MAY LANGKA\nO WALA?'}</Big>
    <Pop t={p.t} at={p.c('comment')} top={205}><Tag size={30} back="#D7261E" color="#fff">I-COMMENT MO NA! 👇</Tag></Pop>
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
    {/* the 3D picture and her drawn arms move together, so the hands stay on the food */}
    <div style={{...layer, transform: `scale(${1 + look.zoom * (p.t / p.d) + move * .12}) rotate(${(leaving - into) * 2.5}deg)`, transformOrigin: look.at}}>
      <Stage key={city ? 'city' : s.id} time="sunny" blur={move * 24} width={width} height={height}><look.World {...p} /></Stage>
      {look.Arms && <svg width={width} height={height} viewBox="0 0 540 960" style={{...layer, filter: move ? `blur(${move * 12}px)` : undefined}}><look.Arms {...p} /></svg>}
    </div>
    {high > .02 && <>{soft('top', .2)}{soft('bottom', .15)}</>}
    {move > 0 && <AbsoluteFill style={{opacity: move * .8, background: `conic-gradient(from ${now * 900}deg at 50% 45%, #7a3a06, #ffd36a, #a85a0c, #fff0c4, #7a3a06)`, mixBlendMode: 'screen'}} />}
    <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 960, transform: `scale(${k})`, transformOrigin: '0 0'}}><look.Top {...p} /></div>
    {caption && <div style={{position: 'absolute', left: 0, right: 0, top: '84%', transform: `translateY(-50%) scale(${caption.scale})`, opacity: caption.opacity, textAlign: 'center',
      fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: caption.size * .88 * k, lineHeight: 1.15, color: '#fff',
      WebkitTextStroke: `${10 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px ${10 * k}px rgba(0,0,0,.45)`, padding: `0 ${14 * k}px`, whiteSpace: 'pre-line'}}>{caption.text}</div>}
  </AbsoluteFill>;
}
