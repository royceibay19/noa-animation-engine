// V5.2 fork of v51/render/Player51.tsx: language-specific captions, notes, comment CTA (from the hook plan) and outro text.
// V5.1 player (fork of m6/render/Player6.tsx; M6 untouched): identical hook / captions / CTA / TheQuietWhy outro / audio,
// with the V5.1 story scene.
// M6 player (generic): 3-6 s hook (pre-roll teaser + opening narration under a hook banner) -> QC-corrected story
// with karaoke captions -> comment CTA near the ending -> TheQuietWhy end card.
// Audio: narration (approved take, offset only), story SFX + ambience, ducked music bed, hook/outro SFX.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {StoryScene, storyAudio} from './Scene52';
import type {Story} from './Scene52';
import {STRINGS} from '../lang/strings.ts';
import {KaraokeCaptions} from './Captions52';
import {CommentSticker} from '../../m5/render/Cta';
import {resolveSound} from '../../m5/render/M5Player';
import {BrandOutro, CREAM, AMBER, INK} from './Brand52';
import {musicVolume6, ZONES6} from '../../m6/rig/hook6.ts';
import type {HookPlan6} from '../../m6/rig/hook6.ts';
import type {PlanQC} from '../qc/plan52.ts';
import {musicSegments} from '../../v51/rig/music51.ts';
type HookPlan51 = HookPlan6 & {musicStart?: number; musicFrames?: number};

export type Item = {story: Story; hook: HookPlan6; qc: Pick<PlanQC, 'hookCorr' | 'hookZoom' | 'split'>};
const GRADE = 'saturate(.6) contrast(1.22) brightness(.96)';
const H = 1920;
const clampOpt = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const big = {fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#ffe45b', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', textShadow: '0 10px 0 #111', letterSpacing: -2} as const;

function NoteTag({text, size = 40}: {text: string; size?: number}) {
  return <div style={{display: 'inline-block', background: '#ffffffee', color: INK, fontFamily: 'Arial, sans-serif', fontWeight: 800, fontSize: size, padding: '8px 22px', borderRadius: 30, border: `4px solid ${INK}`, boxShadow: `0 5px 0 ${INK}`}}>{text}</div>;
}
let LANG: 'en' | 'tl' = 'en';   // set per render from story.lang (one composition = one language)
const noteText = (n: string) => n === 'fictional character' ? STRINGS[LANG].fictionalCharacter : n === 'source: to be added before publishing' ? STRINGS[LANG].sourceNote : n;

/** Big pre-roll title (top zone). */
function Title({hook, f}: {hook: HookPlan6; f: number}) {
  const slam = interpolate(f, [2, 6, 9], [2.3, .94, 1], clampOpt);
  const shake = f >= 6 && f < 12 ? Math.sin(f * 3.1) * 10 : 0;
  const up = interpolate(f, [8, 14], [80, 0], clampOpt), op = interpolate(f, [8, 13], [0, 1], clampOpt);
  const out = interpolate(f, [hook.teaser - 4, hook.teaser], [1, 0], clampOpt);
  const T = hook.title;
  return <div style={{position: 'absolute', top: ZONES6.titleBig[0] * H, left: 40, right: 40, textAlign: 'center', opacity: out}}>
    {T.tag && <div style={{transform: `scale(${slam}) translateX(${shake}px)`, ...big, fontSize: 230}}>{T.tag}</div>}
    {T.top && <div style={{transform: `scale(${slam}) translateX(${shake}px)`, ...big, fontSize: T.top.length > 12 ? 130 : 190, lineHeight: 1.02}}>{T.top}</div>}
    {T.bottom && <div style={{transform: `translateY(${up}px)`, opacity: op, marginTop: 24, ...big, color: '#fff', fontSize: 64, WebkitTextStroke: '5px #111', textShadow: '0 6px 0 #111'}}>{T.bottom}</div>}
    {T.note && <div style={{opacity: op, marginTop: 18}}><NoteTag text={noteText(T.note)} /></div>}
  </div>;
}

/** Compact hook banner (top band) while the opening narration plays, until the hook ends. */
function Banner({hook, f}: {hook: HookPlan6; f: number}) {
  if (f < hook.offset || f >= hook.hookEnd) return null;
  const inK = interpolate(f, [hook.offset, hook.offset + 6], [0, 1], clampOpt), outK = interpolate(f, [hook.hookEnd - 6, hook.hookEnd], [1, 0], clampOpt);
  const T = hook.title, k = Math.min(inK, outK);
  const pill = (text: string, bg: string) => <div style={{background: bg, color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 46, padding: '10px 22px', border: '5px solid #111', borderRadius: 12, boxShadow: '0 6px 0 #111'}}>{text}</div>;
  const main = T.tag ?? T.top ?? T.bottom;
  return <div style={{position: 'absolute', top: ZONES6.banner[0] * H, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, opacity: k, transform: `translateY(${(k - 1) * 60}px)`}}>
    {T.left && T.right ? <div style={{display: 'flex', gap: 18, alignItems: 'center'}}>{pill(T.left, '#1f7a3a')}<span style={{...big, fontSize: 44, color: '#fff', WebkitTextStroke: '4px #111'}}>vs</span>{pill(T.right, '#b3261e')}</div>
      : main && <div style={{...big, fontSize: main.length > 14 ? 76 : 104, WebkitTextStroke: '6px #111', textShadow: '0 7px 0 #111'}}>{main}</div>}
    {T.note && <NoteTag text={noteText(T.note)} size={32} />}
  </div>;
}

function SplitTrap({story, hook, qc, f}: {story: Story; hook: HookPlan6; qc: Item['qc']; f: number}) {
  const T = hook.title, slide = interpolate(f, [0, 8], [1, 0], {extrapolateRight: 'clamp'}), L = qc.split!.left, R = qc.split!.right;
  const label = (text: string, color: string, delay: number) => <div style={{transform: `scale(${interpolate(f, [delay, delay + 5], [0, 1], clampOpt)})`, background: color, color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 54, padding: '16px 22px', border: '6px solid #111', borderRadius: 14, boxShadow: '0 8px 0 #111', textAlign: 'center'}}>{text}</div>;
  return <AbsoluteFill>
    {/* QC-computed layout: each half is framed wider and its subject centred in that half */}
    <AbsoluteFill style={{clipPath: 'polygon(0 0, 52% 0, 48% 100%, 0 100%)', filter: GRADE}}><AbsoluteFill style={{transform: `translate(${L.shiftX - slide * 540}px, ${L.shiftY}px)`}}><StoryScene story={story} frame={L.src} overlays={false} zoom={L.zoom} corr={L.corr} /></AbsoluteFill></AbsoluteFill>
    <AbsoluteFill style={{clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 48% 100%)', filter: GRADE}}><AbsoluteFill style={{transform: `translate(${R.shiftX + slide * 540}px, ${R.shiftY}px)`}}><StoryScene story={story} frame={R.src} overlays={false} zoom={R.zoom} corr={R.corr} /></AbsoluteFill></AbsoluteFill>
    <svg width="1080" height="1920" style={{position: 'absolute'}}><path d="M562 0 L518 1920" stroke="#fff" strokeWidth="14" /><path d="M562 0 L518 1920" stroke="#111" strokeWidth="5" /></svg>
    <div style={{position: 'absolute', top: ZONES6.titleBig[0] * H + 40, left: 30, width: 470}}>{label(T.left ?? '', '#1f7a3a', 3)}</div>
    <div style={{position: 'absolute', top: ZONES6.titleBig[0] * H + 250, right: 30, width: 470}}>{label(T.right ?? '', '#b3261e', 9)}</div>
    {T.note && <div style={{position: 'absolute', top: ZONES6.titleBig[0] * H + 470, right: 30, opacity: interpolate(f, [12, 16], [0, 1], clampOpt)}}><NoteTag text={T.note} size={30} /></div>}
  </AbsoluteFill>;
}

export function Player52({story, hook, qc}: Item) {
  const f = useCurrentFrame();
  LANG = story.lang ?? 'en';
  const {offset, teaser} = hook;
  const audio = useMemo(() => storyAudio(story, resolveSound), [story]);
  const end = story.narration.endFrame, storyFrames = story.durationInFrames, outro = hook.outroPlan;
  const music = resolveSound(hook.music, 0);
  const hookStoryEnd = hook.hookEnd - offset;

  let picture: React.ReactNode;
  if (f < teaser) {
    if (hook.visual.mode === 'split') picture = <SplitTrap story={story} hook={hook} qc={qc} f={f} />;
    else {
      const src = hook.visual.mode === 'flashforward' ? hook.visual.src + Math.round(f * .5) : hook.visual.src;
      const zoom = qc.hookZoom + (hook.visual.mode === 'flashforward' ? f * .002 : f * .004);
      picture = <AbsoluteFill style={{filter: GRADE}}><StoryScene story={story} frame={src} overlays={false} zoom={zoom} corr={qc.hookCorr} /></AbsoluteFill>;
    }
  } else if (f < offset) {
    const k = (f - teaser) / (offset - teaser);
    if (hook.visual.mode === 'flashforward') {
      const back = Math.round((hook.visual.src + hook.visual.span) * (1 - k));
      picture = <AbsoluteFill style={{filter: `${GRADE} hue-rotate(${k * 40}deg)`}}><StoryScene story={story} frame={back} overlays={false} zoom={1.1} />
        <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, #fff1 0 3px, transparent 3px 9px)'}} />
        <div style={{position: 'absolute', top: 140, left: 70, color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 90, textShadow: '4px 0 #f00, -4px 0 #0ff'}}>◀◀</div></AbsoluteFill>;
    } else picture = <AbsoluteFill style={{filter: `blur(${(1 - k) * 14}px)`}}><StoryScene story={story} frame={0} overlays={false} zoom={1 + (1 - k) * .3} /></AbsoluteFill>;
  } else if (f < outro.from) {
    const sf = Math.min(storyFrames - 1, f - offset);
    const punch = hook.punches.reduce((z, p) => z + (f >= p.f && f < p.f + 10 ? p.strength * (1 - (f - p.f) / 10) : 0), 0);
    picture = <StoryScene story={story} frame={sf} overlays zoom={1 + punch} skipKinetic overlayFrom={hookStoryEnd} />;
  } else picture = <AbsoluteFill style={{filter: 'blur(16px) brightness(.7)'}}><StoryScene story={story} frame={storyFrames - 1} overlays={false} /></AbsoluteFill>;
  const flash = f < 5 ? 1 - f / 5 : f >= offset && f < offset + 4 ? .6 * (1 - (f - offset) / 4) : 0;

  return <AbsoluteFill style={{background: '#000'}}>
    {picture}
    {f < teaser && hook.visual.mode !== 'split' && <Title hook={hook} f={f} />}
    <Banner hook={hook} f={f} />
    {f >= offset && f < outro.from && <KaraokeCaptions words={story.words} t={(f - offset) / 30} emphasis={hook.emphasis} lang={story.lang ?? 'en'} />}
    <BrandOutro f={f} plan={outro} lang={story.lang ?? 'en'} />
    <CommentSticker f={f} from={hook.comment.from} to={hook.comment.to} line1={hook.comment.line1} line2={hook.comment.line2} />
    {flash > 0 && <AbsoluteFill style={{background: '#fff', opacity: flash}} />}

    <Sequence from={offset}><Audio src={staticFile(story.narration.file)} endAt={end} volume={g => interpolate(g, [end - 5, end], [1, 0], clampOpt)} /></Sequence>
    {audio.beds.map((b, i) => <Sequence key={'bed' + i} from={offset + b.from} durationInFrames={b.to - b.from}><Audio src={staticFile(b.file)} loop volume={g => b.gain * interpolate(g, [0, 6, b.to - b.from - 6, b.to - b.from], [0, 1, 1, 0], clampOpt)} /></Sequence>)}
    {audio.cues.map((c, i) => <Sequence key={'cue' + i} from={offset + c.f} durationInFrames={36}><Audio src={staticFile(c.file)} volume={c.gain * .8} /></Sequence>)}
    {/* V5.1: explicit bed segments starting musicStart frames into the track; volume on the absolute video frame */}
    {music && musicSegments(offset, hook.total, (hook as HookPlan51).musicFrames ?? 576, (hook as HookPlan51).musicStart ?? 0).map((m, i) => <Sequence key={'mus' + i} from={m.from} durationInFrames={m.len}><Audio src={staticFile(music)} startFrom={m.startFrom} volume={g => musicVolume6(g + m.from, story.words, offset, hook.total, outro.from)} /></Sequence>)}
    {hook.sfx.map((s, i) => {const file = resolveSound(s.id, i); return file ? <Sequence key={'h' + i} from={s.f} durationInFrames={50}><Audio src={staticFile(file)} volume={s.gain} /></Sequence> : null;})}
  </AbsoluteFill>;
}

/** QC composition: the corrected story picture only (no text), story frame = composition frame. */
export function QcScene({story}: {story: Story}) {
  const f = useCurrentFrame();
  return <StoryScene story={story} frame={f} overlays={false} />;
}
export {CREAM, AMBER};
