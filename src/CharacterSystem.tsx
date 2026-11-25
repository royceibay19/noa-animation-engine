
import React from 'react';

import { NoaHybrid } from './characters/noa/NoaHybrid';

import { getMovement } from './MovementSystem';

import type { PropType } from './Props';

import {
  getCastPosition,
} from './characters/core/SceneCast';

import type {
  SceneCastMember,
} from './characters/core/SceneCast';

// V2.1 - MULTIPLE CHARACTER SYSTEM

type CharacterProps = {
  actorFrom?: [number,number,number];
  actorTo?: [number,number,number];
  sceneDuration?: number;
  frame: number;
  globalFrame: number;
  fps: number;
  emotion: string;
  motion: string;
  prop?: PropType;
  companion?: boolean;
  companionColor?: string;
  companionId?: string;
  supportingCharacters?: SceneCastMember[];
};

// INDEPENDENT SUPPORTING CHARACTER

export function SupportingCharacter({
  frame,
  fps,
  characterId = 'mia',
  emotion = 'happy',
  motion = 'idle',
}: {
  frame: number;
  fps: number;
  color?: string;
  characterId?: string;
  emotion?: string;
  motion?: string;
}) {

  return (
    <NoaHybrid
      frame={frame}
      fps={fps}
      emotion={emotion}
      motion={motion}
      speakingEnabled={false}
      characterId={characterId}
    />
  );

}

// MAIN MULTIPLE CHARACTER SYSTEM

export function CharacterSystem({
  frame,
  globalFrame,
  fps,
  emotion,
  motion,
  prop = 'none',
  companion = false,
  companionId = 'mia',
  supportingCharacters, actorFrom, actorTo, sceneDuration,
}: CharacterProps) {

  const walking = motion === 'walk' || motion === 'wade';
  const running = motion === 'run';
  const moving = walking || running;

  // PRESERVE ORIGINAL MOVEMENT

  const movement = getMovement(
    frame,
    fps,
    actorFrom || actorTo ? (sceneDuration ?? Math.round(fps * 6)) : Math.round(fps * 6),
    {
      type: running
        ? 'run'
        : walking
          ? 'walk'
          : 'idle',

      from: actorFrom ?? (moving ? [-0.45, 0, 0] : [0, 0, 0]),

      to: actorTo ?? (moving ? [0.45, 0, 0.65] : [0, 0, 0]),

      startRotation: 0,
      endRotation: moving ? 0.55 : 0,
      ease: true,
    }
  );

  const [x, y, z] = movement.position;

  const activeMotion =
    moving && !movement.active
      ? 'idle'
      : motion;

  // SUPPORT OLD AND NEW SCENE FORMATS

  const cast: SceneCastMember[] =
    supportingCharacters ??
    (companion
      ? [{
          id: companionId,
          emotion: 'happy',
          motion:
            moving && movement.active
              ? 'walk'
              : 'idle',
        }]
      : []);

  const mainOffset =
    cast.length === 1 ? -0.65 : 0;

  return (
    <>

      {/* ORIGINAL MAIN CHARACTER */}

      <group
        position={[
          x + mainOffset,
          y,
          z
        ]}
      >
        <NoaHybrid
          frame={frame}
          globalFrame={globalFrame}
          fps={fps}
          emotion={emotion}
          motion={activeMotion}
          speakingEnabled={true}
          prop={prop}
        />
      </group>

      {/* AUTOMATIC SUPPORTING CAST */}

      {cast.map((member, index) => {

        const position =
          member.position ??
          getCastPosition(index, cast.length);

        return (
          <group
            key={`${member.id}-${index}`}
            position={[
              x + position[0],
              y + position[1],
              z + position[2],
            ]}
            scale={member.scale ?? 1}
          >
            <SupportingCharacter
              frame={frame}
              fps={fps}
              characterId={member.id}
              emotion={member.emotion ?? 'happy'}
              motion={member.motion ?? 'idle'}
            />
          </group>
        );

      })}

    </>
  );

}
