// A simple picture for each kind of sign, drawn on a 100x100 square. All invented: no real brands.
export type Shape = {d: string; fill?: string; stroke?: string; width?: number};
const INK = '#2A1A12';
const circle = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

export const LOGOS = {
  store: [   // shopping basket
    {d: 'M32 48 Q34 20 50 20 Q66 20 68 48', stroke: INK, width: 7},
    {d: 'M16 46 H84 L74 82 H26 Z', fill: '#E0912F', stroke: INK, width: 5},
    {d: 'M38 55 V73 M50 55 V73 M62 55 V73', stroke: INK, width: 5},
  ],
  food: [   // steaming bowl and spoon
    {d: 'M36 40 Q28 30 36 20 M52 40 Q44 28 52 16', stroke: '#7A8A93', width: 6},
    {d: 'M14 50 H74 Q70 82 44 82 Q18 82 14 50 Z', fill: '#C0392B', stroke: INK, width: 5},
    {d: 'M72 46 L88 20', stroke: INK, width: 7},
    {d: circle(88, 20, 7), fill: INK},
  ],
  tire: [
    {d: circle(50, 50, 36), fill: '#222222'},
    {d: circle(50, 50, 20), fill: '#C9D1D6', stroke: INK, width: 4},
    {d: circle(50, 50, 6), fill: INK},
    {d: 'M50 30 V70 M30 50 H70', stroke: INK, width: 4},
  ],
  phone: [   // phone with signal waves
    {d: 'M26 18 H56 Q62 18 62 24 V80 Q62 86 56 86 H26 Q20 86 20 80 V24 Q20 18 26 18 Z', fill: '#2F77C4', stroke: INK, width: 5},
    {d: 'M27 28 H55 V68 H27 Z', fill: '#CFE8F5'},
    {d: circle(41, 77, 4), fill: '#FFFFFF'},
    {d: 'M70 36 Q78 46 70 56 M78 26 Q92 46 78 66', stroke: '#2F7D3B', width: 7},
  ],
  jeep: [
    {d: 'M12 36 H70 L88 52 V68 H12 Z', fill: '#C0392B', stroke: INK, width: 5},
    {d: 'M20 42 H36 V52 H20 Z M44 42 H60 V52 H44 Z', fill: '#CFE8F5'},
    {d: 'M12 30 H72', stroke: '#E0A20F', width: 9},
    {d: `${circle(29, 70, 10)} ${circle(69, 70, 10)}`, fill: INK},
  ],
  fishball: [   // balls on a stick
    {d: 'M18 86 L80 20', stroke: '#8B5A2B', width: 7},
    {d: circle(40, 62, 13), fill: '#F6C453', stroke: INK, width: 4},
    {d: circle(55, 46, 13), fill: '#F08C1E', stroke: INK, width: 4},
    {d: circle(70, 30, 13), fill: '#F6C453', stroke: INK, width: 4},
  ],
  fiesta: [   // star with confetti
    {d: 'M50 14 L60 40 L88 41 L66 58 L74 85 L50 69 L26 85 L34 58 L12 41 L40 40 Z', fill: '#F1C40F', stroke: INK, width: 5},
    {d: circle(16, 20, 5), fill: '#E74C3C'},
    {d: circle(84, 18, 5), fill: '#3498DB'},
    {d: circle(50, 92, 5), fill: '#2ECC71'},
  ],
  vote: [   // ballot going into a box
    {d: 'M34 14 H66 V54 H34 Z', fill: '#FFFFFF', stroke: INK, width: 4},
    {d: 'M40 32 L48 40 L61 24', stroke: '#2F7D3B', width: 7},
    {d: 'M16 54 H84 V84 H16 Z', fill: '#2F77C4', stroke: INK, width: 5},
    {d: 'M28 54 H72', stroke: INK, width: 7},
  ],
  office: [   // building with columns
    {d: 'M50 14 L88 36 H12 Z', fill: '#E0C078', stroke: INK, width: 5},
    {d: 'M24 42 V72 M41 42 V72 M59 42 V72 M76 42 V72', stroke: INK, width: 8},
    {d: 'M12 76 H88 V86 H12 Z', fill: '#E0C078', stroke: INK, width: 5},
  ],
  ticket: [   // queue number stub
    {d: 'M14 30 H86 V42 Q76 50 86 58 V70 H14 V58 Q24 50 14 42 Z', fill: '#F6C453', stroke: INK, width: 5},
    {d: 'M34 44 H66 M34 56 H56', stroke: INK, width: 6},
  ],
  hardhat: [
    {d: 'M20 64 Q20 28 50 28 Q80 28 80 64 Z', fill: '#F1C40F', stroke: INK, width: 5},
    {d: 'M42 30 V52 M58 30 V52', stroke: INK, width: 5},
    {d: 'M10 64 H90 V76 H10 Z', fill: '#F1C40F', stroke: INK, width: 5},
  ],
  house: [
    {d: 'M12 48 L50 16 L88 48 Z', fill: '#C0392B', stroke: INK, width: 5},
    {d: 'M22 48 H78 V86 H22 Z', fill: '#F4D06F', stroke: INK, width: 5},
    {d: 'M42 86 V62 H58 V86 Z', fill: '#7A4A2A', stroke: INK, width: 4},
  ],
  tag: [   // price tag
    {d: 'M16 18 H52 L86 52 L52 86 L16 50 Z', fill: '#2ECC71', stroke: INK, width: 5},
    {d: circle(32, 34, 7), fill: '#FFFFFF', stroke: INK, width: 4},
    {d: 'M46 50 L62 66 M56 42 L68 54', stroke: INK, width: 5},
  ],
  coin: [   // peso coin
    {d: circle(50, 50, 38), fill: '#F6C453', stroke: INK, width: 5},
    {d: 'M40 74 V28 H54 Q68 28 68 40 Q68 52 54 52 H40', stroke: INK, width: 7},
    {d: 'M30 36 H74 M30 45 H74', stroke: INK, width: 4},
  ],
  fish: [
    {d: 'M14 50 Q38 20 66 50 Q38 80 14 50 Z', fill: '#5DADE2', stroke: INK, width: 5},
    {d: 'M66 50 L88 32 V68 Z', fill: '#5DADE2', stroke: INK, width: 5},
    {d: circle(30, 45, 4), fill: INK},
  ],
  ring: [
    {d: circle(50, 60, 24), stroke: '#E0A20F', width: 11},
    {d: 'M36 26 H64 L72 36 L50 52 L28 36 Z', fill: '#7FD4F0', stroke: INK, width: 4},
  ],
  ball: [   // basketball
    {d: circle(50, 50, 36), fill: '#E67E22', stroke: INK, width: 5},
    {d: 'M50 14 V86 M14 50 H86 M24 24 Q46 50 24 76 M76 24 Q54 50 76 76', stroke: INK, width: 4},
  ],
} satisfies Record<string, Shape[]>;
export type LogoId = keyof typeof LOGOS;

const RULES: [RegExp, LogoId][] = [
  [/SARI-SARI/, 'store'], [/KARINDERYA/, 'food'], [/VULCANIZ/, 'tire'], [/E-LOAD/, 'phone'], [/CUBAO|QUIAPO/, 'jeep'],
  [/FISHBALL/, 'fishball'], [/PIYESTA/, 'fiesta'], [/VOTE/, 'vote'], [/PUBLIC SERVICE/, 'office'], [/NOW SERVING/, 'ticket'],
  [/KAINAN/, 'food'], [/PALENGKE/, 'fish'], [/SANGLAAN/, 'ring'], [/SAKAYAN/, 'jeep'], [/LIGA/, 'ball'], [/BARANGAY HALL/, 'office'],
  [/GUSALI/, 'hardhat'], [/BAHAY/, 'house'], [/TINDAHAN/, 'tag'], [/LOAN/, 'coin'],
];
export const logoFor = (text: string): LogoId | null => RULES.find(([re]) => re.test(text.toUpperCase()))?.[1] ?? null;
