
import { generateCast } from '../noa/Noa2D';
import type { CastProfile } from '../noa/Noa2D';

// AUTOMATIC CHARACTER GENERATOR V1.9

export function createCharacter(
  name: string,
  seed: number,
  custom: Partial<CastProfile> = {}
): CastProfile {

  const character = generateCast(name, seed);

  return {
    ...character,
    ...custom,
    name
  };
}

// Generate multiple characters automatically

export function createRandomCast(
  count: number,
  seed: number = 1000
): CastProfile[] {

  return Array.from(
    { length: count },
    (_, index) =>
      createCharacter(
        `Character ${index + 1}`,
        seed + index * 7919
      )
  );
}
