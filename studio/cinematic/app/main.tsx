// The studio page: opens a scene file and plays it with the same picture code as the final render.
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import type {PlayerRef} from '@remotion/player';
import {Cinema, readyScenes, viewAt} from '../cinema.tsx';
import type {Media, Reach} from '../cinema.tsx';
import {sceneAt, shapeOf, sizeOf} from '../format.ts';
import {share, useRender, Video} from './video.tsx';
import {planOf, removeSound} from '../sound.ts';
import type {Catalog, Sound} from '../sound.ts';
import {canSplit, lengthOf, removeBeat, removeScene, removeShot, split} from '../timing.ts';
import {Timeline} from './timeline.tsx';
import type {Sel} from './timeline.tsx';
import {Acting} from './acting.tsx';
import {Shots} from './shots.tsx';
import {setMute, SoundTab} from './sound.tsx';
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

type Open = {/** Counts files opened, so that saving under a new name does not open it all over again. */ key: number; id: string; doc: Doc; words: Word[]; media: Media; peaks: number[]};
type Listed = {id: string; title: string; from: string};
const ask = async <T,>(url: string, send?: object): Promise<T> => {
  const answer = await fetch(url, send && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(send)}), body = await answer.json();
  if (!answer.ok) throw Error(body.error);
  return body;
};
const clock = (frame: number, fps: number) => `${Math.floor(frame / fps / 60)}:${String(Math.floor(frame / fps) % 60).padStart(2, '0')}.${String(frame % fps).padStart(2, '0')}`;

/** The largest size that fits the space, never above the size the picture is drawn at, and where to put it: on whole pixels, or the captions shift against the picture. */
function useFit([w, h]: readonly [number, number]) {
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

type Mixed = {url?: string; note: string; busy?: boolean; bad?: boolean};
/** The finished sound, made again when something in it changes. Until the first one is there, the plain narration plays. */
function useMix(doc: Doc): Mixed {
  const plan = useMemo(() => JSON.stringify(planOf(doc)), [doc]), [mixed, set] = useState<Mixed>({note: ''}), latest = useRef(doc); latest.current = doc;
  useEffect(() => {
    let here = true;
    set(m => ({...m, busy: true}));
    const wait = setTimeout(() => ask<{url: string; report: {lufs?: number; voice_over_bed_db?: number | null}}>('/api/mix', {doc: latest.current}).then(({url, report: r}) => {
      if (here) set({url, note: r.lufs === undefined ? 'The narration as it was recorded.' : `Mixed at ${r.lufs} LUFS${r.voice_over_bed_db != null ? `. The voice is ${r.voice_over_bed_db} dB above the music and places` : ''}.`});
    }).catch(e => {if (here) set({note: (e as Error).message, bad: true});}), 300);
    return () => {here = false; clearTimeout(wait);};
  }, [plan]);
  return mixed;
}

function Desk({open, sounds, stock, start, picker, saved, dirty}: {open: Open; sounds: Catalog; stock: Inventory | string | null; start: number; picker: React.ReactNode; saved: (id: string) => void; dirty: (yes: boolean) => void}) {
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
  const on = sceneAt(doc, frame), shape = shapeOf(doc), render = useRender();
  const [chosen, setChosen] = useState<string | null>(null), [tab, openTab] = useState<Tab>('Camera'), [hold, setHold] = useState<Eye | null>(null), reach = useRef<Reach>(new Map()).current;
  const one = itemOf(on.scene, chosen)?.id ?? null, pick = (id: string | null) => {setChosen(id); if (id) openTab('Object');};
  // build the scenes one after another before the first play, so playing never has to stop for one
  const [built, setBuilt] = useState<string[]>([]), drawn = useCallback((id: string) => setBuilt(was => was.includes(id) ? was : [...was, id]), []);
  const wanted = readyScenes(doc, on.index), has = (i: number) => built.includes(doc.scenes[i].id), next = wanted.find(i => !has(i)), waiting = next !== undefined;
  const building = wanted.filter(i => has(i) || i === next).join();
  const mixed = useMix(doc), media = useMemo(() => mixed.url ? {mix: mixed.url} : open.media, [mixed.url, open]);
  const [picked, setSel] = useState<Sel | null>(null), [zoom, setZoom] = useState(0), [full, setFull] = useState(true);
  // whoever is picked, else the first one of the scene, has a face and body row
  const who = on.scene.actors.find(a => a.id === one)?.id ?? on.scene.actors[0]?.id ?? null, sel = picked && 'scene' in picked && picked.scene !== on.scene.id ? null : picked;
  const inputProps = useMemo(() => ({doc, words: open.words, media, live: {ready: building.split(',').filter(Boolean).map(Number), drawn, reach, hold: hold ?? undefined}}), [doc, open, media, building, drawn, hold]);
  const go = (to: number) => player.current?.seekTo(Math.max(0, Math.min(last, to)));
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('select, input, button')) return;
      if (e.code === 'Space') {e.preventDefault(); if (!waiting) player.current?.toggle();}
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {const p = player.current; if (p) {p.pause(); setSel(null); go(p.getCurrentFrame() + (e.code === 'ArrowLeft' ? -1 : 1));}}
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
  const edit = (next: Doc) => step(() => next);
  // a shorter video: never past its end
  useEffect(() => {if (frame > last) go(last);}, [last]);
  const drop = (s: Sel) => {
    if (s.kind === 'sound') edit(removeSound(doc, s.id)); else change(s.kind === 'shot' ? removeShot(on.scene, s.i) : removeBeat(on.scene, s.actor, s.channel, s.frame));
    setSel(null);
  };
  /** Picks something on the timeline, opens what belongs to it, and goes there when the picture shows another moment. */
  const select = useRef<(s: Sel, from: number, to: number) => void>(null!);
  select.current = (s, from, to) => {
    setSel(s); player.current?.pause();
    if (s.kind === 'beat') {setChosen(s.actor); openTab('Object');} else openTab(s.kind === 'shot' ? 'Camera' : 'Sound');
    if (frame < from || frame >= to) go(from);
  };
  const seek = useRef<(f: number) => void>(null!); seek.current = f => {setSel(null); go(f);};
  const mute = useRef<(b: Parameters<typeof setMute>[1]) => void>(null!); mute.current = b => edit(setMute(doc, b, !doc.sound?.off?.includes(b)));
  const lanes = useRef({select: (s: Sel, from: number, to: number) => select.current(s, from, to), go: (f: number) => seek.current(f), mute: (b: Parameters<typeof setMute>[1]) => mute.current(b)}).current;
  const own = {...on.scene, view: undefined}, sight = viewAt(on.scene, on.local, doc.fps, shape), actor = on.scene.actors.find(a => a.id === one);
  const cut = () => {edit(split(doc, on.index, on.local, viewAt(own, on.local, doc.fps))); setSel(null);};
  const suggest = async () => {
    try {const {sound} = await ask<{sound: Sound}>('/api/suggest', {doc}); step(d => ({...d, sound})); setSel(null);} catch (e) {setNote({text: (e as Error).message, bad: true});}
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
      if (e.key === 'Delete' && sel && !hold) drop(sel);
      else if (e.key === 'Delete' && one && !hold) {change(remove(one, on.scene)); setChosen(null);}
      if (e.key === 'Escape' && !hold) {setChosen(null); setSel(null);}
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });
  return <>
    <header className="bar"><h1>NOA Cinematic Studio</h1>{picker}
      <form onSubmit={e => {e.preventDefault(); save();}}><label>Save as <input value={title} maxLength={80} onChange={e => setTitle(e.target.value)} /></label><button className="main" disabled={saving || !unsaved}>Save</button></form>
      <div className="steps"><button disabled={!steps.past.length} title="Ctrl+Z" onClick={() => travel(undo, 'Undone')}>Undo</button><button disabled={!steps.future.length} title="Ctrl+Y" onClick={() => travel(redo, 'Redone')}>Redo</button></div>
      <span role="status" className={note.bad ? 'bad' : 'soft'}>{note.text || (unsaved ? 'Not saved yet' : '')}</span>
      {render.job?.busy && <button className="working" onClick={() => openTab('Render')}>{render.job.step === 'drawing' ? `Rendering ${share(render.job)}%` : 'Rendering...'}</button>}
    </header>
    <Explorer key={on.scene.id} s={on.scene} sight={sight} stock={stock} change={change} undo={() => travel(undo, 'Undone')} chosen={one} pick={pick} />
    <main ref={box}>{size && <div className="view" style={{width: size[0], height: size[1], left: size[2], top: size[3]}}>
      <Player ref={player} component={Cinema} inputProps={inputProps} durationInFrames={doc.durationInFrames} fps={doc.fps}
        compositionWidth={sizeOf(doc)[0]} compositionHeight={sizeOf(doc)[1]} initialFrame={start} style={{width: size[0], height: size[1]}} acknowledgeRemotionLicense
        errorFallback={({error}) => <p className="note bad">This scene could not be drawn: {error.message}</p>} />
      {!playing && <Hands size={sizeOf(doc)} s={on.scene} index={on.index} local={on.local} sight={hold ?? sight} reach={reach} chosen={one} pick={pick} change={change} hold={setHold} />}</div>}</main>
    <Panel s={on.scene} first={open.doc.scenes.find(s => s.id === on.scene.id) ?? on.scene} sight={sight} local={on.local} change={change} tab={tab} open={openTab} edit={{chosen: one, pick, hold: setHold}}
      acting={actor && <Acting s={on.scene} a={actor} local={on.local} fps={doc.fps} sel={sel} select={setSel} change={change} show={f => {player.current?.pause(); go(on.scene.startFrame + f);}} />}
      shots={<Shots s={on.scene} local={on.local} fps={doc.fps} sight={sight} before={viewAt(own, 0, doc.fps)} sel={sel} select={setSel} change={change} />}
      sound={<SoundTab doc={doc} known={sounds} frame={frame} sel={sel} select={setSel} edit={edit} note={mixed.busy ? 'Mixing the sound...' : mixed.note} suggest={suggest} />}
      video={<Video doc={doc} title={title.trim()} edit={edit} render={render} />} />
    <footer data-full={full || undefined}>
      <div className="row">
        <button className="main" disabled={waiting} onClick={e => playing ? player.current?.pause() : player.current?.play(e)}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => {player.current?.pause(); setSel(null); go(0);}}>Back to start</button>
        <button disabled={!canSplit(on.scene, on.local)} title="Cuts the scene in two at the playhead" onClick={cut}>Split scene</button>
        <button disabled={doc.scenes.length < 2} title="The scene next to it fills its time" onClick={() => {edit(removeScene(doc, on.index)); setSel(null);}}>Remove scene</button>
        <span className="soft long">{on.scene.id}: {(lengthOf(on.scene) / doc.fps).toFixed(1)} s</span>
        {waiting && <span role="status" className="soft">Preparing scenes: {built.length} of {wanted.length}</span>}
        {mixed.busy && !waiting && <span role="status" className="soft">Mixing the sound...</span>}
        {mixed.bad && !mixed.busy && <span role="alert" className="bad">{mixed.note}</span>}
        <label className="zoom">Zoom <input type="range" aria-label="Zoom" min={0} max={1} step={.01} value={zoom} style={{'--at': `${zoom * 100}%`} as React.CSSProperties} onChange={e => setZoom(Number(e.target.value))} /></label>
        <button aria-expanded={full} onClick={() => setFull(!full)}>{full ? 'Smaller' : 'All tracks'}</button>
        <span className="clock"><b>{clock(frame, doc.fps)}</b> / {clock(doc.durationInFrames, doc.fps)} &nbsp; frame <b>{frame}</b></span>
      </div>
      <Timeline doc={doc} words={open.words} peaks={open.peaks} known={sounds} index={on.index} who={who} sel={sel} setSel={setSel} frame={frame} zoom={zoom} playing={playing} edit={edit} {...lanes} />
    </footer>
  </>;
}

function App() {
  const asked = useRef(new URLSearchParams(location.search)).current, count = useRef(0), dirty = useRef(false);
  const [list, setList] = useState<Listed[]>([]), [id, setId] = useState(''), [open, setOpen] = useState<Open | null>(null), [wrong, setWrong] = useState(''), [stock, setStock] = useState<Inventory | string | null>(null), [sounds, setSounds] = useState<Catalog>({});
  const refresh = () => ask<Listed[]>('/api/scenes').then(all => {setList(all); return all;});
  const choose = (next: string) => {
    if (dirty.current && !confirm('Your changes to this scene file are not saved. Open the other one anyway?')) return;
    const key = ++count.current;
    dirty.current = false; setId(next); setOpen(null); setWrong('');
    ask<Omit<Open, 'id' | 'key'>>(`/api/scene?id=${encodeURIComponent(next)}`).then(got => {if (key === count.current) setOpen({key, id: next, ...got});}).catch(e => {if (key === count.current) setWrong(e.message);});
  };
  useEffect(() => {
    refresh().then(all => choose(asked.get('scene') || all[0]?.id)).catch(e => setWrong(e.message));
    ask<Catalog>('/api/sounds').then(setSounds).catch(e => setWrong(e.message));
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
  if (open && !wrong) return <Desk key={open.key} open={open} sounds={sounds} stock={stock} start={start} picker={picker} saved={saved} dirty={yes => {dirty.current = yes;}} />;
  return <><header className="bar"><h1>NOA Cinematic Studio</h1>{picker}</header><p className={wrong ? 'note bad' : 'note'}>{wrong || 'Opening the scene...'}</p></>;
}
createRoot(document.getElementById('root')!).render(<App />);
