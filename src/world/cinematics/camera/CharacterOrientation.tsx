import { CharacterViewContext } from '../../../characters/noa/NoaHybrid';

import React, { useRef } from 'react';

import {
  useFrame
} from '@react-three/fiber';

import {
  Group,
  Vector3
} from 'three';

type Position = {
  x: number;
  y: number;
  z: number;
};

type OrientationProps = {
  travelYaw?: number;
  position: Position;
  cameraPosition?: Position;
  children: React.ReactNode;
  strength?: number;
};

export function CharacterOrientation({
  position,
  cameraPosition,
  children,
  travelYaw,
  strength = 1,
}: OrientationProps) {

  const groupRef = useRef<Group>(null);

  const worldPosition =
    React.useMemo(
      () => new Vector3(),
      []
    );

  const cameraWorldPosition =
    React.useMemo(
      () => new Vector3(),
      []
    );

  useFrame(({ camera }) => {

    const group = groupRef.current;

    if (!group) return;

    group.getWorldPosition(
      worldPosition
    );

    camera.getWorldPosition(
      cameraWorldPosition
    );

    const dx =
      cameraWorldPosition.x -
      worldPosition.x;

    const dz =
      cameraWorldPosition.z -
      worldPosition.z;

    const angle =
      Math.atan2(dx, dz);

    group.rotation.y =
      angle * Math.max(
        0,
        Math.min(1, strength)
      );

  });

  const initialAngle = cameraPosition
    ? Math.atan2(
        cameraPosition.x - position.x,
        cameraPosition.z - position.z
      ) * strength
    : 0;

  const viewYaw = strength === 0 ? 0 : (travelYaw ?? Math.max(-1, Math.min(1, -initialAngle / (Math.PI / 3))));

  return (

    <group
      ref={groupRef}
      position={[
        position.x,
        position.y,
        position.z
      ]}
      rotation={[0, initialAngle, 0]}
    >

      <CharacterViewContext.Provider value={viewYaw}>{children}</CharacterViewContext.Provider>

    </group>

  );

}
