import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Noa2D, getCharacter} from './v4';
import {RigSvg} from './RigSvg';
import {bake, poseAt} from '../rig/performer.ts';

/** Left: V4 Noa2D at rest (frame 0, idle, neutral). Right: V5 rig at its reference pose. Compared pixel-wise by render-m3. */
export function IdentityTest({character}: {character: string}) {
  const h = character === 'noa' ? 1 : getCharacter(character).height;
  const b = bake({fps: 30, frames: 1, props: [], actors: [{id: 'a', character, scale: 1, height: h, seed: 1, path: [{f: 0, x: 0, z: 0}], emotions: [], actions: [], surface: 'ground'}]});
  const pose = poseAt(b, 'a', 0, {reference: true});
  return <AbsoluteFill style={{background: '#fff', flexDirection: 'row'}}>
    <div style={{width: 800, height: 1200}}><Noa2D frame={0} fps={30} emotion="neutral" motion="idle" character={character === 'noa' ? undefined : getCharacter(character)} /></div>
    <div style={{width: 800, height: 1200}}><RigSvg pose={pose} character={character} /></div>
  </AbsoluteFill>;
}
