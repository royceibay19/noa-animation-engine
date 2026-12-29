// Camera shots over time, under the camera controls.
import React from 'react';
import {addShot, lengthOf, removeShot, setGlide} from '../timing.ts';
import type {Scene} from '../format.ts';
import type {Eye} from '../view.ts';
import {Slider} from './panel.tsx';
import {useInSight} from './smooth.ts';
import type {Sel} from './timeline.tsx';

export function Shots({s, local, fps, sight, before, sel, select, change}: {s: Scene; local: number; fps: number; sight: Eye; /** The scene's own camera at its start. */ before: Eye; sel: Sel | null; select: (s: Sel | null) => void; change: (s: Scene) => void}) {
  const c = s.camera, shots = c.type === 'shots' ? c.shots : [], i = sel?.kind === 'shot' && sel.scene === s.id && !s.view && sel.i < shots.length ? sel.i : -1, one = shots[i], at = `${(local / fps).toFixed(1)} s`;
  const mine = useInSight<HTMLFieldSetElement>(sel?.kind === 'shot' && `${sel.scene} ${sel.i}`);
  const add = () => {const next = addShot(s, local, sight, before); change(next); if (next.camera.type === 'shots') select({kind: 'shot', scene: s.id, i: next.camera.shots.findIndex(h => h.frame === local)});};
  return <fieldset ref={mine}><legend>Camera over time</legend>
    <p className="soft">{s.view ? 'The controls above count for the whole scene. Press the button to use this view only from here on, and to keep the shots before it.' : 'Go to a moment, set the camera with the controls above, and press the button.'}{c.type === 'v4' && ' The moving V4 camera becomes a still one.'}</p>
    <button className="wide" onClick={add}>{local ? `Use this view from ${at} on` : 'Use this view from the start'}</button>
    {one && <>
      <p>Shot {i + 1} of {shots.length}, from {((i ? one.frame : 0) / fps).toFixed(1)} s</p>
      <Slider name="Travel time" value={i ? one.glide ?? 0 : 0} limits={[0, Math.min(150, lengthOf(s))]} step={3} show={v => v ? `${(v / fps).toFixed(1)} s` : 'Clean cut'} set={v => change(setGlide(s, i, v))} off={!i} />
      <button className="wide" disabled={!i} onClick={() => {change(removeShot(s, i)); select(null);}}>Remove this shot</button>
    </>}
  </fieldset>;
}
