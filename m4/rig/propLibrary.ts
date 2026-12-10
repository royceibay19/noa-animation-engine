// M4 prop library (DATA ONLY): how any prop id behaves and looks, independent of story.
import type {V3} from './performer.ts';

export type PropSpec = {
  kind: string;                              // sound kind (grab_<kind>, place_<kind>, give_<kind>)
  visual: string;                            // renderer key
  carry: 'chest' | 'side' | 'none';          // pose a holding hand keeps between actions
  holdOffset: V3;                            // offset from the hand socket
  anchor: string[];                          // preferred anchor types to rest on, in order
  multiple?: number;                         // e.g. a "coin" prop for counting spawns a small pile
  text?: boolean;                            // visual shows the plan's state text (signs, billboards)
beside?: boolean;                          // large standing object: placed beside its user, never in front
};

export const PROPS: Record<string, PropSpec> = {
  envelope: {kind: 'paper', visual: 'envelope', carry: 'chest', holdOffset: [0, .02, .03], anchor: ['table', 'counter']},
  money: {kind: 'paper', visual: 'money', carry: 'chest', holdOffset: [0, .02, .03], anchor: ['table', 'counter']},
  coin: {kind: 'coin', visual: 'coin', carry: 'none', holdOffset: [0, -.01, .02], anchor: ['table', 'counter'], multiple: 4},
  wallet: {kind: 'paper', visual: 'wallet', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['table']},
  rice_container: {kind: 'utensil', visual: 'rice_container', carry: 'none', holdOffset: [0, -.1, .03], anchor: ['table']},
  ladle: {kind: 'utensil', visual: 'ladle', carry: 'chest', holdOffset: [0, -.05, .03], anchor: ['table']},
  plate: {kind: 'plate', visual: 'plate', carry: 'chest', holdOffset: [0, -.03, .03], anchor: ['table']},
  wall_calendar: {kind: 'paper', visual: 'wall_calendar', carry: 'none', holdOffset: [0, 0, 0], anchor: ['wall']},
  bag: {kind: 'bag', visual: 'paper_bag', carry: 'side', holdOffset: [0, -.03, .03], anchor: ['ground']},
  bucket: {kind: 'bucket', visual: 'bucket', carry: 'side', holdOffset: [0, -.02, .05], anchor: ['ground']},
  billboard: {kind: 'sign', visual: 'billboard', carry: 'none', holdOffset: [0, 0, 0], anchor: ['billboard'], text: true},
  signboard_blank: {kind: 'sign', visual: 'signboard', carry: 'none', holdOffset: [0, 0, 0], anchor: ['sign'], text: true},
  survey_stakes: {kind: 'wood', visual: 'survey_stakes', carry: 'none', holdOffset: [0, 0, 0], anchor: ['ground']},
  clock: {kind: 'generic', visual: 'alarm_clock', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['nightstand', 'table']},
  mirror: {kind: 'generic', visual: 'standing_mirror', carry: 'none', holdOffset: [0, 0, 0], anchor: ['ground'], beside: true},
  permit_form: {kind: 'paper', visual: 'paper_sheet', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['counter', 'table']},
  phone: {kind: 'generic', visual: 'phone', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['table']},
  book: {kind: 'paper', visual: 'book', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['table']},
};

/** Spec for a prop id; unknown ids get a labeled placeholder (reported by the stager, never silent). */
export function propSpec(id: string): {spec: PropSpec; known: boolean} {
  const s = PROPS[id];
  return s ? {spec: s, known: true} : {spec: {kind: 'generic', visual: 'placeholder', carry: 'chest', holdOffset: [0, 0, .03], anchor: ['table', 'counter', 'ground']}, known: false};
}
