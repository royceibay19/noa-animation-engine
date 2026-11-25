
import React from 'react';
import { Toon } from '../../Noa';

// NOA ENGINE V2.6.2
// REUSABLE 3D OBJECT LIBRARY

export type ObjectType =
  | 'money'
  | 'coin'
  | 'receipt'
  | 'clock'
  | 'book'
  | 'phone'
  | 'laptop'
  | 'shoppingBag'
  | 'gift'
  | 'coffee'
  | 'plant'
  | 'question';

type Vec3 = [number, number, number];

type ObjectProps = {
  type: ObjectType;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
};

function Block({
  p = [0, 0, 0],
  s,
  color,
}: {
  p?: Vec3;
  s: Vec3;
  color: string;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Toon color={color} />
    </mesh>
  );
}

export function SceneObject({
  type,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: ObjectProps) {

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
    >

      {/* MONEY */}

      {type === 'money' && (
        <>
          <Block
            s={[.55, .28, .035]}
            color="#83A779"
          />

          <mesh position={[0, 0, .022]}>
            <circleGeometry args={[.085, 32]} />
            <Toon color="#426B48" />
          </mesh>

          {[-.19, .19].map(x => (
            <Block
              key={x}
              p={[x, 0, .022]}
              s={[.035, .18, .01]}
              color="#D0DFC0"
            />
          ))}
        </>
      )}

      {/* GOLD COIN */}

      {type === 'coin' && (
        <group rotation={[Math.PI / 2, 0, 0]}>

          <mesh castShadow>
            <cylinderGeometry
              args={[.19, .19, .055, 40]}
            />
            <Toon color="#DDB34F" />
          </mesh>

          <mesh position={[0, .03, 0]}>
            <cylinderGeometry
              args={[.145, .145, .012, 40]}
            />
            <Toon color="#F3D27D" />
          </mesh>

        </group>
      )}

      {/* RECEIPT */}

      {type === 'receipt' && (
        <>
          <Block
            s={[.3, .52, .025]}
            color="#F1EBDD"
          />

          {Array.from({length: 6}, (_, i) => (
            <Block
              key={i}
              p={[0, .17 - i * .06, .018]}
              s={[i % 2 ? .18 : .23, .015, .008]}
              color="#85888A"
            />
          ))}
        </>
      )}

      {/* CLOCK */}

      {type === 'clock' && (
        <>
          <mesh>
            <circleGeometry args={[.32, 48]} />
            <Toon color="#454B55" />
          </mesh>

          <mesh position={[0, 0, .015]}>
            <circleGeometry args={[.28, 48]} />
            <Toon color="#F1EBDD" />
          </mesh>

          {Array.from({length: 12}, (_, i) => (
            <mesh
              key={i}
              position={[
                Math.sin(i * Math.PI / 6) * .235,
                Math.cos(i * Math.PI / 6) * .235,
                .03,
              ]}
            >
              <circleGeometry args={[.013, 12]} />
              <meshBasicMaterial color="#343841" />
            </mesh>
          ))}

          <Block
            p={[0, .09, .04]}
            s={[.025, .18, .015]}
            color="#30343D"
          />

          <Block
            p={[.065, 0, .04]}
            s={[.13, .025, .015]}
            color="#30343D"
          />
        </>
      )}

      {/* BOOK */}

      {type === 'book' && (
        <>
          <Block
            s={[.38, .48, .1]}
            color="#6685A3"
          />

          <Block
            p={[.015, 0, .005]}
            s={[.33, .43, .085]}
            color="#E9E1D2"
          />

          <Block
            p={[0, 0, .06]}
            s={[.38, .48, .025]}
            color="#6685A3"
          />

          <Block
            p={[0, .09, .08]}
            s={[.24, .045, .01]}
            color="#D8C49B"
          />
        </>
      )}

      {/* SMARTPHONE */}

      {type === 'phone' && (
        <>
          <Block
            s={[.24, .45, .045]}
            color="#252B35"
          />

          <Block
            p={[0, .015, .028]}
            s={[.205, .36, .012]}
            color="#8BAFC9"
          />

          <mesh position={[0, -.19, .03]}>
            <circleGeometry args={[.017, 20]} />
            <Toon color="#B7BCC5" />
          </mesh>
        </>
      )}

      {/* LAPTOP */}

      {type === 'laptop' && (
        <>
          <Block
            p={[0, .025, .18]}
            s={[.65, .05, .42]}
            color="#555E6D"
          />

          <Block
            p={[0, .25, -.035]}
            s={[.65, .45, .045]}
            color="#303746"
          />

          <Block
            p={[0, .25, -.005]}
            s={[.58, .37, .012]}
            color="#8AAFCB"
          />

          <Block
            p={[0, .056, .13]}
            s={[.52, .015, .19]}
            color="#252B35"
          />
        </>
      )}

      {/* SHOPPING BAG */}

      {type === 'shoppingBag' && (
        <>
          <Block
            s={[.45, .5, .22]}
            color="#C8A477"
          />

          <mesh position={[0, .29, 0]}>
            <torusGeometry
              args={[.13, .025, 12, 32]}
            />
            <Toon color="#795B43" />
          </mesh>
        </>
      )}

      {/* GIFT BOX */}

      {type === 'gift' && (
        <>
          <Block
            s={[.45, .42, .45]}
            color="#BC7775"
          />

          <Block
            p={[0, .22, 0]}
            s={[.49, .09, .49]}
            color="#D18C86"
          />

          <Block
            p={[0, .02, .23]}
            s={[.085, .45, .015]}
            color="#E4C16E"
          />

          <Block
            p={[0, .275, 0]}
            s={[.49, .025, .085]}
            color="#E4C16E"
          />

          <Block
            p={[0, .275, 0]}
            s={[.085, .025, .49]}
            color="#E4C16E"
          />
        </>
      )}

      {/* COFFEE CUP */}

      {type === 'coffee' && (
        <>
          <mesh position={[0, .15, 0]}>
            <cylinderGeometry
              args={[.14, .11, .3, 32]}
            />
            <Toon color="#E7DCCC" />
          </mesh>

          <mesh position={[0, .305, 0]}
            rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[.12, 32]} />
            <Toon color="#674838" />
          </mesh>

          <mesh position={[.15, .17, 0]}>
            <torusGeometry
              args={[.09, .025, 12, 24]}
            />
            <Toon color="#E7DCCC" />
          </mesh>
        </>
      )}

      {/* SMALL PLANT */}

      {type === 'plant' && (
        <>
          <mesh position={[0, .16, 0]}>
            <cylinderGeometry
              args={[.19, .13, .32, 24]}
            />
            <Toon color="#BC8064" />
          </mesh>

          {[-1, 0, 1].map((side, i) => (
            <mesh
              key={i}
              position={[
                side * .14,
                .42 + (side === 0 ? .1 : 0),
                0
              ]}
              rotation={[0, 0, -side * .45]}
              scale={[.11, .24, .09]}
            >
              <sphereGeometry args={[1, 12, 12]} />
              <Toon color="#729568" />
            </mesh>
          ))}
        </>
      )}

      {/* FLOATING QUESTION MARK */}

      {type === 'question' && (
        <>
          <mesh
            position={[0, .13, 0]}
            rotation={[0, 0, -.7]}
          >
            <torusGeometry
              args={[.15, .045, 12, 40, Math.PI * 1.5]}
            />
            <Toon color="#E6BB64" />
          </mesh>

          <Block
            p={[0, -.065, 0]}
            s={[.09, .17, .08]}
            color="#E6BB64"
          />

          <mesh position={[0, -.24, 0]}>
            <sphereGeometry args={[.05, 16, 16]} />
            <Toon color="#E6BB64" />
          </mesh>
        </>
      )}

    </group>
  );
}
