
import type {
  CameraShot,
  CameraInstruction,
  CameraTarget
} from './DynamicCameraRig';

type ShotPreset = Omit<
  CameraInstruction,
  'target' | 'shot'
>;

export const ShotLibrary:
Record<CameraShot, ShotPreset> = {

  tracking: {
    angle: -12,
    distance: 5.2,
    height: .45,
    orbitAmount: 24,
  },

  orbit: {
    angle: -35,
    distance: 5,
    height: .55,
    orbitAmount: 70,
  },

  closeup: {
    angle: -8,
    distance: 3.1,
    height: .12,
    orbitAmount: 16,
    endDistance: 2.8,
  },

  medium: {
    angle: -10,
    distance: 4.6,
    height: .35,
    orbitAmount: 20,
  },

  wide: {
    angle: -20,
    distance: 6.8,
    height: .8,
    orbitAmount: 40,
  },

  reveal: {
    angle: -30,
    distance: 5.5,
    height: .65,
    orbitAmount: 45,
    endDistance: 4.6,
  },

  dollyIn: {
    angle: -10,
    distance: 5.2,
    height: .3,
    orbitAmount: 15,
    endDistance: 3.4,
  },

  dollyOut: {
    angle: 10,
    distance: 3.8,
    height: .5,
    orbitAmount: -20,
    endDistance: 6.5,
  },

};

export function createShot(
  shot: CameraShot,
  target: CameraTarget
): CameraInstruction {

  return {
    shot,
    target,
    ...ShotLibrary[shot],
  };

}
