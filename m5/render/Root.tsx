import React from 'react';
import {Composition} from 'remotion';
import {M5Player, M4Player} from './M5Player';
import {IdentityTest} from './IdentityTest';
import type {Story} from '../../m4/render/StoryScene';
import type {HookPlan} from '../rig/hook.ts';
import data from '../data/render.json';

// Compositions are generated from data (m5/data/render.json, written by render-m5.mjs): no story ids in code.
const items = data as unknown as {story: Story; hook: HookPlan}[];
export const Root = () => <>
  {items.map(({story, hook}) => <Composition key={'m5' + story.id} id={`M5-${story.id}`} component={M5Player} durationInFrames={hook.total} fps={30} width={1080} height={1920} defaultProps={{story, hook}} />)}
  {items.map(({story}) => <Composition key={'m4' + story.id} id={`M4-${story.id}`} component={M4Player} durationInFrames={story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story}} />)}
  {['noa', 'sam', 'mia', 'alex', 'emma', 'james'].map(c => <Composition key={c} id={`ID-${c}`} component={IdentityTest} durationInFrames={1} fps={30} width={1600} height={1200} defaultProps={{character: c}} />)}
</>;
