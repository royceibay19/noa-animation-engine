// The panel on the right: the camera and the light of the scene that is on.
import React from 'react';
import {LIGHT} from '../world.tsx';
import {LIGHTS, V4_LIGHTS} from '../names.ts';
import {LIMITS, MOVES, VIEWS} from '../view.ts';
import type {Eye, View} from '../view.ts';
import type {Scene, V3} from '../format.ts';
import {Floor} from './floor.tsx';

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

function Slider({name, value, limits: [min, max], step, show, set, off}: {name: string; value: number; limits: readonly [number, number]; step: number; show: (v: number) => string; set: (v: number) => void; off?: boolean}) {
  return <label className="slider" data-off={off || undefined}><span>{name}</span><output>{show(value)}</output>
    <input type="range" min={min} max={max} step={step} value={value} disabled={off} style={{'--at': `${(value - min) / (max - min) * 100}%`} as React.CSSProperties} onChange={e => set(Number(e.target.value))} /></label>;
}

export function Panel({s, first, sight, local, change}: {s: Scene; first: Scene; sight: Eye; local: number; change: (s: Scene) => void}) {
  const v: View = s.view ?? {view: 'video'}, shift = v.shift ?? [0, 0, 0], l = s.light, still = !v.move || v.move === 'still';
  const view = (more: Partial<View>) => {const {view: _, ...rest} = s, next = tidyView({...v, ...more}); change(next ? {...rest, view: next} : rest);};
  const light = (more: Partial<Scene['light']>) => change({...s, light: tidyLight({...l, ...more})});
  const push = (i: number) => (n: number) => view({shift: shift.map((o, j) => i === j ? n : o) as V3});
  return <aside aria-label="Scene settings">
    <section className="camera">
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
    </section>
    <section className="light">
      <header><h2>Light</h2><button className="quiet" disabled={JSON.stringify(l) === JSON.stringify(first.light)} onClick={() => change({...s, light: first.light})}>Reset light</button></header>
      <div className="lamps" role="group" aria-label="Light">{LIGHTS.map(n => {const {set, name} = LIGHT[n];
        return <button key={n} aria-pressed={l.preset === n} onClick={() => light({preset: n})}><i style={{background: `radial-gradient(circle at 30% 28%, ${set.sun[0]} 0 20%, ${set.fill[0]} 46%, ${set.back} 78%)`}} />{name}</button>;})}</div>
      {s.place.startsWith('v4:') && <label className="pick"><span>V4 light</span><select value={l.preset.startsWith('v4:') ? l.preset : ''} onChange={e => light({preset: e.target.value})}>
        {!l.preset.startsWith('v4:') && <option value="" disabled>Not used</option>}{V4_LIGHTS.map(n => <option key={n} value={n}>{OLD[n]}</option>)}</select></label>}
      <Slider name="Main light" value={l.main ?? 1} limits={[0, 3]} step={.05} show={percent} set={n => light({main: n})} />
      <Slider name="Ambient light" value={l.ambient ?? 1} limits={[0, 3]} step={.05} show={percent} set={n => light({ambient: n})} />
      <Slider name="Shadows" value={l.shadows ?? 1} limits={[0, 1]} step={.05} show={percent} set={n => light({shadows: n})} />
    </section>
  </aside>;
}
