
import React from 'react';
import { Toon } from '../../Noa';
import { LivingRoomSet } from '../../environments/sets/LivingRoomSet';
import { DetailedAsset } from '../../environments/procedural/DetailedAssets';
import { SceneObject } from '../../environments/procedural/ObjectLibrary';
import { SceneDressing } from '../../environments/procedural/SceneDressing';
import { SeededRandom } from '../../environments/procedural/SeededRandom';

type Vec3 = [number, number, number];

function Box({
  p,
  s,
  c,
}: {
  p: Vec3;
  s: Vec3;
  c: string;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Toon color={c} />
    </mesh>
  );
}

export function ApartmentWorld({
  seed = 2026,
}: {
  seed?: number;
}) {

  const random = new SeededRandom(seed);

  return (
    <group>

      {/* EXISTING LIVING ROOM */}

      <LivingRoomSet />

      <SceneDressing
        environment="livingroom"
        seed={seed}
      />

      {/* CONNECTED WORKSPACE */}

      <group position={[3.8, 0, -.7]}>

        {/* DESK */}

        <Box
          p={[0, .85, 0]}
          s={[1.65, .12, .8]}
          c="#A68160"
        />

        {[-.72, .72].map(x => (
          <Box
            key={x}
            p={[x, .4, 0]}
            s={[.09, .8, .65]}
            c="#705743"
          />
        ))}

        {/* LAPTOP */}

        <SceneObject
          type="laptop"
          position={[-.35, .92, -.1]}
        />

        <DetailedAsset
          type="mouse"
          position={[.2, .92, .12]}
        />

        <SceneObject
          type="coffee"
          position={[.6, .92, -.2]}
          scale={.8}
        />

        {/* FINANCIAL DOCUMENTS */}

        {Array.from({length: 3}, (_, i) => (
          <DetailedAsset
            key={i}
            type="envelope"
            position={[
              .45,
              .92 + i * .025,
              .17
            ]}
            rotation={[
              0,
              random.range(-.4, .4),
              0
            ]}
            scale={.8}
          />
        ))}

        <DetailedAsset
          type="bottle"
          position={[-.7, .92, -.2]}
          scale={.8}
        />

        {/* DESK DRAWER */}

        <Box
          p={[.48, .63, 0]}
          s={[.45, .32, .6]}
          c="#987555"
        />

        <Box
          p={[.48, .67, .31]}
          s={[.18, .035, .04]}
          c="#464B52"
        />

        {/* OFFICE CHAIR */}

        <Box
          p={[0, .48, .85]}
          s={[.55, .13, .55]}
          c="#4D6279"
        />

        <Box
          p={[0, .8, 1.08]}
          s={[.55, .65, .12]}
          c="#4D6279"
        />

        <Box
          p={[0, .24, .85]}
          s={[.09, .48, .09]}
          c="#454B53"
        />

        <Box
          p={[0, .05, .85]}
          s={[.65, .07, .12]}
          c="#454B53"
        />

        <Box
          p={[0, .05, .85]}
          s={[.12, .07, .65]}
          c="#454B53"
        />

        <DetailedAsset
          type="trash"
          position={[.9, .02, .2]}
          scale={.85}
        />

      </group>

      {/* ENTRANCE AREA */}

      <group position={[-3.8, 0, -.6]}>

        {/* SHOE CABINET */}

        <Box
          p={[0, .4, -.4]}
          s={[1.1, .8, .5]}
          c="#987555"
        />

        <Box
          p={[0, .83, -.4]}
          s={[1.2, .08, .58]}
          c="#B39370"
        />

        <DetailedAsset
          type="photo"
          position={[-.3, .88, -.4]}
          scale={.8}
        />

        <SceneObject
          type="plant"
          position={[.32, .88, -.4]}
          scale={.75}
        />

        <DetailedAsset
          type="slippers"
          position={[0, .02, .1]}
        />

        {/* SHOPPING BAG */}

        

        {/* ENTRANCE MAT */}

        <Box
          p={[0, .015, .85]}
          s={[1.3, .03, .7]}
          c="#7A8586"
        />

        {/* DECORATIVE WALL FRAME */}

        <Box
          p={[0, 1.8, -1]}
          s={[.65, .8, .06]}
          c="#765B46"
        />

        <Box
          p={[0, 1.8, -.96]}
          s={[.55, .7, .02]}
          c="#D6C6A9"
        />

      </group>

    </group>
  );
}
