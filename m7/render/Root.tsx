import React from 'react';
import {Composition} from 'remotion';
import {Player6, QcScene} from '../../m6/render/Player6';
import type {Item} from '../../m6/render/Player6';
import data from '../data/render.json';

// M7 compositions come from data (m7/data/render.json, written by m7/produce.mjs) - no story ids in code.
// The player, scene, brand and QC compositions are M6's, re-used unchanged.
const items = data as unknown as Item[];
export const Root = () => <>
  {items.map(it => <Composition key={'m7' + it.story.id} id={`M7-${it.story.id}`} component={Player6} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
</>;
