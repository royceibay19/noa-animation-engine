
import type {
  CameraTarget
} from './DynamicCameraRig';

export type FocusTarget =
  | 'noa'
  | 'noaFace'
  | 'shoppingBag'
  | 'financialDocuments'
  | 'laptop'
  | 'livingRoom'
  | 'noaAndBag'
  | 'noaAndDocuments';

type CharacterPosition = {
  x: number;
  y: number;
  z: number;
};

// PERSISTENT OBJECT POSITIONS
// MATCH ApartmentWorld.tsx

export const WorldTargets: Record<
  string,
  CameraTarget
> = {

  shoppingBag:{x:-2.0,y:.65,z:1.5},

  financialDocuments: {
    x: 4.25,
    y: .95,
    z: -.53,
  },

  laptop: {
    x: 3.45,
    y: 1.12,
    z: -.8,
  },

  livingRoom: {
    x: 0,
    y: 1.15,
    z: -.5,
  },

};

function midpoint(
  a: CameraTarget,
  b: CameraTarget
): CameraTarget {

  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  };

}

export function getFocusTarget(
  target: FocusTarget,
  character: CharacterPosition
): CameraTarget {

  const noa = {
    x: character.x,
    y: character.y + 1.15,
    z: character.z,
  };

  switch (target) {

    case 'noa':

      return noa;

    case 'noaFace':

      return {
        ...noa,
        y: character.y + 1.55,
      };

    case 'noaAndBag':

      return midpoint(
        noa,
        WorldTargets.shoppingBag
      );

    case 'noaAndDocuments':

      return midpoint(
        noa,
        WorldTargets.financialDocuments
      );

    default:

      return WorldTargets[target] ?? noa;

  }

}
