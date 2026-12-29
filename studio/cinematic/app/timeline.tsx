// The timeline: scenes, camera, faces, poses, mouth, narration, music, places and effects over time. Drag things to other moments; the calculations are in timing.ts and sound.ts.
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {beats, lengthOf, moveBeat, moveCut, moveEnd, moveShot, snap} from '../timing.ts';
import type {Channel} from '../timing.ts';
import {clips, LEVEL, moveSound, nameOf} from '../sound.ts';
import type {Bus, Catalog, Clip} from '../sound.ts';
import type {Doc, Scene} from '../format.ts';
import type {Word} from '../../lib/word.ts';
import {ARM_NAMES, FACE_NAMES} from './acting.tsx';
import {useSmooth} from './smooth.ts';

/** What is picked on the timeline. */
export type Sel = {kind: 'sound'; id: string} | {kind: 'shot'; scene: string; i: number} | {kind: 'beat'; scene: string; actor: string; channel: Channel; frame: number};
const HEAD = 116, SOUND_ROWS = [['music', 'Music'], ['ambience', 'Places'], ['effects', 'Effects']] as const;
const VIEWED = {front: 'Front view', left: 'Left view', right: 'Right view', top: 'View from the top', wide: 'Wide view', video: 'Video camera'};
const time = (f: number, fps: number) => `${Math.floor(f / fps / 60)}:${String(Math.floor(f / fps) % 60).padStart(2, '0')}${f % fps ? '.' + String(f % fps).padStart(2, '0') : ''}`;
const same = (a: Sel | null, b: Sel) => JSON.stringify(a) === JSON.stringify(b);
/** Sounds that overlap are drawn under each other, unless one only fades into the next. */
function stack(all: Clip[]): (Clip & {lane: number})[] {
  const ends: number[] = [];
  return [...all].sort((a, b) => a.from - b.from).map(c => {let lane = ends.findIndex(e => e <= c.from + (c.row === 'effects' ? 0 : 30)); if (lane < 0) lane = ends.length; ends[lane] = c.to; return {...c, lane};});
}

type Grab = (e: React.PointerEvent | React.KeyboardEvent, start: number, make: (frame: number) => {doc: Doc; sel?: Sel}, own: number[]) => void;
type Rows = {doc: Doc; words: Word[]; peaks: number[]; known: Catalog; index: number; who: string | null; sel: Sel | null; k: number; wide: number; grab: Grab; select: (s: Sel, from: number, to: number) => void; go: (f: number) => void; mute: (b: Bus) => void};
const Block = ({from, to, k, name, title, on, look, fixed, onGrab, onEdge, onPick, style}: {from: number; to: number; k: number; name: string; title?: string; on?: boolean; look: string; fixed?: boolean; onGrab?: (e: React.PointerEvent | React.KeyboardEvent) => void; onEdge?: (part: 'from' | 'to', e: React.PointerEvent) => void; onPick: () => void; style?: React.CSSProperties}) =>
  <button className={`block ${look}`} data-on={on || undefined} data-fixed={fixed || undefined} title={title ?? name} style={{left: from * k, width: Math.max(4, (to - from) * k - 1), ...style}}
    onPointerDown={e => {if (e.button) return; onPick(); onGrab?.(e);}} onClick={e => {if (!e.detail) onPick();}} onKeyDown={e => {if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && onGrab) {e.preventDefault(); onPick(); onGrab(e);}}}>
    {onEdge && <i className="edge from" onPointerDown={e => {if (e.button) return; e.stopPropagation(); onPick(); onEdge('from', e);}} />}<span>{name}</span>{onEdge && <i className="edge to" onPointerDown={e => {if (e.button) return; e.stopPropagation(); onPick(); onEdge('to', e);}} />}</button>;

/** Everything that stays the same while the video plays. */
const Lanes = React.memo(function Lanes({doc, words, peaks, known, index, who, sel, k, wide, grab, select, go, mute}: Rows) {
  const {fps, scenes, durationInFrames: end} = doc;
  const wave = useMemo(() => {
    const by = Math.max(1, Math.ceil(peaks.length / 4000)), tops: number[] = [];
    for (let i = 0; i < peaks.length; i += by) tops.push(Math.max(...peaks.slice(i, i + by)));
    return {n: tops.length, seconds: tops.length * by / 60, path: `M0 50${tops.map((v, i) => `L${i} ${50 - v * .48}`).join('')}${tops.map((_, i) => `L${tops.length - 1 - i} ${50 + tops[tops.length - 1 - i] * .48}`).join('')}Z`};
  }, [peaks]);
  const step = [.5, 1, 2, 5, 10, 15, 30, 60, 120].find(s => s * fps * k >= 58) ?? 300, ticks = Array.from({length: Math.floor(wide / k / (step * fps)) + 1}, (_, i) => i * step * fps);
  const sounds = useMemo(() => clips(doc, known), [doc.sound, known]), off = new Set(doc.sound?.off);
  const label = (text: string, bus?: Bus) => <div className="name"><span title={text}>{text}</span>{bus && <button aria-label={`${text} sound`} aria-pressed={!off.has(bus)} title={off.has(bus) ? 'Silent. Click to hear it' : 'Click to silence it'} onClick={() => mute(bus)}>{off.has(bus) ? 'Off' : 'On'}</button>}</div>;
  const lane = (row: string, text: string, inside: React.ReactNode, bus?: Bus, tall = 1) => <div className="lane" data-row={row} data-off={(bus && off.has(bus)) || undefined} style={{'--lanes': tall} as React.CSSProperties}>{label(text, bus)}<div className="track" style={{width: wide}}>{inside}</div></div>;
  const acting = (s: Scene, channel: Channel) => {
    const a = s.actors.find(x => x.id === who);
    if (!a) return null;
    const names: Record<string, string> = channel === 'face' ? FACE_NAMES : ARM_NAMES, old = a.who.startsWith('v4:');
    const list = old ? [{frame: 0, to: lengthOf(s), name: (channel === 'face' ? a.emotion : a.motion) ?? 'idle'}] : beats(a, channel, lengthOf(s));
    return <React.Fragment key={s.id}>{list.map((b, i) => {
      const me: Sel = {kind: 'beat', scene: s.id, actor: a.id, channel, frame: b.frame};
      return <Block key={i} from={s.startFrame + b.frame} to={s.startFrame + b.to} k={k} look={channel} name={names[b.name] ?? b.name[0].toUpperCase() + b.name.slice(1)} on={same(sel, me)} fixed={!b.frame} onPick={() => select(me, s.startFrame + b.frame, s.startFrame + b.to)}
        onGrab={b.frame ? e => grab(e, s.startFrame + b.frame, f => {const m = moveBeat(s, a.id, channel, b.frame, f - s.startFrame); return {doc: {...doc, scenes: scenes.map(x => x === s ? m.scene : x)}, sel: {...me, frame: m.frame}};}, [s.startFrame + b.frame]) : undefined} />;})}
      {channel === 'arms' && a.to && <i className="walk" title={`${a.id} walks`} style={{left: (s.startFrame + Math.max(0, a.leave ?? 0)) * k, width: Math.max(2, (Math.min(lengthOf(s), a.arrive ?? 1) - Math.max(0, a.leave ?? 0)) * k)}} />}</React.Fragment>;
  };
  const mouths = scenes.flatMap(s => {const who = s.actors.filter(a => a.speaks).map(a => a.id).join(', '); return who ? [{s, who}] : [];}), speakers = new Set(mouths.map(m => m.who)), spoken = words.filter(w => w.start * fps < wide / k);
  return <>
    <div className="corner" /><div className="head">{ticks.map(f => <span key={f} style={{left: HEAD + f * k}}>{time(f, fps)}</span>)}</div>
    {lane('scenes', 'Scenes', <><div className="strip">{scenes.map((s, i) => <button key={s.id} style={{left: s.startFrame * k, width: Math.max(2, lengthOf(s) * k - 2)}} aria-current={i === index} title={s.caption ?? s.id} onClick={() => go(s.startFrame)}>{s.id}</button>)}</div>
      {scenes.map((s, i) => <i key={s.id} className="cut" data-cut={i + 1} title={i < scenes.length - 1 ? `Drag to change where "${scenes[i + 1].id}" begins` : 'Drag to make the video longer or shorter'} style={{left: s.endFrame * k - 1}}
        onPointerDown={e => {if (!e.button) grab(e, s.endFrame, f => ({doc: i < scenes.length - 1 ? moveCut(doc, i + 1, f) : moveEnd(doc, f)}), [s.endFrame]);}} />)}</>)}
    {lane('camera', 'Camera', scenes.map(s => {
      const c = s.camera, v = s.view, all = {from: s.startFrame, to: s.endFrame, k, look: 'camera', fixed: true, onPick: () => go(s.startFrame)};
      if (v && v.view !== 'video') return <Block key={s.id} {...all} name={VIEWED[v.view]} />;
      if (c.type === 'v4') return <Block key={s.id} {...all} name="V4 camera" />;
      const seen = c.shots.filter((h, i) => !i || h.frame < lengthOf(s));
      return seen.map((h, i) => {
        const me: Sel = {kind: 'shot', scene: s.id, i}, from = s.startFrame + (i ? h.frame : 0), to = s.startFrame + Math.min(lengthOf(s), seen[i + 1]?.frame ?? lengthOf(s));
        return <Block key={s.id + i} from={from} to={to} k={k} look="camera" fixed={!i} name={`Shot ${i + 1}`} title={`Shot ${i + 1}${h.glide && i ? `: the camera travels there in ${(h.glide / fps).toFixed(1)} s` : ''}`} on={same(sel, me)} onPick={() => select(me, from, to)}
          style={h.glide && i ? {backgroundImage: `linear-gradient(90deg,#8fbbe066 ${Math.min(h.glide, to - from) * k}px,transparent 0)`} : undefined}
          onGrab={i ? e => grab(e, from, f => ({doc: {...doc, scenes: scenes.map(x => x === s ? moveShot(s, i, f - s.startFrame) : x)}}), [from]) : undefined} />;
      });
    }))}
    {who && lane('face', `${who}: face`, scenes.map(s => acting(s, 'face')))}
    {who && lane('body', `${who}: body`, scenes.map(s => acting(s, 'arms')))}
    {lane('mouth', speakers.size === 1 ? `Mouth: ${[...speakers][0]}` : 'Mouth', mouths.length ? mouths.map(({s, who}) => <React.Fragment key={s.id}>{spoken.filter(w => w.end * fps > s.startFrame && w.start * fps < s.endFrame).map((w, i) =>
      <i key={i} className="said" title={`${who}: ${w.text}`} style={{left: Math.max(s.startFrame, w.start * fps) * k, width: Math.max(1, (Math.min(s.endFrame, w.end * fps) - Math.max(s.startFrame, w.start * fps)) * k - 1)}} />)}</React.Fragment>) : <em>Nobody's mouth follows the narration</em>)}
    {lane('voice', 'Narration', <>{wave.n > 1 && <svg className="wave" viewBox={`0 0 ${wave.n - 1} 100`} preserveAspectRatio="none" style={{width: wave.seconds * fps * k}}><path d={wave.path} /></svg>}
      {k >= 3.4 && spoken.map((w, i) => <button key={i} className="word" title={w.text} style={{left: w.start * fps * k, width: Math.max(2, ((words[i + 1]?.start ?? w.end) - w.start) * fps * k)}} onClick={() => go(Math.round(w.start * fps))}>{w.text}</button>)}</>, 'voice')}
    {SOUND_ROWS.map(([row, text]) => {
      const list = stack(sounds.filter(c => c.row === row)), tall = Math.max(1, ...list.map(c => c.lane + 1));
      return <React.Fragment key={row}>{lane(row, text, list.map(c => {
        const me: Sel = {kind: 'sound', id: c.id}, part = (p: 'all' | 'from' | 'to', start: number) => (e: React.PointerEvent | React.KeyboardEvent) => grab(e, start, f => ({doc: moveSound(doc, c.id, p, f)}), [c.from, c.to]);
        return <Block key={c.id} from={c.from} to={c.to} k={k} look={row} name={nameOf(c.sound)} title={`${nameOf(c.sound)}, ${time(c.from, fps)} to ${time(c.to, fps)}`} on={same(sel, me)} style={{top: `calc(${c.lane} * var(--high) + 2px)`}}
          onPick={() => select(me, c.from, c.to)} onGrab={part('all', c.from)} onEdge={row === 'effects' ? undefined : (p, e) => part(p, c[p])(e)} />;
      }), row, tall)}</React.Fragment>;
    })}
    <div className="ruler" aria-hidden="true">{ticks.map(f => <span key={f} style={{left: HEAD + f * k}} />)}</div>
    <i className="after" style={{left: HEAD + end * k}} />
  </>;
});

export function Timeline({frame, zoom, playing, edit, setSel, ...rest}: Omit<Rows, 'k' | 'wide' | 'grab'> & {frame: number; /** 0 shows everything, 1 is the closest. */ zoom: number; playing: boolean; edit: (d: Doc) => void; setSel: (s: Sel | null) => void}) {
  const {doc, go} = rest, last = doc.durationInFrames - 1, box = useRef<HTMLDivElement>(null), [room, setRoom] = useState(900);
  useLayoutEffect(() => {const el = box.current!, watch = new ResizeObserver(() => setRoom(el.clientWidth)); watch.observe(el); setRoom(el.clientWidth); return () => watch.disconnect();}, []);
  const drag = useRef<{x: number; left: number; start: number; k: number; spots: number[]; make: Parameters<Grab>[2]; moved: boolean} | null>(null), [held, setHeld] = useState<number | null>(null);
  const {shown, send, end} = useSmooth(doc, edit);
  // while the end is dragged the scale stands still, or it would run away from the mouse
  const fit = Math.max(.02, (room - HEAD - 40) / doc.durationInFrames), scale = held ?? fit * (Math.max(10, fit * 1.5) / fit) ** zoom, wide = Math.max(room - HEAD, Math.round(shown.durationInFrames * scale) + 40);
  const now = useRef({doc, k: scale, words: rest.words, frame}); now.current = {doc, k: scale, words: rest.words, frame};
  const grab = useRef<Grab>((e, start, make, own) => {
    const {doc, k, words, frame} = now.current;
    if ('key' in e) {const by = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1), to = make(start + by); edit(to.doc); if (to.sel) setSel(to.sel); return;}
    box.current!.setPointerCapture(e.pointerId);
    const spots = [0, frame, ...words.map(w => w.start * doc.fps), ...doc.scenes.map(s => s.endFrame), ...(['music', 'ambience'] as const).flatMap(r => (doc.sound?.[r] ?? []).flatMap(c => [c.from, c.to]))].filter(f => !own.includes(f));
    drag.current = {x: e.clientX, left: box.current!.scrollLeft, start, k, spots, make, moved: false};
  }).current;
  const at = (e: React.PointerEvent) => {const d = drag.current!, f = d.start + (e.clientX - d.x + box.current!.scrollLeft - d.left) / d.k; return d.make(e.altKey ? Math.round(f) : snap(f, d.spots, 6 / d.k));};
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved) {if (Math.abs(e.clientX - d.x) < 3) return; d.moved = true; setHeld(d.k);}
    const to = at(e); send(to.doc); if (to.sel) setSel(to.sel);
  };
  const drop = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.moved) {const to = e.type === 'pointerup' ? at(e) : undefined; end(to?.doc); if (to?.sel) setSel(to.sel); setHeld(null);}
    drag.current = null;
  };
  // zooming keeps the moment that is on in its place
  const before = useRef(scale);
  useLayoutEffect(() => {if (before.current !== scale && held === null && zoom) box.current!.scrollLeft += frame * (scale - before.current); before.current = scale;}, [scale, held]);
  useEffect(() => {
    const el = box.current!, x = HEAD + frame * scale;
    if (playing && (x > el.scrollLeft + el.clientWidth - 30 || x < el.scrollLeft + HEAD)) el.scrollLeft = x - HEAD - 30;
  }, [frame, playing, scale]);
  // a key pressed after using the mouse here belongs to the video again (Space plays), not to the block that was clicked
  return <div ref={box} className="timeline" data-held={held !== null || undefined} onMouseDown={e => {if (e.target instanceof HTMLInputElement) return; e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur();}} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
    <div className="sheet" style={{width: HEAD + wide}}>
      <input type="range" aria-label="Time" min={0} max={last} value={Math.min(last, frame)} style={{marginLeft: HEAD - 7, width: last * scale + 14}} onChange={e => {setSel(null); go(Number(e.target.value));}} />
      <Lanes {...rest} doc={shown} k={scale} wide={wide} grab={grab} />
      <i className="playhead" style={{left: HEAD + frame * scale}} />
    </div>
  </div>;
}
