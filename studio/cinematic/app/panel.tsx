// The panel on the right: camera, light, look and render settings of the scene that is on.
import React from 'react';
import {LIGHT} from '../world.tsx';
import {LIGHTS, PATTERNS, V4_LIGHTS} from '../names.ts';
import type {PatternName} from '../names.ts';
import {titleOf} from '../library.ts';
import {LIMITS, MOVES, VIEWS} from '../view.ts';
import type {Eye, View} from '../view.ts';
import {FLOORS, GRADES, LOOK, RENDER} from '../look.ts';
import type {Curve as Points, FloorName, GradeName, Look, Quality, Render} from '../look.ts';
import type {Doc, Scene, V3} from '../format.ts';
import {Curve} from './curve.tsx';
import {Floor} from './floor.tsx';
import {ObjectTab} from './object.tsx';
import type {Editing} from './object.tsx';

const VIEW: Record<View['view'], string> = {video: 'Video camera', front: 'Front', left: 'Left', right: 'Right', top: 'Top', wide: 'Wide'};
const MOVE: Record<NonNullable<View['move']>, string> = {still: 'Hold still', orbit: 'Auto-orbit', push: 'Push in', pull: 'Pull back', 'slide-left': 'Slide left', 'slide-right': 'Slide right', rise: 'Rise'};
const OLD: Record<typeof V4_LIGHTS[number], string> = {'v4:storm': 'Storm', 'v4:warm': 'Warm', 'v4:cool': 'Cool', 'v4:memory': 'Memory', 'v4:neutral': 'Neutral', 'v4:dramatic': 'Dramatic', 'v4:hopeful': 'Hopeful', 'v4:auto': 'From the mood'};
const percent = (v: number) => `${Math.round(v * 100)}%`, degrees = (v: number) => `${Math.round(v)}°`, plain = (v: number) => v.toFixed(2);

/** Only what differs from the scene's own camera is kept, so an untouched scene file stays as it was. */
export function tidyView(v: View): View | undefined {
  const out = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as View;
  if (!out.focus) delete out.focus;
  if (out.shift && !out.shift.some(Boolean)) delete out.shift;
  if (out.distance === 1) delete out.distance;
  if (!out.turn) delete out.turn;
  if (!out.tilt) delete out.tilt;
  if (!out.move || out.move === 'still') {delete out.move; delete out.strength;}
  return out.view === 'video' && Object.keys(out).length === 1 ? undefined : out;
}
export function tidyLight(l: Scene['light']): Scene['light'] {
  const out = {...l};
  for (const k of ['main', 'ambient', 'shadows'] as const) if (out[k] === 1) delete out[k];
  return out;
}

/** Leaves out what is as designed. Nothing left: the scene has no look of its own. */
export function tidyLook(l: Look): Look | undefined {
  const out = Object.fromEntries(Object.entries(l).filter(([, x]) => x !== undefined)) as Look;
  for (const [k, plain] of [['exposure', 0], ['contrast', 1], ['saturation', 1], ['warmth', 0]] as const) if (out[k] === plain) delete out[k];
  if (out.curve && !out.curve.some(Boolean)) delete out.curve;
  if (!out.grade) {delete out.grade; delete out.gradeStrength;}
  if (out.gradeStrength === 1) delete out.gradeStrength;
  return Object.keys(out).length ? out : undefined;
}
export function tidyRender(l: Render): Render | undefined {
  const out = Object.fromEntries(Object.entries(l).filter(([, x]) => x)) as Render;
  if (!out.floor) delete out.pattern;
  return Object.keys(out).length ? out : undefined;
}

export function Switch({name, on, set}: {name: string; on: boolean; set: (on: boolean) => void}) {
  return <div className="switch"><span>{name}</span><button role="switch" aria-label={name} aria-checked={on} onClick={() => set(!on)}><i /></button></div>;
}
export function Slider({name, value, limits: [min, max], step, show, set, off}: {name: string; value: number; limits: readonly [number, number]; step: number; show: (v: number) => string; set: (v: number) => void; off?: boolean}) {
  return <label className="slider" data-off={off || undefined}><span>{name}</span><output>{show(value)}</output>
    <input type="range" min={min} max={max} step={step} value={value} disabled={off} style={{'--at': `${(value - min) / (max - min) * 100}%`} as React.CSSProperties} onChange={e => set(Number(e.target.value))} /></label>;
}

const signed = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`, stops = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
const TABS = ['Object', 'Camera', 'Light', 'Look', 'Render', 'Sound'] as const;
export type Tab = typeof TABS[number];

export function Panel({s, first, sight, local, quality, change, setQuality, tab, open, edit, acting, shots, sound}: {/** Shown in the Object, Camera and Sound tabs. */ acting: React.ReactNode; shots: React.ReactNode; sound: React.ReactNode; tab: Tab; open: (t: Tab) => void; edit: Editing; s: Scene; first: Scene; sight: Eye; local: number; quality?: Quality; change: (s: Scene) => void; setQuality: (q: Doc['quality']) => void}) {
  const v: View = s.view ?? {view: 'video'}, shift = v.shift ?? [0, 0, 0], l = s.light, still = !v.move || v.move === 'still';
  const put = <K extends 'view' | 'look' | 'render'>(key: K, value: Scene[K] | undefined) => {const {[key]: _, ...rest} = s; change((value ? {...rest, [key]: value} : rest) as Scene);};
  const view = (more: Partial<View>) => put('view', tidyView({...v, ...more}));
  const light = (more: Partial<Scene['light']>) => change({...s, light: tidyLight({...l, ...more})});
  const k = s.look ?? {}, look = (more: Partial<Look>) => put('look', tidyLook({...k, ...more}));
  const d = s.render ?? {}, render = (more: Partial<Render>) => put('render', tidyRender({...d, ...more}));
  const push = (i: number) => (n: number) => view({shift: shift.map((o, j) => i === j ? n : o) as V3});
  // new haze begins just behind whoever the camera looks at
  const away = Math.min(LOOK.distance[1], Math.round((Math.hypot(...sight.pos.map((p, i) => p - sight.look[i])) + .5) * 2) / 2), curve: Points = k.curve ?? [0, 0, 0];
  const bend = (i: number) => (n: number) => look({curve: curve.map((o, j) => i === j ? n : o) as Points});
  const move = (e: React.KeyboardEvent) => {
    const to = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (!to) return;
    const next = TABS[(TABS.indexOf(tab) + to + TABS.length) % TABS.length];
    open(next); document.getElementById(`tab-${next}`)?.focus();
  };
  return <aside aria-label="Scene settings">
    <div className="tabs" role="tablist" onKeyDown={move}>{TABS.map(n => <button key={n} id={`tab-${n}`} role="tab" aria-selected={tab === n} tabIndex={tab === n ? 0 : -1} onClick={() => open(n)}>{n}</button>)}</div>
    {tab === 'Object' && <ObjectTab s={s} first={first} sight={sight} local={local} change={change} edit={edit}>{acting}</ObjectTab>}
    {tab === 'Sound' && sound}
    {tab === 'Camera' && <section className="camera" role="tabpanel" aria-labelledby="tab-Camera">
      <header><h2>Camera</h2><button className="quiet" disabled={!s.view} onClick={() => view({view: 'video', focus: undefined, shift: undefined, distance: undefined, turn: undefined, tilt: undefined, fov: undefined, move: undefined, strength: undefined})}>Reset camera</button></header>
      <Floor s={s} sight={sight} local={local} change={view} />
      <div className="choices" role="group" aria-label="View">{VIEWS.map(n => <button key={n} aria-pressed={v.view === n}
        onClick={() => view({view: n, shift: undefined, distance: undefined, turn: undefined, tilt: undefined})}>{VIEW[n]}</button>)}</div>
      <label className="pick"><span>Look at</span><select value={v.focus ?? ''} onChange={e => view({focus: e.target.value || undefined})}>
        <option value="">{v.view === 'video' ? 'As in the scene' : 'Everyone'}</option>
        {s.actors.length > 0 && <optgroup label="Characters">{s.actors.map(a => <option key={a.id} value={a.id}>{a.id}</option>)}</optgroup>}
        {s.props.length > 0 && <optgroup label="Props">{s.props.map(p => <option key={p.id} value={p.id}>{p.id}</option>)}</optgroup>}
      </select></label>
      <Slider name="Distance" value={v.distance ?? 1} limits={LIMITS.distance} step={.05} show={n => `${plain(n)}×`} set={n => view({distance: n})} />
      <Slider name="Turn" value={v.turn ?? 0} limits={LIMITS.turn} step={1} show={degrees} set={n => view({turn: n})} />
      <Slider name="Height" value={v.tilt ?? 0} limits={LIMITS.tilt} step={1} show={degrees} set={n => view({tilt: n})} />
      <Slider name="Field of view" value={sight.fov} limits={LIMITS.fov} step={1} show={degrees} set={n => view({fov: n})} />
      <fieldset><legend>Move the target</legend>
        <Slider name="Left or right" value={shift[0]} limits={[-6, 6]} step={.05} show={plain} set={push(0)} />
        <Slider name="Down or up" value={shift[1]} limits={[-3, 3]} step={.05} show={plain} set={push(1)} />
        <Slider name="Back or front" value={shift[2]} limits={[-6, 6]} step={.05} show={plain} set={push(2)} />
      </fieldset>
      <label className="pick"><span>Movement</span><select value={v.move ?? 'still'} onChange={e => view({move: e.target.value as View['move']})}>{MOVES.map(m => <option key={m} value={m}>{MOVE[m]}</option>)}</select></label>
      <Slider name="Movement strength" value={v.strength ?? 30} limits={LIMITS.strength} step={1} show={n => `${n}%`} set={n => view({strength: n})} off={still} />
      {shots}
    </section>}
    {tab === 'Light' && <section className="light" role="tabpanel" aria-labelledby="tab-Light">
      <header><h2>Light</h2><button className="quiet" disabled={JSON.stringify(l) === JSON.stringify(first.light)} onClick={() => change({...s, light: first.light})}>Reset light</button></header>
      <div className="lamps" role="group" aria-label="Light">{LIGHTS.map(n => {const {set, name} = LIGHT[n];
        return <button key={n} aria-pressed={l.preset === n} onClick={() => light({preset: n})}><i style={{background: `radial-gradient(circle at 30% 28%, ${set.sun[0]} 0 20%, ${set.fill[0]} 46%, ${set.back} 78%)`}} />{name}</button>;})}</div>
      {s.place.startsWith('v4:') && <label className="pick"><span>V4 light</span><select value={l.preset.startsWith('v4:') ? l.preset : ''} onChange={e => light({preset: e.target.value})}>
        {!l.preset.startsWith('v4:') && <option value="" disabled>Not used</option>}{V4_LIGHTS.map(n => <option key={n} value={n}>{OLD[n]}</option>)}</select></label>}
      <Slider name="Main light" value={l.main ?? 1} limits={[0, 3]} step={.05} show={percent} set={n => light({main: n})} />
      <Slider name="Ambient light" value={l.ambient ?? 1} limits={[0, 3]} step={.05} show={percent} set={n => light({ambient: n})} />
      <Slider name="Shadows" value={l.shadows ?? 1} limits={[0, 1]} step={.05} show={percent} set={n => light({shadows: n})} />
    </section>}
    {tab === 'Look' && <section className="look" role="tabpanel" aria-labelledby="tab-Look">
      <header><h2>Look</h2><button className="quiet" disabled={!s.look} onClick={() => put('look', undefined)}>Reset look</button></header>
      <Slider name="Exposure" value={k.exposure ?? 0} limits={LOOK.exposure} step={.1} show={stops} set={n => look({exposure: n})} />
      <Slider name="Contrast" value={k.contrast ?? 1} limits={LOOK.contrast} step={.05} show={percent} set={n => look({contrast: n})} />
      <Slider name="Saturation" value={k.saturation ?? 1} limits={LOOK.saturation} step={.05} show={percent} set={n => look({saturation: n})} />
      <Slider name="Warmth" value={k.warmth ?? 0} limits={LOOK.warmth} step={.05} show={signed} set={n => look({warmth: n})} />
      <fieldset><legend>Colour grading</legend>
        <div className="grades" role="group" aria-label="Colour grading">
          <button aria-pressed={!k.grade} onClick={() => look({grade: undefined})}>As lit</button>
          {(Object.keys(GRADES) as GradeName[]).map(n => <button key={n} aria-pressed={k.grade === n} onClick={() => look({grade: n})}>{GRADES[n].name}</button>)}</div>
        <Slider name="Grading strength" value={k.gradeStrength ?? 1} limits={LOOK.gradeStrength} step={.05} show={percent} set={n => look({gradeStrength: n})} off={!k.grade} />
      </fieldset>
      <fieldset><legend>Tone curve</legend>
        <Curve value={curve} set={c => look({curve: c})} />
        {['Shadows', 'Midtones', 'Highlights'].map((n, i) => <Slider key={n} name={n} value={curve[i]} limits={[-1, 1]} step={.05} show={signed} set={bend(i)} />)}
      </fieldset>
      <fieldset><legend>Haze</legend>
        <Switch name="Haze in the air" on={!!k.haze} set={on => look({haze: on ? {distance: away, intensity: .5} : undefined})} />
        <Slider name="Haze distance" value={k.haze?.distance ?? away} limits={LOOK.distance} step={.5} show={n => `${n.toFixed(1)} m`} set={n => look({haze: {...k.haze!, distance: n}})} off={!k.haze} />
        <Slider name="Haze intensity" value={k.haze?.intensity ?? .5} limits={LOOK.intensity} step={.05} show={percent} set={n => look({haze: {...k.haze!, intensity: n}})} off={!k.haze} />
      </fieldset>
    </section>}
    {tab === 'Render' && <section className="render" role="tabpanel" aria-labelledby="tab-Render">
      <header><h2>Render</h2><button className="quiet" disabled={!s.render} onClick={() => put('render', undefined)}>Reset render</button></header>
      <Switch name="Ink outlines" on={!!d.ink} set={on => render({ink: on ? 1.5 : undefined})} />
      <Slider name="Line width" value={d.ink ?? 1.5} limits={RENDER.ink} step={.5} show={n => n.toFixed(1)} set={n => render({ink: n})} off={!d.ink} />
      <Switch name="Ground fog" on={!!d.fog} set={on => render({fog: on ? .5 : undefined})} />
      <Slider name="Fog thickness" value={d.fog ?? .5} limits={[.05, RENDER.fog[1]]} step={.05} show={percent} set={n => render({fog: n})} off={!d.fog} />
      <Switch name="Atmospheric depth" on={!!d.depth} set={on => render({depth: on ? .5 : undefined})} />
      <Slider name="Depth strength" value={d.depth ?? .5} limits={[.05, RENDER.depth[1]]} step={.05} show={percent} set={n => render({depth: n})} off={!d.depth} />
      <Switch name="Studio floor" on={!!d.floor} set={on => render({floor: on ? 'sand' : undefined})} />
      <div className="floors" role="group" aria-label="Floor colour">{(Object.keys(FLOORS) as FloorName[]).map(n => <button key={n} disabled={!d.floor} aria-pressed={d.floor === n} onClick={() => render({floor: n})}><i style={{background: FLOORS[n].color}} />{FLOORS[n].name}</button>)}</div>
      <label className="pick" data-off={!d.floor || undefined}><span>Floor pattern</span><select value={d.pattern ?? ''} disabled={!d.floor} onChange={e => render({pattern: (e.target.value || undefined) as PatternName | undefined})}>
        <option value="">Smooth</option>{PATTERNS.map(n => <option key={n} value={n}>{titleOf(n)}</option>)}</select></label>
      {s.place === 'v4:flood' && <p className="soft">The flood water covers the floor in this place.</p>}
      <fieldset><legend>Quality of the whole video</legend>
        <div className="choices" role="group" aria-label="Quality">{([['draft', 'Draft'], [undefined, 'Standard'], ['high', 'High']] as const).map(([q, n]) => <button key={n} aria-pressed={quality === q} onClick={() => setQuality(q)}>{n}</button>)}</div>
        <p className="soft">{quality === 'draft' ? 'Rough edges and soft shadows, easier on the graphics card. Change it back before the final render.' : quality === 'high' ? 'Smoothest edges and sharpest shadows. Slower to play and render.' : 'As the scenes were designed.'}</p>
      </fieldset>
    </section>}
  </aside>;
}
