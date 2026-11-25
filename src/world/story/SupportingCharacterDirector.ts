
export type CharacterPosition = {
  x: number;
  y: number;
  z: number;
};

export type SupportingCharacter = {
  id: string;
  characterId: string;
  position: CharacterPosition;
  emotion: string;
  motion: string;
  speaking: boolean;
  visible: boolean;
};

function smooth(
  frame: number,
  start: number,
  end: number
) {
  const t = Math.max(
    0,
    Math.min(
      1,
      (frame - start) / (end - start)
    )
  );

  return t * t * (3 - 2 * t);
}

function mix(
  a: number,
  b: number,
  t: number
) {
  return a + (b - a) * t;
}

export function getSupportingCharacters(
  frame: number,
  duration: number
): SupportingCharacter[] {

  const f =
    frame / Math.max(1, duration) * 840;

  // SAM: FINANCIAL STRESS SCENARIO

  const samEntrance = smooth(
    f,
    285,
    345
  );

  const samExit = smooth(
    f,
    465,
    525
  );

  // MIA: EMOTIONAL REASSURANCE

  const miaEntrance = smooth(
    f,
    600,
    690
  );

  return [

    {
      id: 'financial-sam',

      characterId: 'sam',

      position: {
        x: mix(5.2, 2.1, samEntrance)
          + samExit * 3.1,

        y: 0,

        z: 1.4
      },

      emotion: 'worried',

      motion:
        (f >= 285 && f < 345) ||
        (f >= 465 && f < 525)
          ? 'walk'
          : 'idle',

      speaking: false,

      visible:
        f >= 285 && f < 525
    },

    {
      id: 'supportive-mia',

      characterId: 'mia',

      position: {
        x: mix(
          4.8,
          1.05,
          miaEntrance
        ),

        y: 0,

        z: .8
      },

      emotion:
        f < 690
          ? 'neutral'
          : 'happy',

      motion:
        f < 690
          ? 'walk'
          : 'idle',

      speaking: false,

      visible: f >= 600
    }

  ];

}
