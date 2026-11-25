
 // NOA INTELLIGENT EYE TRACKING V1.5

export type GazeTarget =
  | 'camera'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'object'
  | 'companion'
  | 'thinking'
  | 'auto';

type GazePosition = {
  x: number;
  y: number;
};

function clamp(
  value: number,
  min: number,
  max: number
) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

function smoothstep(value: number) {

  const v = clamp(value, 0, 1);

  return v * v * (3 - 2 * v);
}

export function getEyeTracking(
  frame: number,
  fps: number,
  emotion = 'neutral',
  target: GazeTarget = 'auto',
  speaking = false
) {

  const t = frame / Math.max(1, fps);

  let gaze: GazePosition = {
    x: 0,
    y: 0,
  };

  // AUTOMATIC EMOTIONAL GAZE

  if (target === 'auto') {

    if (
      ['sad', 'worried', 'guilty']
        .includes(emotion)
    ) {
      target = 'down';

    } else if (emotion === 'thinking') {

      target = 'thinking';

    } else {

      target = 'camera';
    }
  }

  // GAZE DIRECTIONS

  switch (target) {

    case 'left':

      gaze = {
        x: -0.035,
        y: 0,
      };

      break;

    case 'right':

      gaze = {
        x: 0.035,
        y: 0,
      };

      break;

    case 'up':

      gaze = {
        x: 0,
        y: 0.028,
      };

      break;

    case 'down':

      gaze = {
        x: 0,
        y: -0.028,
      };

      break;

    case 'object':

      gaze = {
        x: 0.018,
        y: -0.030,
      };

      break;

    case 'companion':

      gaze = {
        x: 0.035,
        y: 0.005,
      };

      break;

    case 'thinking':

      gaze = {
        x: 0.025,
        y: 0.022,
      };

      break;

    default:

      gaze = {
        x: 0,
        y: 0,
      };
  }

  // NATURAL MICRO MOVEMENTS

  const microX =
    Math.sin(t * 2.7) * 0.002
    + Math.sin(t * 5.1) * 0.001;

  const microY =
    Math.sin(t * 1.9) * 0.002;

  // SMOOTH GAZE ENTRANCE

  const ease = smoothstep(t / 0.4);

  const eyeX = clamp(
    gaze.x * ease + microX,
    -0.040,
    0.040
  );

  const eyeY = clamp(
    gaze.y * ease + microY,
    -0.035,
    0.035
  );

  // HEAD FOLLOWS EYE DIRECTION

  const headStrength =
    speaking ? 0.65 : 1;

  const headY =
    eyeX * 4 * headStrength;

  const headX =
    -eyeY * 3 * headStrength;

  // EMOTIONAL EYE OPENNESS

  let openness = 1;

  if (
    ['surprised', 'shocked']
      .includes(emotion)
  ) {
    openness = 1.25;
  }

  if (
    ['sad', 'guilty', 'worried']
      .includes(emotion)
  ) {
    openness = 0.85;
  }

  if (
    ['happy', 'relieved', 'hopeful']
      .includes(emotion)
  ) {
    openness = 0.90;
  }

  return {

    eyeX,

    eyeY,

    headX,

    headY,

    openness,

    target,

  };
}
