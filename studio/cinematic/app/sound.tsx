// The Sound tab: how loud each track is, the sound picked on the timeline, and the audio library.
import React, {useEffect, useRef, useState} from 'react';
import {addSound, BUSES, clips, DUCK, kindOf, LEVEL, nameOf, removeSound, rowOf, setSound, SOUND, withSound} from '../sound.ts';
import type {Bus, Catalog} from '../sound.ts';
import type {Doc} from '../format.ts';
import {Slider, Switch} from './panel.tsx';
import {useInSight} from './smooth.ts';
import type {Sel} from './timeline.tsx';

const NAMES: Record<Bus, string> = {voice: 'Narration', music: 'Music', ambience: 'Places', effects: 'Effects'};
const decibel = (v: number) => v ? `${v > 0 ? '+' : ''}${v} dB` : 'As usual';
export const setMute = (d: Doc, bus: Bus, silent: boolean): Doc => withSound(d, {...d.sound, off: silent ? [...d.sound?.off ?? [], bus] : (d.sound?.off ?? []).filter(b => b !== bus)});

export function SoundTab({doc, known, frame, sel, select, edit, note, suggest}: {doc: Doc; known: Catalog; frame: number; sel: Sel | null; select: (s: Sel | null) => void; edit: (d: Doc) => void; note: string; suggest: () => Promise<void>}) {
  const s = doc.sound ?? {}, one = sel?.kind === 'sound' ? clips(doc, known).find(c => c.id === sel.id) : undefined, ear = useRef<HTMLAudioElement | null>(null), [heard, setHeard] = useState<string | null>(null), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const mine = useInSight<HTMLFieldSetElement>(sel?.kind === 'sound' && sel.id);
  const stop = () => {ear.current?.pause(); ear.current = null; setHeard(null);};
  useEffect(() => stop, []);
  const listen = (name: string) => {
    const again = heard === name; stop();
    if (again) return;
    const a = ear.current = new Audio(`/recording?name=${name}`); a.volume = .7; a.onended = a.onerror = () => {if (ear.current === a) stop();};
    setHeard(name); a.play().catch(() => {if (ear.current === a) stop();});
  };
  const plain = (t: string) => t.toLowerCase().trim(), groups = Object.entries(Object.entries(known).reduce<Record<string, string[]>>((all, [n, r]) => {if ([nameOf(n), kindOf(r.category), ...r.moods].some(t => plain(t).includes(plain(text)))) (all[kindOf(r.category)] ??= []).push(n); return all;}, {}));
  const add = (name: string) => {const {doc: next, id} = addSound(doc, name, known, frame); edit(next); select({kind: 'sound', id});};
  return <section className="sound" role="tabpanel" aria-labelledby="tab-Sound">
    <header><h2>Sound</h2><button className="quiet" disabled={!doc.sound} onClick={() => {const {sound: _, ...rest} = doc; edit(rest); select(null);}}>Reset sound</button></header>
    {one && <fieldset className="one" ref={mine}><legend>{nameOf(one.sound)}</legend>
      <p className="soft">{kindOf(known[one.sound].category)}, {(one.from / doc.fps).toFixed(1)} s to {(one.to / doc.fps).toFixed(1)} s. Drag it on the timeline to move it.</p>
      <Slider name="Volume" value={one.gain} limits={SOUND.gain} step={1} show={decibel} set={gain => edit(setSound(doc, one.id, {gain}))} />
      {one.row !== 'effects' && <><Slider name="Fades in" value={one.fadeIn} limits={SOUND.fade} step={3} show={v => `${(v / doc.fps).toFixed(1)} s`} set={fadeIn => edit(setSound(doc, one.id, {fadeIn}))} />
        <Slider name="Fades out" value={one.fadeOut} limits={SOUND.fade} step={3} show={v => `${(v / doc.fps).toFixed(1)} s`} set={fadeOut => edit(setSound(doc, one.id, {fadeOut}))} /></>}
      <button className="wide" onClick={() => {edit(removeSound(doc, one.id)); select(null);}}>Remove this sound</button>
    </fieldset>}
    <fieldset><legend>Tracks of the whole video</legend>
      {BUSES.map(b => <div key={b} className="bus"><Switch name={NAMES[b]} on={!s.off?.includes(b)} set={on => edit(setMute(doc, b, !on))} />
        <Slider name={`${NAMES[b]} volume`} value={s[LEVEL[b]] ?? 0} limits={SOUND.level} step={1} show={decibel} set={v => edit(withSound(doc, {...s, [LEVEL[b]]: v}))} off={s.off?.includes(b)} /></div>)}
      <Slider name="Music softens under the voice" value={s.duck ?? DUCK} limits={SOUND.duck} step={.5} show={v => v ? `${v} dB` : 'Not'} set={v => edit(withSound(doc, {...s, duck: v}))} />
      <p className="soft" role="status">{note}</p>
    </fieldset>
    <fieldset><legend>Add a sound</legend>
      <button className="wide" disabled={busy || !doc.speech} onClick={async () => {setBusy(true); await suggest(); setBusy(false);}}>{busy ? 'Listening to the words...' : 'Suggest sound for the narration'}</button>
      <p className="soft">Picks music, places and effects by the words that are said. It replaces the sounds that are there; Undo brings them back.</p>
      <input value={text} placeholder="Find a sound" aria-label="Find a sound" onChange={e => setText(e.target.value)} />
      {!groups.length && <p className="soft">No sound is called "{text}".</p>}
      {groups.map(([kind, names]) => <div key={kind} className="library"><h3>{kind}</h3>{names.map(n => <div key={n} data-sound={n}>
        <button aria-label={heard === n ? `Stop ${nameOf(n)}` : `Listen to ${nameOf(n)}`} aria-pressed={heard === n} onClick={() => listen(n)}><svg viewBox="0 0 10 10">{heard === n ? <path d="M2 2h6v6H2Z" /> : <path d="M2.5 1L9 5L2.5 9Z" />}</svg></button>
        <span>{nameOf(n)}<small>{known[n].seconds.toFixed(known[n].seconds < 10 ? 1 : 0)} s</small></span><button aria-label={`Add ${nameOf(n)}`} title={rowOf(known[n]) === 'effects' ? 'Put it at the playhead' : 'Put it in from the playhead'} onClick={() => add(n)}>Add</button></div>)}</div>)}
    </fieldset>
  </section>;
}
