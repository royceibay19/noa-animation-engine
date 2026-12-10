// The barangay is one long street. x is metres along it; the camera travels sideways between places.
export const SPOTS = {
  work: {x: 0, sign: 'GINAGAWANG GUSALI'},
  house: {x: 4.5, sign: 'BAHAY NI JUN'},
  street: {x: 9, sign: null},                       // the busy street brings its own shop signs
  store: {x: 13.5, sign: 'TINDAHAN NI ALING NENA'},
  booth: {x: 18, sign: 'PERA AGAD! ONLINE LOAN'},
} as const;
export type Spot = keyof typeof SPOTS;
export const HALF = 1.7;   // half the width of one place

const ORDER = Object.keys(SPOTS) as Spot[];
const STAY = 2.4, GO = 1.8;
export const TOUR_SECONDS = ORDER.length * STAY + (ORDER.length - 1) * GO;

/** The tour: stay at a place, glide to the next one (slow start and stop). */
export function tourAt(t: number): {x: number; spot: Spot; moving: boolean} {
  const i = Math.max(0, Math.min(ORDER.length - 1, Math.floor(t / (STAY + GO))));
  const into = t - i * (STAY + GO), from = SPOTS[ORDER[i]].x;
  if (into <= STAY || i === ORDER.length - 1) return {x: from, spot: ORDER[i], moving: false};
  const u = Math.min(1, (into - STAY) / GO), ease = u * u * (3 - 2 * u);
  return {x: from + (SPOTS[ORDER[i + 1]].x - from) * ease, spot: ORDER[i], moving: true};
}
