
import type { PropType } from '../../Props';

import type {
  CameraShot
} from '../cinematics/camera/DynamicCameraRig';

import type {
  FocusTarget
} from '../cinematics/camera/FocusSystem';

export type ScenarioAction =
  | 'explain'
  | 'approachPurchase'
  | 'presentPurchase'
  | 'feelGuilty'
  | 'remember'
  | 'checkFinances'
  | 'reflect'
  | 'reassure';

export type ScenarioBeat = {

  start: number;
  end: number;

  narration: string;

  action: ScenarioAction;

  emotion: string;
  motion: string;

  prop: PropType;

  lighting: string;

  shot: CameraShot;
  focus: FocusTarget;

  reason: string;

  position: {
    x: number;
    y: number;
    z: number;
  };

};

export const scenarioBeats: ScenarioBeat[] = [

  // OPENING QUESTION

  {
    start: 0,
    end: 105,

    narration:
      'Why does buying something for yourself feel so wrong?',

    action: 'explain',

    emotion: 'thinking',
    motion: 'gesture',

    prop: 'none',

    lighting: 'warm',

    shot: 'dollyIn',
    focus: 'noaFace',

    reason:
      'Establish a connection with the audience',

    position: {
      x: -2.5,
      y: 0,
      z: 1.1,
    },
  },

  // APPROACH THE PURCHASE

  {
    start: 105,
    end: 165,

    narration:
      'Noa finally bought the shoes',

    action: 'approachPurchase',

    emotion: 'happy',
    motion: 'walk',

    prop: 'none',

    lighting: 'warm',

    shot: 'tracking',
    focus: 'noaAndBag',

    reason:
      'Follow Noa toward his purchase',

    position: {x:-2.5,y:0,z:1.5},
  },

  // SHOW THE PURCHASE

  {
    start: 165,
    end: 225,

    narration:
      "He'd been saving for.",

    action: 'presentPurchase',

    emotion: 'excited',
    motion: 'gesture',

    prop: 'none',

    lighting: 'warm',

    shot:'medium',
    focus:'noaAndBag',

    reason:
      'Reveal the object mentioned in the story',

    position: {x:-2.5,y:0,z:1.5},
  },

  // EMOTIONAL REACTION

  {
    start: 225,
    end: 315,

    narration:
      'But instead of happiness, he felt guilty.',

    action: 'feelGuilty',

    emotion: 'sad',
    motion: 'slump',

    prop: 'wallet',

    lighting: 'cool',

    shot: 'closeup',
    focus: 'noaFace',

    reason:
      'Show the emotional reaction',

    position: {
      x: -2.7,
      y: 0,
      z: .6,
    },
  },

  // PSYCHOLOGICAL EXPLANATION

  {
    start: 315,
    end: 465,

    narration:
      'Growing up around financial stress can teach your brain that spending means danger.',

    action: 'remember',

    emotion: 'worried',
    motion: 'gesture',

    prop: 'none',

    lighting: 'memory',

    shot: 'orbit',
    focus: 'noa',

    reason:
      'Explore the psychological conflict',

    position: {
      x: 0,
      y: 0,
      z: 1.2,
    },
  },

  // FINANCIAL CONCERN

  {
    start: 465,
    end: 525,

    narration:
      'Even when you can afford it.',

    action: 'checkFinances',

    emotion: 'worried',
    motion: 'idle',

    prop: 'wallet',

    lighting: 'cool',

    shot: 'reveal',
    focus: 'financialDocuments',

    reason:
      'Connect the explanation to financial documents',

    position: {
      x: 2.8,
      y: 0,
      z: 1.2,
    },
  },

  // REFLECTION

  {
    start: 525,
    end: 660,

    narration:
      "But guilt doesn't always mean you made a mistake.",

    action: 'reflect',

    emotion: 'thinking',
    motion: 'gesture',

    prop: 'none',

    lighting: 'neutral',

    shot: 'medium',
    focus: 'noa',

    reason:
      'Return attention to the explanation',

    position: {
      x: 1.2,
      y: 0,
      z: 1.2,
    },
  },

  // EMOTIONAL CONCLUSION

  {
    start: 660,
    end: 840,

    narration:
      "You can be responsible and still enjoy what you've earned.",

    action: 'reassure',

    emotion: 'happy',
    motion: 'gesture',

    prop: 'none',

    lighting: 'warm',

    shot: 'dollyOut',
    focus: 'noa',

    reason:
      'Create a meaningful emotional ending',

    position: {
      x: 0,
      y: 0,
      z: .8,
    },
  },

];

export function getScenario(
  frame: number,
  duration: number
) {

  const storyFrame = Math.max(
    0,
    Math.min(
      839.999,
      frame / Math.max(1, duration) * 840
    )
  );

  const index = Math.max(
    0,
    scenarioBeats.findIndex(
      beat =>
        storyFrame >= beat.start &&
        storyFrame < beat.end
    )
  );

  const beat = scenarioBeats[index];

  return {

    ...beat,

    index,

    storyFrame,

    localFrame:
      storyFrame - beat.start,

    progress:
      (storyFrame - beat.start) /
      (beat.end - beat.start),

  };

}
