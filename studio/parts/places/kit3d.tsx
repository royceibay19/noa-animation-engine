// Textures and shapes for realistic sets: planks, plaster, cobbles, tiles, cloth; turned (lathe) shapes and ropes.
import React, {useMemo} from 'react';
import {Vector2, Vector3, LatheGeometry, TubeGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, DoubleSide} from 'three';
import {paint, Mat} from '../props/base.tsx';
import type {V, Skin} from '../props/base.tsx';
import {dice} from '../../lib/noise.ts';

/** Wooden boards running left to right, with grain, knots, seams and nail heads. Near white: tint it with `color`. */
export const planks = (rx = 1, ry = 1) => paint(`planks${rx},${ry}`, 512, 512, (x, w, h) => {
  const r = dice(12);
  for (let row = 0; row < 8; row++) {
    const y = row * 64, v = 200 + Math.floor(r() * 50);
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y, w, 64);
    for (let i = 0; i < 46; i++) {x.strokeStyle = `rgba(70,40,20,${.06 + r() * .14})`; x.lineWidth = 1 + r() * 2; const gy = y + r() * 64, gx = r() * w;
      x.beginPath(); x.moveTo(gx, gy); x.bezierCurveTo(gx + 40, gy + r() * 6 - 3, gx + 90, gy + r() * 6 - 3, gx + 60 + r() * 120, gy); x.stroke();}
    x.fillStyle = 'rgba(30,14,6,.55)'; x.fillRect(0, y, w, 3);
    const cut = r() * w; x.fillRect(cut, y, 3, 64);
    x.fillStyle = 'rgba(30,14,6,.7)'; for (const d of [-12, 14]) for (const ny of [16, 48]) {x.beginPath(); x.arc(cut + d, y + ny, 3, 0, 7); x.fill();}
    if (r() < .6) {x.fillStyle = 'rgba(70,35,12,.45)'; x.beginPath(); x.ellipse(r() * w, y + 20 + r() * 24, 9, 5, 0, 0, 7); x.fill();}
  }
}, [rx, ry]);
/** Lime plaster: mottled, with cracks and patches. */
export const plaster = (rx = 1, ry = 1) => paint(`plaster3d${rx},${ry}`, 512, 512, (x, w, h) => {
  const r = dice(3);
  x.fillStyle = '#EDEDED'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {const v = 200 + Math.floor(r() * 55), g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${v},${v},${v},.75)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    x.save(); x.translate(r() * w, r() * h); x.scale(14 + r() * 50, 10 + r() * 34); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();}
  for (let i = 0; i < 3000; i++) {x.fillStyle = `rgba(90,70,60,${r() * .18})`; x.fillRect(r() * w, r() * h, 2, 2);}
  for (let i = 0; i < 9; i++) {let px = r() * w, py = r() * h; x.strokeStyle = 'rgba(90,60,50,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 6; k++) {px += r() * 26 - 13; py += r() * 22; x.lineTo(px, py);} x.stroke();}
}, [rx, ry]);
/** Round paving stones. */
export const cobbles = (n = 8) => paint(`cobbles${n}`, 512, 512, (x, w, h) => {
  const r = dice(21);
  x.fillStyle = '#6E5A48'; x.fillRect(0, 0, w, h);
  for (let row = 0; row < 8; row++) for (let i = 0; i < 9; i++) {const cx = i * 64 + (row % 2) * 32 + r() * 6, cy = row * 64 + 32 + r() * 6, v = 185 + Math.floor(r() * 65);
    x.fillStyle = `rgb(${v},${v - 14},${v - 30})`; x.beginPath(); x.ellipse(cx, cy, 27 + r() * 4, 25 + r() * 4, r(), 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(cx - 8, cy - 9, 11, 7, -.6, 0, 7); x.fill();}
}, [n, n]);
/** Glazed floor tiles with a small flower. */
export const floorTiles = (n = 10) => paint(`floortiles${n}`, 256, 256, (x) => {
  const r = dice(7);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    x.fillStyle = (i + j) % 2 ? '#C8744A' : '#E8D2AC'; x.fillRect(i * 128, j * 128, 128, 128);
    x.fillStyle = (i + j) % 2 ? '#E8D2AC' : '#2F7A6E';
    for (let k = 0; k < 4; k++) {x.beginPath(); x.ellipse(i * 128 + 64 + Math.cos(k * Math.PI / 2) * 20, j * 128 + 64 + Math.sin(k * Math.PI / 2) * 20, 18, 10, k * Math.PI / 2, 0, 7); x.fill();}
  }
  for (let i = 0; i < 900; i++) {x.fillStyle = `rgba(60,30,10,${r() * .18})`; x.fillRect(r() * 256, r() * 256, 2, 2);}
  x.strokeStyle = 'rgba(60,35,20,.6)'; x.lineWidth = 4; for (let i = 0; i <= 2; i++) {x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 256); x.moveTo(0, i * 128); x.lineTo(256, i * 128); x.stroke();}
}, [n, n]);
/** Sailcloth sewn from strips, weathered, with a faded red saltire. */
export const sailcloth = (cross: boolean) => paint(`sail${cross}`, 512, 512, (x, w, h) => {
  const r = dice(cross ? 31 : 32);
  x.fillStyle = '#F1E6CC'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {x.fillStyle = `rgba(140,110,70,${r() * .12})`; x.fillRect(r() * w, r() * h, 3 + r() * 9, 2);}
  if (cross) {x.strokeStyle = 'rgba(176,36,30,.85)'; x.lineWidth = 46; x.lineCap = 'round'; x.beginPath(); x.moveTo(110, 90); x.lineTo(402, 420); x.moveTo(402, 90); x.lineTo(110, 420); x.stroke();}
  x.strokeStyle = 'rgba(110,85,55,.45)'; x.lineWidth = 3; for (let i = 64; i < w; i += 64) {x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke();}
  x.lineWidth = 14; x.strokeStyle = 'rgba(140,110,70,.5)'; x.strokeRect(7, 7, w - 14, h - 14);
});
/** Woven cloth with two stripes, for awnings, curtains and table runners. */
export const striped = (a: string, b: string, n = 8) => paint(`striped${a}${b}${n}`, 256, 256, (x, w, h) => {
  for (let i = 0; i < n; i++) {x.fillStyle = i % 2 ? b : a; x.fillRect(i * w / n, 0, w / n + 1, h);}
  const r = dice(2); for (let i = 0; i < 1400; i++) {x.fillStyle = `rgba(0,0,0,${r() * .1})`; x.fillRect(r() * w, r() * h, 3, 1);}
});

/** A shape turned on a lathe: pots, jars, cups, table legs. `profile` is [radius, height] from the bottom up. */
export function Turned({at, profile, turn, scale, ...skin}: Skin & {at: V; profile: [number, number][]; turn?: V; scale?: V}) {
  const g = useMemo(() => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 36), [JSON.stringify(profile)]);
  return <mesh geometry={g} position={at} rotation={turn} scale={scale} castShadow receiveShadow><meshStandardMaterial color={skin.color} roughness={skin.rough ?? .6} metalness={skin.metal ?? 0} map={skin.map ?? null} side={DoubleSide} /></mesh>;
}
/** A rope, rail or vine through the given points. */
export function Rope({points, r = .008, color = '#4A3420', rough = .9}: {points: V[]; r?: number; color?: string; rough?: number}) {
  const g = useMemo(() => new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'catmullrom', .2), Math.max(8, points.length * 8), r, 8), [JSON.stringify(points), r]);
  return <mesh geometry={g} castShadow><Mat color={color} rough={rough} /></mesh>;
}
/** A surface made from a grid of points f(u, v), with its picture stretched over it. */
export function surface(nu: number, nv: number, f: (u: number, v: number) => V): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv);}
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; index.push(a, b, c, b, d, c);}
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}
