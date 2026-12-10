// M5 player (generic for any staged story + selected hook): attention trap -> story with animated captions,
// punch-ins and comment CTA -> subscribe end card. Audio: narration (approved take, offset only), story SFX +
// ambience (M3/M4), music bed ducked under the voice, hook SFX.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {StoryScene, storyAudio} from '../../m4/render/StoryScene';
import type {Story} from '../../m4/render/StoryScene';
import {KaraokeCaptions} from './Captions';
import {CommentSticker, SubscribeCard} from './Cta';
import {musicVolume, ZONES} from '../rig/hook.ts';
import type {HookPlan} from '../rig/hook.ts';
import sfxLib from '../public/sfx/manifest.json';
import m5Lib from '../public/m5audio/manifest.json';

type Lib = {sounds: Record<string, {files: string[]}>};
export const resolveSound = (key: string, n: number): string | null => {
  const a = (m5Lib as Lib).sounds[key]; if (a) return `m5audio/${a.files[Math.abs(n) % a.files.length]}`;
  const b = (sfxLib as Lib).sounds[key]; if (b) return `sfx/${b.files[Math.abs(n) % b.files.length]}`;
  return null;
};
const GRADE = 'saturate(.55) contrast(1.28) brightness(.92)';
const H = 1920;

function Title({hook, f}: {hook: HookPlan; f: number}) {
  const slam = interpolate(f, [2, 6, 9], [2.3, .94, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shake = f >= 6 && f < 12 ? Math.sin(f * 3.1) * 10 : 0;
  const up = interpolate(f, [8, 14], [80, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const op = interpolate(f, [8, 13], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const T = hook.title;
  const big = {fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#ffe45b', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', textShadow: '0 10px 0 #111', letterSpacing: -2} as const;
  return <div style={{position: 'absolute', top: ZONES.title[0] * H, left: 40, right: 40, textAlign: 'center'}}>
    {T.tag && <div style={{transform: `scale(${slam}) translateX(${shake}px)`, ...big, fontSize: 230}}>{T.tag}</div>}
    {T.top && <div style={{transform: `scale(${slam}) translateX(${shake}px)`, ...big, fontSize: T.top.length > 12 ? 130 : 190, lineHeight: 1.02}}>{T.top}</div>}
    {T.bottom && <div style={{transform: `translateY(${up}px)`, opacity: op, marginTop: 24, ...big, color: '#fff', fontSize: 64, WebkitTextStroke: '5px #111', textShadow: '0 6px 0 #111'}}>{T.bottom}</div>}
    {T.note && <div style={{opacity: op, marginTop: 14, color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: 34, fontWeight: 700, textShadow: '0 2px 6px #000'}}>{T.note === 'fictional character' ? '(fictional character)' : T.note}</div>}
  </div>;
}

function SplitTrap({story, hook, f}: {story: Story; hook: HookPlan; f: number}) {
  const T = hook.title, slide = interpolate(f, [0, 8], [1, 0], {extrapolateRight: 'clamp'});
  const label = (text: string, color: string, delay: number) => <div style={{transform: `scale(${interpolate(f, [delay, delay + 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})})`, background: color, color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 54, padding: '16px 22px', border: '6px solid #111', borderRadius: 14, boxShadow: '0 8px 0 #111', textAlign: 'center'}}>{text}</div>;
  return <AbsoluteFill>
    {/* each half shows the CENTRE of its own shot (where the camera subject is), shifted into its half */}
    <AbsoluteFill style={{clipPath: 'polygon(0 0, 52% 0, 48% 100%, 0 100%)', filter: GRADE}}><AbsoluteFill style={{transform: `translateX(${-270 - slide * 540}px)`}}><StoryScene story={story} frame={hook.visual.src} overlays={false} zoom={1.15} /></AbsoluteFill></AbsoluteFill>
    <AbsoluteFill style={{clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 48% 100%)', filter: GRADE}}><AbsoluteFill style={{transform: `translateX(${270 + slide * 540}px)`}}><StoryScene story={story} frame={hook.visual.srcB ?? hook.visual.src} overlays={false} zoom={1.15} /></AbsoluteFill></AbsoluteFill>
    <svg width="1080" height="1920" style={{position: 'absolute'}}><path d="M562 0 L518 1920" stroke="#fff" strokeWidth="14" /><path d="M562 0 L518 1920" stroke="#111" strokeWidth="5" /></svg>
    <div style={{position: 'absolute', top: ZONES.title[0] * H + 60, left: 30, width: 470}}>{label(T.left ?? '', '#1f7a3a', 3)}</div>
    <div style={{position: 'absolute', top: ZONES.title[0] * H + 300, right: 30, width: 470}}>{label(T.right ?? '', '#b3261e', 9)}</div>
    {T.note && <div style={{position: 'absolute', top: ZONES.title[0] * H + 520, right: 40, color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: 32, fontWeight: 700, textShadow: '0 2px 6px #000'}}>{T.note}</div>}
  </AbsoluteFill>;
}

export function M5Player({story, hook}: {story: Story; hook: HookPlan}) {
  const f = useCurrentFrame();
  const {offset, teaser} = hook;
  const audio = useMemo(() => storyAudio(story, resolveSound), [story]);
  const end = story.narration.endFrame;
  const storyFrames = story.durationInFrames;
  const music = resolveSound(hook.music, 0);

  // ---------------- picture
  let picture: React.ReactNode;
  if (f < teaser) {
    if (hook.visual.mode === 'split') picture = <SplitTrap story={story} hook={hook} f={f} />;
    else {
      const src = hook.visual.mode === 'flashforward' ? hook.visual.src + Math.round(f * .5) : hook.visual.src;
      const zoom = hook.visual.mode === 'flashforward' ? 1.12 + f * .004 : 1.04 + f * .006;
      picture = <AbsoluteFill style={{filter: GRADE}}><StoryScene story={story} frame={src} overlays={false} zoom={zoom} /></AbsoluteFill>;
    }
  } else if (f < offset) {
    const k = (f - teaser) / (offset - teaser);
    if (hook.visual.mode === 'flashforward') {
      const back = Math.round((hook.visual.src + hook.visual.span) * (1 - k));
      picture = <AbsoluteFill style={{filter: `${GRADE} hue-rotate(${k * 40}deg)`}}><StoryScene story={story} frame={back} overlays={false} zoom={1.1} />
        <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, #fff1 0 3px, transparent 3px 9px)'}} />
        <div style={{position: 'absolute', top: 140, left: 70, color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 90, textShadow: '4px 0 #f00, -4px 0 #0ff'}}>◀◀</div></AbsoluteFill>;
    } else picture = <AbsoluteFill style={{filter: `blur(${(1 - k) * 14}px)`}}><StoryScene story={story} frame={0} overlays={false} zoom={1 + (1 - k) * .3} /></AbsoluteFill>;
  } else {
    const sf = Math.min(storyFrames - 1, f - offset);
    const punch = hook.punches.reduce((z, p) => z + (f >= p.f && f < p.f + 10 ? p.strength * (1 - (f - p.f) / 10) : 0), 0);
    picture = <StoryScene story={story} frame={sf} overlays zoom={1 + punch} skipKinetic />;
  }
  const flash = f < 5 ? 1 - f / 5 : f >= offset && f < offset + 4 ? .6 * (1 - (f - offset) / 4) : 0;

  return <AbsoluteFill style={{background: '#000'}}>
    {picture}
    {f < teaser && hook.visual.mode !== 'split' && <Title hook={hook} f={f} />}
    {f >= offset && f < offset + storyFrames && <KaraokeCaptions words={story.words} t={(f - offset) / 30} emphasis={hook.emphasis} />}
    <CommentSticker f={f} from={hook.comment.from} to={hook.comment.to} line1={hook.comment.line1} line2={hook.comment.line2} />
    <SubscribeCard f={f} from={hook.subscribe.from} press={hook.subscribe.press} />
    {flash > 0 && <AbsoluteFill style={{background: '#fff', opacity: flash}} />}

    {/* ---------------- sound */}
    <Sequence from={offset}><Audio src={staticFile(story.narration.file)} endAt={end} volume={g => interpolate(g, [end - 5, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /></Sequence>
    {audio.beds.map((b, i) => <Sequence key={'bed' + i} from={offset + b.from} durationInFrames={b.to - b.from}><Audio src={staticFile(b.file)} loop volume={g => b.gain * interpolate(g, [0, 6, b.to - b.from - 6, b.to - b.from], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /></Sequence>)}
    {audio.cues.map((c, i) => <Sequence key={'cue' + i} from={offset + c.f} durationInFrames={36}><Audio src={staticFile(c.file)} volume={c.gain * .8} /></Sequence>)}
    {music && <Sequence from={offset}><Audio src={staticFile(music)} loop volume={g => musicVolume(g + offset, story.words, offset, hook.total, hook.subscribe.from)} /></Sequence>}
    {hook.sfx.map((s, i) => {const file = resolveSound(s.id, i); return file ? <Sequence key={'h' + i} from={s.f} durationInFrames={50}><Audio src={staticFile(file)} volume={s.gain} /></Sequence> : null;})}
  </AbsoluteFill>;
}

/** M4 test composition: the automatically staged story alone, with the approved caption style. */
export function M4Player({story}: {story: Story}) {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: '#000'}}>
    <StoryScene story={story} frame={f} overlays />
    <KaraokeCaptions words={story.words} t={f / 30} emphasis={[]} />
    <Audio src={staticFile(story.narration.file)} endAt={story.narration.endFrame} />
  </AbsoluteFill>;
}
