import React from 'react';
import {Composition} from 'remotion';
import {Player52, QcScene} from './Player52';
import type {Item} from './Player52';
import data from '../data/render.json';

// V5.2 compositions from data (v52/data/render.json, written by v52/render52.mjs) - one item per language run.
const items = data as unknown as Item[];
export const Root = () => <>
  {items.map(it => <Composition key={'v52' + it.story.id} id={`V52-${it.story.id}`} component={Player52} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
</>;
