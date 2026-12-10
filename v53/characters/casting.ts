// V5.3 casting: which registry character plays each story role. Order of precedence (first match wins):
//   1. manual   --cast="ROLE=CHARACTER,..." (id, name or id@version) - always wins, validated
//   2. name     a story name that is also a character name in the registry ("Maria" -> the character named Maria)
//   3. role     automatic role-based casting: the story role's preset (doctor, teacher, police, ...) matched against
//               the casting pool (selection.json, or every approved custom character) - deterministic (sorted by id)
//   4. planner  the M7 planner's built-in V4 design (unchanged V5.2 behaviour)
// One character per role and one role per character. Noa is the narrator: her role cannot be recast and she is
// never cast into another role. Unknown characters and roles are actionable errors - nothing silently becomes Sam.
import {listAll, resolve, selection, CharacterError, DEFAULT_DIR} from './registry.ts';
import type {Resolved} from './registry.ts';
import {ROLE_TO_PRESET, CHILD_ONLY_ROLES} from './presets.ts';
import {OUTFITS} from './schema.ts';

export type CastPick = {role: string; character: string; version: number; source: 'manual' | 'name' | 'role' | 'planner'; why: string};
export type Wardrobe = {role: string; shot: string; outfit: string};
export type CastResult = {cast: CastPick[]; profiles: Record<string, Resolved>; wardrobe: Wardrobe[]; decisions: string[]; warnings: string[]; errors: string[]};

/** "maria=c-maria, the clerk = Dr Reyes@2" -> {maria: 'c-maria', clerk: 'Dr Reyes@2'} (role keys lower-case). */
export function parseCastArg(s: string): {map: Record<string, string>; errors: string[]} {
  const map: Record<string, string> = {}, errors: string[] = [];
  if (!s || !s.trim()) return {map, errors};
  for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^([^=]+)=(.+)$/);
    if (!m) {errors.push(`--cast entry "${part}" must look like ROLE=CHARACTER (e.g. clerk=dr-reyes)`); continue;}
    const role = m[1].trim().toLowerCase().replace(/^the\s+/, ''), ch = m[2].trim();
    if (map[role]) errors.push(`--cast names role "${role}" twice`);
    map[role] = ch;
  }
  return {map, errors};
}
/** "maria@P05=filipiniana,..." explicit wardrobe changes from a shot on. */
export function parseWardrobeArg(s: string): {list: Wardrobe[]; errors: string[]} {
  const list: Wardrobe[] = [], errors: string[] = [];
  if (!s || !s.trim()) return {list, errors};
  for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^([^@=]+)@([A-Za-z0-9]+)=([a-z-]+)$/);
    if (!m) {errors.push(`--wardrobe entry "${part}" must look like ROLE@SHOT=OUTFIT (e.g. maria@P05=filipiniana)`); continue;}
    list.push({role: m[1].trim().toLowerCase(), shot: m[2].toUpperCase(), outfit: m[3]});
  }
  return {list, errors};
}

export function castStory(input: {plannerCast: {role: string; character: string}[]; names: string[]; shots: string[]; manual?: Record<string, string>; auto?: boolean; allowDraft?: boolean; wardrobe?: Wardrobe[]; designs: readonly string[]; dir?: string}): CastResult {
  const dir = input.dir ?? DEFAULT_DIR, out: CastResult = {cast: [], profiles: {}, wardrobe: [], decisions: [], warnings: [], errors: []};
  let all;
  try {all = listAll(dir);} catch (e) {out.errors.push((e as Error).message); return out;}
  const roles = input.plannerCast.map(c => c.role), names = new Set(input.names.map(n => n.toLowerCase()));
  const used = new Map<string, string>();   // character id -> role
  const take = (role: string, r: Resolved, source: CastPick['source'], why: string) => {
    if (used.has(r.id)) {out.errors.push(`${r.name} (${r.id}) cannot play both "${used.get(r.id)}" and "${role}" - one character per role`); return;}
    used.set(r.id, role); out.profiles[r.id] = r; out.cast.push({role, character: r.id, version: r.version, source, why});
  };
  // 1. manual
  const manual = input.manual ?? {};
  const failed = new Set<string>();   // a manual pick that failed is never auto-filled (the run stops on the error)
  for (const [role, ref] of Object.entries(manual)) {
    if (!roles.includes(role)) {out.errors.push(`--cast: this story has no role "${role}". Roles in this story: ${roles.join(', ')}`); continue;}
    if (role === 'noa') {out.errors.push('--cast: "noa" is the narrator role and is always Noa'); continue;}
    let r: Resolved;
    try {r = resolve(ref, dir, all);} catch (e) {out.errors.push(`--cast ${role}=${ref}: ${(e as Error).message}`); failed.add(role); continue;}
    if (r.id === 'noa') {failed.add(role); out.errors.push(`--cast ${role}=${ref}: Noa is the narrator and cannot play "${role}"`); continue;}
    if (CHILD_ONLY_ROLES.has(role) && r.profile.kind === 'custom' && r.profile.age !== 'child') out.warnings.push(`role "${role}" is a child in the story but ${r.name} is ${r.profile.age} (your explicit choice is kept)`);
    take(role, r, 'manual', `--cast ${role}=${ref}`);
  }
  // 2-4 for the rest, in story order
  const pool = (() => {
    const sel = (() => {try {return selection(dir);} catch (e) {out.errors.push((e as Error).message); return [];}})();
    const custom = all.filter(e => !e.builtin);
    const ids = sel.length ? sel : custom.filter(e => e.versions.at(-1)!.approval).map(e => e.id);
    return ids.map(id => {try {return resolve(id, dir, all);} catch (e) {out.errors.push(`selection.json: ${(e as Error).message}`); return null;}}).filter((x): x is Resolved => !!x).sort((a, b) => a.id.localeCompare(b.id));
  })();
  if (input.auto !== false) out.decisions.push(`casting pool (${pool.length ? (selection(dir).length ? 'selection.json' : 'all approved custom characters') : 'empty'}): ${pool.map(p => p.id).join(', ') || 'none'}`);
  for (const pc of input.plannerCast) {
    const role = pc.role;
    if (out.cast.some(c => c.role === role) || failed.has(role)) continue;
    if (role === 'noa') {take(role, resolve('noa', dir, all), 'planner', 'narrator'); continue;}
    // 2. a story name that is a registry character name
    if (names.has(role)) {
      const byName = all.find(e => !e.builtin && e.name.toLowerCase() === role) ?? null;
      if (byName) {take(role, resolve(byName.id, dir, all), 'name', `story name "${role}" = registry character ${byName.name}`); continue;}
    }
    // 3. role-based
    if (input.auto !== false && !names.has(role)) {
      const preset = ROLE_TO_PRESET[role];
      const fit = pool.filter(p => !used.has(p.id) && p.profile.kind === 'custom' && (CHILD_ONLY_ROLES.has(role) ? p.profile.age === 'child' : preset ? p.profile.role === preset && (role !== 'student' || ['child', 'teen'].includes(p.profile.age)) : false));
      if (fit.length) {take(role, fit[0], 'role', `role "${role}" -> preset ${preset ?? 'child'} -> ${fit[0].name}${fit.length > 1 ? ` (first by id of ${fit.map(f => f.id).join(', ')})` : ''}`); continue;}
      if (preset) out.decisions.push(`role "${role}" (preset ${preset}): no matching character in the pool - using the planner's V4 design`);
    }
    // 4. planner's built-in design (re-assigned if a manual pick already took it)
    let d = pc.character;
    if (/^slot-\d+$/.test(d)) {out.errors.push(`role "${role}": this story has more roles than the five built-in V4 designs and no character matched it. Cast it with --cast=${role}=<character>${ROLE_TO_PRESET[role] ? ` or create a character with --preset=${ROLE_TO_PRESET[role]}` : ''} (make-characters-v53.cmd list)`); continue;}
    if (used.has(d)) {
      const free = input.designs.filter(x => x !== 'noa' && !used.has(x) && !input.plannerCast.some(c => c.character === x && c.role !== role && !out.cast.some(k => k.role === c.role)));
      if (!free.length) {out.errors.push(`no free design left for role "${role}" (its design ${d} was cast manually elsewhere); cast "${role}" with --cast`); continue;}
      out.decisions.push(`role "${role}": planner design ${d} is taken by a manual pick, using ${free[0]}`); d = free[0];
    }
    try {take(role, resolve(d, dir, all), 'planner', 'M7 planner assignment (built-in V4 design)');} catch (e) {out.errors.push((e as Error).message);}
  }
  // approval of custom versions
  for (const c of out.cast) {
    const r = out.profiles[c.character];
    if (!r.approved) (input.allowDraft ? out.warnings : out.errors).push(`${r.name} (${r.id}) v${r.version} is not approved${input.allowDraft ? ' (allowed by --allow-draft-characters: review before publishing)' : `: preview it and approve it (make-characters-v53.cmd preview ${r.id}, then approve ${r.id} --by="your name"), or pass --allow-draft-characters for a test render`}`);
  }
  // explicit wardrobe changes
  for (const w of input.wardrobe ?? []) {
    const c = out.cast.find(x => x.role === w.role);
    if (!c) {out.errors.push(`--wardrobe: no role "${w.role}" (roles: ${roles.join(', ')})`); continue;}
    if (out.profiles[c.character].profile.kind !== 'custom') {out.errors.push(`--wardrobe: ${c.character} is a built-in design with a fixed outfit; cast a custom character to change clothes`); continue;}
    if (!input.shots.includes(w.shot)) {out.errors.push(`--wardrobe: no shot ${w.shot} (shots: ${input.shots.join(', ')})`); continue;}
    if (!OUTFITS[w.outfit]) {out.errors.push(`--wardrobe: unknown outfit "${w.outfit}" (outfits: ${Object.keys(OUTFITS).join(', ')})`); continue;}
    out.wardrobe.push(w); out.decisions.push(`wardrobe change (explicit): ${w.role} wears ${w.outfit} from shot ${w.shot}`);
  }
  return out;
}
export {CharacterError};
