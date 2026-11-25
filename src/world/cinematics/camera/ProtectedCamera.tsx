
import React from 'react';

import { useThree } from '@react-three/fiber';

import {
  Group,
  Vector3,
} from 'three';

import {
  resolveCameraCollision
} from './CameraCollision';

export type CameraSettings = {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
};

type ProtectedCameraProps = {
  settings: CameraSettings;
  environmentRef: React.RefObject<Group | null>;
  enabled?: boolean;
};

export function ProtectedCamera({
  settings,
  environmentRef,
  enabled = true,
}: ProtectedCameraProps) {

  const { camera } = useThree();

  React.useLayoutEffect(() => {

    const desired = new Vector3(
      settings.x,
      settings.y,
      settings.z
    );

    const target = new Vector3(
      settings.lookX,
      settings.lookY,
      settings.lookZ
    );

    const environment =
      environmentRef.current;

    const position =
      enabled && environment
        ? resolveCameraCollision(
            environment,
            desired,
            target,
            {
              padding: 0.25,
              minimumDistance: 0.4,
            }
          )
        : desired;

    camera.position.copy(position);

    camera.lookAt(target);

    camera.updateMatrixWorld(true);

  }, [
    camera,
    settings,
    environmentRef,
    enabled,
  ]);

  return null;

}
