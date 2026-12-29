// Part 1's cast: the Lata drawing style (flat 2D people, thick ink, thin black stick limbs). Cartoon illustrations, not footage.
import type {Pose, Face} from '../../lib/rig.ts';

export type Name = 'noa' | 'lolo' | 'sara' | 'tiangco' | 'tiquia' | 'lacson' | `sen${number}`;
export type Mood = 'warm' | 'day' | 'night';
const INK = '#17121F', LIMB = '#1B1526';

const path = (d: string, fill: string, w = 7, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d: string, w = 6, color = INK, opacity = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, w = 0, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const tear = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x},${y}) rotate(${turn}) scale(${s})" d="M0 0 q-18 28 0 39 q20 -6 0 -39 Z" fill="#8FD6FA" stroke="${INK}" stroke-width="5"/>`;

const HEAD = 'M200 56 C290 56 320 108 318 178 C316 258 276 294 200 294 C124 294 84 258 82 178 C80 108 110 56 200 56 Z';
const BODY = 'M200 278 C254 278 274 316 276 366 L272 438 C270 466 244 474 200 474 C156 474 130 466 128 438 L124 366 C126 316 146 278 200 278 Z';

type Who = {skin: string; blush: string; shirt: string; lips?: string; back?: string; hair: string; body: string; face?: string;
  feet?: 'tsinelas' | 'leather' | 'heels'; gold?: boolean; bag?: boolean; look?: Look;
  sleeve?: string; pants?: string; skirt?: string; robe?: boolean};
/** What makes one face different from another. `half` is half the head's width, for the ears. */
type Look = {head: string; half: number; eye: [number, number]; lid: number; lashes?: boolean; brow: number; arch: number; nose: string; mouth: string; lines?: string};
const strands = (list: string[], color: string) => list.map(d => line(d, 4, color, .75)).join('');

// Cartoon caricatures of the people the narration names, plus Noa the host and unnamed senator-judges in robes.
const suit = (coat: string, tie?: string) => path('M168 278 L200 392 L232 278 Z', '#FBF8EE', 4) + (tie ? path('M190 292 h20 l-4 16 l10 70 l-16 22 l-16 -22 l10 -70 Z', tie, 4) : '')
  + path('M168 278 L138 300 L164 324 L148 340 L200 402 Z', coat, 5) + path('M232 278 L262 300 L236 324 L252 340 L200 402 Z', coat, 5);
const robe = path('M172 278 L200 336 L228 278 Z', '#FBF8EE', 4) + path('M164 280 L188 290 L188 476 L150 470 Z', '#D8B04A', 4) + path('M236 280 L212 290 L212 476 L250 470 Z', '#D8B04A', 4);

const CAST: Record<string, Who> = {
  noa: {skin: '#C28A5C', blush: '#C8685A', shirt: '#E8912A', lips: '#7E3A34', feet: 'leather',
    hair: path('M84 178 C70 100 112 52 168 56 Q160 22 214 18 Q196 36 206 54 C290 50 334 104 316 182 C302 128 276 104 236 108 Q208 80 176 110 C132 100 100 126 84 178 Z', '#6B3F1E')
      + strands(['M130 84 Q160 66 190 70', 'M232 76 Q268 86 286 108'], '#A8703C'),
    body: path('M176 280 L200 290 L224 280 L214 474 L186 474 Z', '#F7F2E6', 5) + line('M176 282 L188 470 M224 282 L212 470', 5) + line('M128 430 H186 M214 430 H272', 8, '#B86A18'), face: ''},
  // the elderly narrator: a grandfather with round glasses, thin white hair at the sides, a cardigan over a collared shirt
  lolo: {skin: '#B07C52', blush: '#B8685A', shirt: '#7A6440', lips: '#6A2E2C', feet: 'leather', sleeve: '#7A6440', pants: '#3A3A46',
    hair: path('M90 200 C70 150 82 104 116 96 C108 126 108 160 116 204 Z', '#EDEBEF', 5) + path('M310 200 C330 150 318 104 284 96 C292 126 292 160 284 204 Z', '#EDEBEF', 5),
    body: path('M168 278 L200 346 L232 278 Z', '#F6F2E6', 4) + line('M200 346 V474', 5, '#4A3A20') + [378, 410, 442].map(y => oval(200, y, 4.5, 4.5, '#2A1E10', 2)).join('')
      + line('M150 300 Q146 380 150 470 M250 300 Q254 380 250 470', 4, '#4A3A20', .55) + path('M222 392 h30 v34 h-30 Z', '#6A5634', 3),
    face: '<g fill="#fff" fill-opacity=".14" stroke="#3A2A1E" stroke-width="8"><circle cx="156" cy="190" r="35"/><circle cx="244" cy="190" r="35"/></g>'
      + line('M191 186 q9 -9 18 0', 6, '#3A2A1E') + line('M121 182 L96 172 M279 182 L304 172', 6, '#3A2A1E')},
  sara: {skin: '#D09870', blush: '#D87070', shirt: '#2F5A40', feet: 'heels', sleeve: '#38694C', pants: '#22382C',
    back: path('M200 44 C90 44 68 120 70 200 C72 270 60 330 84 356 C120 372 150 340 146 290 L254 290 C250 340 280 372 316 356 C340 330 328 270 330 200 C332 120 310 44 200 44 Z', '#130D10'),
    hair: path('M200 48 C120 48 76 100 78 196 C78 232 80 262 92 288 C98 236 96 196 104 166 C136 150 178 118 198 80 C222 118 264 150 296 166 C304 196 302 236 308 288 C320 262 322 232 322 196 C324 100 280 48 200 48 Z', '#130D10')
      + line('M200 52 V84', 3, '#8A7078') + strands(['M110 140 Q146 108 182 76', 'M290 140 Q254 108 218 76'], '#5E4A54'),
    body: suit('#38694C') + oval(200, 316, 7, 7, '#FFFDF6', 3), face: [80, 320].map(x => oval(x, 232, 8, 8, '#FFFDF6', 3)).join('')},
  tiangco: {skin: '#C4906A', blush: '#B86A5A', shirt: '#EFE6CC', feet: 'leather', sleeve: '#EFE6CC', pants: '#23232B',
    hair: path('M90 184 C72 108 88 56 140 36 C180 8 270 12 300 52 C330 82 326 130 310 184 C304 140 292 112 272 100 C232 112 178 100 148 70 C132 104 102 118 90 184 Z', '#45404A')
      + strands(['M112 78 Q152 30 230 30', 'M148 62 Q200 92 288 86', 'M176 40 Q250 40 296 84', 'M96 150 Q98 118 112 100', 'M306 152 Q306 120 290 100'], '#D4D0D8'),
    body: path('M164 278 L200 300 L236 278 L232 300 L200 316 L168 300 Z', '#FBF5E2', 4) + line('M200 314 V470', 5, '#B9A87A')
      + [342, 374, 406, 438].map(y => oval(200, y, 4.5, 4.5, '#8A6A3A', 2)).join('')
      + [164, 236].map(x => line(`M${x} 312 V462`, 3, '#C2B07E') + [330, 354, 378, 402, 426, 450].map(y => line(`M${x - 7} ${y} q7 -9 14 0 q-7 9 -14 0`, 2.5, '#B39E66')).join('')).join(''), face: ''},
  tiquia: {skin: '#D09A74', blush: '#E0687A', shirt: '#2A52A8', feet: 'heels', sleeve: '#2A52A8', skirt: '#23294A',
    back: path('M200 36 C80 36 38 110 44 190 C46 244 40 278 70 292 C104 298 130 270 122 230 L278 230 C270 270 296 298 330 292 C360 278 354 244 356 190 C362 110 320 36 200 36 Z', '#6E3418'),
    hair: path('M66 214 C44 96 108 34 204 36 C300 36 356 96 334 214 C326 164 310 132 282 116 C226 140 156 128 130 90 C106 122 76 150 66 214 Z', '#6E3418')
      + strands(['M118 92 Q160 46 228 50', 'M150 90 Q214 128 296 108', 'M250 58 Q316 90 322 160'], '#C07848'),
    body: path('M168 280 L200 324 L232 280 Z', '#D09A74', 4) + [[182, 322], [200, 334], [218, 322]].map(([x, y]) => oval(x, y, 7, 7, '#F2C14E', 3)).join(''),
    face: `<g fill="none" stroke="#3A2A50" stroke-width="6"><rect x="124" y="170" width="66" height="44" rx="20"/><rect x="212" y="170" width="66" height="44" rx="20"/><path d="M190 188 q11 -8 22 0 M124 184 L70 176 M278 184 L330 176"/></g>` + [68, 332].map(x => oval(x, 236, 9, 9, '#F2C14E', 4)).join('')},
  lacson: {skin: '#AE744C', blush: '#A86054', shirt: '#22252F', feet: 'leather', sleeve: '#7A1420', pants: '#23232B', robe: true,
    hair: path('M88 178 C74 92 116 44 200 42 C286 40 328 92 312 178 C304 136 296 116 280 104 L262 76 C224 92 160 94 126 82 C106 106 96 134 88 178 Z', '#151114')
      + strands(['M128 74 Q180 48 252 58', 'M140 82 Q200 68 262 72'], '#4A444C') + strands(['M94 164 Q96 136 108 118', 'M308 164 Q306 136 294 118'], '#A8A2AC'),
    body: suit('#30343F', '#8A1E28'), face: ''},
};


const LOOKS: Partial<Record<Name, Look>> = {
  // Noa the host: bright open eyes and a friendly smile
  noa: {half: 116, head: 'M200 56 C290 56 320 108 318 178 C316 258 276 294 200 294 C124 294 84 258 82 178 C80 108 110 56 200 56 Z',
    eye: [17, 13], lid: .06, brow: 9, arch: 10, nose: 'M196 208 Q214 226 194 230', mouth: path('M170 244 Q200 254 232 240 Q224 268 200 269 Q176 268 170 244 Z', '#571A1E', 5) + path('M176 248 Q200 256 226 245 L222 253 Q200 260 181 253 Z', '#fff', 0, 'none')},
  // Lolo: a long kind face, heavy lids, bushy grey brows, a big nose, deep smile lines and forehead wrinkles
  lolo: {half: 110, head: 'M200 56 C282 56 312 108 310 180 C308 262 268 298 200 298 C132 298 92 262 90 180 C88 108 118 56 200 56 Z',
    eye: [14, 11], lid: .3, brow: 12, arch: 9, nose: 'M196 196 Q218 232 190 238',
    mouth: path('M172 252 Q200 264 230 250 Q224 274 200 275 Q176 274 172 252 Z', '#571A1E', 5) + path('M178 256 Q200 265 224 255 L220 261 Q200 268 182 262 Z', '#fff', 0, 'none'),
    lines: line('M134 114 Q200 98 266 114 M146 130 Q200 118 254 130', 3.5, '#6A3A2A', .55) + line('M110 190 l-12 -6 M110 202 l-14 2 M290 190 l12 -6 M290 202 l14 2', 3.5, '#6A3A2A', .6)
      + line('M160 238 Q144 258 150 282 M240 238 Q256 258 250 282', 4, '#6A3A2A', .65)
      + line('M130 150 q26 -14 50 -4 M220 146 q24 -10 50 4', 8, '#D8D4DC', .9)},
  // VP Sara: soft full cheeks, small chin, almond eyes with lashes, thin arched brows, small nose, full red lips
  sara: {half: 116, head: 'M200 58 C286 58 318 108 316 182 C316 254 258 298 200 298 C142 298 84 254 84 182 C82 108 114 58 200 58 Z',
    eye: [20, 11], lid: .24, lashes: true, brow: 6, arch: 14, nose: 'M197 216 Q190 226 202 228 Q212 228 208 222',
    mouth: path('M176 250 Q188 240 200 246 Q212 240 224 250 Q212 264 200 264 Q188 264 176 250 Z', '#A8283C', 4) + line('M178 251 Q200 255 222 251', 3, '#5A1220')},
  // Rep. Tiangco: long face with a wide chin, thick dark brows, long straight nose, broad easy smile with creases
  tiangco: {half: 108, head: 'M200 52 C280 52 308 108 308 182 C308 272 266 308 200 308 C134 308 92 272 92 182 C92 108 120 52 200 52 Z',
    eye: [17, 9], lid: .3, brow: 13, arch: 7, nose: 'M197 184 L190 228 Q200 238 214 230',
    mouth: path('M164 254 Q200 262 236 252 Q224 276 200 277 Q176 276 164 254 Z', '#571A1E', 5) + path('M170 256 Q200 263 230 255 L226 263 Q200 269 175 263 Z', '#fff', 0, 'none'),
    lines: line('M160 232 Q146 250 152 270 M240 232 Q254 250 248 270', 4, '#6A3A2A', .7)},
  // Malou Tiquia: round full face, small bright eyes, soft brows, button nose, a big open smile and a soft double chin
  tiquia: {half: 134, head: 'M200 64 C298 64 336 114 334 188 C332 266 280 298 200 298 C120 298 68 266 66 188 C64 114 102 64 200 64 Z',
    eye: [15, 10], lid: .12, lashes: true, brow: 6, arch: 9, nose: 'M188 222 Q200 234 212 222',
    mouth: path('M162 244 Q200 256 238 244 Q230 278 200 279 Q170 278 162 244 Z', '#B02A44', 5) + path('M170 249 Q200 258 230 249 L225 259 Q200 266 175 259 Z', '#fff', 0, 'none'),
    lines: line('M168 287 Q200 296 232 287', 3.5, '#6A3A2A', .5)},
  // Sen. Lacson: square jaw, narrow steady eyes, heavy straight brows, broad nose, a firm flat mouth and deep lines
  lacson: {half: 112, head: 'M200 58 C284 58 314 108 312 176 L308 240 C298 282 254 302 200 302 C146 302 102 282 92 240 L88 176 C86 108 116 58 200 58 Z',
    eye: [16, 7], lid: .34, brow: 14, arch: 1, nose: 'M196 192 L188 224 Q186 234 200 234 Q214 236 216 224',
    mouth: line('M170 258 Q200 252 230 258', 7, '#6E342E') + line('M184 270 Q200 274 216 270', 3, '#6A3A2A', .6),
    lines: line('M164 228 Q146 244 150 268 M236 228 Q254 244 250 268', 4.5, '#5A3020', .8) + line('M188 150 v16 M212 150 v16', 3.5, '#5A3020', .6)},
};

/** A face with its own shape: open eyes with a pupil, and this person's brows, nose and mouth. */
function likeness(f: Face, k: Look, blink: boolean, look: number, talk?: number): string {
  const shut = f === 'laugh', sad = f === 'sad', cross = f === 'angry', [rx, ry] = k.eye;
  const eye = (x: number) => {
    const s = x < 200 ? -1 : 1, y = 190;
    if (blink || shut) return line(`M${x - rx} ${y + 3} Q${x} ${y - 7} ${x + rx} ${y + 3}`, 6);
    const lid = y - ry + k.lid * ry * 2;
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="3"/>`
      + oval(x + look * 6, y + 1, Math.min(rx, ry) * .8, Math.min(rx, ry) * .8, '#2A1610') + oval(x + look * 6 + 3, y - 2, 2.6, 2.6, '#fff')
      + line(`M${x - rx - 3} ${lid + 2} Q${x} ${y - ry - 3} ${x + rx + 3} ${lid + 2}`, k.lashes ? 6.5 : 5)
      + (k.lashes ? line(`M${x + s * (rx + 1)} ${lid + 1} l${s * 9} -7`, 4) : '');
  };
  const brow = (x: number) => {
    const s = x < 200 ? -1 : 1, y = 188 - ry - 17, inner = x - s * 22, outer = x + s * 24;
    const up = f === 'shocked' ? -10 : f === 'think' && s > 0 ? -8 : 0, yi = y + up + (sad ? -9 : cross ? 11 : 0), yo = y + up + (sad ? 7 : cross ? -4 : 3);
    return line(`M${inner} ${yi} Q${x} ${y + up - k.arch} ${outer} ${yo}`, k.brow);
  };
  const still = sad ? line('M176 262 Q200 248 224 262', 6.5, '#7E302C') : f === 'shocked' ? oval(200, 254, 13, 17, '#571A1E', 5) : f === 'think' ? line('M182 254 Q204 256 228 245', 6.5, '#7E302C') : k.mouth;
  return brow(156) + brow(244) + eye(156) + eye(244) + line(k.nose, 5, '#6A3626') + (k.lines ?? '')
    + (talk !== undefined && talk >= .12 ? speaking(talk, '#7E302C') : still);
}

/** Twenty senator-judges in robes: unnamed, told apart by skin, hair and build. They are not likenesses of anyone. */
const SKINS = ['#B57A4E', '#D29A6C', '#C28A5C', '#A8704A', '#CFA07A'], HAIRS = ['#8E8A90', '#161012', '#2A1A14', '#4A3A36', '#161012', '#6A645F'];
const CUTS = [
  (c: string) => path('M84 172 C78 96 132 56 200 56 C272 56 322 100 316 172 C292 120 252 104 200 104 C148 104 108 122 84 172 Z', c),
  (c: string) => oval(200, 56, 52, 42, c, 7) + path('M82 192 C68 94 122 46 204 46 C292 46 342 100 318 194 C300 130 258 100 204 100 C150 104 104 130 82 192 Z', c),
  (c: string) => path('M84 176 C66 90 122 40 204 42 C290 38 338 88 316 178 C306 132 292 110 272 98 C222 92 164 100 122 92 C102 110 92 140 84 176 Z', c),
  (c: string) => path('M92 150 C100 116 116 100 136 94 L124 150 Z', c) + path('M308 150 C300 116 284 100 264 94 L276 150 Z', c),
];
const glasses = '<g fill="none" stroke="#2A2438" stroke-width="6"><rect x="126" y="170" width="62" height="40" rx="16"/><rect x="212" y="170" width="62" height="40" rx="16"/><path d="M188 186 q12 -8 24 0"/></g>';
export const SENATORS = Array.from({length: 20}, (_, i) => `sen${i}` as Name);
SENATORS.forEach((name, i) => {
  CAST[name] = {skin: SKINS[(i * 2) % 5], blush: '#C8685A', shirt: '#7A1420', sleeve: '#7A1420', robe: true, feet: 'leather',
    hair: CUTS[(i * 3 + (i >> 2)) % 4](HAIRS[(i * 5) % 6]), body: '', face: i % 4 === 1 ? glasses : ''};
});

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

/** The senator-judge's robe of the impeachment court, worn over everything. */
const ROBE = path('M146 312 Q200 284 254 312 L304 528 Q200 548 96 528 Z', '#7A1420', 8)
  + path('M162 304 L192 298 L184 532 L142 528 Z', '#D8B04A', 5) + path('M238 304 L208 298 L216 532 L258 528 Z', '#D8B04A', 5)
  + path('M176 296 L200 330 L224 296 Z', '#FBF8EE', 4);

/** The light of the room, baked onto the flat drawing: a shaded side and a warm (or cold) edge on the other. */
const ROOM: Record<Mood, {shade: string; shadeA: number; rim: string; wash: string; washA: number}> = {
  warm: {shade: '#3A1208', shadeA: .56, rim: '#FFC878', wash: '#8A3A10', washA: .16},
  day: {shade: '#3A2038', shadeA: .30, rim: '#FFF0C8', wash: '#FFD080', washA: .04},
  night: {shade: '#1C0C0A', shadeA: .55, rim: '#FFB45A', wash: '#3A2030', washA: .12},
};

export function draw(name: Name, p: Pose, mood: Mood = 'warm', lit: 'left' | 'right' = 'right', talk?: number): string {
  const c = CAST[name], l = ROOM[mood], k = LOOKS[name], HD = k?.head ?? HEAD, half = k?.half ?? 116;
  const limb = (d: string, w = 13) => line(d, w, LIMB);
  const leg = (i: number) => {
    const s = i ? 1 : -1, [kx, ky] = p.knees[i], [fx, fy] = p.feet[i];
    const shoe = c.feet === 'tsinelas' ? oval(fx + s * 9, fy - 1, 26, 9, '#3E86B8', 4) + oval(fx + s * 8, fy - 7, 17, 8, LIMB) + line(`M${fx + s * 2} ${fy - 16} L${fx + s * 18} ${fy - 6} L${fx + s * 4} ${fy - 3}`, 4, '#D8443A')
      : c.feet === 'leather' ? path(`M${fx - s * 14} ${fy - 14} Q${fx + s * 36} ${fy - 20} ${fx + s * 36} ${fy + 2} L${fx - s * 14} ${fy + 4} Z`, '#3A2018', 6) + line(`M${fx + s * 8} ${fy - 9} l${s * 14} 2`, 4, '#fff', .7)
      : c.feet === 'heels' ? path(`M${fx - s * 12} ${fy - 12} Q${fx + s * 30} ${fy - 14} ${fx + s * 34} ${fy + 2} L${fx + s * 4} ${fy - 2} L${fx - s * 8} ${fy + 6} L${fx - s * 14} ${fy + 4} Z`, '#C01E3C', 5)
      : oval(fx + s * 9, fy - 3, 21, 11, LIMB);
    const d = `M${200 + s * 30} ${456 + p.bob} Q${kx} ${ky} ${fx} ${fy - 6}`;
    return (c.pants && !c.skirt ? line(d, 46, INK) + line(d, 36, c.pants) : limb(d)) + shoe;
  };
  const arm = (i: number) => {
    const s = i ? 1 : -1, e = i ? p.re : p.le, h = i ? p.rh : p.lh;
    // a point near the wrist, on the curve of the arm
    const u = .78, at = (a: number, m: number, b: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * m + u * u * b;
    const wx = at(200 + s * 56, Number(e[0]), h[0]), wy = at(320, Number(e[1]), h[1]);
    const jewel = c.gold ? oval(wx, wy, 13, 13, '#F2C14E', 5) + (i === 0 && !c.bag ? oval(wx, wy, 6, 6, '#FBF8EE', 3) : '') : '';
    const bag = c.bag && i === 0 ? line(`M${h[0] - 22} ${h[1] + 34} Q${h[0]} ${h[1] - 18} ${h[0] + 22} ${h[1] + 34}`, 8, '#7A4A20') + path(`M${h[0] - 36} ${h[1] + 30} h72 l8 56 h-88 Z`, '#C89048', 6)
      + oval(h[0], h[1] + 50, 9, 9, '#F2C14E', 3) + line(`M${h[0] - 30} ${h[1] + 72} h60`, 3.5, '#7A4A20') : '';
    const d = `M${200 + s * 56} 320 Q${e} ${h}`;
    if (c.sleeve) return line(d, 44, INK) + line(d, 34, c.sleeve) + oval(h[0], h[1], 19, 19, c.skin, 6);
    return limb(d, 14) + jewel + bag + oval(h[0], h[1], 17, 17, LIMB) + oval(h[0] - 5, h[1] - 6, 5, 4, '#6A5A80', 0, .8);
  };
  const skinShape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
  const shading = (id: string, d: string) => `<path d="${d}" fill="url(#${id})"/><g clip-path="url(#clip-${id})"><path d="${d}" fill="none" stroke="${l.rim}" stroke-width="22" opacity=".55" transform="translate(${lit === 'right' ? -9 : 9} 3)"/></g><path d="${d}" fill="${l.wash}" opacity="${l.washA}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="8"/>`;
  const gradient = (id: string) => `<linearGradient id="${id}" x1="${lit === 'right' ? 0 : 1}" y1="0" x2="${lit === 'right' ? 1 : 0}" y2=".15"><stop offset="0" stop-color="${l.shade}" stop-opacity="${l.shadeA}"/><stop offset=".45" stop-color="${l.shade}" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>`;
  const ear = (x: number, s: number) => oval(x, 196, 20, 27, c.skin, 7) + line(`M${x + s * 4} 182 q${-s * 14} 8 ${-s * 4} 24`, 4, '#7A4430');
  const defs = `<defs>${gradient('h')}${gradient('b')}<clipPath id="clip-h"><path d="${HD}"/></clipPath><clipPath id="clip-b"><path d="${BODY}"/></clipPath></defs>`;
  // the head catches the room's light on top, and its chin shades the shirt
  const volume = `<radialGradient id="lit" cx="${lit === 'right' ? '.66' : '.34'}" cy=".28" r=".75"><stop offset="0" stop-color="${l.rim}" stop-opacity=".34"/><stop offset="1" stop-color="${l.rim}" stop-opacity="0"/></radialGradient><radialGradient id="low" cx=".5" cy="1.12" r=".75"><stop offset="0" stop-color="${l.shade}" stop-opacity=".55"/><stop offset="1" stop-color="${l.shade}" stop-opacity="0"/></radialGradient>`;
  const chin = `<g clip-path="url(#clip-b)"><ellipse cx="200" cy="292" rx="96" ry="40" fill="${l.shade}" opacity=".38"/></g>`;
  const head = `<g transform="rotate(${p.tilt.toFixed(1)} 200 290)">${c.back ?? ''}${ear(200 - half, -1)}${ear(200 + half, 1)}${skinShape(HD, c.skin)}${shading('h', HD)}<path d="${HD}" fill="url(#lit)"/><path d="${HD}" fill="url(#low)"/>`
    + oval(132, 224, 21, 12, c.blush, 0, .38) + oval(268, 224, 21, 12, c.blush, 0, .38)
    + (k ? likeness(p.face, k, p.blink, p.look, talk) : line('M196 204 Q214 222 194 226', 5, '#6A3626') + faceOf(p.face, c, p.blink, p.look, talk) + (talk === undefined ? '' : speaking(talk, c.lips ?? INK))) + (c.face ?? '') + c.hair
    + `<path d="${HD}" fill="${l.wash}" opacity="${l.washA}"/></g>`;
  const body = skinShape(BODY, c.shirt) + `<g clip-path="url(#clip-b)">${c.body}</g>` + shading('b', BODY) + chin + line('M146 402 q14 10 30 6 M250 372 q-12 10 -28 8', 3.5, INK, .45);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 400 600">${defs}<defs>${volume}</defs><g transform="rotate(${p.lean.toFixed(1)} 200 562)">${leg(0)}${leg(1)}`
    + `<g transform="translate(0 ${p.bob.toFixed(1)})">${c.skirt ? path('M130 440 L270 440 L288 522 Q200 536 112 522 Z', c.skirt, 7) : ''}${body}${c.robe ? ROBE : ''}${head}${arm(0)}${arm(1)}</g></g></svg>`;
}

