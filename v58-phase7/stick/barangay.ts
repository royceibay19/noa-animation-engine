// The barangay is one long street. x is metres along it. At each place the camera starts close on what is being
// talked about (the subject), then pulls back to show the whole place, then travels to the next one.
import type {Who, Face} from './noa.ts';

type V = [number, number, number];
/** `subject` = what the close-up looks at, measured from the middle of the place. */
export const SPOTS: Record<string, {x: number; sign: string | null; subject: V}> = {
  work: {x: 0, sign: 'GINAGAWANG GUSALI', subject: [.15, 1.25, -1.3]},
  house: {x: 4.5, sign: 'BAHAY NI JUN', subject: [-.35, 1.2, -1.45]},
  street: {x: 9, sign: null, subject: [.1, 1.3, -.5]},                  // the busy street brings its own shop signs
  store: {x: 13.5, sign: 'TINDAHAN NI ALING NENA', subject: [-.45, 1.15, -1.7]},
  booth: {x: 18, sign: 'PERA AGAD! ONLINE LOAN', subject: [.4, 1.25, -1.55]},
  karinderya: {x: 22.5, sign: 'KAINAN NI MANG TONYO', subject: [.45, .85, -1.95]},
  palengke: {x: 27, sign: 'PALENGKE', subject: [-.55, .8, -1.9]},
  sanglaan: {x: 31.5, sign: 'SANGLAAN TIWALA', subject: [.35, 1.0, -2.0]},
  shed: {x: 36, sign: 'SAKAYAN NG JEEP', subject: [-.35, 1.1, -1.7]},
  court: {x: 40.5, sign: 'LIGA NG BARANGAY', subject: [.2, .8, -1.5]},
  hall: {x: 45, sign: 'BARANGAY HALL', subject: [-.4, 1.1, -1.5]},
};
export const ORDER = Object.keys(SPOTS);
export const HALF = 1.7;   // half the width of one place

/** Who stands in each place. x and z are measured from the middle of the place. Nobody is in two places. */
export type Resident = {who: Who; shirt?: string; x: number; z: number; face: Face};
export const PEOPLE_IN: Record<string, Resident[]> = {
  work: [{who: 'jun', x: .15, z: -1.3, face: 'happy'}],
  house: [{who: 'liza', x: -.35, z: -1.45, face: 'worried'}],
  street: [{who: 'noa', x: .1, z: -.5, face: 'happy'}, {who: 'bea', x: -.55, z: -.45, face: 'happy'}],
  store: [{who: 'nena', x: -.45, z: -1.7, face: 'happy'}],
  booth: [{who: 'rico', x: .4, z: -1.55, face: 'happy'}],
  karinderya: [{who: 'man', shirt: '#B5543A', x: -.6, z: -1.8, face: 'happy'}],
  palengke: [{who: 'lola', shirt: '#4F8A5B', x: .65, z: -1.6, face: 'happy'}],
  sanglaan: [{who: 'woman', shirt: '#33658A', x: -.65, z: -1.55, face: 'neutral'}],
  shed: [{who: 'teen', shirt: '#E9C46A', x: -.35, z: -1.7, face: 'neutral'}],
  court: [{who: 'child', shirt: '#7B5EA7', x: -.65, z: -1.55, face: 'happy'}],
  hall: [{who: 'man', shirt: '#EDEAE0', x: -.4, z: -1.5, face: 'neutral'}],
};

const TRAVEL = 1.0, CLOSE = 1.1, PULL = 1.3, WIDE = 1.1, EACH = TRAVEL + CLOSE + PULL + WIDE;
export const TOUR_SECONDS = ORDER.length * EACH - TRAVEL;

type View = {pos: V; look: V};
const wide = (k: string): View => ({pos: [SPOTS[k].x, 1.2, 5.6], look: [SPOTS[k].x, 1.7, -1.5]});
function close(k: string, drift = 0): View {
  const x = SPOTS[k].x + SPOTS[k].subject[0], [, y, z] = SPOTS[k].subject;
  return {pos: [x, y + .08, z + 2.45 - drift], look: [x, y, z]};   // drift: creeps in, so the picture is never frozen
}
const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
const mix = (a: View, b: View, u: number): View => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * u) as V, look: a.look.map((v, i) => v + (b.look[i] - v) * u) as V,
});

export type Shot = View & {spot: string; phase: 'travel' | 'close' | 'pull' | 'wide'};
export function shotAt(t: number): Shot {
  const s = Math.max(0, Math.min(TOUR_SECONDS, t)) + TRAVEL;   // the first place has nothing to travel from
  const i = Math.min(ORDER.length - 1, Math.floor((s - 1e-9) / EACH)), k = ORDER[i], into = s - i * EACH;
  if (into < TRAVEL && i > 0) return {...mix(wide(ORDER[i - 1]), close(k), ease(into / TRAVEL)), spot: k, phase: 'travel'};
  if (into < TRAVEL + CLOSE) return {...close(k, .12 * ease((into - TRAVEL) / CLOSE)), spot: k, phase: 'close'};
  if (into < TRAVEL + CLOSE + PULL) return {...mix(close(k, .12), wide(k), ease((into - TRAVEL - CLOSE) / PULL)), spot: k, phase: 'pull'};
  return {...wide(k), spot: k, phase: 'wide'};
}
