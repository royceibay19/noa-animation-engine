// V5.6 compositions from data (v56/data/render.json written by v56/render56.mjs; v56/data/showcase.json by
// v56/tools/showcase56.mjs). No story ids in code.
import React from 'react';
import {Composition} from 'remotion';
import {Player56, QcScene} from './Player56';
import type {Item} from './Player56';
import data from '../data/render.json';
import show from '../data/showcase.json';

const items = data as unknown as Item[], shows = show as unknown as Item[];
export const Root = () => <>
  {[...items, ...shows].map(it => <Composition key={'v56' + it.story.id} id={`V56-${it.story.id}`} component={Player56 as never} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it as never} />)}
  {[...items, ...shows].map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene as never} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story} as never} />)}
</>;
