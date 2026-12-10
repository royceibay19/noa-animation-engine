// V5.5: draws the animals of a staged run as billboards at their pose root.
import React from 'react';
import {AnimalBillboard} from './AnimalArt55';
import {animalAt, animalPresent} from '../animals/state.ts';
import {poseAt} from '../rig/performer55.ts';
import type {Pose} from '../rig/performer55.ts';
import {bakeRun} from '../rig/sceneState6_55.ts';

export function Animals55({run, frame, poses}: {run: any; frame: number; poses: Record<string, Pose>}) {
  const tracks = (run.animals ?? []).filter((t: any) => animalPresent(t, frame));
  return <>{tracks.map((t: any) => {
    const {p} = animalAt({id: run.storyId ?? 'anon'}, run, t, frame, (id: string) => poses[id] ?? poseAt(bakeRun({id: run.storyId ?? 'anon'} as never, run), id, frame));
    return <group key={t.id} position={p.root}><AnimalBillboard pose={p} design={t.design} /></group>;
  })}</>;
}
