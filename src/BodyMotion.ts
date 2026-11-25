
export function getBodyMotion(
  frame: number,
  fps: number,
  emotion: string,
  motion: string,
  speaking: boolean
) {
  const t = frame / fps;

  const walk = motion === 'walk';

  const sad = ['sad', 'worried', 'guilty']
    .includes(emotion);

  const happy = ['happy', 'hopeful', 'relieved']
    .includes(emotion);

  const thinking = emotion === 'thinking';

  const surprised = ['surprised', 'shocked']
    .includes(emotion);

  const gesture = motion === 'gesture';

  // Smooth entrance into each movement.
  const progress = Math.min(1, Math.max(0, t / 0.35));
  const ease = progress * progress * (3 - 2 * progress);

  // Walking cycle.
  const cycle = t * Math.PI * 2 * 1.35;

  const stride = walk
    ? Math.sin(cycle) * 0.48 * ease
    : 0;

  const walkBob = walk
    ? Math.abs(Math.sin(cycle)) * 0.035 * ease
    : 0;

  // Natural breathing.
  const breath = Math.sin(t * Math.PI * 0.7);

  const breathScale = 1 + breath * 0.018;

  // Gentle idle movement.
  const idleBob = Math.sin(t * 1.8) * 0.008;

  // Emotional posture.
  const lean = sad
    ? 0.10
    : happy
    ? -0.035
    : thinking
    ? 0.065
    : 0;

  // Speaking gestures.
  const talkGesture = speaking
    ? Math.sin(t * 4.1) * 0.07
    : 0;

  const gestureWave =
    0.25 + Math.sin(t * 3.0) * 0.12;

  const armSpread = surprised
    ? 0.9
    : gesture
    ? 0.50 + gestureWave
    : sad
    ? 0.08
    : happy
    ? 0.28
    : 0.18;

  return {
    bob: walkBob + idleBob,

    lean: lean * ease,

    sway: Math.sin(t * 1.5) * 0.018,

    breathScale,

    leftLeg: stride,

    rightLeg: -stride,

    leftArm: -stride + talkGesture,

    rightArm: stride - talkGesture,

    leftArmZ: armSpread,

    rightArmZ: -armSpread,

    shoulderLift: surprised
      ? 0.025 * ease
      : sad
      ? -0.015 * ease
      : 0,

    headTilt: thinking
      ? 0.10 * ease
      : sad
      ? -0.04 * ease
      : 0,
  };
}
