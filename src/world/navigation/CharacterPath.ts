
import {
  getScenario,
  scenarioBeats
} from '../story/ScenarioDirector';

function blend(
  a: number,
  b: number,
  t: number
) {

  return a + (b - a) * t;

}

export function getCharacterPath(
  frame: number,
  duration: number
) {

  const scenario = getScenario(
    frame,
    duration
  );

  const current = scenario.position;

  const previous =
    scenarioBeats[
      Math.max(0, scenario.index - 1)
    ].position;

  const distance = Math.hypot(
    current.x - previous.x,
    current.z - previous.z
  );

  const travelFrames = Math.min(
    scenario.end - scenario.start,
    Math.max(30, distance * 35)
  );

  const t = Math.max(
    0,
    Math.min(
      1,
      scenario.localFrame / travelFrames
    )
  );

  const smooth =
    t * t * (3 - 2 * t);

  const moving =
    distance > .05 && t < 1;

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

    motion: moving
      ? 'walk'
      : scenario.motion === 'walk'
        ? 'idle'
        : scenario.motion,

    emotion: scenario.emotion,

    action: scenario.action,

    prop: scenario.prop,

  };

}
