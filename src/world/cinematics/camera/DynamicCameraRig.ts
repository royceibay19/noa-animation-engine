
import { interpolate, Easing } from 'remotion';

export type CameraTarget = {
  x: number;
  y: number;
  z: number;
};

export type CameraShot =
  | 'tracking'
  | 'orbit'
  | 'closeup'
  | 'medium'
  | 'wide'
  | 'reveal'
  | 'dollyIn'
  | 'dollyOut';

export type CameraInstruction = {
  shot: CameraShot;
  target: CameraTarget;
  angle: number;
  distance: number;
  height: number;
  orbitAmount?: number;
  endDistance?: number;
};

export function getDynamicCamera(
  instruction: CameraInstruction,
  progress: number
) {

  const t = Math.max(0, Math.min(1, progress));

  const smooth = Easing.inOut(Easing.cubic)(t);

  const angle =
    instruction.angle +
    (instruction.orbitAmount ?? 0) * smooth;

  const radians = angle * Math.PI / 180;

  const distance = interpolate(
    smooth,
    [0, 1],
    [
      instruction.distance,
      instruction.endDistance ??
      instruction.distance
    ]
  );

  const target = instruction.target;

  return {

    x:
      target.x +
      Math.sin(radians) * distance,

    y:
      target.y +
      instruction.height,

    z:
      target.z +
      Math.cos(radians) * distance,

    lookX: target.x,

    lookY: target.y,

    lookZ: target.z,

  };
}
