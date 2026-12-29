// The names a scene file may use. A studio asset is named by its real file and part: 'places/mexico#Basket' is Basket in parts/places/mexico.tsx.
// Names that start with 'v4:' are drawn by the V4 engine's own code. world.tsx and v4.tsx must draw every name listed here (the type check makes sure).
export const PLACES = ['places/kitchen#Kitchen', 'places/mexico#Plaza'] as const;
export const PROPS = ['places/kitchen#Table', 'places/kitchen#Chair', 'places/mexico#Stall', 'places/mexico#Basket', 'places/mexico#Crate', 'places/mexico#Sack',
  'places/mexico#Jar', 'places/mexico#Barrel', 'food/halohalo#Champorado'] as const;
export const LIGHTS = ['day', 'golden', 'workshop', 'indoor', 'night'] as const;

export const V4_PLACES = ['v4:flood', 'v4:riverbank', 'v4:classroom', 'v4:bedroom', 'v4:home', 'v4:livingroom', 'v4:park', 'v4:gift', 'v4:shop', 'v4:desk', 'v4:mind',
  /** V4's grey room, which it draws for any place it does not know */ 'v4:plain'] as const;
export const V4_LIGHTS = ['v4:storm', 'v4:warm', 'v4:cool', 'v4:memory', 'v4:neutral', 'v4:dramatic', 'v4:hopeful',
  /** V4 chooses from the mood */ 'v4:auto'] as const;
export const V4_CAST = ['v4:sam', 'v4:mia', 'v4:alex', 'v4:emma', 'v4:james'] as const;

/** Real 3D: these can be seen from any side. */
export const CAST_3D = ['migo', 'ramon', 'lupita', 'kapitan', 'nanay', 'bunso', 'lolo', 'mateo', 'rosa', 'pepe', 'marino', 'kusinero', 'bosun', 'mira', 'pilar', 'dodong', 'charm', 'kapben'] as const;
/** Flat drawings: these only look right from the front. */
export const CAST_FLAT = ['noa', 'hacker', 'empleyado', 'guwardiya', 'dealer', 'amo', 'nena', 'bata', 'tala', 'kenji', 'buboy', 'kikay'] as const;
export const FACES = ['happy', 'smug', 'shocked', 'sweat', 'angry', 'think', 'laugh', 'sleep', 'sad'] as const;

export type StudioPlace = typeof PLACES[number];
export type StudioProp = typeof PROPS[number];
export type StudioLight = typeof LIGHTS[number];
export type Cast3D = typeof CAST_3D[number];
export type CastFlat = typeof CAST_FLAT[number];
