
import React from 'react';

import {
  Box,
  Cylinder,
  Floor,
} from '../core/Geometry';

import {
  Bed,
  Nightstand,
  TableLamp,
  Bookshelf,
  Plant,
} from '../furniture/Furniture';

export function BedroomSet() {
  return (
    <group>

      {/* BASE FLOOR */}

      <Floor color="#9C7B5C" size={30} />

      {/* WOODEN FLOORBOARDS */}

      {Array.from({length: 24}, (_, i) => (
        <Box
          key={i}
          position={[-5.75 + i * .5, .012, 1]}
          size={[.485, .024, 12]}
          color={[
            '#A88767',
            '#B08E6E',
            '#99795C',
            '#B79575',
          ][i % 4]}
          castShadow={false}
        />
      ))}

      {/* BACK WALL WITH WINDOW OPENING */}

      <Box
        position={[-2.4, 2, -3]}
        size={[3.2, 4, .18]}
        color="#8798AD"
      />

      <Box
        position={[3.3, 2, -3]}
        size={[3.4, 4, .18]}
        color="#8798AD"
      />

      <Box
        position={[.4, .65, -3]}
        size={[2.4, 1.3, .18]}
        color="#8798AD"
      />

      <Box
        position={[.4, 3.65, -3]}
        size={[2.4, .7, .18]}
        color="#8798AD"
      />

      {/* SIDE WALLS */}

      {[-4, 5].map(x => (
        <Box
          key={x}
          position={[x, 2, -.5]}
          size={[.18, 4, 5]}
          color="#75869C"
        />
      ))}

      {/* BASEBOARD */}

      <Box
        position={[.5, .09, -2.87]}
        size={[9, .18, .07]}
        color="#E4DED2"
      />

      {/* WINDOW VIEW */}

      <mesh position={[.4, 2.3, -3.15]}>
        <planeGeometry args={[2.4, 2]} />
        <meshBasicMaterial color="#7D9DBF" />
      </mesh>

      {/* DISTANT MOON */}

      <mesh position={[.9, 2.9, -3.12]}>
        <circleGeometry args={[.23, 40]} />
        <meshBasicMaterial color="#F1E9CF" />
      </mesh>

      {/* WINDOW FRAME */}

      {[-.8, .4, 1.6].map(x => (
        <Box
          key={x}
          position={[x, 2.3, -2.86]}
          size={[.075, 2.08, .12]}
          color="#E6DED0"
        />
      ))}

      {[1.3, 2.3, 3.3].map(y => (
        <Box
          key={y}
          position={[.4, y, -2.86]}
          size={[2.48, .075, .12]}
          color="#E6DED0"
        />
      ))}

      {/* WINDOW SILL */}

      <Box
        position={[.4, 1.28, -2.77]}
        size={[2.6, .09, .32]}
        color="#D5C6B5"
      />

      {/* CURTAIN ROD */}

      <Cylinder
        position={[.4, 3.48, -2.65]}
        rotation={[0, 0, Math.PI / 2]}
        radiusTop={.035}
        radiusBottom={.035}
        height={3.1}
        color="#574A40"
      />

      {/* CURTAIN FOLDS */}

      {[-1, 1].map(side =>
        Array.from({length: 7}, (_, i) => (
          <Cylinder
            key={`${side}-${i}`}
            position={[
              .4 + side * (1.03 + i * .075),
              2.33,
              -2.61 + (i % 2) * .035,
            ]}
            radiusTop={.075}
            radiusBottom={.09}
            height={2.15}
            color={i % 2 ? '#C3B8AB' : '#D8CEC0'}
          />
        ))
      )}

      {/* BEDROOM FURNITURE */}

      <Bed position={[-1.65, .025, -1.4]} />

      <Nightstand position={[-.35, .025, -2.15]} />

      <TableLamp position={[-.35, .82, -2.15]} />

      <Bookshelf position={[2.25, .025, -2.5]} />

      <Plant position={[1.65, .025, -1.45]} />

      {/* RUG */}

      <Box
        position={[0, .04, .3]}
        size={[2.6, .025, 2.4]}
        color="#B8AA95"
        castShadow={false}
      />

      <Box
        position={[0, .055, .3]}
        size={[2.35, .01, 2.15]}
        color="#C9BDAA"
        castShadow={false}
      />

      {/* FRAMED WALL ART */}

      <Box
        position={[-2.1, 2.65, -2.85]}
        size={[.8, .65, .07]}
        color="#695344"
      />

      <Box
        position={[-2.1, 2.65, -2.80]}
        size={[.69, .54, .025]}
        color="#E9DDC8"
      />

      <mesh position={[-2.1, 2.7, -2.78]}>
        <circleGeometry args={[.16, 32]} />
        <meshBasicMaterial color="#C49370" />
      </mesh>

      {/* MOONLIGHT FILL */}

      <pointLight
        position={[.4, 2.5, -2.5]}
        color="#A9C9FF"
        intensity={2}
        distance={7}
        decay={2}
      />

    </group>
  );
}
