
import React from 'react';

import {
  DataTexture,
  RedFormat,
  NearestFilter,
} from 'three';

import {
  getLipSync,
  getBlink,
  getHeadMotion,
} from './LipSync';

import {
  getAdvancedBodyMotion,
} from './AdvancedBodyMotion';

import {
  RigArm,
  RigLeg,
} from './CharacterRig';

import {
  StoryProp,
  type PropType,
} from './Props';

import {
  getEyeTracking,
  type GazeTarget,
} from './EyeTracking';

import speech from './speech.json';

// NOA TOON SHADING

const gradient = new DataTexture(
  new Uint8Array([75, 165, 255]),
  3,
  1,
  RedFormat
);

gradient.minFilter = NearestFilter;
gradient.magFilter = NearestFilter;
gradient.needsUpdate = true;

export const Toon = ({
  color,
}: {
  color: string;
}) => (
  <meshToonMaterial
    color={color}
    gradientMap={gradient}
  />
);

// NOA CHARACTER - REPAIRED VERSION

type NoaProps = {
  frame: number;
  emotion: string;
  motion: string;
  globalFrame?: number;
  fps?: number;
  prop?: PropType;
  movementSpeed?: number;
};

export function Noa({
  frame,
  emotion,
  motion,
  globalFrame = frame,
  fps = 30,
  prop = 'none',
  movementSpeed,
}: NoaProps) {

  // AUTOMATIC LIP-SYNC

  const lip = getLipSync(
    globalFrame,
    fps,
    speech.ready ? speech.words : []
  );

  // AUTOMATIC BLINKING

  const blink = getBlink(
    globalFrame,
    fps
  );

  // NATURAL HEAD MOVEMENT

  const head = getHeadMotion(
    globalFrame,
    fps,
    lip.speaking
  );

  // ADVANCED BODY ANIMATION

  const body = getAdvancedBodyMotion(
    frame,
    fps,
    emotion,
    motion,
    lip.speaking,
    movementSpeed
  );

  // EMOTIONAL EXPRESSIONS

  const sad = [
    'sad',
    'worried',
    'guilty',
  ].includes(emotion);

  const happy = [
    'happy',
    'hopeful',
    'relieved',
    'excited',
  ].includes(emotion);

  const angry = emotion === 'angry';

  const surprised = [
    'surprised',
    'shocked',
  ].includes(emotion);

  const thinking = emotion === 'thinking';

  // INTELLIGENT GAZE SELECTION

  const gazeTarget: GazeTarget =
    sad
      ? 'down'
      : prop !== 'none'
      ? 'object'
      : thinking
      ? 'thinking'
      : motion === 'walk'
      ? 'right'
      : 'camera';

  const gaze = getEyeTracking(
    frame,
    fps,
    emotion,
    gazeTarget,
    lip.speaking
  );

  const eyebrowAngle = sad
    ? -0.30
    : angry
    ? 0.40
    : happy
    ? -0.08
    : 0.12;

  const eyebrowLift = surprised
    ? 0.045
    : thinking
    ? 0.02
    : 0;

  const mouthWidth = lip.speaking
    ? lip.width
    : happy
    ? 1.15
    : 0.75;

  const mouthHeight = lip.speaking
    ? Math.max(0.08, lip.height)
    : surprised
    ? 0.75
    : 0.12;

  const locomotion =
    motion === 'walk' ||
    motion === 'run';

  return (

    <group
      position={[
        0,
        body.bob + body.rootHeight,
        0
      ]}
      rotation={[
        locomotion ? body.lean : 0,
        body.sway,
        locomotion ? 0 : body.lean
      ]}
    >

      {/* BREATHING TORSO */}

      <mesh
        castShadow
        position={[0, 1.03, 0]}
        scale={[
          body.breathScale,
          1,
          body.breathScale
        ]}
      >

        <capsuleGeometry
          args={[0.26, 0.47, 6, 20]}
        />

        <Toon color="#52799b" />

      </mesh>

      {/* ANIMATED HEAD */}

      <group
        position={[
          0,
          1.75 + head.bob,
          0
        ]}
        rotation={[
          (sad ? 0.12 : 0)
            + head.x
            + gaze.headX,

          head.y
            + body.headTurn
            + gaze.headY,

          (thinking ? 0.15 : 0)
            + head.z
            + body.headTilt
        ]}
      >

        {/* ORIGINAL HEAD DESIGN */}

        <mesh castShadow>

          <sphereGeometry
            args={[0.42, 40, 32]}
          />

          <Toon color="#f5f3ee" />

        </mesh>

        {/* REPAIRED EYES AND EYEBROWS */}

        {[-1, 1].map(s => (

          <group
            key={s}
            position={[
              s * 0.135,
              0.035,
              0.385
            ]}
          >

            {/* EYE WITH BLINKING AND TRACKING */}

            <mesh
              position={[
                gaze.eyeX,
                gaze.eyeY,
                0
              ]}
              scale={[
                1,
                Math.max(
                  0.06,
                  blink * gaze.openness
                ),
                1
              ]}
            >

              <sphereGeometry
                args={[0.061, 20, 16]}
              />

              <meshBasicMaterial
                color="#20232b"
              />

            </mesh>

            {/* ANIMATED EYEBROW */}

            <mesh
              position={[
                0,
                0.12 + eyebrowLift,
                -0.005
              ]}
              rotation={[
                0,
                0,
                s * eyebrowAngle
              ]}
            >

              <boxGeometry
                args={[0.13, 0.025, 0.025]}
              />

              <meshBasicMaterial
                color="#20232b"
              />

            </mesh>

          </group>

        ))}

        {/* AUTOMATIC MOUTH ANIMATION */}

        <group
          position={[0, -0.15, 0.392]}
        >

          <mesh
            scale={[
              mouthWidth,
              mouthHeight,
              1
            ]}
          >

            <sphereGeometry
              args={[0.075, 24, 16]}
            />

            <meshBasicMaterial
              color="#20232b"
            />

          </mesh>

          {/* TEETH */}

          {lip.speaking &&
            lip.viseme === 'FV' && (

            <mesh
              position={[
                0,
                0.012,
                0.076
              ]}
            >

              <boxGeometry
                args={[
                  0.085,
                  0.012,
                  0.008
                ]}
              />

              <meshBasicMaterial
                color="#ffffff"
              />

            </mesh>

          )}

          {/* TONGUE */}

          {lip.speaking &&
            lip.height > 0.65 && (

            <mesh
              position={[
                0,
                -0.025,
                0.070
              ]}
              scale={[
                1,
                0.4,
                0.25
              ]}
            >

              <sphereGeometry
                args={[0.033, 16, 12]}
              />

              <meshBasicMaterial
                color="#c47b82"
              />

            </mesh>

          )}

        </group>

      </group>

      {/* ARTICULATED LEGS AND ARMS */}

      {[-1, 1].map(s => {

        const legSwing =
          s === -1
            ? body.leftLeg
            : body.rightLeg;

        const kneeBend =
          s === -1
            ? body.leftKnee
            : body.rightKnee;

        const armSwing =
          s === -1
            ? body.leftArm
            : body.rightArm;

        const elbowBend =
          s === -1
            ? body.leftElbow
            : body.rightElbow;

        const armSpread =
          s === -1
            ? -body.leftArmZ
            : -body.rightArmZ;

        const holding =
          s === 1 &&
          prop !== 'none';

        const examining =
          holding &&
          prop !== 'bag';

        return (

          <React.Fragment key={s}>

            {/* ARTICULATED LEG */}

            <RigLeg
              position={[
                s * 0.15,
                0.74,
                0
              ]}
              rotation={[
                legSwing,
                0,
                0
              ]}
              knee={kneeBend}
              color="#303746"
              shoeColor="#eeeeee"
            />

            {/* ARTICULATED ARM */}

            <RigArm
              position={[
                s * 0.28,
                1.3 + body.shoulderLift,
                0
              ]}
              rotation={[
                examining
                  ? -0.65
                  : armSwing,
                0,
                holding
                  ? s * 0.12
                  : armSpread
              ]}
              elbow={
                examining
                  ? 0.60
                  : holding
                  ? 0.05
                  : elbowBend
              }
              color="#f5f3ee"
            >

              {/* OBJECT ATTACHMENT */}

              {holding && (

                <group
                  position={[
                    0,
                    -0.10,
                    0.08
                  ]}
                  rotation={[
                    examining
                      ? 1.25
                      : 0,
                    0,
                    0
                  ]}
                >

                  <StoryProp type={prop} />

                </group>

              )}

            </RigArm>

          </React.Fragment>

        );

      })}

    </group>

  );

}
