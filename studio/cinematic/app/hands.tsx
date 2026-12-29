// Works on things in the picture itself: click one to pick it, drag it over the floor, or use the handles on its box to lift, turn and size it.
import React, {useEffect, useRef, useState} from 'react';
import {Raycaster, Vector2} from 'three';
import type {Intersection, Material, Mesh, MeshBasicMaterial, Object3D} from 'three';
import type {Reach} from '../cinema.tsx';
import {corners, itemOf, put, slide, spotOf, tallAt} from '../place.ts';
import type {Change, Item} from '../place.ts';
import {onScreen} from '../library.ts';
import type {Eye} from '../view.ts';
import type {Scene, V3} from '../format.ts';
import {useSmooth} from './smooth.ts';

const EDGES = [[0, 1, 2, 3, 0], [4, 5, 6, 7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
type Way = 'move' | 'lift' | 'spin' | 'grow';
const dot = document.createElement('canvas'); dot.width = dot.height = 1;
const ink = dot.getContext('2d', {willReadFrequently: true})!;

/** Whether something is really drawn at the point that was hit: not a glow, and not the empty part of a flat drawing. */
function solid({object, uv}: Intersection): boolean {
  for (let o: Object3D | null = object; o; o = o.parent) if (!o.visible) return false;
  const skin = (object as Mesh).material as Material | Material[];
  if (!skin || Array.isArray(skin)) return true;
  const map = (skin as MeshBasicMaterial).map, picture = map?.image as (CanvasImageSource & {width: number; height: number}) | undefined;
  if (map && uv && picture?.width && (skin.transparent || skin.alphaTest)) {
    const at = map.transformUv(new Vector2(uv.x, uv.y));
    ink.clearRect(0, 0, 1, 1);
    try {ink.drawImage(picture, Math.floor(at.x * picture.width), Math.floor(at.y * picture.height), 1, 1, 0, 0, 1, 1); return ink.getImageData(0, 0, 1, 1).data[3] > 50;} catch {return true;}
  }
  return !skin.transparent || skin.depthWrite;
}
/** The character or prop at a point of the picture, from -1 to 1. What is seen there is what is found: a thing behind a wall is not. */
export function under(reach: Reach, index: number, x: number, y: number, [W, H]: readonly [number, number]): string | null {
  const found = reach.get(index), ray = new Raycaster();
  if (!found) return null;
  // thin arms and legs: look a little to each side as well
  for (const [a, b] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) {
    ray.setFromCamera(new Vector2(x + a / W * 2, y + b / H * 2), found.lens);
    for (let o: Object3D | null = ray.intersectObject(found.world, true).find(solid)?.object ?? null; o; o = o.parent) if (o.userData.id) return o.userData.id;
  }
  return null;
}

export function Hands({size: [W, H], s, index, local, sight, reach, chosen, pick, change, hold}: {/** Of the picture as it is composed. */ size: readonly [number, number]; s: Scene; index: number; local: number; sight: Eye; reach: Reach; chosen: string | null; pick: (id: string | null) => void; change: (s: Scene) => void; hold: (eye: Eye | null) => void}) {
  const box = useRef<SVGSVGElement>(null), [way, setWay] = useState<Way | null>(null);
  const drag = useRef<{way: Way; s: Scene; one: Item; spot: V3; eye: Eye; from: [number, number]; moved: boolean} | null>(null), next = useRef(0), release = useRef(hold); release.current = hold;
  const {shown, send, end} = useSmooth(s, change), one = itemOf(shown, chosen);
  const at = (e: React.PointerEvent): [number, number] => {const r = box.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2];};
  useEffect(() => () => {cancelAnimationFrame(next.current); if (drag.current?.moved) release.current(null);}, []);
  const take = (e: React.PointerEvent, way: Way, id: string) => {
    box.current!.setPointerCapture(e.pointerId);
    drag.current = {way, s, one: itemOf(s, id)!, spot: spotOf(s, id, local), eye: sight, from: at(e), moved: false};
  };
  const down = (e: React.PointerEvent) => {
    if (e.button) return;
    e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur();
    const id = under(reach, index, ...at(e), [W, H]);
    pick(id);
    if (id) take(e, 'move', id);
  };
  const grab = (way: Way) => (e: React.PointerEvent) => {if (e.button) return; e.preventDefault(); e.stopPropagation(); take(e, way, one!.id);};
  const result = (d: NonNullable<typeof drag.current>, x: number, y: number): Scene => {
    const dx = x - d.from[0], dy = y - d.from[1], {one: o} = d;
    let to: Change;
    if (d.way === 'move') {const p = slide(d.eye, d.spot, dx, dy); to = {at: o.at.map((v, i) => v + p[i] - d.spot[i]) as V3};}
    else if (d.way === 'lift') to = {at: [o.at[0], o.at[1] + dy / 2 * tallAt(d.eye, d.spot), o.at[2]]};
    else if (d.way === 'spin') to = {turn: o.turn + dx * Math.PI};
    else to = {size: o.size * Math.exp(dy * 2)};
    return put(d.s, o.id, to);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = at(e);
    // a click with an unsteady hand is not a drag
    if (!d.moved) {if (Math.hypot((x - d.from[0]) * W / 2, (y - d.from[1]) * H / 2) < 5) return; d.moved = true; setWay(d.way); hold(d.eye);}
    cancelAnimationFrame(next.current); next.current = requestAnimationFrame(() => {if (drag.current) send(result(drag.current, x, y));});
  };
  const drop = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    cancelAnimationFrame(next.current);
    if (d.moved) {end(e.type === 'pointerup' ? result(d, ...at(e)) : undefined); setWay(null); hold(null);}
    drag.current = null;
  };
  const px = (p: V3): [number, number] => {const [x, y] = onScreen(sight, p); return [(x + 1) * W / 2, (1 - y) * H / 2];};
  const spot = one && spotOf(shown, one.id, local), frame = one && corners(one, spot!), seen = frame?.every(p => onScreen(sight, p)[2] > .05);
  const line = seen ? EDGES.map(e => 'M' + e.map(i => px(frame![i]).map(n => n.toFixed(1)).join(' ')).join('L')).join('') : '';
  let knobs: [Way, string, [number, number], string][] = [];
  if (seen) {
    const all = frame!.map(px), [l, r, t, b] = [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))];
    // inside the picture and apart from each other, however large or small the thing is
    const x = Math.max(56, Math.min(W - 56, (l + r) / 2)), top = Math.max(18, Math.min(H - 80, t - 22)), low = Math.max(top + 44, Math.min(H - 18, b + 22)), side = Math.max(x + 38, Math.min(W - 18, r + 6));
    knobs = [['lift', 'Lift or lower', [x, top], 'M0 -6V6M-4 -2.5L0 -6.5L4 -2.5M-4 2.5L0 6.5L4 2.5'], ['grow', 'Size', [side, top], 'M-5 5L5 -5M0 -5H5V0M0 5H-5V0'], ['spin', 'Turn', [x, low], 'M-6 0H6M-2.5 -4L-6.5 0L-2.5 4M2.5 -4L6.5 0L2.5 4']];
  }
  return <svg ref={box} className="hands" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Click a character or thing to pick it and drag it over the floor. The Object tab does the same with sliders." data-drag={way ?? undefined}
    onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
    {one && seen && <><path className="under" d={line} /><path className="edge" d={line} />
      {knobs.map(([w, name, [x, y], icon]) => <g key={w} className={`knob ${w}`} data-held={way === w || undefined} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} onPointerDown={grab(w)}><title>{name}</title><circle r="13" /><path d={icon} /></g>)}</>}
  </svg>;
}
