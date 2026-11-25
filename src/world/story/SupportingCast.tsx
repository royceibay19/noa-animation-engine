
import React from 'react';

import {
  NoaHybrid
} from '../../characters/noa/NoaHybrid';

import {
  CharacterOrientation
} from '../cinematics/camera/CharacterOrientation';

import {
  getSupportingCharacters
} from './SupportingCharacterDirector';

type Props = {
  frame: number;
  fps: number;
  duration: number;
  cameraPosition: {
    x: number;
    y: number;
    z: number;
  };
};

export function SupportingCast({
  frame,
  fps,
  duration,
  cameraPosition
}: Props) {

  const characters =
    getSupportingCharacters(
      frame,
      duration
    );

  return (
    <group>

      {characters
        .filter(character => character.visible)
        .map(character => (

          <CharacterOrientation
            key={character.id}
            position={character.position}
            cameraPosition={cameraPosition}
            strength={1}
          >

            <NoaHybrid
              characterId={character.characterId}
              frame={frame}
              globalFrame={frame}
              fps={fps}
              emotion={character.emotion}
              motion={character.motion}
              speakingEnabled={false}
              prop="none"
            />

          </CharacterOrientation>

        ))}

    </group>
  );

}

