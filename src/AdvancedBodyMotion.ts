
// NOA ADVANCED BODY MOTION V1.5

export type BodyAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'stand'
  | 'point'
  | 'think'
  | 'gesture'
  | 'surprised'
  | 'celebrate'
  | 'slump'
  | 'turn'
  | 'bob';

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(value: number) {
  return value * value * (3 - 2 * value);
}

export function getAdvancedBodyMotion(
  frame: number,
  fps: number,
  emotion: string,
  motion: string,
  speaking = false,
  movementSpeed?: number
) {

  const t = frame / Math.max(1, fps);

  const ease = smoothstep(
    clamp(t / 0.35)
  );

  const sad = [
    'sad',
    'worried',
    'guilty'
  ].includes(emotion);

  const happy = [
    'happy',
    'hopeful',
    'relieved',
    'excited'
  ].includes(emotion);

  const thinking =
    emotion === 'thinking';

  const surprised = [
    'surprised',
    'shocked'
  ].includes(emotion);

  // NATURAL BREATHING

  const breathScale =
    1 + Math.sin(t * Math.PI * 0.7) * 0.018;

  let bob = Math.sin(t * 1.8) * 0.008;

  let lean =
    sad ? 0.10 :
    happy ? -0.035 :
    thinking ? 0.065 :
    0;

  let sway = Math.sin(t * 1.5) * 0.018;

  let leftLeg = 0;
  let rightLeg = 0;

  let leftArm = 0;
  let rightArm = 0;

  let leftArmZ = 0.18;
  let rightArmZ = -0.18;

  let shoulderLift = 0;
  let headTilt = 0;
  let headTurn = 0;

  let rootHeight = 0;

  let leftKnee = 0;
  let rightKnee = 0;

  let leftElbow = 0;
  let rightElbow = 0;

  // SPEAKING GESTURES

  if (speaking) {

    leftArm =
      Math.sin(t * 4.1) * 0.08;

    rightArm =
      -Math.sin(t * 4.1) * 0.08;
  }

  // EMOTIONAL BODY LANGUAGE

  if (sad) {

    shoulderLift = -0.025;
    headTilt = -0.06;

    leftArmZ = 0.08;
    rightArmZ = -0.08;
  }

  if (happy) {

    leftArmZ = 0.28;
    rightArmZ = -0.28;

    shoulderLift = 0.015;
  }

  if (thinking) {
    headTilt = 0.10;
  }

  if (surprised) {

    shoulderLift = 0.04;

    leftArmZ = 0.85;
    rightArmZ = -0.85;
  }

  // WALKING AND RUNNING

  if (
    motion === 'walk' ||
    motion === 'run'
  ) {

    const running = motion === 'run';

    const frequency =
      running ? 2.4 : 1.35;

    const speedFactor =
      movementSpeed === undefined
        ? 1
        : Math.max(
            0,
            Math.min(
              1.5,
              movementSpeed /
              (running ? 1.8 : 0.7)
            )
          );

    const cycle =
      t * Math.PI * 2 * frequency;

    const stride =
      Math.sin(cycle) *
      (running ? 0.85 : 0.48) *
      ease *
      speedFactor;

    leftLeg = stride;
    rightLeg = -stride;

    leftArm = -stride * 0.8;
    rightArm = stride * 0.8;

    leftKnee =
      Math.max(0, Math.sin(cycle)) *
      (running ? 0.65 : 0.30) *
      ease * speedFactor;

    rightKnee =
      Math.max(0, -Math.sin(cycle)) *
      (running ? 0.65 : 0.30) *
      ease * speedFactor;

    bob =
      Math.abs(Math.sin(cycle)) *
      (running ? 0.075 : 0.035) *
      ease * speedFactor;

    lean = running ? 0.16 : 0.035;

    sway =
      Math.sin(cycle) * 0.025;

    leftElbow = running ? 0.85 : 0.12;
    rightElbow = running ? 0.85 : 0.12;
  }

  // SITTING

  if (motion === 'sit') {

    rootHeight = -0.48 * ease;

    leftLeg = -Math.PI / 2 * ease;
    rightLeg = -Math.PI / 2 * ease;

    leftKnee = Math.PI / 2 * ease;
    rightKnee = Math.PI / 2 * ease;

    leftArm = -0.25 * ease;
    rightArm = -0.25 * ease;

    lean = 0.025;
    bob = 0;
  }

  // STANDING UP

  if (motion === 'stand') {

    rootHeight = -0.48 * (1 - ease);

    leftLeg =
      -Math.PI / 2 * (1 - ease);

    rightLeg = leftLeg;

    leftKnee =
      Math.PI / 2 * (1 - ease);

    rightKnee = leftKnee;
  }

  // POINTING

  if (motion === 'point') {

    rightArm = -1.45 * ease;

    rightArmZ = -0.35 * ease;

    headTurn = 0.20 * ease;
  }

  // THINKING POSE

  if (motion === 'think') {

    rightArm = -0.65 * ease;

    rightElbow = 1.85 * ease;

    headTilt = 0.15 * ease;

    headTurn = 0.12 * ease;
  }

  // CONVERSATIONAL GESTURES

  if (motion === 'gesture') {

    const wave =
      0.25 + Math.sin(t * 3) * 0.12;

    leftArmZ = 0.50 + wave;
    rightArmZ = -0.50 - wave;

    leftElbow = 0.30 * ease;
    rightElbow = 0.30 * ease;
  }

  // SURPRISE REACTION

  if (motion === 'surprised') {

    leftArmZ = 1.15 * ease;
    rightArmZ = -1.15 * ease;

    shoulderLift = 0.06 * ease;

    lean = -0.08;
  }

  // CELEBRATION

  if (motion === 'celebrate') {

    leftArmZ = 2.4 * ease;
    rightArmZ = -2.4 * ease;

    bob =
      Math.abs(Math.sin(t * 7)) *
      0.08 * ease;

    headTilt =
      Math.sin(t * 3) * 0.05;
  }

  // SAD OR TIRED POSTURE

  if (motion === 'slump') {

    lean = 0.18 * ease;

    shoulderLift = -0.04;

    headTilt = -0.08;
  }

  // TURNING

  if (motion === 'turn') {

    sway =
      Math.sin(t * 5) * 0.04;

    headTurn = 0.25 * ease;
  }

  // GENTLE BOBBING

  if (motion === 'bob') {

    bob =
      Math.sin(t * 3) * 0.025;
  }

  // FINAL BODY ANIMATION DATA

  return {

    bob,

    lean,

    sway,

    breathScale,

    leftLeg,

    rightLeg,

    leftArm,

    rightArm,

    leftArmZ,

    rightArmZ,

    shoulderLift,

    headTilt,

    headTurn,

    rootHeight,

    leftKnee,

    rightKnee,

    leftElbow,

    rightElbow,

  };
}
