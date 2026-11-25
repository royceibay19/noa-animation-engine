
import React from 'react';

import {
  Box,
  Sphere,
  Cylinder,
  type Vector3Tuple,
} from '../core/Geometry';

import { ToonMaterial } from '../core/ToonMaterial';

type FurnitureProps = {
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
};

// BED

export function Bed({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: FurnitureProps) {
  return (
    <group position={position} rotation={rotation}>

      {/* Wooden frame */}
      <Box
        position={[0, .32, 0]}
        size={[1.65, .3, 2.4]}
        color="#795743"
      />

      {/* Bed legs */}
      {[-.68, .68].map(x =>
        [-1, 1].map(z => (
          <Box
            key={`${x}-${z}`}
            position={[x, .15, z]}
            size={[.13, .3, .13]}
            color="#594033"
          />
        ))
      )}

      {/* Headboard */}
      <Box
        position={[0, .85, -1.15]}
        size={[1.7, 1.4, .16]}
        color="#795743"
      />

      {/* Mattress */}
      <Box
        position={[0, .57, 0]}
        size={[1.55, .25, 2.25]}
        color="#F0E8DA"
      />

      {/* Blanket */}
      <Box
        position={[0, .74, .35]}
        size={[1.58, .12, 1.55]}
        color="#536D91"
      />

      {/* Hanging blanket edges */}
      {[-1, 1].map(s => (
        <Box
          key={s}
          position={[s * .77, .55, .35]}
          size={[.08, .38, 1.55]}
          color="#536D91"
        />
      ))}

      {/* Pillows */}
      {[-.37, .37].map(x => (
        <mesh
          key={x}
          position={[x, .78, -.77]}
          scale={[.34, .13, .26]}
          castShadow
        >
          <sphereGeometry args={[1, 24, 16]} />
          <ToonMaterial color="#F5EDE1" />
        </mesh>
      ))}

      {/* Blanket fold */}
      <Box
        position={[0, .82, -.35]}
        size={[1.58, .07, .18]}
        color="#8BA4BE"
      />

    </group>
  );
}

// BEDSIDE CABINET

export function Nightstand({
  position = [0, 0, 0],
}: FurnitureProps) {
  return (
    <group position={position}>

      <Box
        position={[0, .37, 0]}
        size={[.65, .7, .6]}
        color="#997454"
      />

      <Box
        position={[0, .75, 0]}
        size={[.72, .09, .67]}
        color="#B28C68"
      />

      {[.24, .51].map(y => (
        <group key={y}>

          <Box
            position={[0, y, .31]}
            size={[.57, .22, .045]}
            color="#AD8764"
          />

          <Box
            position={[0, y, .36]}
            size={[.16, .035, .06]}
            color="#514238"
          />

        </group>
      ))}

    </group>
  );
}

// BEDSIDE LAMP

export function TableLamp({
  position = [0, 0, 0],
}: FurnitureProps) {
  return (
    <group position={position}>

      <Cylinder
        position={[0, .035, 0]}
        radiusTop={.16}
        radiusBottom={.18}
        height={.07}
        color="#665448"
      />

      <Cylinder
        position={[0, .25, 0]}
        radiusTop={.025}
        radiusBottom={.025}
        height={.45}
        color="#8E775B"
      />

      <mesh position={[0, .48, 0]} castShadow>
        <cylinderGeometry args={[.14, .26, .3, 24]} />
        <ToonMaterial
          color="#E8CFA5"
          emissive="#E6B66C"
          emissiveIntensity={.22}
        />
      </mesh>

      <pointLight
        position={[0, .34, 0]}
        color="#FFD09A"
        intensity={1.5}
        distance={3}
        decay={2}
      />

    </group>
  );
}

// BOOKSHELF

export function Bookshelf({
  position = [0, 0, 0],
}: FurnitureProps) {

  const colors = [
    '#A95F58',
    '#718B79',
    '#607B9C',
    '#C6A35E',
    '#9D809B',
  ];

  return (
    <group position={position}>

      <Box
        position={[0, 1, -.17]}
        size={[.95, 2, .08]}
        color="#74543E"
      />

      {[-.48, .48].map(x => (
        <Box
          key={x}
          position={[x, 1, 0]}
          size={[.09, 2, .42]}
          color="#997454"
        />
      ))}

      {[.08, .55, 1.02, 1.49, 1.96].map(y => (
        <Box
          key={y}
          position={[0, y, 0]}
          size={[1, .08, .42]}
          color="#A6815F"
        />
      ))}

      {[.12, .59, 1.06, 1.53].map((y, row) =>
        colors.map((color, i) => {

          const h = .25 + ((i + row) % 3) * .045;

          return (
            <Box
              key={`${row}-${i}`}
              position={[-.32 + i * .15, y + h / 2, .02]}
              size={[.12, h, .28]}
              color={color}
            />
          );

        })
      )}

    </group>
  );
}

// DECORATIVE PLANT

export function Plant({
  position = [0, 0, 0],
}: FurnitureProps) {
  return (
    <group position={position}>

      <Cylinder
        position={[0, .17, 0]}
        radiusTop={.22}
        radiusBottom={.15}
        height={.34}
        color="#B8795E"
      />

      <Cylinder
        position={[0, .32, 0]}
        radiusTop={.19}
        radiusBottom={.19}
        height={.035}
        color="#594639"
      />

      {Array.from({length: 7}, (_, i) => {

        const angle = i * Math.PI * 2 / 7;

        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * .16,
              .58 + (i % 3) * .1,
              Math.sin(angle) * .16
            ]}
            rotation={[.4, angle, -.4]}
            scale={[.13, .3, .07]}
            castShadow
          >
            <sphereGeometry args={[1, 16, 12]} />
            <ToonMaterial
              color={i % 2 ? '#658C65' : '#477653'}
            />
          </mesh>
        );

      })}

      <Sphere
        position={[0, .85, 0]}
        radius={.13}
        color="#72976A"
      />

    </group>
  );
}
