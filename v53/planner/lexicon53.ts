// V5.3 planner vocabulary = the UNCHANGED M7 lexicon + role nouns for the V5.3 role presets. Nothing is removed.
export * from '../../m7/planner/lexicon.ts';
import {ROLE_NOUNS as M7_ROLES} from '../../m7/planner/lexicon.ts';

export const ROLE_NOUNS: Record<string, string> = {
  ...M7_ROLES,
  doctor: 'doctor', doctors: 'doctor', physician: 'doctor',
  teacher: 'teacher', teachers: 'teacher',
  police: 'police', policeman: 'police', policewoman: 'police', cop: 'police', cops: 'police',
  student: 'student', students: 'student', pupil: 'student',
  worker: 'worker', workers: 'worker', laborer: 'worker', labourer: 'worker', builder: 'worker',
  parent: 'parent', parents: 'parent',
};
/** Two-word role names: the second word does not start a second role ("police officer" is one police role). */
export const ROLE_COMPOUNDS = new Set(['police officer', 'police officers', 'school teacher', 'construction worker', 'factory worker']);
/** Role slots beyond the five V4 designs: placeholders that V5.3 casting MUST replace (else an actionable error). */
export const EXTRA_SLOTS = ['slot-6', 'slot-7', 'slot-8', 'slot-9'];
