// The cast of Ang Lata ni Lola in the reference's drawing style: flat 2D people with brown skin, thick ink outlines, small dark eyes,
// thin black stick limbs with round hands, standing in lit 3D rooms. Original designs. Drawing space 400 x 600 (moves with lib/rig.ts).
import React from 'react';
import {Card} from '../../parts/cards.tsx';
import {pose} from '../../lib/rig.ts';
import type {Pose, Key, How, Face} from '../../lib/rig.ts';
import type {V} from '../../parts/base3d.tsx';

export type Name = 'christian' | 'pilar' | 'ben' | 'riza' | 'kapitan' | 'suki' | 'ale' | 'apo' | 'dalaga' | 'dino' | 'ramon';
export type Mood = 'warm' | 'day' | 'night';
const INK = '#17121F', LIMB = '#1B1526';

const path = (d: string, fill: string, w = 7, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d: string, w = 6, color = INK, opacity = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, w = 0, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const tear = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x},${y}) rotate(${turn}) scale(${s})" d="M0 0 q-18 28 0 39 q20 -6 0 -39 Z" fill="#8FD6FA" stroke="${INK}" stroke-width="5"/>`;

const HEAD = 'M200 56 C290 56 320 108 318 178 C316 258 276 294 200 294 C124 294 84 258 82 178 C80 108 110 56 200 56 Z';
const BODY = 'M200 278 C254 278 274 316 276 366 L272 438 C270 466 244 474 200 474 C156 474 130 466 128 438 L124 366 C126 316 146 278 200 278 Z';

type Who = {skin: string; blush: string; shirt: string; lips?: string; back?: string; hair: string; body: string; face?: string;
  feet?: 'tsinelas' | 'leather' | 'heels'; gold?: boolean; bag?: boolean};
const strands = (list: string[], color: string) => list.map(d => line(d, 4, color, .75)).join('');

const CAST: Record<Name, Who> = {
  // Christian, the youngest and poor: uncombed hair, a washed-out torn shirt with patches, a work towel, old rubber slippers, a tired face
  christian: {skin: '#B57A4C', blush: '#C8685A', shirt: '#9A968A', lips: '#7E3A34', feet: 'tsinelas',
    hair: path('M82 186 C66 104 104 60 150 56 L142 34 L184 48 C200 28 232 26 244 30 L236 50 C296 56 332 106 318 192 L298 142 L282 160 L266 118 L238 136 L222 104 L190 134 L168 106 L142 138 L124 116 L106 156 Z', '#1C1216')
      + strands(['M118 100 Q138 82 164 78', 'M196 70 Q230 74 252 96', 'M270 92 Q296 114 302 142'], '#6E5860'),
    body: path('M164 280 Q200 324 240 284 Q232 308 200 312 Q172 308 164 280 Z', '#B57A4C', 4) + line('M160 290 Q190 336 246 292', 4, '#6E6A60')
      + path('M140 356 l34 -6 l5 30 l-34 6 Z', '#7A6A50', 4) + line('M142 350 l4 10 M156 348 l2 10 M170 346 l1 10 M146 382 l2 10 M160 380 l2 10', 2.5)
      + path('M236 386 q16 -10 24 4 q-6 8 2 16 q-18 8 -24 -4 q6 -8 -2 -16 Z', '#B57A4C', 4) + oval(212, 330, 14, 9, '#7C786C', 0, .7) + oval(170, 420, 20, 10, '#7C786C', 0, .6)
      + path('M122 428 H278 V478 H122 Z', '#55503F', 5) + line('M140 476 v-10 M156 478 v-14 M236 478 v-12 M254 476 v-9 M200 440 V476', 3.5)
      + path('M236 280 C262 286 276 306 276 330 L268 398 L240 394 L248 326 C246 304 238 292 226 286 Z', '#E4DCC8', 4) + line('M243 372 l27 4 M242 384 l27 4', 4, '#B8323A'),
    face: [156, 244].map(x => path(`M${x - 24} 203 Q${x} 236 ${x + 24} 203 Q${x} 218 ${x - 24} 203 Z`, '#6A3252', 0, 'none').replace('fill=', 'opacity=".62" fill=') + line(`M${x - 22} 212 Q${x} 232 ${x + 22} 212`, 3.5, '#4A2030', .8) + line(`M${x - 15} 224 Q${x} 236 ${x + 15} 224`, 2.5, '#4A2030', .45)).join('')
      + oval(128, 252, 15, 9, '#4A2C1C', 0, .35) + line('M262 250 l18 -6 M266 258 l14 -4', 3.5, '#4A2C1C', .6)},
  // Lola: silver bun, round glasses, lines on her forehead, a lavender duster
  pilar: {skin: '#CFA07A', blush: '#B87868', shirt: '#8C74AE', lips: '#9A4A52',
    back: oval(200, 52, 56, 46, '#CFCFD8', 7) + line('M166 44 Q200 20 232 46 M178 68 Q204 52 226 62', 4, '#8E8EA0'),
    hair: path('M84 190 C72 96 126 54 200 54 C276 54 328 98 316 190 C300 134 268 102 218 96 L200 78 L182 96 C132 104 98 134 84 190 Z', '#ECECF0')
      + strands(['M100 144 Q120 100 166 84', 'M300 144 Q280 100 236 84', 'M112 160 Q122 128 146 112'], '#8E8EA0'),
    body: path('M176 280 L200 312 L224 280 Z', '#F2E6CC', 5) + line('M200 312 V462', 4, '#5E4A7E') + [340, 376, 412].map(y => oval(200, y, 5, 5, '#F2E6CC', 3)).join('')
      + [[156, 352], [242, 340], [164, 424], [236, 414], [248, 452], [152, 456]].map(([x, y]) => [0, 1, 2, 3].map(i => oval(x + Math.cos(i * 1.57) * 8, y + Math.sin(i * 1.57) * 8, 5, 5, '#EFE6F8')).join('') + oval(x, y, 4, 4, '#F2C14E')).join(''),
    face: line('M150 108 Q200 94 250 108 M156 123 Q180 116 200 121 Q222 126 244 122 M168 137 Q200 130 232 137', 3.5, '#7A4A38', .9)
      + line('M190 158 q-6 -12 -2 -22 M210 158 q6 -12 2 -22', 3, '#7A4A38', .8)
      + line('M118 170 l-20 -8 M117 185 l-23 1 M119 199 l-19 10 M282 170 l20 -8 M283 185 l23 1 M281 199 l19 10', 3, '#7A4A38', .85)
      + line('M132 220 q22 14 46 3 M222 223 q24 11 46 -3 M140 232 q16 8 32 4 M228 236 q16 4 32 -4', 3, '#7A4A38', .75)
      + line('M176 218 Q150 240 154 272 M224 218 Q250 240 246 272', 4, '#7A4A38', .85)
      + line('M184 230 l-3 7 M200 229 v7 M216 230 l3 7 M176 280 q24 9 48 0 M118 244 q8 26 30 40 M282 244 q-8 26 -30 40', 3, '#7A4A38', .65)
      + [[112, 148, 6], [124, 160, 3.5], [286, 140, 5], [268, 250, 4], [138, 262, 5], [250, 92, 4]].map(([x, y, r]) => oval(x, y, r, r * .8, '#8A5A3A', 0, .45)).join('')
      + `<g fill="none" stroke="#7A4232" stroke-width="6"><circle cx="156" cy="184" r="33"/><circle cx="244" cy="184" r="33"/><path d="M190 180 q10 -10 20 0 M123 178 L88 172 M277 178 L312 172"/></g>`},
  // Kuya Ben, dressed to look rich: slicked hair, sunglasses on his head, a navy blazer with gold buttons, a heavy gold chain and watch
  ben: {skin: '#C28A5C', blush: '#C8584C', shirt: '#1F2A52', lips: '#7E302C', feet: 'leather', gold: true,
    hair: path('M84 178 C66 88 120 38 204 40 C288 34 340 86 316 180 C306 132 292 110 272 98 C226 92 166 100 122 92 C102 110 92 140 84 178 Z', '#140E12')
      + strands(['M116 82 Q200 44 292 80', 'M130 94 Q204 66 288 100', 'M150 60 Q216 36 280 62'], '#8A7880')
      + path('M122 92 q30 -22 62 -2 q-2 28 -30 28 q-30 0 -32 -26 Z', '#2A2630', 6) + path('M216 90 q32 -20 62 2 q-2 26 -32 26 q-28 0 -30 -28 Z', '#2A2630', 6)
      + line('M184 92 q16 -10 32 -2 M122 94 L92 130 M278 94 L312 132', 6, '#F2C14E') + line('M134 94 l16 -8 M228 92 l16 -8', 4, '#fff', .8),
    body: path('M166 278 L200 376 L236 278 Z', '#FBF8EE', 4) + path('M166 278 L142 300 L170 326 L154 342 L200 396 Z', '#2E3C70', 5) + path('M236 278 L260 300 L232 326 L248 342 L200 396 Z', '#2E3C70', 5)
      + line('M176 290 Q184 352 200 356 Q216 352 224 290', 11, '#F2C14E') + oval(200, 362, 14, 14, '#F2C14E', 5) + oval(200, 362, 5, 5, '#B8861E')
      + oval(200, 414, 8, 8, '#F2C14E', 3) + oval(200, 444, 8, 8, '#F2C14E', 3) + path('M240 356 h26 l-4 14 h-18 Z', '#FBF8EE', 3) + line('M134 440 h38 M228 440 h38', 4, '#101838'),
    face: path('M200 222 Q184 216 168 228 Q186 226 200 229 Q214 226 232 228 Q216 216 200 222 Z', '#201418', 2)},
  // Ate Riza, dressed to look rich: glossy waves, big gold earrings, pearls, a fur collar, a red dress, a designer bag and heels
  riza: {skin: '#D29A6C', blush: '#E0607A', shirt: '#C01E3C', lips: '#B8142E', feet: 'heels', gold: true, bag: true,
    back: path('M84 130 C44 200 62 262 44 292 C86 310 118 290 122 250 L122 150 Z', '#3A1810') + path('M316 130 C356 200 338 262 356 292 C314 310 282 290 278 250 L278 150 Z', '#3A1810'),
    hair: path('M80 214 C56 92 118 36 208 36 C302 40 346 110 322 216 C310 166 296 134 262 114 C224 118 170 108 146 88 C130 126 104 138 92 168 Z', '#3A1810')
      + strands(['M110 92 Q146 52 198 48', 'M160 92 Q214 108 270 98', 'M232 52 Q292 68 308 134', 'M62 230 Q78 262 66 284', 'M338 230 Q322 262 334 284'], '#B87850')
      + path('M128 74 q26 -20 54 -4 q-4 24 -28 22 q-24 0 -26 -18 Z', '#3A2630', 5) + path('M214 68 q28 -16 54 6 q-4 22 -30 18 q-22 -2 -24 -24 Z', '#3A2630', 5) + line('M182 72 q16 -8 32 -2', 5, '#F2C14E'),
    body: path('M128 392 H272 V408 H128 Z', '#F2C14E', 4) + path('M188 388 h24 v24 h-24 Z', '#FFE28A', 4) + line('M164 420 L150 466 M200 420 V470 M236 420 L250 466', 4, '#8A0F28', .8)
      + path('M168 280 C130 294 120 326 126 352 C150 340 160 356 176 340 C166 320 170 300 190 290 Z', '#F6F0E6', 4) + path('M232 280 C270 294 280 326 274 352 C250 340 240 356 224 340 C234 320 230 300 210 290 Z', '#F6F0E6', 4)
      + [[170, 300], [178, 316], [188, 326], [200, 330], [212, 326], [222, 316], [230, 300]].map(([x, y]) => oval(x, y, 9, 9, '#FFFDF6', 3)).join(''),
    face: [82, 318].map(x => oval(x, 228, 9, 9, '#F2C14E', 4) + path(`M${x} 236 l14 26 l-14 16 l-14 -16 Z`, '#F2C14E', 4)).join('')},
  // the Kapitan, entrusted with Lola's last wishes: grey side part, moustache, dark suit and tie
  kapitan: {skin: '#B57A4E', blush: '#C8685A', shirt: '#2B2F42', lips: '#7E3A34', feet: 'leather',
    hair: path('M86 176 C74 84 130 46 204 46 C276 46 326 90 314 176 C304 136 292 112 272 100 C220 122 170 98 150 78 C130 108 100 126 86 176 Z', '#8E8A90')
      + strands(['M106 106 Q126 76 148 66', 'M168 72 Q220 108 270 86', 'M192 58 Q240 68 290 108'], '#E8E6EC'),
    body: path('M168 278 L200 392 L232 278 Z', '#FBF8EE', 4) + path('M190 292 h20 l-4 16 l10 70 l-16 22 l-16 -22 l10 -70 Z', '#9A1E28', 4)
      + path('M168 278 L138 300 L164 324 L148 340 L200 402 Z', '#353845', 5) + path('M232 278 L262 300 L236 324 L252 340 L200 402 Z', '#353845', 5)
      + path('M166 278 l26 8 l-14 24 Z', '#FBF8EE', 3) + path('M234 278 l-26 8 l14 24 Z', '#FBF8EE', 3)
      + oval(200, 424, 7, 7, '#C8CCD4', 3) + oval(200, 452, 7, 7, '#C8CCD4', 3) + oval(246, 342, 10, 10, '#F2C14E', 3) + line('M230 372 h30 M132 438 h40 M228 438 h40', 4, '#0E0F14'),
    face: path('M200 224 Q178 214 156 228 Q146 236 138 230 Q148 246 172 240 Q190 236 200 232 Q210 236 228 240 Q252 246 262 230 Q254 236 244 228 Q222 214 200 224 Z', '#8E8A90', 3)},
  // the woman who says she is Lola's first grandchild: long black hair with a clip, a faded mustard blouse, sandals
  apo: {skin: '#C08A60', blush: '#C8685A', shirt: '#C8902C', lips: '#8E2A3A', feet: 'tsinelas',
    back: path('M82 140 C40 240 72 350 56 396 C100 410 130 380 128 300 L130 150 Z', '#120C10') + path('M318 140 C360 240 328 350 344 396 C300 410 270 380 272 300 L270 150 Z', '#120C10'),
    hair: path('M80 210 C62 96 120 40 200 40 C280 40 338 96 320 210 C310 150 286 106 232 92 C206 132 140 150 108 146 C94 164 86 186 80 210 Z', '#120C10')
      + strands(['M112 94 Q150 58 200 54', 'M240 62 Q296 84 310 146'], '#6E5860') + oval(274, 104, 17, 9, '#C8323A', 4),
    body: path('M172 280 L200 318 L228 280 Z', '#C08A60', 4) + line('M200 318 V462', 4, '#8A5E14') + [350, 386, 422].map(y => oval(200, y, 5, 5, '#F4EEDF', 3)).join(''),
    face: line('M134 214 q22 10 44 1 M222 215 q22 9 44 -1', 3, '#6A3A2A', .5)},
  // Lola in 1975, young and with nothing: black hair tied up, a faded and patched lavender dress
  dalaga: {skin: '#C8966E', blush: '#C8685A', shirt: '#9A8AAE', lips: '#9A3A48', feet: 'tsinelas',
    back: oval(200, 56, 52, 42, '#161012', 7) + path('M84 150 C58 210 70 260 62 288 C96 292 122 270 122 240 L120 160 Z', '#161012'),
    hair: path('M82 196 C70 96 124 48 200 48 C276 48 330 96 318 196 C302 140 268 104 218 98 L200 82 L182 98 C132 106 98 140 82 196 Z', '#161012')
      + strands(['M104 138 Q124 96 170 82', 'M296 138 Q276 96 230 82', 'M96 176 Q82 228 92 262'], '#6E5860'),
    body: path('M174 280 L200 314 L226 280 Z', '#C8966E', 4) + line('M200 314 V462', 4, '#5E507A') + [346, 384, 422].map(y => oval(200, y, 5, 5, '#E8DCC0', 3)).join('')
      + path('M140 386 l32 -4 l4 28 l-32 5 Z', '#7A6A8A', 4) + line('M144 380 l3 10 M158 378 l2 10 M148 414 l2 9 M164 412 l2 9', 2.5) + oval(236, 436, 18, 10, '#6E6480', 0, .7),
    face: line('M134 214 q22 10 44 1 M222 215 q22 9 44 -1', 3, '#6A3A2A', .45)},
  // Dino, 28, a boy grown up and home from Dubai: neat side-parted black hair, a crisp white polo, tired eyes from the long flight
  dino: {skin: '#BF8456', blush: '#C8685A', shirt: '#EDE8DA', lips: '#7E3A34', feet: 'tsinelas',
    hair: path('M84 184 C70 92 120 46 204 46 C288 46 334 92 316 184 C306 138 290 112 266 100 C226 90 176 94 148 84 C120 104 96 140 84 184 Z', '#14100F')
      + strands(['M112 100 Q150 62 208 60', 'M178 66 Q240 66 290 100', 'M256 76 Q300 100 306 150'], '#6E5860') + line('M150 84 Q172 98 200 92', 4, '#6E5860', .7),
    body: path('M168 278 L200 322 L232 278 Z', '#BF8456', 4) + path('M168 278 L148 300 L176 318 L200 322 Z', '#F8F5EA', 5) + path('M232 278 L252 300 L224 318 L200 322 Z', '#F8F5EA', 5)
      + line('M200 322 V420', 4, '#B8B2A0') + oval(200, 352, 4.5, 4.5, '#B8B2A0', 2) + oval(200, 388, 4.5, 4.5, '#B8B2A0', 2)
      + path('M232 342 h26 l-3 22 h-20 Z', '#F8F5EA', 4) + line('M130 440 h38 M232 440 h38', 4, '#8A8474', .6),
    face: oval(156, 236, 24, 8, '#4A2C1C', 0, .32) + oval(244, 236, 24, 8, '#4A2C1C', 0, .32)},
  // Mang Ramon: grey cropped hair, a grey moustache, forehead lines, a faded green work shirt
  ramon: {skin: '#A8724A', blush: '#B8584C', shirt: '#6E8A5A', lips: '#6E3228', feet: 'tsinelas',
    hair: path('M86 180 C72 90 128 52 204 52 C282 52 328 94 314 180 C304 140 290 120 268 112 C228 100 176 104 144 96 C116 114 96 142 86 180 Z', '#A8A4AC')
      + strands(['M110 104 Q150 70 204 68', 'M230 74 Q282 90 296 132'], '#ECECF0'),
    body: path('M168 278 L200 318 L232 278 Z', '#A8724A', 4) + path('M168 278 L146 300 L174 322 L200 318 Z', '#5A7448', 5) + path('M232 278 L254 300 L226 322 L200 318 Z', '#5A7448', 5)
      + line('M200 318 V440', 4, '#44583A') + [350, 384, 418].map(y => oval(200, y, 4.5, 4.5, '#D8D2B8', 2)).join('') + path('M148 360 h34 v36 h-34 Z', '#5A7448', 4) + line('M130 442 h40 M230 442 h40', 4, '#2A3424', .6),
    face: path('M200 226 Q178 218 156 232 Q148 240 140 234 Q150 248 174 242 Q192 238 200 234 Q208 238 226 242 Q250 248 260 234 Q252 240 244 232 Q222 218 200 226 Z', '#B4B0B8', 3)
      + line('M146 110 Q200 98 254 110 M154 126 Q200 118 246 126', 3.5, '#6A4228', .8) + line('M114 240 q8 22 26 34 M286 240 q-8 22 -26 34', 3, '#6A4228', .6)},
  suki: {skin: '#A8704A', blush: '#C8584C', shirt: '#3E78A8', lips: '#7E302C',
    hair: path('M84 150 C86 62 314 62 316 150 Z', '#2E7A52') + path('M84 148 H352 Q340 170 296 166 L84 166 Z', '#256444') + line('M96 176 v20 M304 176 v20', 12, '#1C1216'),
    body: line('M168 284 Q200 312 232 284', 7, '#F4EEDF') + line('M128 372 H272', 10, '#E8E2D0')},
  ale: {skin: '#C28A5C', blush: '#E0607A', shirt: '#4E9A72', lips: '#A83848',
    back: oval(296, 82, 40, 36, '#2A1A14', 7),
    hair: path('M82 196 C68 92 120 46 204 46 C294 46 344 100 318 198 C306 146 290 118 262 108 C214 132 150 130 118 108 C96 132 86 160 82 196 Z', '#2A1A14'),
    body: line('M166 284 Q200 318 234 284', 7, '#F4EEDF') + [[160, 350], [236, 372], [186, 420], [244, 438], [150, 436]].map(([x, y]) => oval(x, y, 10, 10, '#F4EEDF', 0, .85)).join('')},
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
    if (blink) return line(`M${x - 16} ${y + 3} Q${x} ${y + 9} ${x + 16} ${y + 3}`, 6.5);
    const l = s < 0 ? out : in_, r = s < 0 ? in_ : out;
    return path(`M${cx - 13} ${l} L${cx + 13} ${r} C${cx + 12} ${r + h} ${cx - 12} ${l + h} ${cx - 13} ${l} Z`, INK, 3) + oval(cx + 4, y + 5, 3.2, 3.2, '#fff')
      + line(`M${x - 19} ${l - 1} L${x + 19} ${r - 1}`, 6.5) + line(`M${x - 15} ${l - 10} Q${x} ${(l + r) / 2 - 15} ${x + 15} ${r - 10}`, 2.5, '#6A3626', .55);
  };
  const eyes = (tilt = 0, open = 1) => eye(158, tilt, open) + eye(242, tilt, open);
  const brows = (a: string, b: string, w = 10) => line(a, w) + line(b, w);
  const teeth = (x0: number, x1: number, y: number, h: number) => path(`M${x0} ${y} Q200 ${y + 7} ${x1} ${y} L${x1 - 7} ${y + h} Q200 ${y + h + 7} ${x0 + 7} ${y + h} Z`, '#fff', 3) + [1, 2, 3].map(i => line(`M${x0 + (x1 - x0) * i / 4} ${y + 4} v${h - 2}`, 2.5)).join('');
  const lips = c.lips ?? INK;
  switch (f) {
    case 'happy': return brows('M138 152 Q158 143 178 150', 'M222 150 Q242 143 262 152') + eyes(-1)
      + m(path('M168 240 Q200 248 234 236 Q226 266 200 266 Q174 264 168 240 Z', '#571A1E', 5) + teeth(172, 230, 240, 9));
    case 'laugh': return brows('M138 148 Q158 138 178 148', 'M222 148 Q242 138 262 148') + line('M141 190 Q158 176 175 190 M225 190 Q242 176 259 190', 7.5)
      + m(path('M160 234 Q200 244 242 232 Q236 276 200 277 Q166 274 160 234 Z', '#571A1E', 5) + teeth(166, 236, 236, 12) + path('M180 268 Q200 256 222 267 Q202 276 180 268 Z', '#D4606C', 0, 'none'));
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
      : c.feet === 'leather' ? path(`M${fx - s * 14} ${fy - 14} Q${fx + s * 36} ${fy - 20} ${fx + s * 36} ${fy + 2} L${fx - s * 14} ${fy + 4} Z`, '#3A2018', 6) + line(`M${fx + s * 8} ${fy - 9} l${s * 14} 2`, 4, '#fff', .7)
      : c.feet === 'heels' ? path(`M${fx - s * 12} ${fy - 12} Q${fx + s * 30} ${fy - 14} ${fx + s * 34} ${fy + 2} L${fx + s * 4} ${fy - 2} L${fx - s * 8} ${fy + 6} L${fx - s * 14} ${fy + 4} Z`, '#C01E3C', 5)
      : oval(fx + s * 9, fy - 3, 21, 11, LIMB);
    return limb(`M${200 + s * 30} ${456 + p.bob} Q${kx} ${ky} ${fx} ${fy - 6}`) + shoe;
  };
  const arm = (i: number) => {
    const s = i ? 1 : -1, e = i ? p.re : p.le, h = i ? p.rh : p.lh;
    // a point near the wrist, on the curve of the arm
    const u = .78, at = (a: number, m: number, b: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * m + u * u * b;
    const wx = at(200 + s * 56, Number(e[0]), h[0]), wy = at(320, Number(e[1]), h[1]);
    const jewel = c.gold ? oval(wx, wy, 13, 13, '#F2C14E', 5) + (i === 0 && !c.bag ? oval(wx, wy, 6, 6, '#FBF8EE', 3) : '') : '';
    const bag = c.bag && i === 0 ? line(`M${h[0] - 22} ${h[1] + 34} Q${h[0]} ${h[1] - 18} ${h[0] + 22} ${h[1] + 34}`, 8, '#7A4A20') + path(`M${h[0] - 36} ${h[1] + 30} h72 l8 56 h-88 Z`, '#C89048', 6)
      + oval(h[0], h[1] + 50, 9, 9, '#F2C14E', 3) + line(`M${h[0] - 30} ${h[1] + 72} h60`, 3.5, '#7A4A20') : '';
    return limb(`M${200 + s * 56} 320 Q${e} ${h}`, 14) + jewel + bag + oval(h[0], h[1], 17, 17, LIMB) + oval(h[0] - 5, h[1] - 6, 5, 4, '#6A5A80', 0, .8);
  };
  const skinShape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
  const shading = (id: string, d: string) => `<path d="${d}" fill="url(#${id})"/><g clip-path="url(#clip-${id})"><path d="${d}" fill="none" stroke="${l.rim}" stroke-width="22" opacity=".55" transform="translate(${lit === 'right' ? -9 : 9} 3)"/></g><path d="${d}" fill="${l.wash}" opacity="${l.washA}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="8"/>`;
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
  const body = skinShape(BODY, c.shirt) + `<g clip-path="url(#clip-b)">${c.body}</g>` + shading('b', BODY) + chin + line('M146 402 q14 10 30 6 M250 372 q-12 10 -28 8', 3.5, INK, .45);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 400 600">${defs}<defs>${volume}</defs><g transform="rotate(${p.lean.toFixed(1)} 200 562)">${leg(0)}${leg(1)}`
    + `<g transform="translate(0 ${p.bob.toFixed(1)})">${body}${head}${arm(0)}${arm(1)}</g></g></svg>`;
}

/** One person standing at `at`. The drawing also casts its shadow into the room. */
export function Actor({who, at, size = 1, t, turn = 0, keys, hop = 0, mood = 'warm', sit, walk, seed}:
  {who: Name; at: V; size?: number; t: number; turn?: number; keys: Key[]; hop?: number; mood?: Mood} & How) {
  const p = pose(keys, t, {sit, walk, seed: seed ?? who.length});
  const blink = ((t + who.length * .7) % 3.1) < .11;
  return <group position={[at[0], at[1] + hop, at[2]]}>
    <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .5, 1]}><circleGeometry args={[.4, 32]} /><meshBasicMaterial color="#000" transparent opacity={.45} depthWrite={false} /></mesh>
    <Card svg={draw(who, {...p, blink}, mood)} at={[0, 1.02 * size, 0]} s={2.13 * size} turn={0} shadow />
  </group>;
}
