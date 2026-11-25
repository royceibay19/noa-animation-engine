
import React from 'react';

import {Toon} from './Noa';

// NOA ARTICULATED CHARACTER RIG V1.5

type Position = [
  number,
  number,
  number
];

type Rotation = [
  number,
  number,
  number
];

// ARTICULATED ARM

type ArmProps = {
  position: Position;
  rotation?: Rotation;
  elbow?: number;
  color?: string;
  children?: React.ReactNode;
};

export function RigArm({
  position,
  rotation = [0, 0, 0],
  elbow = 0,
  color = '#f5f3ee',
  children,
}: ArmProps) {

  return (

    <group
      position={position}
      rotation={rotation}
    >

      {/* SHOULDER */}

      <mesh castShadow>
        <sphereGeometry
          args={[0.075, 16, 12]}
        />
        <Toon color={color} />
      </mesh>

      {/* UPPER ARM */}

      <mesh
        castShadow
        position={[0, -0.125, 0]}
      >
        <capsuleGeometry
          args={[0.065, 0.12, 6, 16]}
        />
        <Toon color={color} />
      </mesh>

      {/* ELBOW JOINT */}

      <group
        position={[0, -0.25, 0]}
        rotation={[-elbow, 0, 0]}
      >

        <mesh castShadow>
          <sphereGeometry
            args={[0.065, 16, 12]}
          />
          <Toon color={color} />
        </mesh>

        {/* FOREARM */}

        <mesh
          castShadow
          position={[0, -0.125, 0]}
        >
          <capsuleGeometry
            args={[0.06, 0.13, 6, 16]}
          />
          <Toon color={color} />
        </mesh>

        {/* HAND */}

        <group position={[0, -0.28, 0]}>

          <mesh castShadow>
            <sphereGeometry
              args={[0.09, 20, 16]}
            />
            <Toon color={color} />
          </mesh>

          {/* ATTACHED OBJECT */}

          {children}

        </group>

      </group>

    </group>
  );
}

// ARTICULATED LEG

type LegProps = {
  position: Position;
  rotation?: Rotation;
  knee?: number;
  color?: string;
  shoeColor?: string;
};

export function RigLeg({
  position,
  rotation = [0, 0, 0],
  knee = 0,
  color = '#303746',
  shoeColor = '#eeeeee',
}: LegProps) {

  return (

    <group
      position={position}
      rotation={rotation}
    >

      {/* HIP JOINT */}

      <mesh castShadow>
        <sphereGeometry
          args={[0.085, 16, 12]}
        />
        <Toon color={color} />
      </mesh>

      {/* UPPER LEG */}

      <mesh
        castShadow
        position={[0, -0.155, 0]}
      >
        <capsuleGeometry
          args={[0.085, 0.14, 6, 16]}
        />
        <Toon color={color} />
      </mesh>

      {/* KNEE JOINT */}

      <group
        position={[0, -0.31, 0]}
        rotation={[knee, 0, 0]}
      >

        <mesh castShadow>
          <sphereGeometry
            args={[0.08, 16, 12]}
          />
          <Toon color={color} />
        </mesh>

        {/* LOWER LEG */}

        <mesh
          castShadow
          position={[0, -0.155, 0]}
        >
          <capsuleGeometry
            args={[0.08, 0.15, 6, 16]}
          />
          <Toon color={color} />
        </mesh>

        {/* FOOT AND SHOE */}

        <group
          position={[0, -0.33, 0.07]}
        >

          <mesh castShadow>
            <boxGeometry
              args={[0.22, 0.13, 0.35]}
            />
            <Toon color={shoeColor} />
          </mesh>

        </group>

      </group>

    </group>
  );
}
