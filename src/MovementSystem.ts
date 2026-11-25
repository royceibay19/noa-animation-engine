
// NOA ADVANCED MOVEMENT SYSTEM V1.5

export type MovementType =
  | 'idle'
  | 'walk'
  | 'run'
  | 'approach'
  | 'retreat'
  | 'turn'
  | 'custom';

export type Vector3Position = [
  number,
  number,
  number
];

export type MovementConfig = {
  type: MovementType;
  from?: Vector3Position;
  to?: Vector3Position;
  startRotation?: number;
  endRotation?: number;
  startFrame?: number;
  endFrame?: number;
  ease?: boolean;
};

// UTILITY FUNCTIONS

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(value: number) {
  return value * value * (3 - 2 * value);
}

function lerp(
  start: number,
  end: number,
  progress: number
) {
  return start + (end - start) * progress;
}

// MAIN MOVEMENT CONTROLLER

export function getMovement(
  frame: number,
  fps: number,
  duration: number,
  config: MovementConfig
) {

  const type = config.type;

  const from: Vector3Position =
    config.from ?? [0, 0, 0];

  const defaultDistance =
    type === 'run' ? 2.4 :
    type === 'walk' ? 1.2 :
    type === 'approach' ? 0.8 :
    type === 'retreat' ? -0.8 :
    0;

  const to: Vector3Position =
    config.to ?? [
      from[0] + defaultDistance,
      from[1],
      from[2]
    ];

  const startFrame =
    config.startFrame ?? 0;

  const endFrame = Math.max(
    startFrame + 1,
    config.endFrame ?? duration - 1
  );

  const rawProgress = clamp(
    (frame - startFrame) /
    (endFrame - startFrame)
  );

  const progress =
    config.ease === false
      ? rawProgress
      : smoothstep(rawProgress);

  const active =
    frame >= startFrame &&
    frame < endFrame;

  // WORLD POSITION

  const moving =
    type !== 'idle' &&
    type !== 'turn';

  const position: Vector3Position =
    moving
      ? [
          lerp(from[0], to[0], progress),
          lerp(from[1], to[1], progress),
          lerp(from[2], to[2], progress),
        ]
      : from;

  // CHARACTER ROTATION

  const dx = to[0] - from[0];
  const dz = to[2] - from[2];

  const distance = Math.sqrt(
    dx * dx + dz * dz
  );

  const facingDirection =
    distance > 0.001
      ? Math.atan2(dx, dz)
      : 0;

  const startRotation =
    config.startRotation ?? 0;

  const endRotation =
    config.endRotation ??
    (type === 'turn'
      ? Math.PI / 2
      : type === 'retreat'
        ? facingDirection + Math.PI
        : moving
          ? facingDirection
          : startRotation);

  const angleDifference = Math.atan2(
    Math.sin(endRotation - startRotation),
    Math.cos(endRotation - startRotation)
  );

  const turnProgress = smoothstep(
    clamp(
      (frame - startFrame) /
      Math.max(1, fps * 0.35)
    )
  );

  const rotationY =
    startRotation +
    angleDifference * turnProgress;

  // MOVEMENT SPEED

  const seconds =
    (endFrame - startFrame) /
    Math.max(1, fps);

  const speed =
    active && moving
      ? distance / seconds
      : 0;

  // BODY ANIMATION REQUEST

  let bodyMotion = 'idle';

  if (active && moving && distance > 0.001) {
    bodyMotion =
      type === 'run' ? 'run' : 'walk';
  }

  if (type === 'turn' && active) {
    bodyMotion = 'turn';
  }

  return {
    position,
    rotationY,
    progress,
    speed,
    active,
    bodyMotion,
  };
}
