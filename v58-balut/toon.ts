// The character style for the balut video: a big round white head with a hand-drawn outline, a tall
// pill-shaped body in detailed clothes, long thin limbs, and a face that does the acting.
// Drawing space is 400 x 600. How he moves is in rig.ts.
import {pose as poseAt} from './rig.ts';
import type {Pose, Face, ArmsName} from './rig.ts';
export type {Face};
export type Arms = ArmsName;
export type Who = 'magbabalut' | 'suki' | 'bata';
/** Skin colour on the lit side and the shaded side, so the character belongs to the scene he stands in. */
export type Light = {lit: string; shade: string};
export const DAY: Light = {lit: '#FFFCF4', shade: '#E2D9CF'};
export const NIGHT: Light = {lit: '#FFEBCB', shade: '#ACAEC9'};

const INK = '#33190F';
const line = (d: string, w = 9, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string, w = 8) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const flat = (d: string, fill: string, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const oval = (x: number, y: number, rx: number, ry = rx, fill = INK, w = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const eye = (x: number, y: number, r: number, pupil: number, dx = 0, dy = 0) => oval(x, y, r, r * 1.08, '#fff', 7) + oval(x + dx, y + dy, pupil) + oval(x + dx - pupil * .35, y + dy - pupil * .4, pupil * .32, pupil * .32, '#fff');
const drop = (x: number, y: number, s = 1) => `<path transform="translate(${x},${y}) scale(${s})" d="M0 0 q-18 27 0 37 q20 -6 0 -37 Z" fill="#9FDBF7" stroke="${INK}" stroke-width="5"/>`;
const sparkle = (x: number, y: number, r: number) => shape(`M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r} Z`, '#FFF4A8', 4);
const blush = oval(124, 226, 19, 11, '#E0604A') .replace('/>', ' opacity=".55"/>') + oval(278, 226, 19, 11, '#E0604A').replace('/>', ' opacity=".55"/>');

/** Eyes, brows and mouth, centred on x = 200. Everything is drawn big so it reads on a phone. */
function face(f: Face, blink = false): string {
  const shut = (x: number, y: number, r: number) => line(`M${x - r} ${y} Q${x} ${y + r * .7} ${x + r} ${y}`, 11);
  switch (f) {
    case 'sleep': return line('M120 142 Q150 132 180 144', 10) + line('M222 144 Q252 132 282 142', 10) + shut(154, 180, 28) + shut(248, 180, 28)
      + oval(202, 250, 17, 22, '#4A130F', 7)
      + [[300, 96, 40], [338, 56, 54], [368, 6, 66]].map(([x, y, n]) => `<text x="${x}" y="${y}" font-family="Arial Black, Arial" font-size="${n}" fill="#fff" stroke="${INK}" stroke-width="7" paint-order="stroke">z</text>`).join('');
    case 'smug': return line('M118 146 L186 168', 17) + line('M220 150 Q256 104 296 136', 17)
      + (blink ? shut(156, 184, 26) + shut(248, 180, 28) : oval(156, 188, 25, 17, '#fff', 7) + oval(248, 184, 27, 20, '#fff', 7) + oval(166, 192, 10) + oval(262, 188, 11)
        + line('M130 178 H184', 11) + line('M220 171 H278', 11))
      + shape('M152 232 Q214 252 276 212 Q254 276 200 272 Q164 268 152 232 Z', '#fff') + line('M178 244 V266 M206 244 V270 M234 234 V262', 4)
      + sparkle(296, 218, 24);
    case 'shocked': return line('M112 118 Q146 78 184 106', 14) + line('M218 106 Q256 78 292 118', 14)
      + eye(146, 164, 44, 8) + eye(256, 164, 44, 8)
      + shape('M200 214 C248 214 258 252 248 282 C238 312 162 312 152 282 C142 252 152 214 200 214 Z', '#4A130F') + flat('M168 288 Q200 256 232 288 Q218 302 200 302 Q182 302 168 288 Z', '#E8736A')
      + line('M62 110 L30 88 M56 160 L18 158 M338 110 L370 88 M344 160 L382 158', 10);
    case 'sweat': return line('M118 146 Q152 142 182 112', 13) + line('M220 112 Q250 142 284 146', 13)
      + eye(150, 180, 34, 7, 8, 4) + eye(252, 180, 34, 7, -8, 4)
      + shape('M146 240 Q172 222 200 236 Q228 222 256 240 L250 268 Q226 256 200 266 Q174 256 152 268 Z', '#fff') + line('M150 254 Q175 240 200 251 Q226 240 253 254 M173 233 V262 M200 238 V264 M227 233 V262', 4)
      + line('M176 84 V112 M200 78 V114 M224 84 V112', 6, '#4B6FD1') + drop(312, 116, 1.4) + drop(88, 150, 1) + drop(330, 196, .8);
    case 'angry': return line('M108 122 L188 168', 20) + line('M294 122 L214 168', 20)
      + eye(158, 190, 25, 8, 6, 2) + eye(244, 190, 25, 8, -6, 2)
      + shape('M140 276 Q150 222 201 222 Q252 222 262 276 Q201 256 140 276 Z', '#4A130F') + flat('M164 235 Q201 222 238 235 L236 244 Q201 236 166 244 Z', '#fff')
      + line('M290 80 q14 14 0 28 M326 80 q-14 14 0 28 M294 76 q14 14 28 0 M294 112 q14 -14 28 0', 8, '#D7261E')
      + [[44, 92, 20], [22, 62, 14], [356, 52, 17]].map(([x, y, r]) => oval(x, y, r, r * .8, '#fff', 6)).join('');
    case 'think': return line('M118 154 L184 156', 15) + line('M218 126 Q256 82 294 118', 15)
      + line('M130 186 Q154 174 180 186', 11) + eye(254, 172, 37, 13, 9, -14)
      + line('M166 246 Q184 226 202 244 Q222 262 244 232', 11)
      + `<text x="328" y="72" font-family="Arial Black, Arial" font-size="92" fill="#FFE14D" stroke="${INK}" stroke-width="9" paint-order="stroke">?</text>`;
    case 'laugh': return line('M120 128 Q150 100 180 122', 12) + line('M222 122 Q252 100 282 128', 12)
      + line('M122 184 L160 160 L184 186', 14) + line('M218 186 L242 160 L280 184', 14)
      + shape('M128 204 Q201 218 274 204 Q268 292 201 292 Q134 292 128 204 Z', '#4A130F') + flat('M140 212 Q201 224 262 212 L258 228 Q201 238 144 228 Z', '#fff') + flat('M160 272 Q202 242 244 272 Q226 288 202 288 Q178 288 160 272 Z', '#E8736A')
      + drop(92, 150, 1.1).replace('translate(92,150)', 'translate(92,150) rotate(55)') + drop(310, 150, 1.1).replace('translate(310,150)', 'translate(310,150) rotate(-55)') + blush;
    default: return line('M122 136 Q152 112 182 132', 12) + line('M220 132 Q250 112 280 136', 12)
      + (blink ? shut(154, 178, 28) + shut(248, 178, 28) : eye(154, 178, 28, 16) + eye(248, 178, 28, 16))
      + shape('M148 224 Q201 238 254 224 Q244 278 201 278 Q158 278 148 224 Z', '#4A130F') + flat('M158 230 Q201 240 244 230 L240 244 Q201 252 162 244 Z', '#fff') + blush;
  }
}

const BODY = 'M200 268 C250 268 266 298 268 348 L268 410 C266 442 240 452 200 452 C160 452 134 442 132 410 L132 348 C134 298 150 268 200 268 Z';
const SHADE = flat('M232 276 Q268 296 267 350 L267 410 Q262 440 224 449 Q254 380 232 276 Z', '#000', .24);
const LIT = line('M146 306 Q128 350 138 398', 7, '#FFFFFF55');
const pocket = (x: number, color: string) => shape(`M${x} 338 h40 v32 q-20 10 -40 0 Z`, color, 5) + shape(`M${x - 3} 330 h46 v13 q-23 8 -46 0 Z`, color, 5) + oval(x + 20, 340, 4);
const belt = shape('M126 394 Q200 414 274 394 L272 416 Q200 438 128 416 Z', '#5A3A1E', 6) + shape('M186 402 h28 v26 h-28 Z', '#F2C14E', 5)
  + [140, 232].map(x => shape(`M${x} 400 h28 v34 q-14 6 -28 0 Z`, '#8A6234', 5) + line(`M${x + 3} 412 h22`, 4)).join('');

type Outfit = {torso: string; over: string; hat: string; shorts: string; slipper: string};
const OUTFIT: Record<Who, Outfit> = {
  magbabalut: {shorts: '#6B5A3A', slipper: '#2D6FB5',
    torso: '#2F8F86',
    // camisa with a collar, buttons, two flap pockets and a money belt; a towel over one shoulder
    over: line('M200 296 V392', 5) + [316, 346, 374].map(y => oval(200, y, 5.5, 5.5, '#F2C14E', 3)).join('') + pocket(148, '#2F8F86') + pocket(214, '#2F8F86') + belt
      + shape('M166 280 L200 306 L180 322 L152 290 Z', '#3FA79D', 6) + shape('M234 280 L200 306 L220 322 L248 290 Z', '#3FA79D', 6)
      + shape('M228 274 Q262 272 266 292 L276 372 L240 376 L234 300 Z', '#F4F1E8', 7) + line('M241 356 L274 352 M240 366 L275 362', 5, '#D7261E'),
    // a flat, wide salakot with a band
    hat: shape('M40 108 Q44 84 128 66 Q158 6 200 4 Q242 6 272 66 Q356 84 360 108 Q300 134 200 132 Q100 134 40 108 Z', '#D6A44B', 10)
      + flat('M236 20 Q272 40 276 70 Q350 86 356 108 Q316 122 270 126 Q290 80 236 20 Z', '#7A5017', .45)
      + shape('M128 68 Q200 86 272 68 L276 84 Q200 104 124 84 Z', '#8A3F22', 6)
      + line('M200 6 L168 70 M200 6 L232 70 M128 86 L70 106 M168 96 L146 128 M232 96 L254 128 M272 86 L330 106', 4, '#8A6224') + oval(200, 8, 11, 9, '#8A6224', 6)},
  suki: {shorts: '#33415C', slipper: '#C0392B',
    torso: '#D9483B',
    // striped shirt, a sling bag and its strap
    over: [318, 346, 374].map(y => line(`M134 ${y} Q200 ${y + 20} 266 ${y}`, 11, '#F7E9D0')).join('') + shape('M172 276 Q200 304 228 276', '#A92F25', 6)
      + line('M156 290 L252 404', 12, '#5A3A1E') + shape('M232 390 h48 v42 q-24 10 -48 0 Z', '#8A6234', 6) + line('M236 404 h40', 5) + belt.replace(/#8A6234/g, '#5A3A1E'),
    hat: shape('M90 148 Q80 52 196 48 Q248 28 290 66 Q322 84 312 150 Q290 110 254 104 Q244 128 212 96 Q184 132 150 104 Q140 124 112 112 Q96 126 90 148 Z', '#2A1D19', 9)
      + line('M130 78 Q166 60 196 66 M236 70 Q268 78 284 96', 6, '#6A4C40')},
  bata: {shorts: '#2E4A94', slipper: '#E0A21E',
    torso: '#4B6FD1',
    // jersey with a number
    over: shape('M170 276 Q200 308 230 276', '#2E4A94', 6) + line('M146 300 Q132 340 136 372 M254 300 Q268 340 264 372', 7, '#FFD34E')
      + `<text x="200" y="386" text-anchor="middle" font-family="Arial Black, Arial" font-size="58" fill="#FFD34E" stroke="${INK}" stroke-width="7" paint-order="stroke">7</text>` + belt,
    hat: shape('M100 112 Q106 36 200 38 Q294 36 300 112 Q200 94 100 112 Z', '#E8A81E', 9) + shape('M262 102 Q334 92 366 124 Q316 134 268 118 Z', '#C98A12', 9)
      + flat('M240 48 Q290 66 296 106 Q272 100 252 98 Z', '#000', .2) + oval(200, 40, 11, 8, '#C98A12', 6) + oval(190, 76, 17, 14, '#fff', 5)},
};

export type ToonProps = {who?: Who; face?: Face; arms?: Arms; light?: Light; bob?: number; pose?: Pose};
/** The inside of the drawing (no <svg> tag), so it can also be placed inside a bigger picture. */
export function toonShapes({who = 'magbabalut', face: f = 'happy', arms = 'rest', light = DAY, bob = 0, pose}: ToonProps): string {
  const p = pose ?? {...poseAt([{at: 0, face: f, arms}], 9), bob, blink: false, tilt: 0};
  const c = OUTFIT[who], id = `h-${light.lit.slice(1)}${light.shade.slice(1)}`;
  const mid = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  // an arm: a thin line with a short sleeve, ending in a small round hand with a thumb
  const arm = (from: number[], elbow: number[], hand: number[], side: number) => line(`M${from} Q${elbow} ${hand}`, 13)
    + line(`M${from} L${mid(from, elbow, .34)}`, 30) + line(`M${from} L${mid(from, elbow, .34)}`, 18, c.torso)
    + oval(hand[0] - side * 11, hand[1] - 10, 7, 7, light.lit, 5) + oval(hand[0], hand[1], 15, 15, light.lit, 6);
  const leg = (i: number) => {
    const side = i ? 1 : -1, hip = [200 + side * 28, 438 + p.bob], knee = p.knees[i], [x, y] = p.feet[i];
    return line(`M${hip} Q${knee} ${[x, y - 4]}`, 13)
      + shape(`M${x - 13} ${y - 7} Q${x + side * 36} ${y - 15} ${x + side * 40} ${y + 3} Q${x + side * 8} ${y + 15} ${x - 15} ${y + 6} Z`, c.slipper, 6) + line(`M${x + side * 13} ${y - 9} L${x} ${y} L${x - side * 4} ${y - 9}`, 4);
  };
  const shorts = shape('M138 424 Q200 446 262 424 L256 474 L214 476 L200 454 L186 476 L144 474 Z', c.shorts, 7);
  const defs = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${light.lit}"/><stop offset=".52" stop-color="${light.lit}"/><stop offset="1" stop-color="${light.shade}"/></linearGradient></defs>`;
  // soft light across the body: bright on one side, deep on the other, with a thin lit edge
  const cloth = `<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#200808" stop-opacity="0"/><stop offset="1" stop-color="#200808" stop-opacity=".42"/></linearGradient>`;
  const soft = `<defs>${cloth}</defs><path d="${BODY}" fill="url(#${id}b)"/>` + line('M258 322 Q264 360 262 404', 5, '#FFF4D866');
  const head = `<g transform="rotate(${p.tilt.toFixed(1)} 200 280) translate(200 280) scale(${(1 / p.stretch).toFixed(3)} ${p.stretch.toFixed(3)}) translate(-200 -280)">`
    + `<ellipse cx="200" cy="178" rx="108" ry="102" fill="url(#${id})" stroke="${INK}" stroke-width="10"/>` + line('M112 150 Q118 122 138 106', 8, '#FFF0D888')
    + `<g transform="translate(${(p.look * 26).toFixed(1)} 6) translate(200 196) scale(.84) translate(-200 -196)">${face(p.face, p.blink)}</g>`
    + `<g transform="translate(200 100) scale(.93) translate(-200 -100)">${c.hat}</g></g>`;
  return `${defs}<g transform="rotate(${p.lean.toFixed(1)} 200 562)">${leg(0)}${leg(1)}<g transform="translate(0 ${p.bob.toFixed(1)})">${shorts}${shape(BODY, c.torso, 9)}${SHADE}${LIT}${c.over}${soft}`
    + `${arm([150, 312], p.le, p.lh, -1)}${head}${arm([250, 312], p.re, p.rh, 1)}</g></g>`;
}
export const toonSvg = (p: ToonProps) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${toonShapes(p)}</svg>`;
