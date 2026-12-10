// Built-in characters (read-only). Values are EXACT copies of V4 noa-engine @ v4.2.1:
//   SAM  -> src/characters/noa/Noa2D.tsx (export const SAM)
//   mia / alex / emma / james -> src/characters/core/CharacterRegistry.ts (createCharacter(name, seed, custom))
// For the V4 cast the drawing is NOT taken from these numbers: the renderer calls the unchanged V4 getCharacter()
// through M3's RigSvg, so they draw exactly as before. These copies only serve the Node side (listing, heights,
// casting) and are checked against the V4 source text by v53/tests/v53.test.ts.
import type {AnyProfile} from './schema.ts';

export type Builtin = {id: string; name: string; version: 1; profile: AnyProfile; approval: {at: string; by: string}};
const V4 = {at: '2026-11-26T00:00:00.000Z', by: 'V4 approved design (v4.2.1)'};
const legacy = (id: string, name: string, l: Record<string, unknown>): Builtin => ({id, name, version: 1, approval: V4, profile: {kind: 'v4-legacy', legacy: {name, ...l} as never, role: null}});

export const BUILTINS: Builtin[] = [
  {id: 'noa', name: 'Noa', version: 1, approval: V4, profile: {kind: 'noa-original', role: null}},
  legacy('sam', 'Sam', {skin: '#E3B58D', hairColor: '#262323', shirt: '#71815C', hair: 'short', head: 'oval', eyes: 'round', glasses: true, height: 0.92}),
  legacy('mia', 'Mia', {skin: '#F2D1B7', hair: 'long', hairColor: '#51372D', head: 'round', eyes: 'round', shirt: '#A66D83', glasses: false, height: 0.90}),
  legacy('alex', 'Alex', {skin: '#B98058', hair: 'curly', hairColor: '#262323', head: 'square', eyes: 'round', shirt: '#BA8352', glasses: false, height: 1.0}),
  legacy('emma', 'Emma', {skin: '#E3B58D', hair: 'long', hairColor: '#805437', head: 'oval', eyes: 'sleepy', shirt: '#A66D83', glasses: true, height: 0.85}),
  legacy('james', 'James', {skin: '#81543C', hair: 'bald', hairColor: '#262323', head: 'square', eyes: 'round', shirt: '#303746', glasses: true, height: 0.98}),
];
export const BUILTIN_IDS = BUILTINS.map(b => b.id);
