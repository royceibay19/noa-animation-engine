import React from 'react';
import {Composition} from 'remotion';
import {Player6, QcScene} from './Player6';
import type {Item} from './Player6';
import data from '../data/render.json';

// Compositions are generated from data (m6/data/render.json, written by render-m6.mjs): no story ids in code.
const items = data as unknown as Item[];
export const Root = () => <>
  {items.map(it => <Composition key={'m6' + it.story.id} id={`M6-${it.story.id}`} component={Player6} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
</>;
