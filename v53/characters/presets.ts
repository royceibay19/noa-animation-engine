// V5.3 role presets: clothing + accessories for a job or family role. A preset never sets skin tone, face, hair,
// body build or presentation - those stay the user's choice, so a role never implies how a person looks.
// Politician / police / doctor etc. are drawn with ordinary friendly faces (expressions come from the story only).
import type {Profile} from './schema.ts';

export type Preset = {label: string; outfit: {male: string; female: string}; accessories: string[]; age: Profile['age']; note: string};
export const PRESETS: Record<string, Preset> = {
  politician: {label: 'Politician', outfit: {male: 'barong', female: 'filipiniana'}, accessories: [], age: 'adult', note: 'formal Filipino attire; no caricature'},
  doctor: {label: 'Doctor', outfit: {male: 'doctor-coat', female: 'doctor-coat'}, accessories: ['stethoscope'], age: 'adult', note: 'white coat + stethoscope'},
  teacher: {label: 'Teacher', outfit: {male: 'polo', female: 'blouse'}, accessories: ['id-lanyard'], age: 'adult', note: 'smart casual + school ID'},
  police: {label: 'Police officer', outfit: {male: 'police-uniform', female: 'police-uniform'}, accessories: ['police-cap'], age: 'adult', note: 'navy uniform, badge, cap'},
  student: {label: 'Student', outfit: {male: 'school-uniform', female: 'school-uniform'}, accessories: ['backpack'], age: 'teen', note: 'school uniform + backpack (child or teen)'},
  worker: {label: 'Worker', outfit: {male: 'work-vest', female: 'work-vest'}, accessories: ['hard-hat'], age: 'adult', note: 'safety vest + hard hat'},
  parent: {label: 'Parent', outfit: {male: 'polo', female: 'cardigan'}, accessories: [], age: 'adult', note: 'everyday clothes'},
};

/** Story role ids (M7 planner + V5.3 role nouns) -> preset used by automatic role-based casting. */
export const ROLE_TO_PRESET: Record<string, string> = {
  candidate: 'politician', politician: 'politician', doctor: 'doctor', teacher: 'teacher', police: 'police',
  student: 'student', worker: 'worker', contractor: 'worker', mother: 'parent', father: 'parent', parent: 'parent',
};
/** Roles that must be cast with a child (automatic casting only picks child characters for them). */
export const CHILD_ONLY_ROLES = new Set(['child']);

/** Apply a preset to a (partial) profile: outfit + accessories (keeps accessories of other slots), suggested age. */
export function applyPreset(p: Partial<Profile>, id: string): Partial<Profile> {
  const pr = PRESETS[id]; if (!pr) throw new Error(`unknown role preset "${id}" (presets: ${Object.keys(PRESETS).join(', ')})`);
  const pres = p.presentation ?? 'female';
  const keep = (p.accessories ?? []).filter(a => !pr.accessories.length || !['police-cap', 'hard-hat', 'cap', 'stethoscope', 'id-lanyard', 'backpack'].includes(a));
  return {...p, age: p.age ?? pr.age, outfit: {style: pr.outfit[pres]}, accessories: [...new Set([...keep, ...pr.accessories])], role: id};
}
