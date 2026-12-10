import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Noa2D, getCharacter} from '../../m4/render/v4';
import {RigSvg} from '../../m3/render/RigSvg';
import {bake, poseAt} from '../../m4/rig/performer.ts';

/** Identity check for the M4 performer fork: left V4 Noa2D at rest, right the rig reference pose. */
export function IdentityTest({character}: {character: string}) {
  const h = character === 'noa' ? 1 : getCharacter(character).height;
  const b = bake({fps: 30, frames: 1, props: [], actors: [{id: 'a', character, scale: 1, height: h, seed: 1, path: [{f: 0, x: 0, z: 0}], emotions: [], actions: [], surface: 'ground'}]});
  const pose = poseAt(b, 'a', 0, {reference: true});
  return <AbsoluteFill style={{background: '#fff', flexDirection: 'row'}}>
    <div style={{width: 800, height: 1200}}><Noa2D frame={0} fps={30} emotion="neutral" motion="idle" character={character === 'noa' ? undefined : getCharacter(character)} /></div>
    <div style={{width: 800, height: 1200}}><RigSvg pose={pose as never} character={character} /></div>
  </AbsoluteFill>;
}
