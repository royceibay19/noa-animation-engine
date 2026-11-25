
import React from 'react';

import {
  Box,
  Cylinder,
  Floor,
  type Vector3Tuple,
} from '../core/Geometry';

import { Plant } from '../furniture/Furniture';

// NOA ENVIRONMENT ENGINE V2.5.5

// REUSABLE STUDENT DESK

export function StudentDesk({
  position = [0, 0, 0],
}: {
  position?: Vector3Tuple;
}) {
  return (
    <group position={position}>

      <Box
        position={[0, .78, 0]}
        size={[.95, .09, .65]}
        color="#BD956A"
      />

      <Box
        position={[0, .62, 0]}
        size={[.78, .22, .48]}
        color="#98734F"
      />

      {[-.38, .38].map(x =>
        [-.23, .23].map(z => (
          <Box
            key={`${x}-${z}`}
            position={[x, .37, z]}
            size={[.055, .74, .055]}
            color="#59636A"
          />
        ))
      )}

      {/* Notebook */}

      <Box
        position={[-.15, .84, 0]}
        rotation={[0, .15, 0]}
        size={[.32, .035, .24]}
        color="#E8DFCE"
      />

      <Box
        position={[-.15, .86, 0]}
        rotation={[0, .15, 0]}
        size={[.32, .012, .24]}
        color="#718BA8"
      />

      {/* Pencil */}

      <Cylinder
        position={[.2, .84, .05]}
        rotation={[0, 0, Math.PI / 2]}
        radiusTop={.012}
        radiusBottom={.012}
        height={.23}
        color="#DDB65C"
      />

    </group>
  );
}

// REUSABLE STUDENT CHAIR

export function StudentChair({
  position = [0, 0, 0],
}: {
  position?: Vector3Tuple;
}) {
  return (
    <group position={position}>

      <Box
        position={[0, .43, 0]}
        size={[.48, .08, .48]}
        color="#AD855E"
      />

      <Box
        position={[0, .8, .22]}
        size={[.48, .32, .08]}
        color="#AD855E"
      />

      {[-.18, .18].map(x =>
        [-.18, .18].map(z => (
          <Box
            key={`${x}-${z}`}
            position={[x, .21, z]}
            size={[.045, .42, .045]}
            color="#59636A"
          />
        ))
      )}

      {[-.18, .18].map(x => (
        <Box
          key={x}
          position={[x, .65, .22]}
          size={[.045, .45, .045]}
          color="#59636A"
        />
      ))}

    </group>
  );
}

// CLASSROOM ENVIRONMENT

export function ClassroomSet({
  wallColor = '#D5D5BE',
  boardColor = '#456B59',
}: {
  wallColor?: string;
  boardColor?: string;
}) {

  return (
    <group>

      {/* FLOOR */}

      <Floor color="#B5AD9D" size={30} />

      {/* FLOOR TILES */}

      {Array.from({length: 12}, (_, x) =>
        Array.from({length: 10}, (_, z) => (
          <Box
            key={`${x}-${z}`}
            position={[
              -5.5 + x,
              .012,
              -3.5 + z
            ]}
            size={[.985, .024, .985]}
            color={
              (x + z) % 2
                ? '#C5BDAE'
                : '#BEB6A6'
            }
            castShadow={false}
          />
        ))
      )}

      {/* WALLS */}

      <Box
        position={[0, 2, -4]}
        size={[12, 4, .2]}
        color={wallColor}
      />

      {[-5, 5].map(x => (
        <Box
          key={x}
          position={[x, 2, -1]}
          size={[.2, 4, 6]}
          color={wallColor}
        />
      ))}

      {/* LOWER WALL PANEL */}

      <Box
        position={[0, .48, -3.87]}
        size={[10, .96, .06]}
        color="#9BAEA1"
      />

      {/* CHALKBOARD */}

      <Box
        position={[0, 2.2, -3.82]}
        size={[4.3, 1.85, .12]}
        color="#81664C"
      />

      <Box
        position={[0, 2.2, -3.73]}
        size={[4.12, 1.67, .07]}
        color={boardColor}
      />

      {/* Chalk illustrations */}

      <group position={[0, 2.2, -3.68]}>

        {[-.35, -.1, .15, .4].map((y, i) => (
          <Box
            key={i}
            position={[-1.05, y, 0]}
            size={[
              .7 + (i % 2) * .35,
              .025,
              .012
            ]}
            color="#DCE5D7"
            castShadow={false}
          />
        ))}

        <mesh position={[.85, .05, 0]}>
          <ringGeometry args={[.3, .32, 40]} />
          <meshBasicMaterial color="#DCE5D7" />
        </mesh>

        <Box
          position={[.85, .05, .01]}
          size={[.6, .025, .012]}
          color="#DCE5D7"
        />

        <Box
          position={[.85, .05, .01]}
          rotation={[0, 0, Math.PI / 2]}
          size={[.6, .025, .012]}
          color="#DCE5D7"
        />

      </group>

      {/* CHALK TRAY */}

      <Box
        position={[0, 1.27, -3.65]}
        size={[4.3, .08, .24]}
        color="#997B5B"
      />

      <Box
        position={[.65, 1.33, -3.61]}
        size={[.16, .035, .035]}
        color="#F4EFE4"
      />

      {/* WALL CLOCK */}

      <group position={[0, 3.52, -3.78]}>

        <mesh>
          <circleGeometry args={[.29, 48]} />
          <meshBasicMaterial color="#4C5155" />
        </mesh>

        <mesh position={[0, 0, .012]}>
          <circleGeometry args={[.25, 48]} />
          <meshBasicMaterial color="#F1EDE3" />
        </mesh>

        {Array.from({length: 12}, (_, i) => {
          const angle = i * Math.PI / 6;

          return (
            <mesh
              key={i}
              position={[
                Math.sin(angle) * .21,
                Math.cos(angle) * .21,
                .024
              ]}
            >
              <circleGeometry args={[.012, 12]} />
              <meshBasicMaterial color="#30343D" />
            </mesh>
          );
        })}

        <Box
          position={[0, .07, .03]}
          size={[.025, .14, .012]}
          color="#30343D"
        />

        <Box
          position={[.075, 0, .03]}
          size={[.15, .018, .012]}
          color="#30343D"
        />

      </group>

      {/* TEACHER'S DESK */}

      <group position={[-2.65, 0, -2.85]}>

        <Box
          position={[0, .85, 0]}
          size={[1.45, .12, .75]}
          color="#B18A62"
        />

        <Box
          position={[0, .45, -.2]}
          size={[1.3, .75, .12]}
          color="#98734F"
        />

        {[-.6, .6].map(x => (
          <Box
            key={x}
            position={[x, .42, 0]}
            size={[.1, .84, .65]}
            color="#98734F"
          />
        ))}

        {/* Books */}

        {[0, 1, 2].map(i => (
          <Box
            key={i}
            position={[.4, .94 + i * .065, 0]}
            size={[.38, .065, .27]}
            color={[
              '#718BA8',
              '#B8795E',
              '#718F71'
            ][i]}
          />
        ))}

      </group>

      {/* STUDENT DESKS AND CHAIRS */}

      {[-1, 1].map(side =>
        [-1.4, .25, 1.9].map((z, row) => (
          <group
            key={`${side}-${row}`}
            position={[side * 1.8, .025, z]}
          >

            <StudentDesk />

            <StudentChair
              position={[0, 0, .72]}
            />

          </group>
        ))
      )}

      {/* CLASSROOM WINDOWS */}

      {[-3.7, 3.7].map(x => (
        <group
          key={x}
          position={[x, 2.4, -3.82]}
        >

          <Box
            size={[1.5, 1.7, .1]}
            color="#EEE7D7"
          />

          <mesh position={[0, 0, .06]}>
            <planeGeometry args={[1.32, 1.52]} />
            <meshBasicMaterial color="#A7C9DB" />
          </mesh>

          <Box
            position={[0, 0, .08]}
            size={[.065, 1.6, .06]}
            color="#EEE7D7"
          />

          <Box
            position={[0, 0, .08]}
            size={[1.4, .065, .06]}
            color="#EEE7D7"
          />

          <Box
            position={[0, -.85, .12]}
            size={[1.65, .08, .25]}
            color="#C8BBA6"
          />

        </group>
      ))}

      {/* CLASSROOM PLANT */}

      <Plant position={[3.9, 0, -2.7]} />

      {/* WINDOW LIGHT */}

      <pointLight
        position={[3, 3, -2]}
        color="#FFE3B8"
        intensity={2}
        distance={8}
        decay={2}
      />

    </group>
  );
}
