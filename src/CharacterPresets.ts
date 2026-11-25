
import config from './CharacterConfig.json';

// NOA CHARACTER PRESETS V1.6

type Character = typeof config.character;

export type CharacterPreset =
  | 'casual'
  | 'business'
  | 'student'
  | 'hoodie'
  | 'sports'
  | 'friend'
  | 'child'
  | 'elderly'
  | 'luxury';

type CharacterOverrides = {
  name?: string;
  style?: string;
  appearance?: Partial<Character['appearance']>;
  body?: Partial<Character['body']>;
  wardrobe?: Partial<Character['wardrobe']>;
  accessories?: Partial<Character['accessories']>;
  animation?: Partial<Character['animation']>;
};

// DEFAULT CHARACTER

export const defaultCharacter = config.character;

// CHARACTER PRESET LIBRARY

export const characterPresets: Record<
  CharacterPreset,
  CharacterOverrides
> = {

  // 1. ORIGINAL CASUAL NOA

  casual: {
    name: 'Noa',

    appearance: {
      shirtColor: '#52799b',
      pantsColor: '#303746',
      shoeColor: '#eeeeee',
    },

    wardrobe: {
      outfit: 'casual',
      shirtType: 'tshirt',
      sleeveType: 'short',
    },
  },

  // 2. BUSINESS NOA

  business: {
    name: 'Business Noa',

    appearance: {
      shirtColor: '#22252c',
      pantsColor: '#22252c',
      shoeColor: '#111111',
    },

    wardrobe: {
      outfit: 'business',
      shirtType: 'suit',
      sleeveType: 'long',
      secondaryColor: '#ffffff',
      accentColor: '#b83d43',
    },

    accessories: {
      necktie: true,
      watch: true,
    },
  },

  // 3. STUDENT NOA

  student: {
    name: 'Student Noa',

    appearance: {
      shirtColor: '#eeeeee',
      pantsColor: '#263b59',
      shoeColor: '#222222',
    },

    wardrobe: {
      outfit: 'student',
      shirtType: 'uniform',
      sleeveType: 'short',
    },

    accessories: {
      backpack: true,
    },
  },

  // 4. HOODIE NOA

  hoodie: {
    name: 'Hoodie Noa',

    appearance: {
      shirtColor: '#647d64',
      pantsColor: '#252525',
      shoeColor: '#eeeeee',
    },

    wardrobe: {
      outfit: 'hoodie',
      shirtType: 'hoodie',
      sleeveType: 'long',
    },
  },

  // 5. SPORTS NOA

  sports: {
    name: 'Sports Noa',

    appearance: {
      shirtColor: '#bd4141',
      pantsColor: '#252525',
      shoeColor: '#ffffff',
    },

    wardrobe: {
      outfit: 'sports',
      shirtType: 'jersey',
      pantsType: 'shorts',
      sleeveType: 'short',
      pattern: 'stripes',
    },
  },

  // 6. SUPPORTING FRIEND

  friend: {
    name: 'Friend',

    appearance: {
      shirtColor: '#7896a8',
      pantsColor: '#303746',
    },

    animation: {
      lipSync: false,
    },
  },

  // 7. CHILD NOA

  child: {
    name: 'Young Noa',

    appearance: {
      shirtColor: '#e5b74b',
      pantsColor: '#375d91',
    },

    body: {
      heightScale: 0.70,
      widthScale: 0.85,
      headScale: 1.12,
      armScale: 0.85,
      legScale: 0.80,
    },
  },

  // 8. ELDERLY NOA

  elderly: {
    name: 'Elderly Noa',

    appearance: {
      shirtColor: '#a28c73',
      pantsColor: '#504b46',
      shoeColor: '#332c26',
    },

    body: {
      heightScale: 0.94,
      widthScale: 1.02,
    },

    wardrobe: {
      outfit: 'elderly',
      shirtType: 'cardigan',
      sleeveType: 'long',
    },

    accessories: {
      glasses: true,
    },
  },

  // 9. LUXURY NOA

  luxury: {
    name: 'Luxury Noa',

    appearance: {
      shirtColor: '#181818',
      pantsColor: '#181818',
      shoeColor: '#111111',
    },

    wardrobe: {
      outfit: 'business',
      shirtType: 'suit',
      sleeveType: 'long',
      secondaryColor: '#ffffff',
      accentColor: '#e5b74b',
    },

    accessories: {
      glasses: true,
      watch: true,
      necktie: true,
    },
  },
};

// MERGE CHARACTER SETTINGS

function mergeCharacter(
  base: Character,
  changes: CharacterOverrides
): Character {

  return {
    ...base,
    ...changes,

    appearance: {
      ...base.appearance,
      ...changes.appearance,
    },

    body: {
      ...base.body,
      ...changes.body,
    },

    wardrobe: {
      ...base.wardrobe,
      ...changes.wardrobe,
    },

    accessories: {
      ...base.accessories,
      ...changes.accessories,
    },

    animation: {
      ...base.animation,
      ...changes.animation,
    },
  };
}

// GET A CHARACTER PRESET

export function getCharacterPreset(
  preset: CharacterPreset = 'casual',
  overrides: CharacterOverrides = {}
): Character {

  const selected =
    characterPresets[preset] ??
    characterPresets.casual;

  const character = mergeCharacter(
    defaultCharacter,
    selected
  );

  return mergeCharacter(
    character,
    overrides
  );
}

// GET AVAILABLE PRESETS

export function getAvailablePresets():
  CharacterPreset[] {

  return Object.keys(
    characterPresets
  ) as CharacterPreset[];
}
