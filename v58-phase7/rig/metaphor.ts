// V5.8 Phase 4D - single source of truth for metaphor-object geometry, used by BOTH the renderer (props4f.tsx) and the obstruction /
// clipping checks (planner4f.ts). If the picture and the check disagree, a label can be clipped while the QC says "pass" (the 4B
// scarcity beat did exactly that), so the formulas live here once.
export type V3 = [number, number, number];

/** Necessities orbiting the SIDES of the head (never across the face): vertical ellipse alternating sides. */
export function orbitItems(t: number, c: V3, close: number) {
  const R = 1.0 - .35 * close, sc = .75 + .45 * close;
  return Array.from({length: 6}, (_, i) => {
    const a = t * .9 + i * Math.PI / 3, side = Math.cos(a) >= 0 ? 1 : -1;
    const x = side * (.36 + .14 * Math.abs(Math.cos(a))), y = Math.sin(a) * .42 * R + .05 + Math.sin(t * 1.3 + i) * .06;
    return {pos: [c[0] + x, c[1] + y, c[2] + .12] as V3, scale: sc, r: .12 * sc, kind: i % 3};
  });
}

/** Half-size (metres, world x / y) of the visible footprint of a visual around its anchor point; the camera must keep all four
 *  corners inside the safe frame (labels, title cards, scales, houses...). y0 = offset of the box centre above the anchor. */
export const EXTENTS: Record<string, {hw: number; hh: number; y0?: number}> = {
  title_card: {hw: .53, hh: .14},
  budget_piles: {hw: .46, hh: .14, y0: .08},
  scale4b: {hw: .42, hh: .36, y0: .34},
  icon_ring: {hw: .72, hh: .3},
  futurehouse: {hw: .3, hh: .32, y0: .3},
  jar: {hw: .11, hh: .16, y0: .15},
  ledger: {hw: .16, hh: .06},
  bill: {hw: .09, hh: .05},
  board: {hw: .145, hh: .11},
  budget_board: {hw: .49, hh: .25},
  wallet4b: {hw: .13, hh: .08},
  parcel: {hw: .1, hh: .07}, bowl: {hw: .09, hh: .05, y0: .04}, signboard: {hw: .5, hh: .29},   // Phase 6
};
