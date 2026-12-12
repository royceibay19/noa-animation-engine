// Flat drawings used in the balut video besides the people: eggs, the duck, signs and symbols.
// Every drawing is 400 x 600, so it can stand in the 3D world the same way the characters do.
const INK = '#241612';
const wrap = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${inside}</svg>`;
const OVAL = 'M200 40 C310 40 380 240 380 350 C380 480 300 560 200 560 C100 560 20 480 20 350 C20 240 90 40 200 40 Z';

/** A branching vein that grows from its start as `k` goes 0 to 1. */
const vein = (d: string, w: number, k: number) => k <= 0 ? '' : `<path d="${d}" pathLength="100" stroke-dasharray="${(100 * Math.min(1, k)).toFixed(1)} 100" stroke-width="${w}"/>`;
const VEINS: [string, number, number][] = [
  ['M205 345 C190 290 150 270 130 200', 11, 0], ['M165 265 C125 262 100 232 66 232', 8, .25], ['M143 222 C152 190 135 160 142 120', 7, .45], ['M118 245 C98 282 76 292 56 325', 6, .55],
  ['M232 340 C262 290 248 232 290 185', 10, .1], ['M258 262 C300 264 322 240 350 245', 7, .35], ['M268 218 C248 180 264 148 244 110', 7, .5], ['M300 263 C310 302 342 322 355 358', 6, .6],
  ['M170 405 C130 412 108 450 74 455', 9, .2], ['M124 428 C132 462 112 488 124 515', 6, .55], ['M248 410 C282 430 286 470 328 485', 9, .3], ['M276 452 C258 486 272 508 252 535', 6, .65],
  ['M205 310 C205 250 190 220 205 160', 7, .3], ['M200 215 C225 190 218 150 232 125', 5, .7],
];
/** The egg held to the light. `veins` and `shadow` go from 0 (nothing seen) to 1. */
export function candled({veins = 1, shadow = 1, beat = 0}: {veins?: number; shadow?: number; beat?: number}) {
  const s = 1 + beat * .06;
  return wrap(`<defs><radialGradient id="e" cx=".5" cy=".58" r=".62"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".45" stop-color="#FFB53A"/><stop offset="1" stop-color="#B8480C"/></radialGradient></defs>
<path d="${OVAL}" fill="url(#e)" stroke="${INK}" stroke-width="11"/>
<g fill="none" stroke="#8E1B0E" stroke-linecap="round">${VEINS.map(([d, w, at]) => vein(d, w, (veins - at * .7) / .3)).join('')}</g>
${shadow > 0 ? `<g opacity="${(.92 * shadow).toFixed(2)}" transform="translate(205,370) scale(${(s * (.6 + .4 * shadow)).toFixed(3)}) translate(-205,-370)"><path d="M205 305 C278 295 302 368 262 414 C235 448 165 446 148 398 C132 345 160 312 205 305 Z" fill="#3A1206"/><circle cx="238" cy="347" r="18" fill="#120401"/></g>` : ''}
<path d="M92 190 Q112 120 165 88" fill="none" stroke="#FFF6D8" stroke-width="16" stroke-linecap="round" opacity=".75"/>`);
}

/** A plain duck egg. `crack` adds a zig-zag; `inside` shows what is in it, like an X-ray. */
export function egg({crack = false, inside = ''}: {crack?: boolean; inside?: '' | 'chick' | 'empty'} = {}) {
  const chick = `<circle cx="205" cy="360" r="105" fill="#FFD23F" stroke="${INK}" stroke-width="9"/><circle cx="232" cy="270" r="70" fill="#FFDE66" stroke="${INK}" stroke-width="9"/><path d="M288 268 l54 20 l-54 20 Z" fill="#F28C28" stroke="${INK}" stroke-width="7"/><path d="M226 252 q16 -14 32 0" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M140 370 q50 60 110 10" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
  const yolk = `<circle cx="200" cy="370" r="95" fill="#F9C623" stroke="${INK}" stroke-width="8"/><circle cx="170" cy="340" r="24" fill="#FFF0A8"/>`;
  return wrap(`<path d="${OVAL}" fill="${inside ? '#BFE6FF' : '#E8EFDF'}" stroke="${INK}" stroke-width="13"/>`
    + (inside ? (inside === 'chick' ? chick : yolk) : `<path d="M330 250 C372 340 365 470 265 535 C330 470 350 360 330 250 Z" fill="#B9C9B4"/>`)
    + `<path d="M95 200 Q115 125 170 90" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".9"/>`
    + (crack ? `<path d="M40 290 L110 330 L150 270 L205 345 L255 285 L300 350 L370 300 M205 345 L190 420 L225 455" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>` : ''));
}
/** The broken egg: two shell halves and a splash. */
export const broken = wrap(`<path d="M30 520 Q90 440 150 500 Q210 430 270 495 Q350 450 375 530 Q280 580 200 560 Q100 585 30 520 Z" fill="#FFF6D0" stroke="${INK}" stroke-width="10"/><circle cx="205" cy="510" r="52" fill="#F9C623" stroke="${INK}" stroke-width="8"/>
<path d="M40 330 C30 420 90 470 150 460 L130 420 L165 395 L120 370 L140 325 L95 350 Z" fill="#E8EFDF" stroke="${INK}" stroke-width="11" stroke-linejoin="round" transform="rotate(-18 95 395)"/>
<path d="M360 300 C375 390 320 450 255 440 L275 400 L240 375 L285 350 L262 305 L310 322 Z" fill="#E8EFDF" stroke="${INK}" stroke-width="11" stroke-linejoin="round" transform="rotate(20 305 375)"/>`);

export function duck(angry: boolean) {
  return wrap(`<path d="M60 430 Q50 340 150 335 L215 335 Q215 280 215 250 Q225 160 300 170 Q372 182 360 262 Q352 315 305 325 Q350 400 320 460 Q270 540 160 525 Q85 515 60 430 Z" fill="#B98552" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
<path d="M112 395 Q190 360 255 420 Q200 490 120 455 Z" fill="#8E5F38" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
<path d="M352 238 Q420 232 398 272 Q380 288 350 278 Z" fill="#F29B1D" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
${angry
    ? `<path d="M262 196 L322 224" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><circle cx="304" cy="238" r="17" fill="#fff" stroke="${INK}" stroke-width="7"/><circle cx="309" cy="241" r="7" fill="${INK}"/><path d="M340 140 q14 14 0 28 M376 140 q-14 14 0 28 M344 136 q14 14 28 0 M344 172 q14 -14 28 0" fill="none" stroke="#D7261E" stroke-width="9" stroke-linecap="round"/>`
    : `<path d="M285 232 q19 -22 38 0" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`}
<path d="M150 528 l-16 40 h48 M240 524 l10 44 h48" fill="none" stroke="#F29B1D" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`);
}

/** A red X, a green check, a question mark. */
export const cross = wrap(`<g stroke-linecap="round"><path d="M80 200 L320 440 M320 200 L80 440" stroke="${INK}" stroke-width="82"/><path d="M80 200 L320 440 M320 200 L80 440" stroke="#E3271C" stroke-width="52"/></g>`);
export const check = wrap(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M70 330 L165 425 L335 215" stroke="${INK}" stroke-width="82"/><path d="M70 330 L165 425 L335 215" stroke="#3FBF4A" stroke-width="52"/></g>`);
export const question = wrap(`<text x="200" y="470" text-anchor="middle" font-family="Arial Black, Arial" font-size="440" fill="#FFE14D" stroke="${INK}" stroke-width="34" paint-order="stroke">?</text>`);
export const glass = wrap(`<path d="M255 385 L355 540" stroke="${INK}" stroke-width="64" stroke-linecap="round"/><path d="M262 396 L352 534" stroke="#8A5A28" stroke-width="38" stroke-linecap="round"/><circle cx="180" cy="270" r="145" fill="#CDEBFF" fill-opacity=".35" stroke="${INK}" stroke-width="40"/><circle cx="180" cy="270" r="145" fill="none" stroke="#D6A44B" stroke-width="18"/><path d="M95 230 Q115 165 180 150" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>`);
export const snow = wrap(`<g stroke="#BFE6FF" stroke-width="30" stroke-linecap="round"><path d="M200 160 V440 M80 230 L320 370 M80 370 L320 230"/></g>`);
export const ball = wrap(`<circle cx="200" cy="300" r="140" fill="#B9A2FF" stroke="${INK}" stroke-width="16"/><circle cx="155" cy="255" r="38" fill="#fff" opacity=".8"/><path d="M80 470 H320 L290 410 H110 Z" fill="#6B4A9E" stroke="${INK}" stroke-width="14" stroke-linejoin="round"/>`);

/** Words on a wooden sign or a burst, for the few places the picture needs them. */
export function sign(text: string, fill = '#F4E3BC', color = INK) {
  const size = Math.floor(Math.min(110, 340 / .74 / Math.max(3, text.length)));
  return wrap(`<rect x="12" y="215" width="376" height="170" rx="26" fill="${fill}" stroke="${INK}" stroke-width="14"/><text x="200" y="${300 + size * .36}" text-anchor="middle" font-family="Arial Black, Arial" font-size="${size.toFixed(0)}" fill="${color}">${text}</text>`);
}
export function shout(text: string) {
  return wrap(`<path d="M200 170 L238 220 L305 185 L305 248 L388 250 L335 300 L392 355 L308 358 L312 428 L240 388 L200 440 L160 388 L88 428 L92 358 L8 355 L65 300 L12 250 L95 248 L95 185 L162 220 Z" fill="#FFE14D" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/><text x="200" y="325" text-anchor="middle" font-family="Arial Black, Arial" font-size="${Math.min(76, 440 / text.length).toFixed(0)}" fill="#D7261E" stroke="${INK}" stroke-width="9" paint-order="stroke">${text}</text>`);
}

/** A loose duck feather. */
export const feather = wrap(`<path d="M200 150 C290 210 280 370 205 440 C120 370 115 215 200 150 Z" fill="#D9AE7C" stroke="${INK}" stroke-width="18"/><path d="M200 190 L205 500" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>`);
/** The white smear behind something swung fast. */
export const swoosh = wrap(`<path d="M360 140 C90 170 20 330 60 480 C100 340 190 250 360 230 Z" fill="#fff" opacity=".85"/><path d="M370 260 C220 270 140 340 125 440" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".7"/>`);
/** Lines bursting outward, put behind a face for a shock. */
export const zing = wrap(Array.from({length: 18}, (_, i) => {const a = i / 18 * Math.PI * 2, r = i % 2 ? 120 : 140;
  return `<path d="M${200 + Math.cos(a) * r} ${300 + Math.sin(a) * r * 1.2} L${200 + Math.cos(a) * 196} ${300 + Math.sin(a) * 250}" stroke="#fff" stroke-width="${i % 2 ? 9 : 15}" stroke-linecap="round"/>`;}).join(''));
