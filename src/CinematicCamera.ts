
export function getCinematicCamera(
  frame: number,
  fps: number,
  duration: number,
  angle: string,
  emotion: string,
  transition: string
) {
  const progress = Math.max(
    0,
    Math.min(1, frame / Math.max(1, duration - 1))
  );

  const smooth =
    progress * progress * (3 - 2 * progress);

  const baseZ =
    angle === 'close'
      ? 3.4
      : angle === 'wide'
      ? 6.5
      : 4.8;

  const emotional = [
    'sad',
    'worried',
    'thinking',
    'guilty',
  ].includes(emotion);

  // Slow cinematic push-in.
  const pushIn = emotional ? 0.22 : 0.10;

  // Smooth entrance.
  const entrance = Math.min(
    1,
    Math.max(0, frame / (fps * 0.7))
  );

  const entranceEase =
    entrance * entrance * (3 - 2 * entrance);

  const transitionOffset =
    transition === 'spring'
      ? (1 - entranceEase) * 0.65
      : 0;

  return {
    x: Math.sin(progress * Math.PI) * 0.10,

    y: 1.65 + Math.sin(
      progress * Math.PI
    ) * 0.025,

    z: baseZ
      - smooth * pushIn
      + transitionOffset,

    lookX: 0,

    lookY: 1.15,

    lookZ: 0,
  };
}
