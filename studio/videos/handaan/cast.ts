// The cast of Ang Huling Handaan: flat 2D people in the drawing style approved with Ang Lata ni Lola (brown skin, thick ink, small quiet eyes, thin black limbs).
// The faces and light come from videos/lata/cast.tsx, copied so the finished Lata and Tahian videos can never change with this film. Drawing space 400 x 600 (moves with lib/rig.ts).
import type {Pose, Face} from '../../lib/rig.ts';

export type Name = 'lola' | 'lolaHanda' | 'apo';
export type Mood = 'warm' | 'day' | 'night';
const INK = '#17121F', LIMB = '#1B1526';

const path = (d: string, fill: string, w = 7, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d: string, w = 6, color = INK, opacity = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, w = 0, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const tear = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x},${y}) rotate(${turn}) scale(${s})" d="M0 0 q-18 28 0 39 q20 -6 0 -39 Z" fill="#8FD6FA" stroke="${INK}" stroke-width="5"/>`;

const HEAD = 'M200 56 C290 56 320 108 318 178 C316 258 276 294 200 294 C124 294 84 258 82 178 C80 108 110 56 200 56 Z';
const BODY = 'M200 278 C254 278 274 316 276 366 L272 438 C270 466 244 474 200 474 C156 474 130 466 128 438 L124 366 C126 316 146 278 200 278 Z';

type Who = {skin: string; blush: string; shirt: string; lips?: string; back?: string; hair: string; body: string; face?: string;
  feet?: 'tsinelas' | 'shoes'; /** Colour of the brows. */ brow?: string; /** A child: large round eyes without heavy lids. */ child?: boolean; /** The lower part of a dress: its colour and what is on it. */ skirt?: [string, string]; /** Worn over everything, under the arms. */ front?: string};
const strands = (list: string[], color: string) => list.map(d => line(d, 4, color, .75)).join('');
const flower = (x: number, y: number, petal: string, heart: string, r = 6) => [0, 1, 2, 3, 4].map(i => oval(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * .72, r * .72, petal)).join('') + oval(x, y, r * .5, r * .5, heart);
const SKIRT = 'M134 436 Q124 480 112 514 Q200 534 288 514 Q276 480 266 436 Z';

// Lola: silver hair parted at the side and rolled low at her neck, pearl earrings, a face that has smiled a lot, no glasses (so nobody takes her for Lola Pilar)
const LOLA = {skin: '#BE8A60', blush: '#C0705C', lips: '#96504A', feet: 'tsinelas' as const, brow: '#8E8D9C',
  back: oval(298, 262, 40, 34, '#C9C8D0', 7) + line('M276 256 Q298 238 320 258 M280 274 Q300 262 318 276', 4, '#8E8D9C'),
  hair: path('M82 206 C60 96 120 42 202 42 C286 42 340 98 320 214 C314 160 292 122 250 104 C214 92 176 84 152 72 C138 112 104 140 82 206 Z', '#DEDDE4')
    + strands(['M108 128 Q124 96 146 82', 'M174 68 Q230 74 274 108', 'M206 58 Q258 66 294 124', 'M226 86 Q276 102 298 146'], '#8E8D9C') + line('M154 76 Q160 64 172 57', 4, '#8E8D9C', .9),
  face: line('M152 122 Q200 111 250 124 M166 137 Q202 130 238 139', 3.5, '#7A4630', .6)
    + line('M120 176 l-16 -6 M120 188 l-18 3 M280 176 l16 -6 M280 188 l18 3', 3, '#7A4630', .7)
    + line('M138 216 q18 10 36 3 M226 219 q18 7 36 -3', 3, '#7A4630', .6) + line('M170 226 Q152 242 156 262 M230 226 Q248 242 244 262', 3.5, '#7A4630', .6)
    + [84, 316].map(x => oval(x, 226, 7, 7, '#FBF6EA', 3)).join('')};
const FLOWERS: [number, number][] = [[150, 340], [250, 338], [140, 392], [262, 390], [156, 470], [240, 474], [204, 500], [132, 506], [268, 506]];
const blossoms = (list: [number, number][]) => list.map(([x, y], i) => flower(x, y, i % 2 ? '#F3E3DC' : '#C9606A', '#E8B84A')).join('');
const DOTS: [number, number][] = [[150, 336], [250, 336], [172, 372], [228, 372], [146, 404], [200, 410], [254, 404], [172, 440], [228, 440]];

const CAST: Record<Name, Who> = {
  // cooking and waiting: a faded sage duster with small flowers, and a flour-sack apron with one patched pocket
  lola: {...LOLA, shirt: '#8FA58C', skirt: ['#8FA58C', blossoms(FLOWERS)],
    body: path('M174 280 Q200 316 226 280 Z', LOLA.skin, 4) + line('M172 282 Q200 322 228 282', 5, '#F3E3DC') + blossoms(FLOWERS),
    front: line('M162 288 L160 352 M238 288 L240 352', 8, '#D9C7A0') + path('M154 350 Q200 360 246 350 L254 492 Q200 506 146 492 Z', '#EADCBC', 6) + line('M154 404 L128 398 M246 404 L272 398', 7, '#D9C7A0')
      + path('M172 414 H228 L224 454 Q200 462 176 454 Z', '#DCC89C', 4) + line('M178 422 H222', 3, '#A88E5C') + oval(170, 382, 10, 6, '#C9A878', 0, .45)},
  // the feast: her one good blouse, wine red with the round dots people wear for luck at New Year, a lace collar and a brooch
  lolaHanda: {...LOLA, shirt: '#8E2F3C', skirt: ['#4A3340', line('M160 452 Q154 486 146 514 M200 452 V522 M240 452 Q246 486 254 514', 4, '#2E1E2A', .7)],
    body: DOTS.map(([x, y]) => oval(x, y, 7.5, 7.5, '#F6EAD2')).join('') + path('M168 278 Q144 304 160 322 Q180 316 200 334 Q220 316 240 322 Q256 304 232 278 Q200 306 168 278 Z', '#F8F0DE', 5)
      + line('M160 312 q8 8 18 2 q10 6 22 10 q12 -4 22 -10 q10 6 18 -2', 3, '#C8B48C') + oval(200, 330, 8, 8, '#E8B84A', 4)},
  // the granddaughter, about eight: a low ponytail with one red ribbon, a yellow travel dress, a small bag across her shoulder
  apo: {skin: '#BE8458', blush: '#D8705E', lips: '#9A4640', feet: 'shoes', child: true, shirt: '#E9B84C', skirt: ['#E9B84C', line('M160 452 Q152 484 142 510 M200 452 V518 M240 452 Q248 484 258 510', 4, '#A8761E', .55) + line('M116 500 Q200 520 284 500', 6, '#FBF1D8')],
    back: path('M300 190 C356 196 360 272 330 326 C312 318 300 292 296 262 Z', '#1C1214') + strands(['M318 214 Q340 256 326 300'], '#6E5860'),
    hair: path('M82 200 C64 94 120 42 202 42 C286 42 338 96 319 204 C312 158 296 128 270 116 Q262 140 246 146 Q246 126 232 116 Q222 142 200 146 Q198 126 184 116 Q170 142 150 146 Q152 128 142 118 C108 134 92 162 82 200 Z', '#1C1214')
      + strands(['M112 106 Q146 66 196 60', 'M222 62 Q278 74 302 128', 'M150 82 Q196 72 244 84'], '#6E5860')
      + path('M306 176 Q340 140 356 160 Q360 186 318 188 Q352 204 340 226 Q318 230 306 192 Z', '#C8323A', 5) + oval(309, 184, 10, 11, '#A8222C', 4),
    body: path('M176 280 Q200 310 224 280 Z', '#BE8458', 4) + path('M172 278 Q150 300 170 318 Q188 318 200 304 Q212 318 230 318 Q250 300 228 278 Q200 306 172 278 Z', '#FBF1D8', 5) + line('M126 440 H274', 9, '#C8323A'),
    front: line('M154 292 Q206 360 262 424', 7, '#7A4A2A') + path('M234 418 h52 q6 24 -2 44 h-48 q-8 -20 -2 -44 Z', '#A8683A', 5) + path('M232 418 h56 q0 20 -28 24 q-28 -4 -28 -24 Z', '#C08048', 4) + oval(260, 442, 5, 5, '#F2C14E', 3)},
};

/** An open mouth with teeth and tongue, as wide as the voice is at this moment; closed between words. */
function speaking(talk: number, lips: string): string {
  if (talk < .12) return line('M180 248 Q200 254 220 248', 6.5, lips);
  const h = 5 + talk * 22, top = 244;
  return `<path d="M172 ${top} Q200 ${top + 5} 228 ${top} Q224 ${top + h} 200 ${top + h} Q176 ${top + h} 172 ${top} Z" fill="#571A1E" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
    + `<path d="M178 ${top + 3} Q200 ${top + 8} 222 ${top + 3} L218 ${top + Math.min(9, h * .4)} Q200 ${top + Math.min(13, h * .5)} 182 ${top + Math.min(9, h * .4)} Z" fill="#fff"/>`
    + (h > 14 ? oval(200, top + h - 5, 13, 4, '#D4606C') : '');
}

/** Small dark eyes under heavy flat lids, short thick brows, and a restrained mouth. */
function faceOf(f: Face, c: Who, blink: boolean, look: number, talk?: number): string {
  const m = (mouth: string) => talk === undefined ? mouth : '';
  // an eye: a dark half-round cut off by its lid; `tilt` drops the outer (+) or inner (-) end of the lid
  const eye = (x: number, tilt = 0, open = 1) => {
    const s = x < 200 ? -1 : 1, y = 188, in_ = y - tilt, out = y + tilt, h = 17 * open, cx = x + look * 6;
    if (c.child && !blink) {
      const ry = open < .8 ? 14 : 17;
      return oval(cx, 187, 13.5, ry, INK) + oval(cx + 4, 181, 4.6, 4.6, '#fff') + oval(cx - 5, 194, 2.4, 2.4, '#fff', 0, .8) + line(`M${x - 17} ${178 - s * tilt} Q${x} ${168 - (open < .8 ? -4 : 0)} ${x + 17} ${178 + s * tilt}`, 5);
    }
    if (blink) return line(`M${x - 16} ${y + 3} Q${x} ${y + 9} ${x + 16} ${y + 3}`, 6.5);
    const l = s < 0 ? out : in_, r = s < 0 ? in_ : out;
    return path(`M${cx - 13} ${l} L${cx + 13} ${r} C${cx + 12} ${r + h} ${cx - 12} ${l + h} ${cx - 13} ${l} Z`, INK, 3) + oval(cx + 4, y + 5, 3.2, 3.2, '#fff')
      + line(`M${x - 19} ${l - 1} L${x + 19} ${r - 1}`, 6.5) + line(`M${x - 15} ${l - 10} Q${x} ${(l + r) / 2 - 15} ${x + 15} ${r - 10}`, 2.5, '#6A3626', .55);
  };
  const eyes = (tilt = 0, open = 1) => eye(158, tilt, open) + eye(242, tilt, open);
  const brows = (a: string, b: string, w = c.child ? 7.5 : 10) => line(a, w, c.brow) + line(b, w, c.brow);
  const teeth = (x0: number, x1: number, y: number, h: number) => path(`M${x0} ${y} Q200 ${y + 7} ${x1} ${y} L${x1 - 7} ${y + h} Q200 ${y + h + 7} ${x0 + 7} ${y + h} Z`, '#fff', 3) + [1, 2, 3].map(i => line(`M${x0 + (x1 - x0) * i / 4} ${y + 4} v${h - 2}`, 2.5)).join('');
  const lips = c.lips ?? INK;
  switch (f) {
    // a warm smile: the grandmother's mouth stays closed, the child's opens a little
    case 'happy': return brows('M138 150 Q158 141 178 149', 'M222 149 Q242 141 262 150') + eyes(1.5, 1)
      + m(c.child ? path('M176 240 Q200 248 224 240 Q220 264 200 264 Q180 264 176 240 Z', '#571A1E', 5) + path('M181 243 Q200 249 219 243 L217 249 Q200 254 183 249 Z', '#fff', 0, 'none')
        : line('M168 241 Q200 266 232 241', 7, lips) + line('M163 236 q3 5 8 6 M237 236 q-3 5 -8 6', 4, '#7A4630', .8));
    case 'laugh': return brows('M138 148 Q158 138 178 148', 'M222 148 Q242 138 262 148') + line('M141 190 Q158 176 175 190 M225 190 Q242 176 259 190', 7.5)
      + m(path('M164 236 Q200 246 236 236 Q232 275 200 276 Q168 275 164 236 Z', '#571A1E', 5) + path('M170 240 Q200 248 230 240 L227 249 Q200 256 173 249 Z', '#fff', 0, 'none') + path('M180 268 Q200 256 222 267 Q202 276 180 268 Z', '#D4606C', 0, 'none'));
    case 'sad': return brows('M138 160 Q160 155 178 143', 'M222 143 Q240 155 262 160') + eyes(4, .85) + m(line('M180 254 Q200 244 220 254', 6, lips));
    case 'shocked': return brows('M134 140 Q156 128 178 138', 'M222 138 Q244 128 266 140', 9) + oval(158, 184, 20, 22, '#fff', 5) + oval(242, 184, 20, 22, '#fff', 5) + oval(158, 186, 7, 8, INK) + oval(242, 186, 7, 8, INK)
      + m(oval(200, 252, 13, 17, '#571A1E', 5));
    case 'sweat': return brows('M138 156 Q160 152 178 142', 'M222 142 Q240 152 262 156') + eyes(3, .9)
      + m(line('M176 252 Q188 244 200 250 Q212 256 224 248', 6, lips)) + tear(290, 100, 1, -10);
    case 'think': return brows('M138 158 H176', 'M224 146 Q244 134 264 148') + eye(158, 0, .6) + eye(242, -1) + m(line('M182 252 Q204 252 226 243', 6.5, lips));
    case 'smug': return brows('M138 154 L178 162', 'M222 154 Q244 138 264 148') + eyes(-3, .7)
      + m(path('M164 244 Q206 250 246 228 Q236 266 204 268 Q174 266 164 244 Z', '#571A1E', 5) + teeth(170, 236, 244, 9));
    case 'sleep': return brows('M140 158 Q158 154 176 158', 'M224 158 Q242 154 260 158', 7) + line('M142 190 Q158 198 174 190 M226 190 Q242 198 258 190', 6) + oval(202, 250, 8, 10, '#571A1E', 4)
      + [[318, 96, 34], [346, 62, 44]].map(([x, y, n]) => `<text x="${x}" y="${y}" font-family="Arial Black, Arial" font-size="${n}" fill="#fff" stroke="${INK}" stroke-width="6" paint-order="stroke">z</text>`).join('');
    default: return brows('M138 156 H176', 'M224 156 H262') + eyes(0, .75) + m(line('M182 250 H218', 6.5, lips));
  }
}

/** The light of the room, baked onto the flat drawing: a shaded side and a warm (or cold) edge on the other. */
const ROOM: Record<Mood, {shade: string; shadeA: number; rim: string; wash: string; washA: number}> = {
  warm: {shade: '#3A1208', shadeA: .56, rim: '#FFC878', wash: '#8A3A10', washA: .16},
  day: {shade: '#3A2038', shadeA: .30, rim: '#FFF0C8', wash: '#FFD080', washA: .04},
  night: {shade: '#1C0C0A', shadeA: .55, rim: '#FFB45A', wash: '#3A2030', washA: .12},
};

export function draw(name: Name, p: Pose, mood: Mood = 'warm', lit: 'left' | 'right' = 'right', talk?: number): string {
  const c = CAST[name], l = ROOM[mood];
  const limb = (d: string, w = 13) => line(d, w, LIMB);
  const leg = (i: number) => {
    const s = i ? 1 : -1, [kx, ky] = p.knees[i], [fx, fy] = p.feet[i];
    const shoe = c.feet === 'tsinelas' ? oval(fx + s * 9, fy - 1, 26, 9, '#3E86B8', 4) + oval(fx + s * 8, fy - 7, 17, 8, LIMB) + line(`M${fx + s * 2} ${fy - 16} L${fx + s * 18} ${fy - 6} L${fx + s * 4} ${fy - 3}`, 4, '#D8443A')
      : path(`M${fx - s * 14} ${fy - 13} Q${fx + s * 30} ${fy - 18} ${fx + s * 32} ${fy + 2} L${fx - s * 14} ${fy + 4} Z`, '#8E2F3C', 5) + line(`M${fx - s * 4} ${fy - 15} L${fx + s * 14} ${fy - 13}`, 5, '#F6EAD2');
    return limb(`M${200 + s * 30} ${456 + p.bob} Q${kx} ${ky} ${fx} ${fy - 6}`) + shoe;
  };
  const arm = (i: number) => {
    const s = i ? 1 : -1, e = i ? p.re : p.le, h = i ? p.rh : p.lh;
    return limb(`M${200 + s * 56} 320 Q${e} ${h}`, 14) + oval(h[0], h[1], 17, 17, LIMB) + oval(h[0] - 5, h[1] - 6, 5, 4, '#6A5A80', 0, .8);
  };
  const skinShape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
  const shading = (id: string, d: string) => `<path d="${d}" fill="url(#${id})"/><g clip-path="url(#clip-${id})"><path d="${d}" fill="none" stroke="${l.rim}" stroke-width="${id === 'b' ? 14 : 20}" opacity="${id === 'b' ? .3 : .5}" transform="translate(${lit === 'right' ? -9 : 9} 3)"/></g><path d="${d}" fill="${l.wash}" opacity="${l.washA}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="8"/>`;
  const gradient = (id: string) => `<linearGradient id="${id}" x1="${lit === 'right' ? 0 : 1}" y1="0" x2="${lit === 'right' ? 1 : 0}" y2=".15"><stop offset="0" stop-color="${l.shade}" stop-opacity="${l.shadeA}"/><stop offset=".45" stop-color="${l.shade}" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>`;
  const ear = (x: number, s: number) => oval(x, 196, 20, 27, c.skin, 7) + line(`M${x + s * 4} 182 q${-s * 14} 8 ${-s * 4} 24`, 4, '#7A4430');
  const defs = `<defs>${gradient('h')}${gradient('b')}<clipPath id="clip-h"><path d="${HEAD}"/></clipPath><clipPath id="clip-b"><path d="${BODY}"/></clipPath></defs>`;
  // the head catches the room's light on top, and its chin shades the shirt
  const volume = `<radialGradient id="lit" cx="${lit === 'right' ? '.66' : '.34'}" cy=".28" r=".75"><stop offset="0" stop-color="${l.rim}" stop-opacity=".34"/><stop offset="1" stop-color="${l.rim}" stop-opacity="0"/></radialGradient><radialGradient id="low" cx=".5" cy="1.12" r=".75"><stop offset="0" stop-color="${l.shade}" stop-opacity=".55"/><stop offset="1" stop-color="${l.shade}" stop-opacity="0"/></radialGradient>`;
  const chin = `<g clip-path="url(#clip-b)"><ellipse cx="200" cy="292" rx="96" ry="40" fill="${l.shade}" opacity=".38"/></g>`;
  const head = `<g transform="rotate(${p.tilt.toFixed(1)} 200 290)">${c.back ?? ''}${ear(84, -1)}${ear(316, 1)}${skinShape(HEAD, c.skin)}${shading('h', HEAD)}<path d="${HEAD}" fill="url(#lit)"/><path d="${HEAD}" fill="url(#low)"/>`
    + oval(132, 224, 21, 12, c.blush, 0, .38) + oval(268, 224, 21, 12, c.blush, 0, .38)
    + line('M196 204 Q214 222 194 226', 5, '#6A3626') + faceOf(p.face, c, p.blink, p.look, talk) + (talk === undefined ? '' : speaking(talk, c.lips ?? INK)) + (c.face ?? '') + c.hair
    + `<path d="${HEAD}" fill="${l.wash}" opacity="${l.washA}"/></g>`;
  // the dress hangs from the waist; it folds short over the lap when she sits
  const seated = p.knees[0][0] < 130, hang = seated ? 'translate(0 218) scale(1 .5)' : '';
  const skirt = c.skirt ? `<g transform="${hang}"><clipPath id="clip-s"><path d="${SKIRT}"/></clipPath>${skinShape(SKIRT, c.skirt[0])}<g clip-path="url(#clip-s)">${c.skirt[1]}</g><path d="${SKIRT}" fill="url(#b)"/><path d="${SKIRT}" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></g>` : '';
  const body = skirt + skinShape(BODY, c.shirt) + `<g clip-path="url(#clip-b)">${c.body}</g>` + shading('b', BODY) + chin + line('M146 402 q14 10 30 6 M250 372 q-12 10 -28 8', 3.5, INK, .45) + (c.front ?? '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 400 600">${defs}<defs>${volume}</defs><g transform="rotate(${p.lean.toFixed(1)} 200 562)">${leg(0)}${leg(1)}`
    + `<g transform="translate(0 ${p.bob.toFixed(1)})">${body}${head}${arm(0)}${arm(1)}</g></g></svg>`;
}
