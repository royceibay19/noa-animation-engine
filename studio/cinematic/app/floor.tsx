// The floor plan: the scene from above, with the camera on it. Drag the camera to walk around the characters, or drag the target to look elsewhere.
import React, {useRef, useState} from 'react';
import {placeOf} from '../v4import.ts';
import {LIMITS, UPRIGHT} from '../view.ts';
import type {Eye, View} from '../view.ts';
import type {Scene} from '../format.ts';

const W = 288, H = 176, DEG = Math.PI / 180;
type Spot = [number, number];
type Fit = {mid: Spot; k: number};
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.max(lo, Math.min(hi, v));
const round = (v: number, n = 100) => Math.round(v * n) / n;

export function Floor({s, sight, local, change}: {s: Scene; sight: Eye; local: number; change: (v: Partial<View>) => void}) {
  const people = s.actors.map(a => ({id: a.id, at: placeOf(a, local).at})), eye: Spot = [sight.pos[0], sight.pos[2]], look: Spot = [sight.look[0], sight.look[2]];
  const points: Spot[] = [...people.map(p => [p.at[0], p.at[2]] as Spot), eye, look], range = [0, 1].map(i => [Math.min(...points.map(p => p[i])), Math.max(...points.map(p => p[i]))]);
  const now: Fit = {mid: [(range[0][0] + range[0][1]) / 2, (range[1][0] + range[1][1]) / 2], k: Math.min(46, (W - 70) / Math.max(.1, range[0][1] - range[0][0]), (H - 58) / Math.max(.1, range[1][1] - range[1][0]))};
  // while dragging, the plan itself holds still
  const box = useRef<SVGSVGElement>(null), [drag, setDrag] = useState<{what: 'camera' | 'target'; fit: Fit; sight: Eye; view: Partial<View>; from: Spot} | null>(null), fit = drag?.fit ?? now;
  const on = ([x, z]: Spot): Spot => [W / 2 + (x - fit.mid[0]) * fit.k, H / 2 + (z - fit.mid[1]) * fit.k];
  const under = (e: React.PointerEvent, f: Fit): Spot => {
    const r = box.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width * W - W / 2) / f.k + f.mid[0], ((e.clientY - r.top) / r.height * H - H / 2) / f.k + f.mid[1]];
  };
  const take = (what: 'camera' | 'target') => (e: React.PointerEvent) => {
    e.preventDefault(); box.current!.setPointerCapture(e.pointerId);
    setDrag({what, fit: now, sight, view: s.view ?? {}, from: under(e, now)});
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const [x, z] = under(e, drag.fit), {pos, look: l} = drag.sight;
    if (drag.what === 'target') {
      const [a, b, c] = drag.view.shift ?? [0, 0, 0];
      return change({shift: [round(clamp(a + x - drag.from[0], [-6, 6])), b, round(clamp(c + z - drag.from[1], [-6, 6]))]});
    }
    const was = Math.hypot(pos[0] - l[0], pos[2] - l[2]), is = Math.hypot(x - l[0], z - l[2]);
    let turn = (drag.view.turn ?? 0) + (Math.atan2(x - l[0], z - l[2]) - Math.atan2(pos[0] - l[0], pos[2] - l[2])) / DEG;
    turn = ((turn + 180) % 360 + 360) % 360 - 180;
    change({turn: Math.round(turn), distance: round(clamp((drag.view.distance ?? 1) * is / Math.max(.05, was), LIMITS.distance))});
  };
  const [cx, cy] = on(eye), [lx, ly] = on(look), way = Math.atan2(ly - cy, lx - cx), wide = Math.atan(Math.tan(sight.fov * DEG / 2) * (sight.shape ?? UPRIGHT)), reach = Math.hypot(lx - cx, ly - cy) + 26;
  const edge = (a: number) => `${cx + Math.cos(way + a) * reach},${cy + Math.sin(way + a) * reach}`;
  return <svg ref={box} className="floor" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Floor plan. The sliders below do the same as dragging." data-drag={drag?.what}
    onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
    <polygon className="sight" points={`${cx},${cy} ${edge(-wide)} ${edge(wide)}`} />
    {people.map(p => {const [x, y] = on([p.at[0], p.at[2]]); return <g key={p.id}><circle className="person" cx={x} cy={y} r="6" /><text x={x} y={y - 10}>{p.id}</text></g>;})}
    <g className="target" transform={`translate(${lx} ${ly})`} onPointerDown={take('target')}><circle r="13" className="grip" /><path d="M-7 0H7M0 -7V7" /></g>
    <g className="eye" transform={`translate(${cx} ${cy}) rotate(${way / DEG})`} onPointerDown={take('camera')}><circle r="17" className="grip" /><rect x="-9" y="-6" width="13" height="12" rx="2" /><path d="M4 -2L10 -6V6L4 2Z" /></g>
  </svg>;
}
