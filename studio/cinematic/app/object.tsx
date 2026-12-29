// The Object tab: where the picked character or prop stands, which way it faces and how large it is.
import React, {useRef, useState} from 'react';
import {copy, corners, carried, itemOf, items, put, REACH, setDown, spotOf} from '../place.ts';
import {remove, titleOf} from '../library.ts';
import {UPRIGHT} from '../view.ts';
import type {Eye} from '../view.ts';
import type {Scene, V3} from '../format.ts';
import {Slider} from './panel.tsx';
import {useSmooth} from './smooth.ts';

export type Editing = {chosen: string | null; pick: (id: string | null) => void; hold: (eye: Eye | null) => void};
const DEG = Math.PI / 180, W = 288, H = 200, metres = (v: number) => `${v.toFixed(2)} m`;

export function ObjectTab({s, first, sight, local, change, edit: {chosen, pick, hold}, children}: {children?: React.ReactNode; s: Scene; first?: Scene; sight: Eye; local: number; change: (s: Scene) => void; edit: Editing}) {
  const one = itemOf(s, chosen), was = first && itemOf(first, chosen), all = items(s);
  const set = (to: Parameters<typeof put>[2]) => change(put(s, one!.id, to)), axis = (i: number) => (n: number) => set({at: one!.at.map((v, j) => i === j ? n : v) as V3});
  const riders = one ? carried(s, one.id) : [], untouched = !was || !one || (was.name === one.name && was.turn === one.turn && was.size === one.size && was.at.every((v, i) => v === one.at[i]));
  return <section className="object" role="tabpanel" aria-labelledby="tab-Object">
    <header><h2>Object</h2><button className="quiet" disabled={untouched} onClick={() => set({at: was!.at, turn: was!.turn, size: was!.size})}>Reset object</button></header>
    <Plan s={s} sight={sight} local={local} chosen={one?.id ?? null} pick={pick} change={change} hold={hold} />
    <label className="pick"><span>Picked</span><select value={one?.id ?? ''} onChange={e => pick(e.target.value || null)}>
      <option value="">Nothing</option>
      {(['character', 'prop'] as const).map(k => all.some(x => x.kind === k) && <optgroup key={k} label={k === 'prop' ? 'Props' : 'Characters'}>{all.filter(x => x.kind === k).map(x => <option key={x.id} value={x.id}>{x.id}</option>)}</optgroup>)}
    </select></label>
    {!one && <p className="soft">{all.length ? 'Click a character or thing in the picture, or drag one on the plan above.' : 'This scene is empty. Add something from the panel on the left.'}</p>}
    {one && <>
      <p className="soft">{titleOf(one.name)}{one.walks && '. Walks in this scene: the whole path moves along.'}{one.flat && '. A flat drawing: turned far to the side, it looks thin.'}{riders.length > 0 && `. Carries ${riders.join(', ')}.`}</p>
      <Slider name="Left or right" value={one.at[0]} limits={REACH.across} step={.01} show={metres} set={axis(0)} />
      <Slider name="Down or up" value={one.at[1]} limits={REACH.up} step={.01} show={metres} set={axis(1)} />
      <Slider name="Back or front" value={one.at[2]} limits={REACH.across} step={.01} show={metres} set={axis(2)} />
      <Slider name="Turn" value={Math.round(one.turn / DEG)} limits={REACH.turn} step={1} show={v => `${v}°`} set={n => set({turn: n * DEG})} />
      {/* each stretch of this slider makes it larger by the same share */}
      <Slider name="Size" value={Math.log2(one.size)} limits={[Math.log2(REACH.size[0]), Math.log2(REACH.size[1])]} step={.01} show={() => `${Math.round(one.size * 100)}%`} set={n => set({size: 2 ** n})} />
      <div className="deeds">
        <button onClick={() => change(setDown(s, one.id))} disabled={itemOf(setDown(s, one.id), one.id)!.at[1] === one.at[1]}>Set down</button>
        <button onClick={() => {const {scene, id} = copy(s, one.id, sight); change(scene); pick(id);}}>Copy</button>
        <button onClick={() => {change(remove(one.id, s)); pick(null);}}>Remove</button>
      </div>
      {one.kind === 'character' && children}
    </>}
  </section>;
}

type Spot = [number, number];
type Fit = {mid: Spot; k: number};
/** Everything in the scene from above, each as large as it is. Drag one to move it. */
function Plan({s, sight, local, chosen, pick, change, hold}: {s: Scene; sight: Eye; local: number; chosen: string | null; pick: (id: string) => void; change: (s: Scene) => void; hold: (eye: Eye | null) => void}) {
  const {shown, send, end} = useSmooth(s, change);
  const all = items(shown).map(x => {const at = spotOf(shown, x.id, local); return {...x, spot: [at[0], at[2]] as Spot, foot: corners(x, at).slice(0, 4).map(p => [p[0], p[2]] as Spot)};}), eye: Spot = [sight.pos[0], sight.pos[2]], look: Spot = [sight.look[0], sight.look[2]];
  const points = [eye, look, ...all.flatMap(x => x.foot)], [x0, x1, z0, z1] = [Math.min(...points.map(p => p[0])), Math.max(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[1]))];
  const now: Fit = {mid: [(x0 + x1) / 2, (z0 + z1) / 2], k: Math.min(60, (W - 60) / Math.max(.1, x1 - x0), (H - 50) / Math.max(.1, z1 - z0))};
  const box = useRef<SVGSVGElement>(null), [drag, setDrag] = useState<{id: string; at: V3; s: Scene; fit: Fit; from: Spot; moved: boolean} | null>(null), last = useRef<Scene | undefined>(undefined), fit = drag?.fit ?? now;
  const on = ([x, z]: Spot): Spot => [W / 2 + (x - fit.mid[0]) * fit.k, H / 2 + (z - fit.mid[1]) * fit.k];
  const under = (e: React.PointerEvent): Spot => {const r = box.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];};
  const take = (id: string) => (e: React.PointerEvent) => {
    if (e.button) return;
    e.preventDefault(); box.current!.setPointerCapture(e.pointerId); pick(id);
    setDrag({id, at: itemOf(s, id)!.at, s, fit: now, from: under(e), moved: false});
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const [x, y] = under(e), dx = x - drag.from[0], dy = y - drag.from[1];
    if (!drag.moved) {if (Math.hypot(dx, dy) < 3) return; setDrag({...drag, moved: true}); hold(sight);}
    send(last.current = put(drag.s, drag.id, {at: [drag.at[0] + dx / drag.fit.k, drag.at[1], drag.at[2] + dy / drag.fit.k]}));
  };
  const drop = () => {if (drag) {setDrag(null); end(last.current); last.current = undefined; hold(null);}};
  const [cx, cy] = on(eye), [lx, ly] = on(look), way = Math.atan2(ly - cy, lx - cx), wide = Math.atan(Math.tan(sight.fov * DEG / 2) * (sight.shape ?? UPRIGHT)), edge = (a: number) => `${cx + Math.cos(way + a) * 500},${cy + Math.sin(way + a) * 500}`;
  // large things first, so that a jar in front of a stall can still be taken
  const order = [...all].sort((a, b) => Number(a.id === chosen) - Number(b.id === chosen) || (b.box.hi[0] - b.box.lo[0]) * (b.box.hi[2] - b.box.lo[2]) * b.size ** 2 - (a.box.hi[0] - a.box.lo[0]) * (a.box.hi[2] - a.box.lo[2]) * a.size ** 2);
  return <svg ref={box} className="plan" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The scene from above. The sliders below do the same as dragging." onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
    <polygon className="sight" points={`${cx},${cy} ${edge(-wide)} ${edge(wide)}`} />
    <g className="eye" transform={`translate(${cx} ${cy}) rotate(${way / DEG})`} style={{cursor: 'default', pointerEvents: 'none'}}><path className="eye" d="M-9 -6H4V6H-9ZM4 -2L10 -6V6L4 2Z" /></g>
    {order.map(x => {const [a, b] = on(x.spot), person = x.kind === 'character'; return <g key={x.id} data-id={x.id} data-on={x.id === chosen || undefined} onPointerDown={take(x.id)}><title>{x.id}</title>
      {person ? <><circle cx={a} cy={b} r="8" /><path d={`M${a} ${b}L${a + Math.sin(x.turn) * 8} ${b + Math.cos(x.turn) * 8}`} /></> : <polygon points={x.foot.map(p => on(p).join()).join(' ')} strokeWidth="1.5" />}
      {(person || x.id === chosen) && <text x={a} y={Math.max(11, b - 12)}>{x.id}</text>}</g>;})}
  </svg>;
}
