// V5.4 planner vocabulary = the UNCHANGED V5.3 lexicon (which is M7 + V5.3 roles) + the V5.4 location families.
// Nothing is removed from V5.3; places that V5.4 can now draw leave the unsupported list.
export * from '../../v53/planner/lexicon53.ts';
import {LOCATION_CUES as V53_LOCATIONS, ROLE_NOUNS as V53_ROLES} from '../../v53/planner/lexicon53.ts';
/** V5.3 role nouns + people of the new settings (cast from the V4 designs / pool like any other role). */
export const ROLE_NOUNS: Record<string, string> = {...V53_ROLES, vendor: 'vendor', vendors: 'vendor', storekeeper: 'vendor', shopkeeper: 'vendor', nurse: 'nurse', nurses: 'nurse', patient: 'patient', voter: 'voter', voters: 'voter'};

export type LocationCue = {key: string; id: string; layout: string; cues: Record<string, number>; describe: string;
  /** role nouns / verbs / objects that make this family the natural setting even without a place word */
  context?: {roles?: string[]; words?: Record<string, number>}};
export const LOCATION_CUES54: LocationCue[] = [
  ...V53_LOCATIONS.map(l => ({...l})),
  {key: 'sari_sari_store/default', id: 'sari_sari_store', layout: 'default', describe: 'neighbourhood sari-sari store window with a counter',
    cues: {store: 2, shop: 2, 'sari-sari': 4, sarisari: 4, tindahan: 4, storekeeper: 3, shopkeeper: 3}, context: {words: {buy: 1.5, buys: 1.5, bought: 1.5, sells: 1, sold: 1, snacks: 1.5, credit: 1, utang: 2, softdrink: 1}}},
  {key: 'market/default', id: 'market', layout: 'default', describe: 'open-air wet and dry market aisle',
    cues: {market: 4, palengke: 4, stall: 3, stalls: 3, vendor: 3, vendors: 3}, context: {words: {vegetables: 1.5, fish: 1.5, fruit: 1, fruits: 1, prices: 1, haggles: 2}}},
  {key: 'classroom/default', id: 'classroom', layout: 'default', describe: 'public-school classroom with a blackboard and armchairs',
    cues: {classroom: 4, school: 3, class: 2, blackboard: 3, chalkboard: 3, lesson: 2}, context: {roles: ['teacher', 'student'], words: {teaches: 2, taught: 2, homework: 1.5, exam: 1.5, grades: 1}}},
  {key: 'hospital_ward/default', id: 'hospital_ward', layout: 'default', describe: 'public hospital ward with beds and privacy curtains',
    cues: {hospital: 4, ward: 3, clinic: 3, nurse: 2, nurses: 2, patient: 2, patients: 2, bed: 0}, context: {roles: ['doctor'], words: {medicine: 1.5, sick: 1.5, fever: 1.5, treated: 1, admitted: 2}}},
  {key: 'polling_area/default', id: 'polling_area', layout: 'default', describe: 'school room used as a voting area',
    cues: {precinct: 4, polling: 4, ballot: 3, ballots: 3, election: 1}, context: {words: {voted: 2, votes: 1, vote: 1, line: .5, queue: 1}}},
  {key: 'flood_control_site/default', id: 'flood_control_site', layout: 'default', describe: 'unfinished flood-control wall at a riverbank (construction site)',
    cues: {barrier: 3, floodwall: 4, dike: 3, seawall: 4, construction: 3, stakes: 2, 'flood-control': 3, unfinished: 2}, context: {roles: ['worker'], words: {hammered: 1.5, built: 1, finished: 1, contractor: 1}}},
  {key: 'flood_control_site/bridge', id: 'flood_control_site', layout: 'bridge', describe: 'unfinished bridge at a river crossing (construction site)',
    cues: {bridge: 3, piers: 3, span: 2}, context: {words: {finished: 1.5, built: 1, unfinished: 2, opens: 1}}},
];
/** Places V5.4 still cannot draw (a story set there stops with an error; nothing is substituted). */
export const UNSUPPORTED_PLACES54 = /^(church|mall|airport|beach|forest|mountain|farm|ship|boat|train|restaurant|hotel|prison|jail|court|courtroom|stadium|factory|mine|space|moon|park|jungle|desert)$/;
/** Words that mean the place / thing is NOT there (absent / missing / never made). */
export const ABSENCE = /^(no|without|never|missing|lacks|lack|lacking|unfinished|abandoned)$/;
