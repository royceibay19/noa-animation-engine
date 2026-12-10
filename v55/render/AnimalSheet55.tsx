// V5.5 animal drawing sheet (2D, no 3D): every registry design at one scale (1 px = 0.25 cm... per cell), in
// standing / walking / action poses - used to inspect and iterate the DRAFT artwork. Not a production renderer.
import React, {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {bakeAnimal, poseAnimal} from '../animals/rig.ts';
import type {AnimalTrack} from '../animals/rig.ts';
import {REGISTRY, SPECIES} from '../animals/species.ts';
import {animalMarkup, animalBox} from './AnimalArt55';

export type SheetCell = {design: string; label: string; track: AnimalTrack; frame: number; frames: number};
export function AnimalSheet55({cells, pxPerCm = 2.2}: {cells: SheetCell[]; pxPerCm?: number}) {
  const imgs = useMemo(() => cells.map(c => {const b = bakeAnimal(c.track, c.frames); const p = poseAnimal(b, c.frame); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(animalMarkup(p, c.design));}), [cells]);
  return <AbsoluteFill style={{background: '#eef0e6', display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start'}}>
    {cells.map((c, i) => {const box = animalBox(c.design), w = 360, h = 300, k = Math.min(pxPerCm, (w - 10) / box.W, (h - 40) / box.H);
      return <div key={i} style={{width: w, height: h, position: 'relative', borderRight: '1px solid #ccc', borderBottom: '1px solid #ccc'}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: h - 34 - box.bottom * k, height: 1, background: '#8a8'}} />
        <img src={imgs[i]} style={{position: 'absolute', left: (w - box.W * k) / 2, top: h - 34 - box.H * k, width: box.W * k, height: box.H * k}} />
        <div style={{position: 'absolute', left: 6, bottom: 4, font: '18px Arial'}}>{c.label} <span style={{color: '#777'}}>x{k.toFixed(2)}</span></div>
      </div>;})}
  </AbsoluteFill>;
}
export function defaultCells(): SheetCell[] {
  const out: SheetCell[] = [];
  for (const d of REGISTRY.filter((x, i, a) => a.findIndex(y => y.species === x.species) === i)) {
    const sp = SPECIES[d.species];
    const walk: AnimalTrack = {id: 'w', design: d.id, role: 'story', path: [{f: 0, x: 0, z: 0}, {f: 60, x: sp.walk * 2, z: 0}], actions: []};
    out.push({design: d.id, label: `${d.id} stand`, track: {...walk, path: [{f: 0, x: 0, z: 0}, {f: 1, x: .001, z: 0}]}, frame: 10, frames: 20});
    out.push({design: d.id, label: `${d.id} walk`, track: walk, frame: 30, frames: 60});
    const act = sp.actions.find(a => ['bark', 'meow', 'crow', 'moo', 'oink', 'bleat', 'chirp', 'cluck'].includes(a)) ?? 'eat';
    out.push({design: d.id, label: `${d.id} ${act}`, track: {...walk, path: [{f: 0, x: 0, z: 0}, {f: 1, x: .001, z: 0}], actions: [{type: act, start: 0, end: 40, count: 1}]}, frame: 14, frames: 40});
  }
  return out;
}
