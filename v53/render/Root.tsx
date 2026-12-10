import React from 'react';
import {Composition} from 'remotion';
import {Player53, QcScene} from './Player53';
import type {Item} from './Player53';
import {CharacterSheet, ActionDemo, ClearanceTile} from './Preview53';
import type {SheetData, DemoData, ClearData} from './Preview53';
import data from '../data/render.json';
import preview from '../data/preview.json';

// V5.3 compositions: productions from data (v53/data/render.json, written by v53/render53.mjs) + character previews /
// action demo / accessory clearance tiles from v53/data/preview.json (written by v53/tools/preview53.mjs).
const items = data as unknown as Item[];
const pv = preview as unknown as {sheets: SheetData[]; demos: DemoData[]; clear: ClearData[]};
export const Root = () => <>
  {items.map(it => <Composition key={'v53' + it.story.id} id={`V53-${it.story.id}`} component={Player53} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
  {(pv.sheets ?? []).map(s => <Composition key={'sheet' + s.key} id={`SHEET-${s.key}`} component={CharacterSheet} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={s} />)}
  {(pv.demos ?? []).map(d => <Composition key={'demo' + d.key} id={`DEMO-${d.key}`} component={ActionDemo} durationInFrames={d.frames} fps={30} width={1080} height={1920} defaultProps={d} />)}
  {(pv.clear ?? []).map(c => <Composition key={'clr' + c.key} id={`CLEAR-${c.key}`} component={ClearanceTile} durationInFrames={1} fps={30} width={400} height={300} defaultProps={c} />)}
</>;
