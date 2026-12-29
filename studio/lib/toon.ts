// The characters of the heist video (same drawing style as the balut video, new cast): a big round white head with a hand-drawn outline, a tall
// pill-shaped body in detailed clothes, long thin limbs, and a face that does the acting.
// Drawing space is 400 x 600. How he moves is in rig.ts.
import {pose as poseAt} from './rig.ts';
import type {Pose, Face, ArmsName} from './rig.ts';
export type {Face};
export type Arms = ArmsName;
export type Who = 'noa' | 'hacker' | 'empleyado' | 'guwardiya' | 'dealer' | 'amo' | 'nena' | 'bata' | 'tala' | 'kenji' | 'buboy' | 'kikay' | 'migo' | 'ramon' | 'lupita' | 'kapitan' | 'nanay' | 'bunso' | 'lolo' | 'mateo' | 'rosa' | 'pepe' | 'marino' | 'kusinero' | 'bosun' | 'mira' | 'pilar' | 'dodong' | 'charm' | 'kapben';
/** Extra things a character can have on. */
export type Wear = 'shades' | 'vest' | 'chain' | 'mustache' | 'headphones';
/** Skin colour on the lit side and the shaded side, so the character belongs to the scene he stands in. */
export type Light = {lit: string; shade: string};
export const DAY: Light = {lit: '#FFFCF4', shade: '#E2D9CF'};
export const NIGHT: Light = {lit: '#FFEBCB', shade: '#ACAEC9'};
/** Late sun: warm on one side, violet on the other. */
export const GOLDEN: Light = {lit: '#FFEFD6', shade: '#C9A6B8'};

const INK = '#33190F';
const line = (d: string, w = 9, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string, w = 8) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const flat = (d: string, fill: string, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const oval = (x: number, y: number, rx: number, ry = rx, fill = INK, w = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const eye = (x: number, y: number, r: number, pupil: number, dx = 0, dy = 0) => oval(x, y, r, r * 1.08, '#fff', 7) + oval(x + dx, y + dy, pupil) + oval(x + dx - pupil * .35, y + dy - pupil * .4, pupil * .32, pupil * .32, '#fff');
/** A tear or sweat drop, tip at (x, y). */
const drop = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x},${y}) rotate(${turn}) scale(${s})" d="M0 0 q-18 27 0 37 q20 -6 0 -37 Z" fill="#9FDBF7" stroke="${INK}" stroke-width="5"/>`;
/** Where each face has drops: [x, y, size, turn in degrees]. */
export type Tear = [number, number, number, number];
const TEARS: Partial<Record<Face, Tear[]>> = {sweat: [[312, 116, 1.4, 0], [88, 150, 1, 0], [330, 196, .8, 0]], laugh: [[92, 150, 1.1, 55], [310, 150, 1.1, -55]], tear: [[262, 212, 1, 0]], weep: [[140, 212, 1, 0], [262, 212, 1, 0]]};
const drops = (f: Face) => (TEARS[f] ?? []).map(t => drop(...t)).join('');
const sparkle = (x: number, y: number, r: number) => shape(`M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r} Z`, '#FFF4A8', 4);
const blush = oval(124, 226, 19, 11, '#E0604A') .replace('/>', ' opacity=".55"/>') + oval(278, 226, 19, 11, '#E0604A').replace('/>', ' opacity=".55"/>');

/** Eyes, brows and mouth, centred on x = 200. Everything is drawn big so it reads on a phone. */
function face(f: Face, blink = false, wet = true): string {
  const shut = (x: number, y: number, r: number) => line(`M${x - r} ${y} Q${x} ${y + r * .7} ${x + r} ${y}`, 11);
  switch (f) {
    case 'sleep': return line('M120 142 Q150 132 180 144', 10) + line('M222 144 Q252 132 282 142', 10) + shut(154, 180, 28) + shut(248, 180, 28)
      + oval(202, 250, 17, 22, '#4A130F', 7)
      + [[300, 96, 40], [338, 56, 54], [368, 6, 66]].map(([x, y, n]) => `<text x="${x}" y="${y}" font-family="Arial Black, Arial" font-size="${n}" fill="#fff" stroke="${INK}" stroke-width="7" paint-order="stroke">z</text>`).join('');
    case 'tear': case 'weep': case 'sad': return line('M116 142 Q152 138 182 116', 12) + line('M220 116 Q250 138 286 142', 12)
      + (blink ? shut(154, 186, 26) + shut(248, 186, 26) : eye(154, 188, 27, 13, 0, 7) + eye(248, 188, 27, 13, 0, 7))
      + line(f === 'weep' ? 'M164 244 Q201 276 240 244' : 'M168 260 Q201 234 236 260', 11) + (wet ? drops(f) : '');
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
      + line('M176 84 V112 M200 78 V114 M224 84 V112', 6, '#4B6FD1') + (wet ? drops(f) : '');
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
      + (wet ? drops(f) : '') + blush;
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
const OUTFIT = {} as Record<Who, Outfit>;
Object.assign(OUTFIT, {
  noa: {shorts: '#2E3A5C', slipper: '#C0392B',
    torso: '#E8912A',
    // an open orange jacket over a white shirt
    over: shape('M176 278 L200 286 L224 278 L214 424 L186 424 Z', '#F7F2E6', 6) + line('M176 280 L188 424 M224 280 L212 424', 6)
      + pocket(142, '#E8912A') + pocket(220, '#E8912A') + shape('M168 278 L190 318 L150 300 Z', '#FFB04A', 6) + shape('M232 278 L210 318 L250 300 Z', '#FFB04A', 6) + belt,
    hat: shape('M94 142 Q84 58 168 48 Q160 14 214 10 Q196 28 204 46 Q300 44 308 144 Q282 96 236 100 Q210 70 176 102 Q130 92 94 142 Z', '#6B3F1E', 9)
      + line('M130 76 Q160 60 190 64 M232 68 Q268 78 284 100', 6, '#A8703C')},
  hacker: {shorts: '#1D2030', slipper: '#3D4260',
    torso: '#343A56',
    // a dark hoodie with its strings and a front pocket
    over: line('M184 292 L178 352 M216 292 L222 352', 5, '#C9D0F0') + oval(178, 356, 5, 8, '#C9D0F0') + oval(222, 356, 5, 8, '#C9D0F0')
      + shape('M150 374 H250 L262 426 H138 Z', '#2A2F48', 6) + shape('M160 274 Q200 316 240 274', '#242940', 7),
    hat: shape('M74 206 Q58 30 200 28 Q342 30 326 206 Q304 190 296 142 Q272 84 200 82 Q128 84 104 142 Q96 190 74 206 Z', '#3A4060', 10)
      + flat('M250 52 Q326 94 318 196 Q304 180 298 142 Q286 88 250 52 Z', '#000', .3) + line('M118 112 Q160 62 224 62', 6, '#7C86B8')},
  empleyado: {shorts: '#3B3F4A', slipper: '#26262C',
    torso: '#D8E6F4',
    // office polo with a red tie and an ID card
    over: shape('M188 290 L212 290 L220 380 L200 402 L180 380 Z', '#C0392B', 6) + shape('M168 276 L200 296 L184 314 L156 288 Z', '#fff', 6) + shape('M232 276 L200 296 L216 314 L244 288 Z', '#fff', 6)
      + shape('M228 340 h34 v40 h-34 Z', '#fff', 5) + oval(245, 354, 7, 7, '#7A8CB0') + line('M234 370 h22', 4) + belt,
    hat: shape('M96 134 Q92 52 200 48 Q308 52 304 134 Q282 92 240 92 L150 96 Q112 104 96 134 Z', '#241A18', 9) + line('M150 66 Q196 54 250 68', 6, '#6A5048')
      // glasses
      + `<g transform="translate(0 14)" fill="none" stroke="${INK}" stroke-width="8"><circle cx="158" cy="178" r="40"/><circle cx="244" cy="178" r="40"/><path d="M198 174 q3 -8 6 0 M118 172 L96 160 M284 172 L306 160"/></g>`},
  guwardiya: {shorts: '#27324A', slipper: '#1B1B20',
    torso: '#5E6E8E',
    over: line('M200 292 V398', 5) + [316, 346, 374].map(y => oval(200, y, 5.5, 5.5, '#F2C14E', 3)).join('') + pocket(148, '#5E6E8E') + pocket(214, '#5E6E8E') + belt
      + sparkle(240, 322, 15),
    hat: shape('M96 106 Q104 34 200 32 Q296 34 304 106 Q200 88 96 106 Z', '#2C3A5A', 9) + shape('M104 106 Q200 86 296 106 Q282 130 200 126 Q118 130 104 106 Z', '#161C2C', 8) + oval(200, 66, 16, 16, '#F2C14E', 5)},
  // a casino dealer: white shirt, red vest, black bow tie, slicked hair
  dealer: {shorts: '#17171C', slipper: '#101014',
    torso: '#F4F1E8',
    over: shape('M136 330 L182 292 L196 424 L134 418 Z', '#A8202A', 6) + shape('M264 330 L218 292 L204 424 L266 418 Z', '#A8202A', 6) + [352, 380].map(y => oval(200, y, 5, 5, '#F2C14E', 3)).join('')
      + shape('M200 292 L170 278 L170 308 Z', '#17171C', 5) + shape('M200 292 L230 278 L230 308 Z', '#17171C', 5) + oval(200, 293, 8, 8, '#17171C', 4),
    hat: shape('M96 138 Q86 50 200 46 Q322 50 306 144 Q286 86 214 88 Q150 70 96 138 Z', '#17120F', 9) + line('M140 72 Q196 48 262 70', 7, '#6A5A50')},
  // Aling Nena: grey curly hair in a bun, glasses, a yellow flowered blouse and a green apron
  nena: {shorts: '#6A4A8A', slipper: '#C0498A',
    torso: '#F7C63A',
    over: [[158, 312], [242, 318], [150, 366], [252, 372], [200, 292]].map(([x, y]) => [0, 1, 2, 3, 4].map(i => oval(x + Math.cos(i * 1.257) * 9, y + Math.sin(i * 1.257) * 9, 6, 6, '#fff')).join('') + oval(x, y, 5, 5, '#E8537A')).join('')
      + shape('M166 332 H234 L252 440 Q200 456 148 440 Z', '#2FA58A', 6) + line('M172 332 L168 280 M228 332 L232 280', 8, '#2FA58A') + shape('M178 378 h44 v30 q-22 10 -44 0 Z', '#37BD9E', 5),
    hat: [[104, 108, 30], [136, 72, 34], [182, 56, 34], [228, 58, 34], [270, 78, 33], [298, 114, 28], [94, 146, 24], [308, 150, 24]].map(([x, y, r]) => oval(x, y, r, r * .92, '#C9CCD4', 7)).join('')
      + oval(200, 26, 36, 30, '#C9CCD4', 8) + line('M180 18 Q200 6 220 20 M120 96 q14 -16 32 -10 M196 64 q16 -12 34 0 M266 96 q16 -6 24 12', 5, '#8E93A0')
      + `<g transform="translate(0 14)" fill="none" stroke="#7A3A2A" stroke-width="7"><circle cx="158" cy="178" r="40"/><circle cx="244" cy="178" r="40"/><path d="M198 174 q3 -8 6 0 M118 172 L96 160 M284 172 L306 160"/></g>`},
  // a school girl: pigtails with ribbons, white blouse, blue skirt
  bata: {shorts: '#2A4A9A', slipper: '#1E1E26',
    torso: '#F7F7F2',
    over: shape('M168 276 L200 298 L184 316 L154 290 Z', '#fff', 6) + shape('M232 276 L200 298 L216 316 L246 290 Z', '#fff', 6) + shape('M200 298 L186 340 L200 332 L214 340 Z', '#2A4A9A', 5)
      + shape('M222 344 h30 v26 q-15 8 -30 0 Z', '#E8463A', 5) + shape('M136 386 Q200 404 264 386 L282 450 Q200 474 118 450 Z', '#2A4A9A', 7) + line('M170 398 L160 454 M200 402 V462 M230 398 L240 454', 5),
    hat: [74, 326].map(x => oval(x, 176, 34, 46, '#2A1A14', 8)).join('') + [88, 312].map(x => oval(x, 130, 15, 12, '#E8463A', 6)).join('')
      + shape('M92 150 Q84 48 200 44 Q316 48 308 150 Q290 100 236 96 Q216 118 184 98 Q130 90 92 150 Z', '#2A1A14', 9) + line('M140 74 Q196 52 258 72', 6, '#7A584A')},
  // the big boss of the bank: dark suit, gold tie, thin grey hair
  amo: {shorts: '#262A36', slipper: '#16161C',
    torso: '#2F3546',
    over: shape('M170 276 L200 340 L230 276 L214 272 L186 272 Z', '#F7F4EC', 6) + shape('M192 290 L208 290 L214 360 L200 380 L186 360 Z', '#E0A830', 5) + line('M168 278 L196 352 L172 332 M232 278 L204 352 L228 332', 6) + [378, 404].map(y => oval(200, y, 5, 5, '#C8CCD8', 3)).join(''),
    hat: shape('M96 150 Q82 96 122 74 Q128 108 114 156 Z', '#B8BCC4', 8) + shape('M304 150 Q318 96 278 74 Q272 108 286 156 Z', '#B8BCC4', 8) + line('M160 80 Q200 62 244 82', 6, '#8A8E96')},
});

// The halo-halo cast.
// Tala, the young host: long black hair tied to one side with a coral band, teal blouse, denim skirt
Object.assign(OUTFIT, {
  tala: {shorts: '#35507A', slipper: '#E06A4A',
    torso: '#1F9C94',
    over: shape('M168 276 Q200 312 232 276 L220 272 L180 272 Z', '#FFF3DE', 6) + [[160, 346], [236, 332], [176, 380], [232, 376]].map(([x, y]) => oval(x, y, 7, 7, '#F6C445', 3)).join('')
      + shape('M134 392 Q200 410 266 392 L280 452 Q200 472 120 452 Z', '#3F63A0', 7) + line('M200 408 V458', 5),
    hat: shape('M306 108 Q372 130 356 214 Q346 268 376 306 Q322 302 312 244 Q300 190 312 150 Z', '#1D130F', 9)
      + shape('M92 190 Q70 54 200 40 Q334 48 308 176 Q300 116 250 94 Q206 138 118 128 Q96 150 92 190 Z', '#1D130F', 9)
      + oval(316, 116, 19, 24, '#F26B4E', 6) + line('M136 72 Q196 46 262 70', 6, '#6A4A40')},
  // the mongo-ya vendor: indigo work coat tied with a sash, a white cloth round the head
  kenji: {shorts: '#4A4038', slipper: '#8A6234',
    torso: '#2D3E73',
    over: line('M172 278 L224 394 M228 278 L198 338', 15, '#EDE6D4') + line('M172 278 L224 394 M228 278 L198 338', 5, '#B8AE96')
      + shape('M130 390 H270 L268 418 H132 Z', '#C9B58A', 6) + shape('M214 416 l22 40 h-18 l-18 -40 Z', '#C9B58A', 5),
    hat: shape('M100 132 Q96 46 200 42 Q304 46 300 132 Q266 74 200 80 Q134 74 100 132 Z', '#16100E', 9)
      + shape('M94 120 Q200 82 306 120 L302 146 Q200 112 98 146 Z', '#F7F4EC', 8) + shape('M300 126 L346 108 L338 136 L352 160 L304 144 Z', '#F7F4EC', 7)},
  // a small boy: red cap worn sideways, striped shirt
  buboy: {shorts: '#5A7A3A', slipper: '#2A6AC8',
    torso: '#F6C445',
    over: [316, 352, 388].map(y => line(`M136 ${y} Q200 ${y + 18} 264 ${y}`, 14, '#2A6AC8')).join('') + shape('M172 276 Q200 300 228 276 L216 272 L184 272 Z', '#E8463A', 5),
    hat: shape('M98 146 L112 108 L132 124 L140 92 L164 112 Z', '#231812', 8)
      + shape('M106 116 Q108 36 206 34 Q300 40 300 118 Q200 84 106 116 Z', '#E0402F', 9) + shape('M284 92 Q354 80 376 112 Q330 128 292 120 Z', '#B82E22', 8) + oval(204, 38, 14, 10, '#B82E22', 5)},
  // a small girl: two round buns with yellow clips, pink dress
  kikay: {shorts: '#D45A86', slipper: '#7A3AA0',
    torso: '#F490B4',
    over: shape('M170 276 Q200 306 230 276 L218 272 L182 272 Z', '#fff', 6) + shape('M134 390 Q200 408 266 390 L290 456 Q200 480 110 456 Z', '#F490B4', 7)
      + line('M134 390 Q200 408 266 390', 10, '#fff') + sparkle(228, 344, 16),
    hat: [96, 304].map(x => oval(x, 78, 40, 38, '#3A1E14', 8)).join('')
      + shape('M92 160 Q86 54 200 48 Q314 54 308 160 Q286 96 222 98 Q206 122 186 96 Q116 94 92 160 Z', '#3A1E14', 9) + [112, 288].map(x => oval(x, 104, 17, 13, '#F6C445', 6)).join('')},
});

// The champorado cast.
// Migo, a boy just out of bed: spiky bed hair, green pyjamas with white dots
Object.assign(OUTFIT, {
  migo: {shorts: '#2F8F5B', slipper: '#E0A830',
    torso: '#3DAE72',
    over: [[160, 320], [238, 312], [176, 366], [228, 378], [200, 340], [152, 404], [246, 410]].map(([x, y]) => oval(x, y, 7, 7, '#F4FFF6')).join('')
      + line('M200 292 V420', 5) + shape('M168 276 L200 300 L186 318 L156 290 Z', '#57C68A', 6) + shape('M232 276 L200 300 L214 318 L244 290 Z', '#57C68A', 6),
    hat: shape('M92 146 L78 88 L122 104 L116 40 L164 76 L188 8 L214 68 L258 26 L262 82 L322 62 L298 108 L330 132 L308 148 Q260 92 200 100 Q136 96 92 146 Z', '#1C1210', 9) + line('M150 70 Q180 52 204 62', 6, '#6A4A40')},
  // Tatay Ramon: white sando, a face towel over one shoulder, short hair and stubble
  ramon: {shorts: '#2E4A7A', slipper: '#2A2A30',
    torso: '#F6F6F2',
    over: shape('M150 290 Q170 330 164 272 L188 272 Q200 306 212 272 L236 272 Q230 330 250 290 L268 348 L268 300 L132 300 L132 348 Z', '#C98B62', 5) + line('M164 276 Q166 318 150 344 M236 276 Q234 318 250 344', 6)
      + shape('M226 274 Q262 280 260 300 L252 386 L220 380 L232 300 Z', '#E8463A', 6) + line('M228 362 L252 366', 7, '#fff'),
    hat: shape('M96 128 Q96 46 200 42 Q304 46 304 128 Q272 82 200 88 Q128 82 96 128 Z', '#161010', 9) + line('M146 62 Q200 46 258 64', 6, '#5A4038')
      + [[150, 262], [166, 272], [184, 276], [216, 276], [234, 272], [250, 262]].map(([x, y]) => oval(x, y, 3.4, 3.4, '#5A4038')).join('')},
  // Lupita, a cacao seller in Mexico: two long braids with ribbons, embroidered white blouse, red skirt
  lupita: {shorts: '#B82E3A', slipper: '#8A5A32',
    torso: '#FFF8EC',
    over: line('M168 284 Q200 320 232 284', 12, '#E8463A') + [[164, 306], [182, 322], [200, 328], [218, 322], [236, 306]].map(([x, y], i) => oval(x, y, 9, 9, ['#2FA58A', '#F6C440', '#C4467A'][i % 3], 3)).join('')
      + shape('M134 388 Q200 408 266 388 L294 458 Q200 484 106 458 Z', '#C8323E', 7) + line('M122 438 Q200 462 278 438', 8, '#F6C440') + line('M128 422 Q200 444 272 422', 5, '#2FA58A'),
    hat: [62, 338].map((x, i) => [0, 1, 2, 3, 4].map(k => oval(x + (i ? 1 : -1) * k * 3, 172 + k * 34, 22 - k * 2, 24, '#24140E', 7)).join('') + oval(x + (i ? 13 : -13), 326, 17, 12, '#C4467A', 5)).join('')
      + shape('M90 156 Q76 48 200 42 Q324 48 310 156 Q282 92 204 94 L200 58 L196 94 Q118 92 90 156 Z', '#24140E', 9)},
  // the captain of the galleon: a wide hat with a feather, a dark blue coat with brass buttons, a beard
  kapitan: {shorts: '#33261C', slipper: '#1A1210',
    torso: '#27406E',
    over: line('M200 292 V420', 6) + [318, 350, 382].map(y => [178, 222].map(x => oval(x, y, 7, 7, '#F2C14E', 3)).join('')).join('')
      + shape('M164 272 L200 320 L236 272 L220 268 L180 268 Z', '#F7F4EC', 6) + belt,
    hat: shape('M36 118 Q104 76 200 92 Q296 76 364 118 Q292 134 200 122 Q108 134 36 118 Z', '#3A2416', 9) + shape('M112 102 Q116 18 200 16 Q284 18 288 102 Q200 82 112 102 Z', '#4A2E1C', 9)
      + shape('M258 66 Q326 -4 372 26 Q322 30 300 74 Z', '#C8323E', 7) + oval(200, 74, 14, 14, '#F2C14E', 5)
      + shape('M110 214 Q122 300 200 306 Q278 300 290 214 Q266 262 236 262 Q200 250 164 262 Q134 262 110 214 Z', '#5A3A22', 7)},
});

// More people, so a place is never empty (champorado video).
Object.assign(OUTFIT, {
  // the mother: a flowered house dress and a yellow headband
  nanay: {shorts: '#7A3A6A', slipper: '#C0498A', torso: '#B8528A',
    over: [[164, 320], [236, 332], [186, 368], [228, 396], [160, 402]].map(([x, y]) => oval(x, y, 9, 9, '#FFE7F0', 3) + oval(x, y, 3, 3, '#F6C440')).join('') + line('M170 282 Q200 306 230 282', 10, '#FFF3DE'),
    hat: shape('M92 170 Q76 44 200 40 Q324 44 308 170 Q290 96 200 92 Q110 96 92 170 Z', '#24160F', 9) + shape('M100 112 Q200 70 300 112 L296 134 Q200 96 104 134 Z', '#F6C440', 7)},
  // the youngest: a sky blue shirt with a star
  bunso: {shorts: '#2A4A8A', slipper: '#E8463A', torso: '#66B8F0',
    over: sparkle(200, 356, 30) + shape('M172 276 Q200 300 228 276 L216 272 L184 272 Z', '#fff', 5),
    hat: shape('M94 150 Q90 50 200 46 Q310 50 306 150 Q270 90 200 108 Q130 90 94 150 Z', '#1C1210', 9)},
  // the grandfather: white hair, a brown cardigan
  lolo: {shorts: '#4A4A52', slipper: '#4A3020', torso: '#8A6440',
    over: shape('M180 276 L200 340 L220 276 Z', '#F4EEDF', 5) + line('M200 340 V424', 6) + [362, 390, 414].map(y => oval(212, y, 5, 5, '#3A2418')).join(''),
    hat: shape('M96 156 Q86 86 126 76 Q128 112 116 156 Z', '#D8DAE0', 8) + shape('M304 156 Q314 86 274 76 Q272 112 284 156 Z', '#D8DAE0', 8)},
  // a market man: a wide straw hat and a striped poncho
  mateo: {shorts: '#E8DCC0', slipper: '#8A5A32', torso: '#C8323E',
    over: [['#F6C440', 318], ['#2FA58A', 346], ['#F4EEDF', 374], ['#27406E', 402]].map(([c, y]) => line(`M138 ${y} H262`, 15, c as string)).join(''),
    hat: shape('M38 116 Q200 164 362 116 Q316 78 200 84 Q84 78 38 116 Z', '#E0B860', 9) + shape('M132 94 Q136 8 200 6 Q264 8 268 94 Q200 112 132 94 Z', '#E8C470', 9) + line('M136 78 Q200 96 264 78', 14, '#C8323E')},
  // a market woman: a red flower in her hair, a green shawl
  rosa: {shorts: '#E07A2A', slipper: '#7A3A2A', torso: '#F4EEDF',
    over: shape('M134 292 Q200 372 266 292 L268 330 Q200 420 132 330 Z', '#2F8A6E', 6) + line('M150 398 Q200 420 250 398', 9, '#E07A2A'),
    hat: shape('M90 172 Q74 46 200 42 Q326 46 310 172 Q286 90 200 96 Q114 90 90 172 Z', '#20130D', 9) + oval(292, 98, 26, 24, '#E8303A', 6) + oval(292, 98, 9, 9, '#F6C440')},
  // a market boy: a flat cap and suspenders
  pepe: {shorts: '#6A4A2E', slipper: '#2A2A30', torso: '#F2E4C0',
    over: line('M166 282 L162 424 M234 282 L238 424', 13, '#8A4A2A') + [320, 356].map(y => oval(200, y, 5, 5, '#8A4A2A')).join(''),
    hat: shape('M94 124 Q104 40 206 40 Q308 46 308 124 Q200 92 94 124 Z', '#5A6A8A', 9)},
  // a sailor: a striped shirt and a red bandana
  marino: {shorts: '#33404E', slipper: '#2A1E16', torso: '#F4EEDF',
    over: [308, 334, 360, 386, 412].map(y => line(`M138 ${y} H262`, 11, '#2A4A7A')).join(''),
    hat: shape('M94 134 Q96 40 200 40 Q304 40 306 134 Q200 88 94 134 Z', '#B8302A', 9) + shape('M298 116 L352 138 L330 150 L348 178 L296 138 Z', '#B8302A', 7)},
  // the ship's cook: a tall white hat and an apron
  kusinero: {shorts: '#4A3A30', slipper: '#2A1E16', torso: '#C8A878',
    over: shape('M162 324 H238 L256 444 Q200 460 144 444 Z', '#F7F4EC', 6) + line('M170 326 L164 280 M230 326 L236 280', 8, '#F7F4EC'),
    hat: shape('M118 108 Q70 80 104 40 Q112 2 164 20 Q200 -12 236 20 Q288 2 296 40 Q330 80 282 108 Z', '#FBF8F0', 9) + shape('M122 100 H278 V132 Q200 116 122 132 Z', '#F0ECE0', 7)},
  // the boatswain: a green coat, a brown cap and a belt
  bosun: {shorts: '#2E2620', slipper: '#1A1210', torso: '#4A6A4A',
    over: line('M200 292 V418', 6) + [322, 356, 390].map(y => oval(186, y, 6, 6, '#C8A04A', 3)).join('') + belt,
    hat: shape('M92 132 Q100 46 204 44 Q306 50 308 132 Q200 100 92 132 Z', '#6A4426', 9)},
});

// Ang Lata ni Lola: Mira (apron), Lola Pilar (duster), Kuya Dodong (loud shirt), Ate Charm (yellow dress), Kapitan Ben (white barangay polo)
Object.assign(OUTFIT, {
  mira: {shorts: '#3A4E78', slipper: '#C85A4A', torso: '#D8728A',
    over: shape('M168 276 Q200 308 232 276 L220 272 L180 272 Z', '#FFF3DE', 6) + line('M170 326 L166 282 M230 326 L234 282', 9, '#F4EEDF')
      + shape('M160 324 H240 L256 450 Q200 466 144 450 Z', '#F4EEDF', 6) + shape('M176 376 h48 v32 q-24 12 -48 0 Z', '#E4DCC6', 5),
    hat: shape('M92 180 Q76 44 200 40 Q326 46 308 172 Q288 92 214 96 Q150 130 110 116 Q94 140 92 180 Z', '#1D130F', 9)},
  pilar: {shorts: '#7A5A8A', slipper: '#8A4A6A', torso: '#8E78B4',
    over: [[162, 318], [238, 322], [184, 362], [232, 394], [160, 404], [204, 434]].map(([x, y]) => [0, 1, 2, 3].map(i => oval(x + Math.cos(i * 1.57) * 9, y + Math.sin(i * 1.57) * 9, 6, 6, '#F4EEDF')).join('') + oval(x, y, 4, 4, '#F6C440')).join('') + line('M170 282 Q200 304 230 282', 9, '#F4EEDF'),
    hat: shape('M96 140 Q92 52 200 48 Q308 52 304 140 Q272 88 200 92 Q128 88 96 140 Z', '#C9CCD4', 9)},
  dodong: {shorts: '#C8B084', slipper: '#2A2A30', torso: '#E8622A',
    over: [['#F6C440', 320], ['#27406E', 358], ['#F6C440', 396]].map(([c, y]) => line(`M138 ${y} H262`, 14, c as string)).join('') + line('M168 282 Q172 336 200 344 Q228 336 232 282', 9, '#FFD23E') + oval(200, 350, 11, 11, '#FFD23E', 5),
    hat: shape('M96 124 Q100 40 204 38 Q306 44 304 124 Q200 90 96 124 Z', '#2E5AA8', 9)},
  charm: {shorts: '#E0A830', slipper: '#D4487E', torso: '#F6C440',
    over: line('M170 280 Q200 312 230 280', 7, '#F4EEDF') + [[180, 322], [200, 330], [220, 322]].map(([x, y]) => oval(x, y, 6, 6, '#FFF', 3)).join('') + line('M136 390 Q200 404 264 390', 12, '#D4487E'),
    hat: shape('M90 190 Q70 46 200 40 Q330 46 310 190 Q296 96 200 92 Q104 96 90 190 Z', '#4A2414', 9)},
  kapben: {shorts: '#3A4050', slipper: '#4A3020', torso: '#F4EEDF',
    over: line('M200 292 V420', 5) + [322, 352, 382].map(y => oval(214, y, 5, 5, '#7A8CB0')).join('') + shape('M168 276 L200 298 L184 316 L156 290 Z', '#FFFFFF', 5) + shape('M232 276 L200 298 L216 316 L244 290 Z', '#FFFFFF', 5)
      + oval(168, 350, 17, 17, '#2F6AB8', 4) + oval(168, 350, 7, 7, '#F6C440'),
    hat: shape('M96 130 Q96 46 200 42 Q304 46 304 130 Q260 76 200 80 Q140 76 96 130 Z', '#3A3636', 9)},
});

/** Things drawn on the face (they move with the head) and on the body. */
const ON_FACE: Partial<Record<Wear, string>> = {
  shades: shape('M108 156 Q150 142 190 158 Q188 208 148 210 Q110 206 108 156 Z', '#15151C', 7) + shape('M212 158 Q252 142 294 156 Q292 206 254 210 Q214 208 212 158 Z', '#15151C', 7)
    + line('M190 162 Q201 150 212 162', 9) + line('M124 170 L150 160 M228 170 L254 160', 7, '#BFE6FF'),
  mustache: shape('M200 220 Q176 204 146 224 Q132 236 124 224 Q134 252 164 246 Q188 242 200 232 Q212 242 236 246 Q266 252 276 224 Q268 236 254 224 Q224 204 200 220 Z', '#3A2418', 6),
  headphones: line('M92 176 Q90 38 200 34 Q310 38 308 176', 20) + line('M92 176 Q90 38 200 34 Q310 38 308 176', 8, '#E8463A')
    + [92, 308].map(x => oval(x, 190, 25, 36, '#E8463A', 8) + oval(x, 190, 10, 18, '#23232B')).join(''),
};
const ON_BODY: Partial<Record<Wear, string>> = {
  vest: shape('M136 318 Q150 284 180 274 L188 444 Q148 446 135 418 Z', '#C9EE2E', 7) + shape('M264 318 Q250 284 220 274 L212 444 Q252 446 265 418 Z', '#C9EE2E', 7)
    + line('M138 368 L186 372 M214 372 L262 368 M137 404 L187 410 M213 410 L263 404', 11, '#F4F6FA'),
  chain: line('M164 282 Q168 356 200 364 Q232 356 236 282', 15) + line('M164 282 Q168 356 200 364 Q232 356 236 282', 8, '#FFD23E') + oval(200, 382, 25, 25, '#FFD23E', 7)
    + `<text x="200" y="396" text-anchor="middle" font-family="Arial Black, Arial" font-size="36" fill="${INK}">$</text>` + sparkle(232, 356, 17),
};

/** Half-closed eyes and a mouth that opens `open` (0 to 1): used while a character says their own line. */
function talking(open: number): string {
  return line('M120 148 L182 152 M220 152 L282 148', 12)
    + oval(154, 184, 25, 17, '#fff', 7) + oval(248, 184, 25, 17, '#fff', 7) + oval(158, 188, 9) + oval(244, 188, 9) + line('M128 176 H180 M222 176 H274', 11)
    + (open < .12 ? line('M170 250 Q201 238 234 250', 11) : oval(201, 250, 30 - open * 4, 6 + open * 26, '#4A130F', 8) + (open > .5 ? oval(201, 262 + open * 6, 15, 7, '#E8736A') : ''));
}

export type ToonProps = {who?: Who; face?: Face; arms?: Arms; light?: Light; bob?: number; pose?: Pose; talk?: number; wear?: Wear[]};
/** The inside of the drawing (no <svg> tag), so it can also be placed inside a bigger picture. */
export function toonShapes({who = 'noa', face: f = 'happy', arms = 'rest', light = DAY, bob = 0, pose, talk, wear = []}: ToonProps): string {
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
    // a glossy shine on the lit side of the head
    + line('M116 172 Q114 140 128 122', 15, '#FFFFFFCC') + oval(121, 198, 7, 8, '#FFFFFFCC') + line('M264 258 Q292 232 298 196', 7, '#FFFFFF66')
    + `<g transform="translate(${(p.look * 26).toFixed(1)} 6) translate(200 196) scale(.84) translate(-200 -196)">${talk === undefined ? face(p.face, p.blink) : talking(talk)}${wear.map(w => ON_FACE[w] && w !== 'headphones' ? ON_FACE[w] : '').join('')}</g>`
    + `<g transform="translate(200 100) scale(.93) translate(-200 -100)">${c.hat}</g>${wear.includes('headphones') ? ON_FACE.headphones : ''}</g>`;
  return `${defs}<g transform="rotate(${p.lean.toFixed(1)} 200 562)">${leg(0)}${leg(1)}<g transform="translate(0 ${p.bob.toFixed(1)})">${shorts}${shape(BODY, c.torso, 9)}${SHADE}${LIT}${c.over}${soft}${wear.map(w => ON_BODY[w] ?? '').join('')}`
    + `${arm([150, 312], p.le, p.lh, -1)}${head}${arm([250, 312], p.re, p.rh, 1)}</g></g>`;
}
export const toonSvg = (p: ToonProps) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${toonShapes(p)}</svg>`;

/** The pieces of a drawing that the 3D characters (parts/person3d.tsx) wrap round their round head and body. */
export function parts3d(who: Who, p: Pose, talk?: number): {face: string; over: string; torso: string; shorts: string; slipper: string; tears: Tear[]} {
  const c = OUTFIT[who];
  const face2 = `<g transform="translate(${(p.look * 26).toFixed(1)} 6) translate(200 196) scale(.84) translate(-200 -196)">${talk === undefined ? face(p.face, p.blink, false) : talking(talk)}</g>`;
  // the drops' places, moved the same way the face is
  const tears = (talk === undefined ? TEARS[p.face] ?? [] : []).map(([x, y, size, turn]): Tear => [p.look * 26 + 200 + (x - 200) * .84, 6 + 196 + (y - 196) * .84, size * .84, turn]);
  return {tears, face: face2, over: c.over, torso: c.torso, shorts: c.shorts, slipper: c.slipper};
}
