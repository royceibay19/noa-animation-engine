
import React from 'react';
import { SceneObject } from './ObjectLibrary';
import { DetailedAsset } from './DetailedAssets';
import { SeededRandom } from './SeededRandom';
import { getEnvironmentDirection } from './EnvironmentDirector';

export function MindDetails({
  caption,
  frame,
  fps,
}: {
  caption: string;
  frame: number;
  fps: number;
}) {

  const direction = getEnvironmentDirection(
    'mind',
    caption
  );

  const random = new SeededRandom(direction.seed);
  const time = frame / fps;

  return (
    <group>

      {/* LAYERED BACKGROUND PANELS */}

      {Array.from({length: 7}, (_, i) => (
        <mesh
          key={`panel-${i}`}
          position={[
            (i - 3) * .65,
            1.8,
            -2.65
          ]}
        >
          <boxGeometry args={[.025, 3.5, .025]} />
          <meshBasicMaterial
            color="#536681"
            transparent
            opacity={.3}
          />
        </mesh>
      ))}

      {/* STORY-RELATED FLOATING OBJECTS */}

      {Array.from({length: 14}, (_, i) => {

        const side = i % 2 === 0 ? -1 : 1;

        const x = side * random.range(.65, 1.35);

        const y = .4 + Math.floor(i / 2) * .4;

        const z = random.range(-2.2, -1.1);

        const size = random.range(.55, .9);

        const phase = random.range(0, Math.PI * 2);

        const type =
          direction.objects[i % direction.objects.length];

        return (
          <SceneObject
            key={i}
            type={type}
            position={[
              x,
              y + Math.sin(time * 1.3 + phase) * .08,
              z
            ]}
            rotation={[
              0,
              Math.sin(time + phase) * .25,
              Math.sin(phase) * .25
            ]}
            scale={size}
          />
        );
      })}

      {/* SCATTERED DOCUMENTS ON FLOOR */}

      {Array.from({length: 8}, (_, i) => (
        <DetailedAsset
          key={`paper-${i}`}
          type={i % 2 === 0 ? 'envelope' : 'paper'}
          position={[
            (i % 2 === 0 ? -1 : 1)
              * random.range(.6, 1.4),
            .025,
            random.range(-1.7, .2)
          ]}
          rotation={[
            0,
            random.rotation(),
            0
          ]}
          scale={random.range(.65, 1)}
        />
      ))}

      {/* SMALL ATMOSPHERIC PARTICLES */}

      {Array.from({length: 35}, (_, i) => {

        const x = random.range(-2, 2);
        const y = random.range(.2, 3.5);
        const z = random.range(-2.7, -1.8);
        const size = random.range(.008, .025);

        return (
          <mesh
            key={`particle-${i}`}
            position={[
              x,
              y + Math.sin(time + i) * .08,
              z
            ]}
          >
            <sphereGeometry args={[size, 6, 6]} />
            <meshBasicMaterial
              color="#B4C9E8"
              transparent
              opacity={.45}
            />
          </mesh>
        );
      })}

    </group>
  );
}
