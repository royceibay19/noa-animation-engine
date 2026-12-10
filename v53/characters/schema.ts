// V5.3 character profile schema: options, natural palettes, validation. Pure data (runs in Node and in the render bundle).
// A profile is a versioned description of ONE character's look. Rendering: v53/render/Character53.tsx.
// Three kinds:
//   noa-original  Noa's fixed hand-drawn design (V4 Noa2D). Not editable, not duplicable: drawn by the unchanged M3 code.
//   v4-legacy     The five approved V4 cast designs (sam, mia, alex, emma, james). Read-only; drawn by the unchanged M3 code.
//   custom        Created with the V5.3 creator; drawn by the V5.3 2D renderer from the options below.

export const SCHEMA_VERSION = 1;

export const PRESENTATIONS = ['male', 'female'] as const;
export const AGES = ['child', 'teen', 'adult', 'elderly'] as const;
export const BUILDS = ['slim', 'average', 'muscular', 'heavy'] as const;
export const STATURES = ['short', 'average', 'tall'] as const;
export const HEADS = ['round', 'oval', 'square', 'heart'] as const;
export const EYES = ['round', 'sleepy'] as const;
export const HAIR_STYLES = ['short', 'long', 'curly', 'straight', 'bald'] as const;

/** Natural human skin tones only (light to deep). The V4 tones are included with their exact values. */
export const SKIN_TONES: Record<string, string> = {
  'fair': '#F6DCC6', 'v4-fair': '#FFF5E8', 'light': '#F2D1B7', 'light-medium': '#E3B58D', 'medium': '#CF9C73',
  'tan': '#B98058', 'morena': '#A36F4C', 'brown': '#81543C', 'deep': '#62402D', 'deepest': '#4A2F22',
};
/** Natural hair colours (plus grey / white for older characters). */
export const HAIR_COLORS: Record<string, string> = {
  'black': '#262323', 'dark-brown': '#51372D', 'brown': '#805437', 'light-brown': '#9A6B45', 'auburn': '#6E3B2B',
  'grey': '#A6A6A6', 'silver': '#D9D6D0',
};
/** Named clothing colours (any #RRGGBB is also accepted for clothing). */
export const CLOTHING_COLORS: Record<string, string> = {
  'navy': '#2F3E5C', 'slate': '#4B6587', 'sky': '#8CB4D0', 'olive': '#71815C', 'forest': '#3F6B4E', 'teal': '#3D7C7A',
  'maroon': '#7E3A43', 'rose': '#A66D83', 'mustard': '#C9A25B', 'ochre': '#BA8352', 'rust': '#A9573A', 'cream': '#F2EAD6',
  'white': '#F7F5EF', 'charcoal': '#30343D', 'grey': '#8A8C90', 'khaki': '#C8B68A', 'lavender': '#9D8FB8', 'red': '#B74444',
};

export type OutfitDef = {group: 'casual' | 'formal' | 'traditional' | 'uniform'; label: string; color: string; trim: string; note?: string; v4?: string; fixedColors?: boolean};
/** Clothing. v4: drawn by the unchanged V4 WardrobeSystem. Others are V5.3 drawings in the same flat ink style. */
export const OUTFITS: Record<string, OutfitDef> = {
  'tshirt': {group: 'casual', label: 'T-shirt', color: '#4B6587', trim: '#E9DFCA', v4: 'tshirt'},
  'hoodie': {group: 'casual', label: 'Hoodie', color: '#71815C', trim: '#59694B', v4: 'hoodie'},
  'cardigan': {group: 'casual', label: 'Cardigan', color: '#D6C1A0', trim: '#806047', v4: 'cardigan'},
  'polo': {group: 'casual', label: 'Polo shirt', color: '#3D7C7A', trim: '#F2EAD6'},
  'dress': {group: 'casual', label: 'Casual dress', color: '#A66D83', trim: '#F2EAD6'},
  'business': {group: 'formal', label: 'Business suit', color: '#30343D', trim: '#444A55', v4: 'business'},
  'blouse': {group: 'formal', label: 'Formal blouse', color: '#F2EAD6', trim: '#7E3A43'},
  'barong': {group: 'traditional', label: 'Barong Tagalog', color: '#F1EAD2', trim: '#B9AB86', note: 'sheer embroidered formal shirt worn untucked'},
  'filipiniana': {group: 'traditional', label: 'Filipiniana (butterfly sleeves)', color: '#E9C9CF', trim: '#F7F1E6', note: 'terno-style bodice with stiff butterfly sleeves'},
  'baro-saya': {group: 'traditional', label: "Baro't saya", color: '#F4EEDF', trim: '#8C3B3B', note: 'light blouse with a folded panuelo shawl'},
  'school-uniform': {group: 'uniform', label: 'School uniform', color: '#F5F2E9', trim: '#2F3E5C', v4: 'student'},
  'doctor-coat': {group: 'uniform', label: "Doctor's white coat", color: '#F7F7F4', trim: '#8CB4D0'},
  'police-uniform': {group: 'uniform', label: 'Police uniform', color: '#2F3E5C', trim: '#C9A25B'},
  'work-vest': {group: 'uniform', label: 'Safety vest (worker)', color: '#4B6587', trim: '#F08A24'},
};

export type AccessoryDef = {slot: 'head' | 'eyes' | 'tie' | 'chest' | 'ears' | 'wrist' | 'back'; label: string};
export const ACCESSORIES: Record<string, AccessoryDef> = {
  'glasses': {slot: 'eyes', label: 'Glasses (V4 style)'},
  'round-glasses': {slot: 'eyes', label: 'Round glasses'},
  'cap': {slot: 'head', label: 'Cap'},
  'police-cap': {slot: 'head', label: 'Police cap'},
  'hard-hat': {slot: 'head', label: 'Hard hat'},
  'necktie': {slot: 'tie', label: 'Necktie'},
  'stethoscope': {slot: 'chest', label: 'Stethoscope'},
  'id-lanyard': {slot: 'chest', label: 'ID lanyard'},
  'earrings': {slot: 'ears', label: 'Stud earrings'},
  'watch': {slot: 'wrist', label: 'Wristwatch'},
  'backpack': {slot: 'back', label: 'Backpack straps'},
};

/** Drawing / rig numbers per option. height = drawing scale (<= 1: the 400x600 drawing must not clip),
 *  worldScale = actor scale in the 3D scene (V4/M4: adults .8, children .62). headScale enlarges the head
 *  around the neck (children); QC uses it for the face radius. */
export const AGE_BODY: Record<string, {worldScale: number; headScale: number}> = {
  child: {worldScale: .62, headScale: 1.1}, teen: {worldScale: .72, headScale: 1.04}, adult: {worldScale: .8, headScale: 1}, elderly: {worldScale: .8, headScale: 1},
};
export const STATURE_HEIGHT: Record<string, number> = {short: .88, average: .94, tall: 1};
/** Drawing-height factor per age: larger child / teen heads must still fit inside the 400x600 drawing (no clipping). */
export const AGE_HEIGHT: Record<string, number> = {child: .94, teen: .97, adult: 1, elderly: .97};
/** torso width factor (drawing only, around the body centre line), limb stroke, hand radius. */
export const BUILD_BODY: Record<string, {torso: number; limb: number; hand: number}> = {
  slim: {torso: .9, limb: 5, hand: 13}, average: {torso: 1, limb: 6, hand: 14}, muscular: {torso: 1.12, limb: 8, hand: 15}, heavy: {torso: 1.22, limb: 7.5, hand: 15},
};

export type Profile = {
  kind: 'custom';
  presentation: typeof PRESENTATIONS[number]; age: typeof AGES[number]; build: typeof BUILDS[number]; stature: typeof STATURES[number];
  skin: string; head: typeof HEADS[number]; eyes: typeof EYES[number];
  hair: {style: typeof HAIR_STYLES[number]; color: string};
  outfit: {style: string; color?: string; trim?: string};
  accessories: string[];
  role?: string | null;   // role preset id (used by automatic casting)
};
export type LegacyProfile = {kind: 'v4-legacy'; legacy: {name: string; skin: string; hairColor: string; shirt: string; hair: string; head: string; eyes: string; glasses: boolean; height: number; outfit?: string; trimColor?: string; jerseyNumber?: string}; role?: null};
export type NoaProfile = {kind: 'noa-original'; role?: null};
export type AnyProfile = Profile | LegacyProfile | NoaProfile;

const HEX = /^#[0-9A-Fa-f]{6}$/;
const keys = (o: object) => Object.keys(o).join(', ');
const oneOf = (v: unknown, list: readonly string[]) => typeof v === 'string' && list.includes(v);

/** Resolve a colour given as a palette name or #RRGGBB (clothing only accepts hex). */
export const clothingHex = (c: string | undefined, fallback: string) => !c ? fallback : HEX.test(c) ? c.toUpperCase() : (CLOTHING_COLORS[c] ?? fallback);

/** Validate a custom profile. Returns actionable messages (empty = valid). Unknown fields are errors (typos). */
export function validateProfile(p: unknown, presets: Record<string, unknown> = {}): string[] {
  const e: string[] = [];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['profile must be a JSON object'];
  const q = p as Record<string, any>;
  if (q.kind !== 'custom') return [`kind must be "custom" (got ${JSON.stringify(q.kind)}); Noa and the V4 cast are built in and read-only`];
  const allowed = ['kind', 'presentation', 'age', 'build', 'stature', 'skin', 'head', 'eyes', 'hair', 'outfit', 'accessories', 'role'];
  for (const k of Object.keys(q)) if (!allowed.includes(k)) e.push(`unknown field "${k}" (allowed: ${allowed.join(', ')})`);
  const chk = (k: string, list: readonly string[]) => {if (!oneOf(q[k], list)) e.push(`${k} must be one of ${list.join(', ')} (got ${JSON.stringify(q[k])})`);};
  chk('presentation', PRESENTATIONS); chk('age', AGES); chk('build', BUILDS); chk('stature', STATURES); chk('head', HEADS); chk('eyes', EYES);
  if (!SKIN_TONES[q.skin]) e.push(`skin must be a natural tone: ${keys(SKIN_TONES)} (got ${JSON.stringify(q.skin)})`);
  if (!q.hair || typeof q.hair !== 'object') e.push('hair must be {"style": ..., "color": ...}');
  else {
    for (const k of Object.keys(q.hair)) if (!['style', 'color'].includes(k)) e.push(`unknown hair field "${k}"`);
    if (!oneOf(q.hair.style, HAIR_STYLES)) e.push(`hair.style must be one of ${HAIR_STYLES.join(', ')} (got ${JSON.stringify(q.hair.style)})`);
    if (q.hair.style !== 'bald' && !HAIR_COLORS[q.hair.color]) e.push(`hair.color must be one of ${keys(HAIR_COLORS)} (got ${JSON.stringify(q.hair.color)})`);
    if (q.hair.style === 'bald' && q.hair.color !== undefined && !HAIR_COLORS[q.hair.color]) e.push(`hair.color must be one of ${keys(HAIR_COLORS)} or omitted for bald`);
  }
  if (!q.outfit || typeof q.outfit !== 'object') e.push('outfit must be {"style": ..., "color"?: ..., "trim"?: ...}');
  else {
    for (const k of Object.keys(q.outfit)) if (!['style', 'color', 'trim'].includes(k)) e.push(`unknown outfit field "${k}"`);
    if (!OUTFITS[q.outfit.style]) e.push(`outfit.style must be one of ${keys(OUTFITS)} (got ${JSON.stringify(q.outfit.style)})`);
    for (const k of ['color', 'trim']) if (q.outfit[k] !== undefined && !(typeof q.outfit[k] === 'string' && (HEX.test(q.outfit[k]) || CLOTHING_COLORS[q.outfit[k]])))
      e.push(`outfit.${k} must be #RRGGBB or one of ${keys(CLOTHING_COLORS)} (got ${JSON.stringify(q.outfit[k])})`);
  }
  if (!Array.isArray(q.accessories)) e.push('accessories must be a list (use [] for none)');
  else {
    const slots = new Map<string, string>();
    for (const a of q.accessories) {
      if (!ACCESSORIES[a]) {e.push(`unknown accessory ${JSON.stringify(a)} (allowed: ${keys(ACCESSORIES)})`); continue;}
      const s = ACCESSORIES[a].slot;
      if (slots.has(s)) e.push(`accessories "${slots.get(s)}" and "${a}" both use the ${s} slot - choose one`);
      slots.set(s, a);
    }
  }
  if (q.role !== undefined && q.role !== null && !(typeof q.role === 'string' && presets[q.role])) e.push(`role must be one of ${keys(presets)} or null (got ${JSON.stringify(q.role)})`);
  return e;
}

/** Numbers the stage / QC / renderer need for a profile. Legacy + Noa keep their V4 numbers exactly. */
export function bodyOf(p: AnyProfile): {height: number; worldScale: number | null; headScale: number; torso: number} {
  if (p.kind === 'noa-original') return {height: 1, worldScale: null, headScale: 1, torso: 1};
  if (p.kind === 'v4-legacy') return {height: p.legacy.height, worldScale: null, headScale: 1, torso: 1};   // null: M4 role rule (child roles .62, else .8)
  return {height: STATURE_HEIGHT[p.stature] * AGE_HEIGHT[p.age], worldScale: AGE_BODY[p.age].worldScale, headScale: AGE_BODY[p.age].headScale, torso: BUILD_BODY[p.build].torso};
}
