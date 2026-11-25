
import timeline from './episode.json';
import { getCinematicCamera } from './CinematicCamera';
import type { PropType } from './Props';
import type { TransitionType } from './SceneTransition';
import type { SoundEffect } from './AudioEngine';
import type { SceneCastMember } from './characters/core/SceneCast';

import type {SceneEffect} from './SceneEffects';
type StoryScene = {
  effects?: SceneEffect[];
  actorFrom?: [number,number,number];
  actorTo?: [number,number,number];
  cameraOverride?: {x:number;y:number;z:number;lookX:number;lookY:number;lookZ:number};
  rain?: boolean;
  rainIntensity?: number;
  startFrame: number;
  endFrame: number;
  environment: string;
  emotion: string;
  cameraAngle: string;
  bodyMotion: string;
  lighting: string;
  caption: string;
  cameraTransition: string;
  prop?: PropType;
  companion?: boolean;
  companionColor?: string;
  companionId?: string;
  supportingCharacters?: SceneCastMember[];
  transition?: TransitionType;
  music?: string;
  soundEffects?: SoundEffect[];
};

const propsByEnvironment: Record<string, PropType> = {
  flood: 'none',
  gift: 'wallet',
  shop: 'bag',
  bedroom: 'wallet',
  home: 'none',
  mind: 'none',
  desk: 'phone',
  park: 'none',
};

const transitionsByEnvironment: Record<string, TransitionType> = {
  flood: 'cut',
  gift: 'fade',
  shop: 'cut',
  bedroom: 'fade',
  home: 'flashback',
  mind: 'cut',
  desk: 'fade',
  park: 'cut',
};

const charactersByEnvironment: Record<string, string> = {
  shop: 'mia',
  park: 'alex',
};

export const storyAudio = {
  narration: 'narration.mp3',
  narrationVolume: 1,
  music: "",
  musicVolume: 0.18,
  duckingVolume: 0.08,
  fadeInSeconds: 1,
  fadeOutSeconds: 2,
  soundEffects: [] as SoundEffect[],
};

export function getStoryDirection(
  frame: number,
  fps: number
) {
  const scenes: StoryScene[] = timeline.scenes;

  const sceneIndex = scenes.findIndex(
    scene =>
      frame >= scene.startFrame &&
      frame < scene.endFrame
  );

  const index = sceneIndex >= 0
    ? sceneIndex
    : frame < scenes[0].startFrame
      ? 0
      : scenes.length - 1;

  const scene = scenes[index];

  const duration =
    scene.endFrame - scene.startFrame;

  const localFrame = Math.max(
    0,
    Math.min(
      duration - 1,
      frame - scene.startFrame
    )
  );

  const camera = getCinematicCamera(
    localFrame,
    fps,
    duration,
    scene.cameraAngle,
    scene.emotion,
    scene.cameraTransition
  );

  const prop =
    scene.prop ??
    propsByEnvironment[scene.environment] ??
    'none';

  const selectedCharacter =
    scene.companionId ??
    charactersByEnvironment[scene.environment];

  const companion =
    scene.companion ??
    Boolean(selectedCharacter);

  const companionId =
    selectedCharacter ?? 'mia';

  const companionColor =
    scene.companionColor ?? '#7896a8';

  const supportingCharacters =
    scene.supportingCharacters;

  const transition =
    scene.transition ??
    transitionsByEnvironment[scene.environment] ??
    'cut';

  const ending =
    index === scenes.length - 1;

  return {
    scene,
    sceneIndex: index,
    localFrame,
    globalFrame: frame,
    duration,
    fps,
    environment: scene.environment,
    rain: scene.rain ?? (scene.environment === 'flood' && scene.lighting !== 'hopeful'),
    rainIntensity: scene.rainIntensity ?? 1,
    emotion: scene.emotion,
    motion: scene.bodyMotion,
    lighting: scene.lighting,
    caption: scene.caption,
    camera: scene.cameraOverride ?? camera,
    effects: scene.effects ?? [],
    prop,
    companion,
    companionId,
    companionColor,
    supportingCharacters,
    transition,
    ending,
  };
}
