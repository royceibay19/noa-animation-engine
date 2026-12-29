// The studio page: opens a scene file and plays it with the same picture code as the final render.
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import type {PlayerRef} from '@remotion/player';
import {Cinema, readyScenes, viewAt} from '../cinema.tsx';
import type {Media, Reach} from '../cinema.tsx';
import {sceneAt, sizeOf} from '../format.ts';
import type {Doc, Scene} from '../format.ts';
import type {Word} from '../../lib/word.ts';
import {Panel} from './panel.tsx';
import type {Tab} from './panel.tsx';
import {Hands} from './hands.tsx';
import {begin, changedScene, describe, record, redo, undo} from '../history.ts';
import {itemOf} from '../place.ts';
import {remove} from '../library.ts';
import type {Eye} from '../view.ts';
import {Explorer} from './explorer.tsx';
import type {Inventory} from './explorer.tsx';

type Open = {/** Counts files opened, so that saving under a new name does not open it all over again. */ key: number; id: string; doc: Doc; words: Word[]; media: Media};
type Listed = {id: string; title: string; from: string};
const ask = async <T,>(url: string, send?: object): Promise<T> => {
  const answer = await fetch(url, send && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(send)}), body = await answer.json();
  if (!answer.ok) throw Error(body.error);
  return body;
};
const clock = (frame: number, fps: number) => `${Math.floor(frame / fps / 60)}:${String(Math.floor(frame / fps) % 60).padStart(2, '0')}.${String(frame % fps).padStart(2, '0')}`;

/** The largest size that fits the space, never above the size the picture is drawn at, and where to put it: on whole pixels, or the captions shift against the picture. */
function useFit([w, h]: [number, number]) {
  const box = useRef<HTMLElement>(null), [size, set] = useState<[number, number, number, number] | null>(null);
  useLayoutEffect(() => {
    const el = box.current!, fit = () => {
      const pad = 28, k = Math.max(.05, Math.min(1, (el.clientWidth - pad) / w, (el.clientHeight - pad) / h));
      const [a, b] = [Math.round(w * k), Math.round(h * k)], r = el.getBoundingClientRect(), [x, y] = [r.left + scrollX, r.top + scrollY];
      set([a, b, Math.round(x + (r.width - a) / 2) - x, Math.round(y + (r.height - b) / 2) - y]);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [w, h]);
  return {box, size};
}

/** A number for everything done with one press: of the mouse, or of the same key again and again. */
function useGesture() {
  const n = useRef(0);
  useEffect(() => {
    let key = '', at = 0;
    const mouse = () => {n.current++; key = '';}, keys = (e: KeyboardEvent) => {if (e.key !== key || (!e.repeat && e.timeStamp - at > 700)) n.current++; key = e.key; at = e.timeStamp;};
    window.addEventListener('pointerdown', mouse, true); window.addEventListener('keydown', keys, true);
    return () => {window.removeEventListener('pointerdown', mouse, true); window.removeEventListener('keydown', keys, true);};
  }, []);
  return n;
}

function Desk({open, stock, start, picker, saved, dirty}: {open: Open; stock: Inventory | string | null; start: number; picker: React.ReactNode; saved: (id: string) => void; dirty: (yes: boolean) => void}) {
  const [steps, setSteps] = useState(() => begin(open.doc)), {now: doc} = steps, gesture = useGesture(), [kept, setKept] = useState(open.doc), [title, setTitle] = useState(open.doc.title), [note, setNote] = useState<{text: string; bad?: boolean}>({text: ''}), [saving, setSaving] = useState(false);
  const last = doc.durationInFrames - 1, player = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(start), [playing, setPlaying] = useState(false), {box, size} = useFit(sizeOf(doc)), ready = size !== null;
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const at = (e: {detail: {frame: number}}) => setFrame(e.detail.frame), on = () => setPlaying(true), off = () => setPlaying(false);
    p.addEventListener('frameupdate', at); p.addEventListener('play', on); p.addEventListener('pause', off); p.addEventListener('ended', off);
    return () => {p.removeEventListener('frameupdate', at); p.removeEventListener('play', on); p.removeEventListener('pause', off); p.removeEventListener('ended', off);};
  }, [ready]);
  const on = sceneAt(doc, frame);
  const [chosen, setChosen] = useState<string | null>(null), [tab, openTab] = useState<Tab>('Camera'), [hold, setHold] = useState<Eye | null>(null), reach = useRef<Reach>(new Map()).current;
  const one = itemOf(on.scene, chosen)?.id ?? null, pick = (id: string | null) => {setChosen(id); if (id) openTab('Object');};
  // build the scenes one after another before the first play, so playing never has to stop for one
  const [built, setBuilt] = useState<number[]>([]), drawn = useCallback((i: number) => setBuilt(was => was.includes(i) ? was : [...was, i]), []);
  const wanted = readyScenes(doc, on.index), next = wanted.find(i => !built.includes(i)), waiting = built.length < wanted.length;
  const building = wanted.filter(i => built.includes(i) || i === next).join();
  const inputProps = useMemo(() => ({doc, words: open.words, media: open.media, live: {ready: building.split(',').filter(Boolean).map(Number), drawn, reach, hold: hold ?? undefined}}), [doc, open, building, drawn, hold]);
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
  const step = (make: (d: Doc) => Doc) => {setSteps(h => record(h, make(h.now), gesture.current)); setNote({text: ''});};
  const change = (next: Scene) => step(d => ({...d, scenes: d.scenes.map(s => s.id === next.id ? next : s)}));
  /** Goes to the scene that changes, so that it is never undone unseen. */
  const travel = (way: typeof undo, said: string) => {
    const next = way(steps);
    if (next === steps || hold) return;
    const i = changedScene(steps.now, next.now);
    setSteps(next); setNote({text: `${said}: ${way === undo ? describe(next.now, steps.now) : describe(steps.now, next.now)}`});
    if (i >= 0 && i !== on.index) {player.current?.pause(); go(next.now.scenes[i].startFrame);}
  };
  const unsaved = doc !== kept || title.trim() !== kept.title;
  useEffect(() => dirty(unsaved), [unsaved]);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const {id} = await ask<{id: string}>('/api/save', {id: open.id, title, doc}), now = {...doc, title: title.trim()};
      setSteps(h => h.now === doc ? {...h, now} : h); setKept(now); setTitle(title.trim()); setNote({text: `Saved as ${id}.json`}); saved(id);
    } catch (e) {setNote({text: (e as Error).message, bad: true});}
    setSaving(false);
  };
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(), typing = e.target instanceof Element && !!e.target.closest('input:not([type=range])');
      if (ctrl && key === 's') {e.preventDefault(); save();}
      // while typing, these keys belong to the text
      if (typing) return;
      if (ctrl && (key === 'y' || (key === 'z' && e.shiftKey))) {e.preventDefault(); travel(redo, 'Redone');}
      else if (ctrl && key === 'z') {e.preventDefault(); travel(undo, 'Undone');}
      if (e.key === 'Delete' && one && !hold) {change(remove(one, on.scene)); setChosen(null);}
      if (e.key === 'Escape' && !hold) setChosen(null);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });
  return <>
    <header className="bar"><h1>NOA Cinematic Studio</h1>{picker}
      <form onSubmit={e => {e.preventDefault(); save();}}><label>Save as <input value={title} maxLength={80} onChange={e => setTitle(e.target.value)} /></label><button className="main" disabled={saving || !unsaved}>Save</button></form>
      <div className="steps"><button disabled={!steps.past.length} title="Ctrl+Z" onClick={() => travel(undo, 'Undone')}>Undo</button><button disabled={!steps.future.length} title="Ctrl+Y" onClick={() => travel(redo, 'Redone')}>Redo</button></div>
      <span role="status" className={note.bad ? 'bad' : 'soft'}>{note.text || (unsaved ? 'Not saved yet' : '')}</span>
    </header>
    <Explorer key={on.scene.id} s={on.scene} sight={viewAt(on.scene, on.local, doc.fps)} stock={stock} change={change} undo={() => travel(undo, 'Undone')} chosen={one} pick={pick} />
    <main ref={box}>{size && <div className="view" style={{width: size[0], height: size[1], left: size[2], top: size[3]}}>
      <Player ref={player} component={Cinema} inputProps={inputProps} durationInFrames={doc.durationInFrames} fps={doc.fps}
        compositionWidth={sizeOf(doc)[0]} compositionHeight={sizeOf(doc)[1]} initialFrame={start} style={{width: size[0], height: size[1]}} acknowledgeRemotionLicense
        errorFallback={({error}) => <p className="note bad">This scene could not be drawn: {error.message}</p>} />
      {!playing && <Hands s={on.scene} index={on.index} local={on.local} sight={hold ?? viewAt(on.scene, on.local, doc.fps)} reach={reach} chosen={one} pick={pick} change={change} hold={setHold} />}</div>}</main>
    <Panel s={on.scene} first={open.doc.scenes[on.index]} sight={viewAt(on.scene, on.local, doc.fps)} local={on.local} quality={doc.quality} change={change} tab={tab} open={openTab} edit={{chosen: one, pick, hold: setHold}}
      setQuality={q => {if (q !== doc.quality) step(({quality: _, ...d}) => q ? {...d, quality: q} : d);}} />
    <footer>
      <div className="row">
        <button className="main" disabled={waiting} onClick={e => playing ? player.current?.pause() : player.current?.play(e)}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => {player.current?.pause(); go(0);}}>Back to start</button>
        {waiting && <span role="status" className="soft">Preparing scenes: {built.length} of {wanted.length}</span>}
        <span className="clock"><b>{clock(frame, doc.fps)}</b> / {clock(doc.durationInFrames, doc.fps)} &nbsp; frame <b>{frame}</b></span>
      </div>
      <div className="strip">{doc.scenes.map((s, i) => <button key={s.id} style={{flex: s.endFrame - s.startFrame}} aria-current={i === on.index} title={s.caption ?? s.id} onClick={() => go(s.startFrame)}>{s.id}</button>)}</div>
      <input type="range" aria-label="Time" min={0} max={last} value={frame} style={{"--at": `${frame / last * 100}%`} as React.CSSProperties} onChange={e => go(Number(e.target.value))} />
    </footer>
  </>;
}

function App() {
  const asked = useRef(new URLSearchParams(location.search)).current, count = useRef(0), dirty = useRef(false);
  const [list, setList] = useState<Listed[]>([]), [id, setId] = useState(''), [open, setOpen] = useState<Open | null>(null), [wrong, setWrong] = useState(''), [stock, setStock] = useState<Inventory | string | null>(null);
  const refresh = () => ask<Listed[]>('/api/scenes').then(all => {setList(all); return all;});
  const choose = (next: string) => {
    if (dirty.current && !confirm('Your changes to this scene file are not saved. Open the other one anyway?')) return;
    const key = ++count.current;
    dirty.current = false; setId(next); setOpen(null); setWrong('');
    ask<Omit<Open, 'id' | 'key'>>(`/api/scene?id=${encodeURIComponent(next)}`).then(got => {if (key === count.current) setOpen({key, id: next, ...got});}).catch(e => {if (key === count.current) setWrong(e.message);});
  };
  useEffect(() => {
    refresh().then(all => choose(asked.get('scene') || all[0]?.id)).catch(e => setWrong(e.message));
    ask<Inventory>('/api/assets').then(setStock).catch(e => setStock(e.message));
    const leave = (e: BeforeUnloadEvent) => {if (dirty.current) e.preventDefault();};
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, []);
  const saved = (now: string) => {
    setId(now); setOpen(o => o && {...o, id: now}); refresh();
    // a refresh of the page opens what was saved
    history.replaceState(null, '', `?scene=${encodeURIComponent(now)}`);
  };
  const start = open && open.key === 1 ? Math.max(0, Math.min(open.doc.durationInFrames - 1, Math.floor(Number(asked.get('frame')) || 0))) : 0;
  const picker = <label>Open <select value={id} onChange={e => choose(e.target.value)}>{list.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>;
  if (open && !wrong) return <Desk key={open.key} open={open} stock={stock} start={start} picker={picker} saved={saved} dirty={yes => {dirty.current = yes;}} />;
  return <><header className="bar"><h1>NOA Cinematic Studio</h1>{picker}</header><p className={wrong ? 'note bad' : 'note'}>{wrong || 'Opening the scene...'}</p></>;
}
createRoot(document.getElementById('root')!).render(<App />);
