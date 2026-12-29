// The studio page: opens a scene file and plays it with the same picture code as the final render.
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import type {PlayerRef} from '@remotion/player';
import {Cinema, readyScenes} from '../cinema.tsx';
import type {Media} from '../cinema.tsx';
import {sceneAt, sizeOf} from '../format.ts';
import type {Doc} from '../format.ts';
import type {Word} from '../../lib/word.ts';

type Open = {id: string; doc: Doc; words: Word[]; media: Media};
type Listed = {id: string; title: string; from: string};
const ask = async <T,>(url: string): Promise<T> => {
  const answer = await fetch(url), body = await answer.json();
  if (!answer.ok) throw Error(body.error);
  return body;
};
const clock = (frame: number, fps: number) => `${Math.floor(frame / fps / 60)}:${String(Math.floor(frame / fps) % 60).padStart(2, '0')}.${String(frame % fps).padStart(2, '0')}`;

/** The largest size that fits the space, never above the size the picture is drawn at. */
function useFit([w, h]: [number, number]) {
  const box = useRef<HTMLElement>(null), [size, set] = useState<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = box.current!, fit = () => {
      const pad = 28, k = Math.max(.05, Math.min(1, (el.clientWidth - pad) / w, (el.clientHeight - pad) / h));
      set([Math.round(w * k), Math.round(h * k)]);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [w, h]);
  return {box, size};
}

function Desk({open, start}: {open: Open; start: number}) {
  const {doc} = open, last = doc.durationInFrames - 1, player = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(start), [playing, setPlaying] = useState(false), {box, size} = useFit(sizeOf(doc)), ready = size !== null;
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const at = (e: {detail: {frame: number}}) => setFrame(e.detail.frame), on = () => setPlaying(true), off = () => setPlaying(false);
    p.addEventListener('frameupdate', at); p.addEventListener('play', on); p.addEventListener('pause', off); p.addEventListener('ended', off);
    return () => {p.removeEventListener('frameupdate', at); p.removeEventListener('play', on); p.removeEventListener('pause', off); p.removeEventListener('ended', off);};
  }, [ready]);
  const on = sceneAt(doc, frame);
  // build the scenes one after another before the first play, so playing never has to stop for one
  const [built, setBuilt] = useState<number[]>([]), drawn = useCallback((i: number) => setBuilt(was => was.includes(i) ? was : [...was, i]), []);
  const wanted = readyScenes(doc, on.index), next = wanted.find(i => !built.includes(i)), waiting = built.length < wanted.length;
  const building = wanted.filter(i => built.includes(i) || i === next).join();
  const inputProps = useMemo(() => ({doc, words: open.words, media: open.media, live: {ready: building.split(',').filter(Boolean).map(Number), drawn}}), [doc, open, building, drawn]);
  const go = (to: number) => player.current?.seekTo(Math.max(0, Math.min(last, to)));
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('select, input, button')) return;
      if (e.code === 'Space') {e.preventDefault(); if (!waiting) player.current?.toggle();}
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {const p = player.current; if (p) {p.pause(); go(p.getCurrentFrame() + (e.code === 'ArrowLeft' ? -1 : 1));}}
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [last, waiting]);
  return <>
    <main ref={box}>{size && <div className="view" style={{width: size[0], height: size[1]}}>
      <Player ref={player} component={Cinema} inputProps={inputProps} durationInFrames={doc.durationInFrames} fps={doc.fps}
        compositionWidth={sizeOf(doc)[0]} compositionHeight={sizeOf(doc)[1]} initialFrame={start} style={{width: size[0], height: size[1]}} acknowledgeRemotionLicense
        errorFallback={({error}) => <p className="note bad">This scene could not be drawn: {error.message}</p>} /></div>}</main>
    <footer>
      <div className="row">
        <button className="main" disabled={waiting} onClick={e => playing ? player.current?.pause() : player.current?.play(e)}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => {player.current?.pause(); go(0);}}>Reset</button>
        {waiting && <span role="status" className="soft">Preparing scenes: {built.length} of {wanted.length}</span>}
        <span className="clock"><b>{clock(frame, doc.fps)}</b> / {clock(doc.durationInFrames, doc.fps)} &nbsp; frame <b>{frame}</b></span>
      </div>
      <div className="strip">{doc.scenes.map((s, i) => <button key={s.id} style={{flex: s.endFrame - s.startFrame}} aria-current={i === on.index} title={s.caption ?? s.id} onClick={() => go(s.startFrame)}>{s.id}</button>)}</div>
      <input type="range" aria-label="Time" min={0} max={last} value={frame} onChange={e => go(Number(e.target.value))} />
    </footer>
  </>;
}

function App() {
  const asked = new URLSearchParams(location.search);
  const [list, setList] = useState<Listed[]>([]), [id, setId] = useState(asked.get('scene') ?? ''), [open, setOpen] = useState<Open | null>(null), [wrong, setWrong] = useState('');
  useEffect(() => {ask<Listed[]>('/api/scenes').then(all => {setList(all); setId(was => was || all[0]?.id || '');}).catch(e => setWrong(e.message));}, []);
  useEffect(() => {
    if (!id) return;
    let current = true;
    setOpen(null); setWrong('');
    ask<Omit<Open, 'id'>>(`/api/scene?id=${encodeURIComponent(id)}`).then(got => {if (current) setOpen({id, ...got});}).catch(e => {if (current) setWrong(e.message);});
    return () => {current = false;};
  }, [id]);
  const start = open && open.id === asked.get('scene') ? Math.max(0, Math.min(open.doc.durationInFrames - 1, Math.floor(Number(asked.get('frame')) || 0))) : 0;
  return <>
    <header><h1>NOA Cinematic Studio</h1><select aria-label="Scene file" value={id} onChange={e => setId(e.target.value)}>{list.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></header>
    {wrong ? <p className="note bad">{wrong}</p> : open ? <Desk key={open.id} open={open} start={start} /> : <p className="note">Opening the scene...</p>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
