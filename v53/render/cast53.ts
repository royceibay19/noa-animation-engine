// Per-run cast lookup for the renderer. story.castProfiles is the run's snapshot (written by produce53 into
// story.json); a character missing from it is a hard render error - never a silent default (V4 getCharacter falls
// back to Sam, so the legacy path is only ever reached for the six built-in ids).
import {BUILTINS} from '../characters/builtins.ts';
import type {AnyProfile} from '../characters/schema.ts';
import type {CastEntry} from './Character53';

export type CastProfiles53 = Record<string, {version: number; sha256: string; profile: AnyProfile}>;
/** Explicit wardrobe change: role wears `outfit` from `fromFrame` (inclusive). */
export type Wardrobe53 = {role: string; shot: string; fromFrame: number; outfit: string};

const BUILTIN = Object.fromEntries(BUILTINS.map(b => [b.id, b.profile]));
const cache = new Map<string, CastEntry>();

export function entryAt(story: {castProfiles?: CastProfiles53; wardrobe53?: Wardrobe53[]}, role: string, character: string, frame: number): CastEntry {
  const snap = story.castProfiles?.[character];
  const base = snap?.profile ?? (story.castProfiles ? undefined : BUILTIN[character]);   // older stories (no snapshot): built-ins only
  if (!base) throw new Error(`character "${character}" (role ${role}) is not in this run's cast snapshot - refusing to draw a substitute`);
  if (base.kind !== 'custom' && !BUILTIN[character]) throw new Error(`"${character}" is marked built-in but is not one of ${Object.keys(BUILTIN).join(', ')}`);
  let outfit: string | null = null;
  for (const w of story.wardrobe53 ?? []) if (w.role === role && frame >= w.fromFrame) outfit = w.outfit;
  const key = `${character}|${snap?.sha256 ?? 'builtin'}|${outfit ?? ''}`;   // stable object per look (memoised drawing)
  let e = cache.get(key);
  if (!e) {
    // a wardrobe change is new clothes: the new outfit's own colours, everything else (body, face, hair, accessories) kept
    e = {id: character, profile: outfit && base.kind === 'custom' ? {...base, outfit: {style: outfit}} : base};
    cache.set(key, e);
  }
  return e;
}
