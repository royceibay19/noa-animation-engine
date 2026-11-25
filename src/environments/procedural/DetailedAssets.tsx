
import React from 'react';
import { Toon } from '../../Noa';

// V2.6.3 - DETAILED 2.5D ASSETS

type Vec3 = [number, number, number];

export type DetailedAssetType =
  | 'keyboard'
  | 'mouse'
  | 'remote'
  | 'envelope'
  | 'tissue'
  | 'bottle'
  | 'slippers'
  | 'outlet'
  | 'trash'
  | 'paper'
  | 'photo'
  | 'charger';

function Box({
  p = [0, 0, 0],
  s,
  c,
}: {
  p?: Vec3;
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

export function DetailedAsset({
  type,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  type: DetailedAssetType;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
}) {
  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
    >

      {/* COMPUTER KEYBOARD */}

      {type === 'keyboard' && (
        <>
          <Box
            p={[0, .025, 0]}
            s={[.65, .05, .25]}
            c="#343943"
          />

          {Array.from({length: 5}, (_, row) =>
            Array.from({length: 13}, (_, col) => (
              <Box
                key={`${row}-${col}`}
                p={[
                  -.29 + col * .048,
                  .06,
                  -.095 + row * .045
                ]}
                s={[.039, .018, .035]}
                c="#666E79"
              />
            ))
          )}
        </>
      )}

      {/* COMPUTER MOUSE */}

      {type === 'mouse' && (
        <>
          <mesh
            position={[0, .045, 0]}
            scale={[.065, .045, .105]}
            castShadow
          >
            <sphereGeometry args={[1, 20, 16]} />
            <Toon color="#414752" />
          </mesh>

          <Box
            p={[0, .087, -.025]}
            s={[.018, .015, .045]}
            c="#939BA5"
          />
        </>
      )}

      {/* TELEVISION REMOTE */}

      {type === 'remote' && (
        <>
          <Box
            p={[0, .025, 0]}
            s={[.12, .05, .32]}
            c="#30343D"
          />

          {Array.from({length: 7}, (_, row) =>
            [-1, 0, 1].map(col => (
              <Box
                key={`${row}-${col}`}
                p={[
                  col * .032,
                  .055,
                  -.12 + row * .039
                ]}
                s={[.022, .012, .022]}
                c={
                  row === 0 && col === -1
                    ? '#D55D59'
                    : '#89909A'
                }
              />
            ))
          )}
        </>
      )}

      {/* UNOPENED BILL OR ENVELOPE */}

      {type === 'envelope' && (
        <>
          <Box
            p={[0, .012, 0]}
            s={[.34, .024, .22]}
            c="#F0E8D8"
          />

          <mesh
            position={[0, .026, .025]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[.11, 3]} />
            <Toon color="#D3C6B1" />
          </mesh>

          <Box
            p={[.11, .03, -.065]}
            s={[.055, .005, .055]}
            c="#B87968"
          />
        </>
      )}

      {/* TISSUE BOX */}

      {type === 'tissue' && (
        <>
          <Box
            p={[0, .075, 0]}
            s={[.3, .15, .17]}
            c="#85AAA5"
          />

          <Box
            p={[0, .153, 0]}
            s={[.17, .008, .04]}
            c="#4E7773"
          />

          <mesh
            position={[0, .21, 0]}
            rotation={[.3, 0, .15]}
          >
            <planeGeometry args={[.15, .14]} />
            <meshBasicMaterial
              color="#FFF9EE"
              side={2}
            />
          </mesh>
        </>
      )}

      {/* WATER BOTTLE */}

      {type === 'bottle' && (
        <>
          <mesh position={[0, .17, 0]} castShadow>
            <cylinderGeometry
              args={[.065, .07, .34, 24]}
            />
            <Toon color="#9BC6D5" />
          </mesh>

          <mesh position={[0, .16, 0]}>
            <cylinderGeometry
              args={[.072, .072, .11, 24]}
            />
            <Toon color="#E1E7DC" />
          </mesh>

          <mesh position={[0, .365, 0]}>
            <cylinderGeometry
              args={[.04, .045, .05, 20]}
            />
            <Toon color="#527FA5" />
          </mesh>
        </>
      )}

      {/* PAIR OF SLIPPERS */}

      {type === 'slippers' && (
        <>
          {[-.11, .11].map(x => (
            <group key={x} position={[x, 0, 0]}>

              <mesh
                position={[0, .025, 0]}
                scale={[.085, .025, .16]}
              >
                <sphereGeometry args={[1, 20, 16]} />
                <Toon color="#718BA8" />
              </mesh>

              <mesh
                position={[0, .065, -.025]}
                scale={[.075, .05, .065]}
              >
                <sphereGeometry args={[1, 20, 16]} />
                <Toon color="#A5B9CF" />
              </mesh>

            </group>
          ))}
        </>
      )}

      {/* ELECTRICAL WALL OUTLET */}

      {type === 'outlet' && (
        <>
          <Box
            s={[.22, .16, .025]}
            c="#EEE9DF"
          />

          {[-.055, .055].map(x => (
            <group key={x} position={[x, 0, .016]}>
              <Box
                p={[-.018, .01, 0]}
                s={[.012, .045, .005]}
                c="#555555"
              />

              <Box
                p={[.018, .01, 0]}
                s={[.012, .045, .005]}
                c="#555555"
              />
            </group>
          ))}
        </>
      )}

      {/* TRASH BIN */}

      {type === 'trash' && (
        <>
          <mesh position={[0, .19, 0]} castShadow>
            <cylinderGeometry
              args={[.19, .14, .38, 24]}
            />
            <Toon color="#68757D" />
          </mesh>

          <mesh
            position={[0, .385, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[.17, 32]} />
            <Toon color="#343D44" />
          </mesh>

          {[-.07, .06].map(x => (
            <mesh
              key={x}
              position={[x, .4, 0]}
              rotation={[.4, x * 8, .5]}
            >
              <icosahedronGeometry args={[.08, 0]} />
              <Toon color="#EAE4D8" />
            </mesh>
          ))}
        </>
      )}

      {/* CRUMPLED PAPER */}

      {type === 'paper' && (
        <mesh
          position={[0, .06, 0]}
          rotation={[.4, .8, .2]}
          castShadow
        >
          <icosahedronGeometry args={[.075, 0]} />
          <Toon color="#EDE8DF" />
        </mesh>
      )}

      {/* DECORATIVE PHOTO FRAME */}

      {type === 'photo' && (
        <>
          <Box
            p={[0, .18, 0]}
            s={[.28, .36, .045]}
            c="#795B43"
          />

          <Box
            p={[0, .18, .028]}
            s={[.23, .31, .01]}
            c="#DCD9C8"
          />

          <mesh position={[0, .23, .04]}>
            <circleGeometry args={[.065, 24]} />
            <Toon color="#B99778" />
          </mesh>

          <Box
            p={[0, .105, .04]}
            s={[.13, .12, .01]}
            c="#718BA8"
          />
        </>
      )}

      {/* PHONE CHARGER AND CABLE */}

      {type === 'charger' && (
        <>
          <Box
            p={[0, .025, 0]}
            s={[.1, .05, .065]}
            c="#E5E0D6"
          />

          <mesh
            position={[.15, .012, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <torusGeometry
              args={[.11, .008, 8, 40, Math.PI * 1.7]}
            />
            <Toon color="#E5E0D6" />
          </mesh>
        </>
      )}

    </group>
  );
}
