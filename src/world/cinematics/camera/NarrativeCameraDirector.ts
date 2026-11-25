
import {
  getDynamicCamera
} from './DynamicCameraRig';

import {
  createShot
} from './ShotLibrary';

import {
  getCharacterPath
} from '../../navigation/CharacterPath';

import {
  getFocusTarget
} from './FocusSystem';

import {
  getScenario,
  scenarioBeats
} from '../../story/ScenarioDirector';

import type {
  ScenarioBeat
} from '../../story/ScenarioDirector';

function blend(
  a: number,
  b: number,
  t: number
) {

  return a + (b - a) * t;

}

function buildCamera(
  beat: ScenarioBeat,
  path: ReturnType<typeof getCharacterPath>,
  progress: number
) {

  const target = getFocusTarget(
    beat.focus,
    path
  );

  const instruction = createShot(
    beat.shot,
    target
  );

  // OBJECT CLOSE-UP

  if (
    beat.focus === 'shoppingBag' ||
    beat.focus === 'financialDocuments'
  ) {

    instruction.distance = 2.2;
    instruction.endDistance = 1.8;

    instruction.height = .65;

    instruction.angle = -12;
    instruction.orbitAmount = 24;

  }

  // CHARACTER AND OBJECT FRAMING

  if (
    beat.focus === 'noaAndBag' ||
    beat.focus === 'noaAndDocuments'
  ) {

    instruction.distance = 5.2;
    instruction.height = .5;

    instruction.angle = -15;
    instruction.orbitAmount = 30;

  }

  return getDynamicCamera(
    instruction,
    progress
  );

}

export function getNarrativeCamera(
  frame: number,
  duration: number
) {

  const scenario = getScenario(
    frame,
    duration
  );

  const path = getCharacterPath(
    frame,
    duration
  );

  const current = buildCamera(
    scenario,
    path,
    scenario.progress
  );

  const transitionFrames = 24;

  if (
    scenario.index > 0 &&
    scenario.localFrame < transitionFrames
  ) {

    const previousBeat =
      scenarioBeats[scenario.index - 1];

    const previous = buildCamera(
      previousBeat,
      path,
      1
    );

    const t = Math.max(
      0,
      Math.min(
        1,
        scenario.localFrame /
        transitionFrames
      )
    );

    const smooth =
      t * t * (3 - 2 * t);

    return {

      x: blend(
        previous.x,
        current.x,
        smooth
      ),

      y: blend(
        previous.y,
        current.y,
        smooth
      ),

      z: blend(
        previous.z,
        current.z,
        smooth
      ),

      lookX: blend(
        previous.lookX,
        current.lookX,
        smooth
      ),

      lookY: blend(
        previous.lookY,
        current.lookY,
        smooth
      ),

      lookZ: blend(
        previous.lookZ,
        current.lookZ,
        smooth
      ),

      shot: scenario.shot,
      focus: scenario.focus,
      reason: scenario.reason,

    };

  }

  return {

    ...current,

    shot: scenario.shot,
    focus: scenario.focus,
    reason: scenario.reason,

  };

}
