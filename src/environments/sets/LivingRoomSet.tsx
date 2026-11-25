
import React from 'react';

import {
  Box,
  Cylinder,
  Floor,
} from '../core/Geometry';

import {
  Bookshelf,
  Plant,
} from '../furniture/Furniture';

import {
  ToonMaterial,
} from '../core/ToonMaterial';

// NOA ENVIRONMENT ENGINE V2.5.4
// CINEMATIC LIVING ROOM

type LivingRoomProps = {
  wallColor?: string;
  sofaColor?: string;
  night?: boolean;
};

export function LivingRoomSet({
  wallColor = '#B8B0A0',
  sofaColor = '#648681',
  night = false,
}: LivingRoomProps) {

  return (
    <group>

      {/* WOODEN FLOOR */}

      <Floor color="#A38668" size={30} />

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

      {/* BACK WALL */}

      <Box
        position={[0, 2, -3.5]}
        size={[12, 4, .2]}
        color={wallColor}
      />

      {/* SIDE WALLS */}

      {[-5, 5].map(x => (
        <Box
          key={x}
          position={[x, 2, -1]}
          size={[.2, 4, 5]}
          color={wallColor}
        />
      ))}

      {/* BASEBOARD */}

      <Box
        position={[0, .09, -3.35]}
        size={[10, .18, .1]}
        color="#EEE5D7"
      />

      {/* LARGE DECORATIVE RUG */}

      <Box
        position={[0, .04, .1]}
        size={[4, .025, 3]}
        color="#A89B86"
        castShadow={false}
      />

      <Box
        position={[0, .06, .1]}
        size={[3.7, .015, 2.7]}
        color="#D4C8B4"
        castShadow={false}
      />

      {/* SOFA */}

      <group position={[-1.45, .025, -2.1]}>

        {/* Sofa base */}

        <Box
          position={[0, .35, 0]}
          size={[2.8, .48, .95]}
          color={sofaColor}
        />

        {/* Backrest */}

        <Box
          position={[0, .92, -.38]}
          size={[2.8, .95, .25]}
          color={sofaColor}
        />

        {/* Seat cushions */}

        {[-.85, 0, .85].map(x => (
          <Box
            key={x}
            position={[x, .65, .08]}
            size={[.81, .2, .78]}
            color="#82A39D"
          />
        ))}

        {/* Armrests */}

        {[-1.3, 1.3].map(x => (
          <Box
            key={x}
            position={[x, .75, .05]}
            size={[.28, .55, .95]}
            color={sofaColor}
          />
        ))}

        {/* Wooden sofa legs */}

        {[-1.15, 1.15].map(x =>
          [-.32, .32].map(z => (
            <Box
              key={`${x}-${z}`}
              position={[x, .08, z]}
              size={[.12, .16, .12]}
              color="#594438"
            />
          ))
        )}

        {/* Decorative cushions */}

        {[-.85, .85].map((x, i) => (
          <Box
            key={x}
            position={[x, 1, -.12]}
            rotation={[.15, 0, i ? -.15 : .15]}
            size={[.48, .48, .2]}
            color={i ? '#C88E79' : '#D5B477'}
          />
        ))}

      </group>

      {/* COFFEE TABLE */}

      <group position={[-1.65, .025, -.65]}>

        <Box
          position={[0, .5, 0]}
          size={[1.25, .12, .65]}
          color="#A17C58"
        />

        {[-.48, .48].map(x =>
          [-.23, .23].map(z => (
            <Box
              key={`${x}-${z}`}
              position={[x, .24, z]}
              size={[.09, .48, .09]}
              color="#795B43"
            />
          ))
        )}

        {/* Book */}

        <Box
          position={[-.22, .59, 0]}
          rotation={[0, .2, 0]}
          size={[.3, .06, .23]}
          color="#758DAD"
        />

        {/* Coffee cup */}

        <Cylinder
          position={[.3, .66, 0]}
          radiusTop={.075}
          radiusBottom={.06}
          height={.15}
          color="#E8DED0"
        />

        <Cylinder
          position={[.3, .738, 0]}
          radiusTop={.06}
          radiusBottom={.06}
          height={.008}
          color="#634637"
        />

      </group>

      {/* TELEVISION CABINET */}

      <group position={[2.15, .025, -2.65]}>

        <Box
          position={[0, .37, 0]}
          size={[1.8, .65, .55]}
          color="#967352"
        />

        <Box
          position={[0, .73, 0]}
          size={[1.9, .1, .65]}
          color="#B18D68"
        />

        {[-.43, .43].map(x => (
          <group key={x}>

            <Box
              position={[x, .38, .29]}
              size={[.8, .5, .06]}
              color="#A78361"
            />

            <Box
              position={[x, .38, .34]}
              size={[.17, .035, .05]}
              color="#59483B"
            />

          </group>
        ))}

        {/* Television stand */}

        <Box
          position={[0, .82, 0]}
          size={[.55, .07, .3]}
          color="#30343D"
        />

        <Box
          position={[0, .94, 0]}
          size={[.13, .25, .13]}
          color="#30343D"
        />

        {/* Television body */}

        <Box
          position={[0, 1.43, 0]}
          size={[1.65, .95, .12]}
          color="#242932"
        />

        {/* Television screen */}

        <mesh position={[0, 1.43, .066]}>
          <planeGeometry args={[1.53, .83]} />
          <meshBasicMaterial color="#344653" />
        </mesh>

      </group>

      {/* BOOKSHELF */}

      <Bookshelf
        position={[-3.55, .025, -3]}
      />

      {/* INDOOR PLANT */}

      <Plant
        position={[3.4, .025, -1.65]}
      />

      {/* FLOOR LAMP */}

      <group position={[-3.2, .025, -1.8]}>

        <Cylinder
          position={[0, .05, 0]}
          radiusTop={.23}
          radiusBottom={.25}
          height={.1}
          color="#55483D"
        />

        <Cylinder
          position={[0, .95, 0]}
          radiusTop={.035}
          radiusBottom={.035}
          height={1.8}
          color="#7D6953"
        />

        <mesh position={[0, 1.85, 0]} castShadow>
          <cylinderGeometry args={[.22, .36, .42, 24]} />

          <ToonMaterial
            color="#E8CFA5"
            emissive="#FFD09A"
            emissiveIntensity={night ? .5 : .15}
          />
        </mesh>

        <pointLight
          position={[0, 1.65, 0]}
          color="#FFD09A"
          intensity={night ? 3 : 1}
          distance={5}
          decay={2}
        />

      </group>

      {/* DECORATIVE WINDOW */}

      <group position={[.5, 2.65, -3.34]}>

        <Box
          size={[2.2, 1.5, .08]}
          color="#EDE3D3"
        />

        <mesh position={[0, 0, .05]}>
          <planeGeometry args={[2.02, 1.32]} />

          <meshBasicMaterial
            color={night ? '#304A70' : '#A8C9D6'}
          />
        </mesh>

        {/* Sun or moon */}

        <mesh position={[.6, .35, .06]}>
          <circleGeometry args={[.19, 32]} />

          <meshBasicMaterial
            color={night ? '#EAE6D4' : '#FFE0A0'}
          />
        </mesh>

        {/* Window divisions */}

        <Box
          position={[0, 0, .08]}
          size={[.07, 1.45, .07]}
          color="#EDE3D3"
        />

        <Box
          position={[0, 0, .08]}
          size={[2.15, .07, .07]}
          color="#EDE3D3"
        />

      </group>

      {/* WALL ART */}

      {[-2.3, -1.3].map((x, i) => (
        <group
          key={x}
          position={[x, 2.55, -3.32]}
        >

          <Box
            size={[.75, .9, .06]}
            color="#695344"
          />

          <Box
            position={[0, 0, .04]}
            size={[.65, .8, .025]}
            color="#EEE3D0"
          />

          <mesh position={[0, .1, .06]}>
            <circleGeometry args={[.22, 32]} />

            <meshBasicMaterial
              color={i ? '#78968A' : '#C58C70'}
            />
          </mesh>

        </group>
      ))}

    </group>
  );
}
