
import React from 'react';

import {
  QuadraticBezierCurve3,
  Vector3,
} from 'three';

// NOA SIGNATURE EYE SYSTEM V1.6

type EyeProps = {
  x: number;
  y: number;
  blink?: number;
  openness?: number;
  emotion?: string;
  color?: string;
};

// PROJECT EYES ONTO HEAD SURFACE

function surfaceZ(
  x: number,
  y: number
) {
  return Math.sqrt(
    Math.max(
      0,
      0.42 * 0.42 - x * x - y * y
    )
  );
}

// CONFIDENT EYE DESIGN

export function ConfidentEye({
  x,
  y,
  blink = 1,
  openness = 1,
  emotion = 'neutral',
  color = '#201d2d',
}: EyeProps) {

  const surprised = [
    'surprised',
    'shocked',
    'fear',
    'scared',
  ].includes(emotion);

  const angry =
    emotion === 'angry';

  const sad = [
    'sad',
    'worried',
    'guilty',
  ].includes(emotion);

  const eyeOpen = Math.max(
    0.02,
    Math.min(
      1.5,
      blink * openness
    )
  );

  const side = x < 0 ? -1 : 1;

  const eyeHeight =
    surprised ? 0.078 : 0.050;

  const lidY =
    y + eyeHeight * eyeOpen * 0.65;

  const tilt =
    angry ? side * 0.025 :
    sad ? -side * 0.018 :
    0;

  // CURVED UPPER EYELID

  const leftX = x - 0.078;
  const rightX = x + 0.078;

  const curve =
    new QuadraticBezierCurve3(

      new Vector3(
        leftX,
        lidY - tilt,
        surfaceZ(
          leftX,
          lidY - tilt
        ) + 0.014
      ),

      new Vector3(
        x,
        lidY + 0.018,
        surfaceZ(
          x,
          lidY + 0.018
        ) + 0.025
      ),

      new Vector3(
        rightX,
        lidY + tilt,
        surfaceZ(
          rightX,
          lidY + tilt
        ) + 0.014
      )

    );

  return (

    <group>

      {/* ROUNDED BLACK EYE */}

      <mesh
        position={[
          x,
          y,
          surfaceZ(x, y) + 0.008
        ]}
        scale={[
          0.047,
          eyeHeight * eyeOpen,
          0.018
        ]}
      >

        <sphereGeometry
          args={[1, 24, 16]}
        />

        <meshBasicMaterial
          color={color}
        />

      </mesh>

      {/* THICK CURVED UPPER EYELID */}

      <mesh>

        <tubeGeometry
          args={[
            curve,
            24,
            0.013,
            8,
            false
          ]}
        />

        <meshBasicMaterial
          color={color}
        />

      </mesh>

      {/* ROUNDED EYELID CORNERS */}

      {[-1, 1].map(s => {

        const endX =
          x + s * 0.078;

        const endY =
          lidY + s * tilt;

        return (

          <mesh
            key={s}
            position={[
              endX,
              endY,
              surfaceZ(
                endX,
                endY
              ) + 0.014
            ]}
          >

            <sphereGeometry
              args={[0.013, 12, 8]}
            />

            <meshBasicMaterial
              color={color}
            />

          </mesh>

        );

      })}

    </group>

  );
}
