import React from 'react';
import {Composition} from 'remotion';
import {Player54, QcScene} from './Player54';
import type {Item} from './Player54';
import {EnvPreview} from './EnvPreview';
import type {PreviewShot} from './EnvPreview';
import data from '../data/render.json';
import preview from '../data/preview.json';

// V5.4 compositions: productions from data (v54/data/render.json, written by v54/render54.mjs) + the environment
// preview / showcase (v54/data/preview.json, written by v54/tools/*). No story ids in code.
const items = data as unknown as Item[];
const P = preview as unknown as {shots: PreviewShot[]; per: number};
export const Root = () => <>
  {items.map(it => <Composition key={'v54' + it.story.id} id={`V54-${it.story.id}`} component={Player54} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
  <Composition id="EnvPreview" component={EnvPreview} durationInFrames={Math.max(1, P.shots.length * P.per)} fps={30} width={1080} height={1920} defaultProps={P} />
</>;
