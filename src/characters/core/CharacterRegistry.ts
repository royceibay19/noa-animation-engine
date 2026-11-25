
import { createCharacter } from './CharacterGenerator';
import { SAM } from '../noa/Noa2D';
import type { CastProfile } from '../noa/Noa2D';

// PERMANENT CHARACTER LIBRARY

export const CHARACTER_LIBRARY: Record<string, CastProfile> = {

  sam: SAM,

  mia: createCharacter('Mia', 102, {
    skin: '#F2D1B7',
    hair: 'long',
    hairColor: '#51372D',
    head: 'round',
    eyes: 'round',
    shirt: '#A66D83',
    glasses: false,
    height: 0.90
  }),

  alex: createCharacter('Alex', 103, {
    skin: '#B98058',
    hair: 'curly',
    hairColor: '#262323',
    head: 'square',
    eyes: 'round',
    shirt: '#BA8352',
    glasses: false,
    height: 1.0
  }),

  emma: createCharacter('Emma', 104, {
    skin: '#E3B58D',
    hair: 'long',
    hairColor: '#805437',
    head: 'oval',
    eyes: 'sleepy',
    shirt: '#A66D83',
    glasses: true,
    height: 0.85
  }),

  james: createCharacter('James', 105, {
    skin: '#81543C',
    hair: 'bald',
    hairColor: '#262323',
    head: 'square',
    eyes: 'round',
    shirt: '#303746',
    glasses: true,
    height: 0.98
  })

};

export function getCharacter(id: string): CastProfile {

  return CHARACTER_LIBRARY[id.toLowerCase()] ?? SAM;

}

export function getAllCharacters(): CastProfile[] {

  return Object.values(CHARACTER_LIBRARY);

}
