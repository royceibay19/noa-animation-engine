// The new character style for the balut video: big white head, thick dark outline, thin stick limbs,
// a small round body with real clothes, and a face that does the acting. Drawing space is 400 x 600.
export type Face = 'happy' | 'smug' | 'shocked' | 'sweat' | 'angry' | 'think' | 'laugh';
export type Arms = 'rest' | 'holdUp' | 'chin' | 'hips' | 'cheer';
export type Who = 'magbabalut' | 'suki' | 'bata';
/** Colour of the light on each side of the character, so he belongs to the scene he stands in. */
export type Light = {lit: string; shade: string};
export const DAY: Light = {lit: '#FFFDF6', shade: '#E4DDD6'};
export const NIGHT: Light = {lit: '#FFE3B4', shade: '#9DA6C9'};

const INK = '#241612';
const line = (d: string, w = 9, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, rx: number, ry = rx, fill = INK) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const ring = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="7"/>`;
const drop = (x: number, y: number) => `<path d="M${x} ${y} q-16 24 0 33 q18 -5 0 -33 Z" fill="#9FD8F5" stroke="${INK}" stroke-width="4"/>`;

/** Eyes, brows and mouth, centred on x = 200. */
function face(f: Face): string {
  switch (f) {
    case 'smug': return line('M135 148 L180 160', 11) + line('M222 150 Q246 132 268 142', 11)
      + line('M140 182 H178', 8) + line('M224 180 H262', 8) + dot(164, 190, 9) + dot(248, 188, 9) + line('M172 230 Q214 244 240 216');
    case 'shocked': return line('M134 128 Q158 110 180 126') + line('M222 126 Q244 110 268 128')
      + ring(158, 178, 23) + ring(244, 178, 23) + dot(158, 178, 6) + dot(244, 178, 6) + dot(201, 238, 15, 20);
    case 'sweat': return line('M134 150 Q158 146 178 134') + line('M224 134 Q244 146 268 150')
      + dot(160, 184, 10, 12) + dot(242, 184, 10, 12) + `<path d="M170 232 Q201 218 234 232 L228 248 Q201 238 176 248 Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` + drop(285, 112);
    case 'angry': return line('M132 138 L184 164', 13) + line('M270 138 L218 164', 13)
      + dot(166, 187, 10, 11) + dot(236, 187, 10, 11) + `<path d="M170 244 Q201 206 234 244 Z" fill="#5A1D18" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
    case 'think': return line('M134 150 H180', 10) + line('M222 134 Q246 118 270 136', 10)
      + ring(158, 182, 17) + ring(244, 178, 17) + dot(164, 174, 7) + dot(250, 170, 7) + line('M184 236 Q196 226 208 236 Q218 244 230 232', 7);
    case 'laugh': return line('M138 182 Q160 160 182 182', 10) + line('M222 182 Q244 160 266 182', 10)
      + `<path d="M160 216 Q201 224 244 216 Q236 266 201 266 Q168 266 160 216 Z" fill="#5A1D18" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M180 254 Q202 238 224 254 Q212 264 200 264 Q188 263 180 254 Z" fill="#E8736A"/>`;
    default: return line('M138 148 Q158 136 178 146') + line('M224 146 Q244 136 264 148')
      + dot(160, 182, 11, 15) + dot(242, 182, 11, 15) + dot(164, 177, 4, 4, '#fff') + dot(246, 177, 4, 4, '#fff') + line('M170 222 Q201 252 234 222');
  }
}

/** Where each hand ends up: [elbow, hand] for the left and right arm. */
const ARMS: Record<Arms, [number[], number[], number[], number[]]> = {
  rest: [[108, 362], [112, 420], [292, 362], [288, 420]],
  holdUp: [[88, 330], [52, 262], [292, 362], [270, 412]],
  chin: [[108, 372], [170, 288], [292, 362], [288, 420]],
  hips: [[96, 352], [152, 388], [304, 352], [248, 388]],
  cheer: [[92, 280], [74, 196], [308, 280], [326, 196]],
};

const CLOTHES: Record<Who, {body: string; trim: string; hat: string}> = {
  magbabalut: {body: '#2F8F86', trim: '#F2C14E',
    // a woven salakot
    hat: `<path d="M52 118 Q200 -52 348 118 Q200 150 52 118 Z" fill="#D2A24C" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>${line('M200 26 L116 120 M200 26 L170 132 M200 26 L232 132 M200 26 L286 120', 5, '#8A6224')}<circle cx="200" cy="28" r="12" fill="#8A6224" stroke="${INK}" stroke-width="6"/>`},
  suki: {body: '#D9483B', trim: '#FFFFFF',
    // short black hair
    hat: `<path d="M94 140 Q96 46 204 52 Q306 50 308 142 Q282 104 250 100 Q234 122 204 96 Q170 130 128 108 Q104 118 94 140 Z" fill="#2A211F" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`},
  bata: {body: '#4B6FD1', trim: '#FFD34E',
    // a cap
    hat: `<path d="M104 112 Q112 44 200 46 Q288 44 296 112 Q200 96 104 112 Z" fill="#E0A21E" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M262 104 Q326 96 352 122 Q312 128 268 118 Z" fill="#E0A21E" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`},
};

export type ToonProps = {who?: Who; face?: Face; arms?: Arms; light?: Light; bob?: number};
/** The inside of the drawing (no <svg> tag), so it can also be placed inside a bigger picture. */
export function toonShapes({who = 'magbabalut', face: f = 'happy', arms = 'rest', light = DAY, bob = 0}: ToonProps): string {
  const c = CLOTHES[who], [le, lh, re, rh] = ARMS[arms], id = `h-${light.lit.slice(1)}${light.shade.slice(1)}`;
  const arm = (from: number[], elbow: number[], hand: number[]) => line(`M${from} Q${elbow} ${hand}`, 15) + dot(hand[0], hand[1], 17);
  const legs = line('M176 420 Q166 490 160 560 L134 566', 15) + line('M224 420 Q234 490 240 560 L266 566', 15);
  const body = `<path d="M158 282 Q200 262 242 282 Q276 350 262 416 Q200 448 138 416 Q124 350 158 282 Z" fill="${c.body}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>`
    + `<path d="M232 292 Q262 350 252 412 Q232 424 212 428 Q244 360 232 292 Z" fill="#000" opacity=".2"/>`
    + line('M200 288 V424', 6, c.trim) + `<rect x="160" y="352" width="30" height="30" rx="5" fill="none" stroke="${c.trim}" stroke-width="6"/>`;
  const head = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="${light.lit}"/><stop offset=".55" stop-color="${light.lit}"/><stop offset="1" stop-color="${light.shade}"/></linearGradient></defs>`
    + `<ellipse cx="200" cy="176" rx="112" ry="108" fill="url(#${id})" stroke="${INK}" stroke-width="12"/>` + face(f) + c.hat;
  return `${legs}<g transform="translate(0,${bob})">${body}${arm([158, 304], le, lh)}${arm([242, 304], re, rh)}${head}</g>`;
}
export const toonSvg = (p: ToonProps) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${toonShapes(p)}</svg>`;
