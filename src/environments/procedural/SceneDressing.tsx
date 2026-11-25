
import React from 'react';
import { DetailedAsset } from './DetailedAssets';
import { SeededRandom } from './SeededRandom';

// V2.6.3 - ENVIRONMENT DRESSING

export function SceneDressing({
  environment,
  seed = 12345,
}: {
  environment: string;
  seed?: number;
}) {

  const random = new SeededRandom(seed);

  if (
    environment === 'home' ||
    environment === 'livingroom'
  ) {
    return (
      <group>

        {/* REMOTE ON COFFEE TABLE */}

        <DetailedAsset
          type="remote"
          position={[-1.65, .585, -.46]}
          rotation={[0, -.25, 0]}
          scale={.7}
        />

        {/* UNOPENED BILL ON TABLE */}

        <DetailedAsset
          type="envelope"
          position={[-1.95, .585, -.82]}
          rotation={[0, random.range(-.3, .3), 0]}
          scale={.65}
        />

        {/* TISSUE BOX ON TV CABINET */}

        <DetailedAsset
          type="tissue"
          position={[1.4, .805, -2.48]}
          scale={.8}
        />

        {/* PHOTO ON TV CABINET */}

        <DetailedAsset
          type="photo"
          position={[2.88, .805, -2.48]}
          rotation={[0, -.15, 0]}
          scale={.75}
        />

        {/* SLIPPERS NEAR SOFA */}

        <DetailedAsset
          type="slippers"
          position={[-2.5, .04, -1.35]}
          rotation={[0, .4, 0]}
        />

        {/* TRASH BIN NEAR WALL */}

        <DetailedAsset
          type="trash"
          position={[3.5, .025, -2.8]}
        />

        {/* WALL POWER OUTLET */}

        <DetailedAsset
          type="outlet"
          position={[1.35, .35, -3.37]}
        />

        {/* NATURAL FLOOR DETAILS */}

        {Array.from({length: 3}, (_, i) => (
          <DetailedAsset
            key={i}
            type="paper"
            position={[
              3.15 + i * .22,
              .025,
              random.range(-2.3, -2.1)
            ]}
            scale={random.range(.7, 1.1)}
          />
        ))}

      </group>
    );
  }

  return null;
}
