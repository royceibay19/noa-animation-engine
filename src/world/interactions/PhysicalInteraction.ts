
export type Vec3 = [number, number, number];

export type HandPose = {
  x: number;
  y: number;
};

export type InteractionState =
  | 'resting'
  | 'reaching'
  | 'lifting'
  | 'holding'
  | 'lowering'
  | 'released';

export const BAG_POSITION: Vec3 = [
  -2.0,
  .27,
  1.5
];

const HANDLE_HEIGHT = .445;
const PLANE_CENTER_Y = .98;
const SVG_SCALE = .004;

function smooth(
  frame: number,
  start: number,
  end: number
) {
  const t = Math.max(
    0,
    Math.min(
      1,
      (frame - start) / (end - start)
    )
  );

  return t * t * (3 - 2 * t);
}

function mix(
  a: number,
  b: number,
  t: number
) {
  return a + (b - a) * t;
}

export function getPhysicalInteraction(
  frame: number,
  duration: number,
  character = {
    x: -2.5,
    y: 0,
    z: 1.5
  }
) {

  const f =
    frame / Math.max(1, duration) * 840;

  const active = f >= 165 && f < 225;

  let state: InteractionState =
    f >= 225 ? 'released' : 'resting';

  let lift = 0;
  let grip = 0;

  if (active) {

    if (f < 177) {

      state = 'reaching';
      grip = smooth(f, 165, 177);

    } else if (f < 189) {

      state = 'lifting';
      grip = 1;
      lift = smooth(f, 177, 189);

    } else if (f < 207) {

      state = 'holding';
      grip = 1;
      lift = 1;

    } else if (f < 219) {

      state = 'lowering';
      grip = 1;
      lift = 1 - smooth(f, 207, 219);

    } else {

      state = 'released';
      grip = 1 - smooth(f, 219, 225);

    }

  }

  const bagPosition: Vec3 = [
    BAG_POSITION[0],
    BAG_POSITION[1] + lift * .48,
    BAG_POSITION[2]
  ];

  const handleX = bagPosition[0];

  const handleY =
    bagPosition[1] + HANDLE_HEIGHT;

  // Convert the 3D handle position
  // into Noa's 400 x 600 SVG coordinates.

  const targetX =
    200 +
    (handleX - character.x) / SVG_SCALE;

  const targetY =
    300 -
    (
      handleY -
      character.y -
      PLANE_CENTER_Y
    ) / SVG_SCALE;

  const handPose: HandPose | undefined =
    active
      ? {
          x: mix(301, targetX, grip),
          y: mix(365, targetY, grip)
        }
      : undefined;

  return {
    active,
    state,
    handPose,
    bagPosition,
    bagRotation: [0, 0, 0] as Vec3,
    handlePosition: [
      handleX,
      handleY,
      bagPosition[2]
    ] as Vec3
  };

}
