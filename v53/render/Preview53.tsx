// V5.3 character previews (data from v53/data/preview.json, written by v53/tools/preview53.mjs):
//   CharacterSheet  front-facing sheet: full body + expression heads (or a cast line-up at true relative size)
//   ActionDemo      animated demo of the existing rigs in real staged scenes (production StoryScene + camera)
//   ClearanceTile   one face-zone crop for the raster check that accessories / hair do not cover the face
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {RigSvg53} from './Character53';
import type {CastEntry} from './Character53';
import {StoryScene} from './Scene53';
import type {Story} from './Scene53';
import type {Pose} from '../../m4/rig/performer.ts';

const CREAM = '#F4EEDF', INK = '#1C1818', AMBER = '#C9822B';
/** A region (drawing units of the 400x600 character drawing) shown at w x h px. */
function Crop({pose, entry, box, w, h}: {pose: Pose; entry: CastEntry; box: [number, number, number, number]; w: number; h: number}) {
  const [x0, y0, bw, bh] = box, s = Math.min(w / bw, h / bh) / 2;   // the svg is 800x1200 px for 400x600 units
  return <div style={{width: w, height: h, overflow: 'hidden', position: 'relative'}}>
    <div style={{position: 'absolute', left: (w - bw * 2 * s) / 2 - x0 * 2 * s, top: (h - bh * 2 * s) / 2 - y0 * 2 * s, width: 800, height: 1200, transform: `scale(${s})`, transformOrigin: '0 0'}}><RigSvg53 pose={pose} entry={entry} /></div>
  </div>;
}

export type SheetChar = {id: string; name: string; version: number; status: string; lines: string[]; entry: CastEntry; full: Pose; faces: {label: string; pose: Pose}[]; head: [number, number, number, number]; relSize: number; worldScale?: number};
export type SheetData = {key: string; title: string; mode: 'single' | 'lineup'; chars: SheetChar[]; notes: string[]};
export function CharacterSheet({title, mode, chars, notes}: SheetData) {
  const font = 'Arial, sans-serif';
  if (mode === 'lineup') {
    // every drawing's feet are at y=556 of the 400x600 drawing; the drawing is scaled by world scale only (the drawing
    // height is already inside the drawing), so all feet share one ground line and sizes are true relative sizes
    const colW = 1840 / chars.length, G = Math.round(150 + 556 * Math.min(700 / 556, colW / 300));
    const px = (c: SheetChar) => Math.min(700 / 556, colW / 300) * c.worldScale! / Math.max(...chars.map(x => x.worldScale!));
    return <AbsoluteFill style={{background: CREAM, fontFamily: font, color: INK}}>
      <div style={{position: 'absolute', top: 24, left: 50, fontSize: 44, fontWeight: 900}}>{title}</div>
      <div style={{position: 'absolute', top: 84, left: 50, fontSize: 19, color: '#555'}}>{notes.join(' ')}</div>
      {chars.map((c, i) => {const k = px(c); return <div key={c.id} style={{position: 'absolute', left: 40 + colW * i + colW / 2 - 200 * k, top: G - 556 * k, width: 800, height: 1200, transform: `scale(${k / 2})`, transformOrigin: '0 0'}}><RigSvg53 pose={c.full} entry={c.entry} /></div>;})}
      <div style={{position: 'absolute', top: G + 4, left: 30, right: 30, height: 6, background: INK}} />
      {chars.map((c, i) => <div key={c.id} style={{position: 'absolute', top: G + 22, left: 40 + colW * i, width: colW, textAlign: 'center'}}>
        <div style={{fontSize: 22, fontWeight: 900, lineHeight: 1.1}}>{c.name}</div><div style={{fontSize: 17}}>{c.lines[0]}</div>
        <div style={{fontSize: 16, color: c.status.startsWith('APPROVED') ? '#3F6B4E' : '#A9573A'}}>{c.status.replace(/ \(.*\)$/, '').replace(' - not approved', '')}</div></div>)}
    </AbsoluteFill>;
  }
  const c = chars[0];
  return <AbsoluteFill style={{background: CREAM, fontFamily: font, color: INK}}>
    <div style={{position: 'absolute', left: 40, top: 30, width: 560, height: 1000, background: '#fff', borderRadius: 24, boxShadow: '0 4px 0 #0002'}}>
      <Crop pose={c.full} entry={c.entry} box={[20, 0, 360, 570]} w={560} h={960} />
      <div style={{position: 'absolute', bottom: 8, width: '100%', textAlign: 'center', fontSize: 20, color: '#666'}}>FRONT VIEW (flat 2D cutout)</div>
    </div>
    <div style={{position: 'absolute', left: 640, top: 34, fontSize: 56, fontWeight: 900}}>{c.name}</div>
    <div style={{position: 'absolute', left: 640, top: 104, fontSize: 24}}>id <b>{c.id}</b> · version {c.version} · <span style={{color: c.status.startsWith('APPROVED') ? '#3F6B4E' : '#A9573A', fontWeight: 900}}>{c.status}</span></div>
    <div style={{position: 'absolute', left: 640, top: 150, width: 1240, display: 'flex', flexWrap: 'wrap', gap: 18}}>
      {c.faces.map(fc => <div key={fc.label} style={{width: 390, background: '#fff', borderRadius: 18, overflow: 'hidden', boxShadow: '0 3px 0 #0002'}}>
        <Crop pose={fc.pose} entry={c.entry} box={c.head} w={390} h={270} />
        <div style={{textAlign: 'center', fontSize: 24, fontWeight: 900, padding: '4px 0 8px', background: AMBER, color: '#fff'}}>{fc.label}</div></div>)}
    </div>
    <div style={{position: 'absolute', left: 640, top: 872, width: 1240, fontSize: 21, lineHeight: 1.35}}>{c.lines.join('  ·  ')}</div>
    <div style={{position: 'absolute', left: 640, top: 968, width: 1240, fontSize: 19, color: '#555', lineHeight: 1.3}}>{notes.join(' ')}</div>
  </AbsoluteFill>;
}

export type DemoData = {key: string; frames: number; story: Story; labels: {from: number; to: number; title: string; sub: string}[]};
export function ActionDemo({story, labels}: DemoData) {
  const f = useCurrentFrame(), L = labels.find(l => f >= l.from && f < l.to);
  return <AbsoluteFill style={{background: '#000'}}>
    <StoryScene story={story} frame={f} overlays={false} />
    {L && <div style={{position: 'absolute', top: 70, left: 50, right: 50, background: '#111d', borderLeft: `14px solid ${AMBER}`, padding: '18px 28px', fontFamily: 'Arial, sans-serif'}}>
      <div style={{color: '#ffe45b', fontSize: 58, fontWeight: 900}}>{L.title}</div><div style={{color: '#fff', fontSize: 32, marginTop: 6}}>{L.sub}</div></div>}
    <div style={{position: 'absolute', bottom: 60, width: '100%', textAlign: 'center', color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: 28, textShadow: '0 2px 6px #000'}}>V5.3 character demo · existing M3/M4 rigs · flat 2D cutouts (no true 3D turnaround)</div>
  </AbsoluteFill>;
}

export type ClearData = {key: string; pose: Pose; entry: CastEntry; box: [number, number, number, number]};
export function ClearanceTile({pose, entry, box}: ClearData) {
  return <AbsoluteFill style={{background: '#fff'}}><Crop pose={pose} entry={entry} box={box} w={400} h={300} /></AbsoluteFill>;
}
