
import React from 'react';

import {
  ToonMaterial,
  type ToonStyle,
} from './ToonMaterial';

export type Vector3Tuple = [
  number,
  number,
  number
];

type ShapeProps = {
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
  color: string;
  style?: ToonStyle;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

// REUSABLE 3D BOX

export function Box({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size,
  color,
  style = 'soft',
  castShadow = true,
  receiveShadow = true,
}: ShapeProps & {
  size: Vector3Tuple;
}) {

  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={size} />
      <ToonMaterial color={color} style={style} />
    </mesh>
  );

}

// REUSABLE 3D SPHERE

export function Sphere({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  radius = 0.5,
  color,
  style = 'soft',
  castShadow = true,
  receiveShadow = true,
}: ShapeProps & {
  radius?: number;
}) {

  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <sphereGeometry args={[radius, 24, 16]} />
      <ToonMaterial color={color} style={style} />
    </mesh>
  );

}

// REUSABLE 3D CYLINDER

export function Cylinder({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  radiusTop = 0.25,
  radiusBottom = 0.25,
  height = 1,
  color,
  style = 'soft',
  castShadow = true,
  receiveShadow = true,
}: ShapeProps & {
  radiusTop?: number;
  radiusBottom?: number;
  height?: number;
}) {

  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <cylinderGeometry
        args={[
          radiusTop,
          radiusBottom,
          height,
          24
        ]}
      />
      <ToonMaterial color={color} style={style} />
    </mesh>
  );

}

// REUSABLE 3D FLOOR

export function Floor({
  color = '#A38B72',
  size = 20,
}: {
  color?: string;
  size?: number;
}) {

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[size, size]} />
      <ToonMaterial color={color} />
    </mesh>
  );

}
