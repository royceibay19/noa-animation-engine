import React from 'react';
import {Composition} from 'remotion';
import {Diag54} from './Diag54';
import {WalkShow55, walkShowFrames} from './WalkShow55';
import type {WalkShowData} from './WalkShow55';
import {AnimalShow55, animalShowFrames} from './AnimalShow55';
import type {AnimalShowData} from './AnimalShow55';
import {AnimalSheet55, defaultCells} from './AnimalSheet55';
import {Player55, QcScene} from './Player55';
import type {Item} from './Player55';
import data from '../data/render.json';

// production compositions from data (v55/data/render.json, written by v55/render55.mjs). No story ids in code.
const items = data as unknown as Item[];

// V5.5 compositions. DIAG54: the unchanged V5.4 walk (diagnosis). WALK55: V5.4 vs V5.5 walking showcase.
// ANIMALS55: animal lineup + actions + interactions.
const PATH = [{f: 0, x: -1.6, z: 0}, {f: 20, x: -1.6, z: 0}, {f: 110, x: 1.6, z: 0}, {f: 140, x: 1.6, z: 0}, {f: 230, x: -1.6, z: 0}, {f: 260, x: -1.6, z: 0}];
const EMPTY: WalkShowData = {segments: [{label: '', character: 'sam', turn: false, frames: 30, path: [{f: 0, x: 0, z: 0}], cam: [{pos: [0, 1.2, 5], look: [0, .9, 0]}]}], castProfiles: {}};
const EMPTY_A: AnimalShowData = {segments: [{label: '', frames: 30, humans: [], props: [], animals: [], cam: {pos: [0, 1, 4], look: [0, .5, 0]}, notes: []}], castProfiles: {}};
export const Root = () => <>
  {items.map(it => <Composition key={'v55' + it.story.id} id={`V55-${it.story.id}`} component={Player55} durationInFrames={it.hook.total} fps={30} width={1080} height={1920} defaultProps={it} />)}
  {items.map(it => <Composition key={'qc' + it.story.id} id={`QC-${it.story.id}`} component={QcScene} durationInFrames={it.story.durationInFrames} fps={30} width={1080} height={1920} defaultProps={{story: it.story}} />)}
  <Composition id="DIAG54" component={Diag54} durationInFrames={260} fps={30} width={1080} height={1920} defaultProps={{character: 'sam', path: PATH, frames: 260, label: 'V5.4 walk (unchanged): right, stop, left, stop'}} />
  <Composition id="WALK55" component={WalkShow55 as never} fps={30} width={1080} height={1920} defaultProps={EMPTY as never} durationInFrames={walkShowFrames(EMPTY)}
    calculateMetadata={({props}) => ({durationInFrames: walkShowFrames(props as unknown as WalkShowData)})} />
  <Composition id="ANIMALS55" component={AnimalShow55 as never} fps={30} width={1080} height={1920} defaultProps={EMPTY_A as never} durationInFrames={animalShowFrames(EMPTY_A)}
    calculateMetadata={({props}) => ({durationInFrames: animalShowFrames(props as unknown as AnimalShowData)})} />
  <Composition id="ANIMALSHEET" component={AnimalSheet55 as never} fps={30} width={1080} height={3000} durationInFrames={1} defaultProps={{cells: defaultCells()} as never} />
</>;
