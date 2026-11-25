
export type SpeechWord = {
  text: string;
  start: number;
  end: number;
};

export type Viseme =
  | 'REST'
  | 'A'
  | 'E'
  | 'O'
  | 'U'
  | 'MBP'
  | 'FV';

export const MOUTH_SHAPES: Record<
  Viseme,
  {width: number; height: number}
> = {
  REST: {width: 0.75, height: 0.10},
  A:    {width: 0.90, height: 1.00},
  E:    {width: 1.30, height: 0.40},
  O:    {width: 0.65, height: 0.95},
  U:    {width: 0.45, height: 0.65},
  MBP:  {width: 0.90, height: 0.05},
  FV:   {width: 1.00, height: 0.30},
};

function getVisemes(text: string): Viseme[] {
  const letters = text.toLowerCase()
    .replace(/[^a-z]/g, '');

  const result: Viseme[] = [];

  for (const letter of letters) {
    if ('mbp'.includes(letter)) {
      result.push('MBP');
    } else if ('fv'.includes(letter)) {
      result.push('FV');
    } else if ('a'.includes(letter)) {
      result.push('A');
    } else if ('eiy'.includes(letter)) {
      result.push('E');
    } else if ('o'.includes(letter)) {
      result.push('O');
    } else if ('uw'.includes(letter)) {
      result.push('U');
    }
  }

  return result.length ? result : ['E'];
}

function sampleViseme(
  time: number,
  words: SpeechWord[]
): Viseme {
  const word = words.find(
    w => time >= w.start && time < w.end
  );

  if (!word) return 'REST';

  const duration = Math.max(
    0.01,
    word.end - word.start
  );

  const progress = Math.max(
    0,
    Math.min(0.9999, (time - word.start) / duration)
  );

  const shapes = getVisemes(word.text);

  return shapes[
    Math.floor(progress * shapes.length)
  ];
}

export function getLipSync(
  frame: number,
  fps: number,
  words: SpeechWord[]
) {
  const time = frame / fps;
  const viseme = sampleViseme(time, words);

  let width = 0;
  let height = 0;
  let total = 0;

  // Smooth transitions over nearby frames.
  for (let i = -2; i <= 2; i++) {
    const weight = 3 - Math.abs(i);
    const shape = MOUTH_SHAPES[
      sampleViseme((frame + i) / fps, words)
    ];

    width += shape.width * weight;
    height += shape.height * weight;
    total += weight;
  }

  return {
    viseme,
    speaking: viseme !== 'REST',
    width: width / total,
    height: height / total,
  };
}

export function getBlink(
  frame: number,
  fps: number
): number {
  const time = frame / fps;

  const blinkTimes = [
    1.8, 4.9, 8.4, 12.1,
    15.6, 19.2, 23.0, 26.4,
  ];

  let openness = 1;

  for (const blinkTime of blinkTimes) {
    const distance = Math.abs(time - blinkTime);

    if (distance < 0.10) {
      openness = Math.min(
        openness,
        Math.max(0.06, distance / 0.10)
      );
    }
  }

  return openness;
}

export function getHeadMotion(
  frame: number,
  fps: number,
  speaking: boolean
) {
  const time = frame / fps;

  return {
    x: Math.sin(time * 3.2) *
      (speaking ? 0.035 : 0.012),

    y: Math.sin(time * 1.4) * 0.025,

    z: Math.sin(time * 1.8) * 0.035,

    bob: Math.sin(time * 7) *
      (speaking ? 0.018 : 0.004),
  };
}
