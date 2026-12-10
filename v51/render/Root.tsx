import React from 'react';
import {Composition} from 'remotion';
import {Player51, QcScene} from './Player51';
import type {Item} from './Player51';
import {Demo51} from './Demo51';
import type {DemoItem} from './Demo51';
import data from '../data/render.json';
import demo from '../data/demo.json';

// V5.1 compositions come from data (v51/data/render.json written by v51/produce51.mjs, v51/data/demo.json written by
// v51/demo51.mjs) - no story ids in code. M6's player / brand / captions are re-used through the V5.1 forks.
const items = data as unknown as Item[];
const demos = demo as unknown as DemoItem[];
export const Root = () => <>
  {items.map(it => <Composition key={'v51' + it.story.id} id={`V51-${it.story.id}`} component={Player51} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
  {demos.map(d => <Composition key={'demo' + d.id} id={`DEMO-${d.id}`} component={Demo51} durationInFrames={d.total} fps={30} width={1080} height={1920} defaultProps={d} />)}
</>;
