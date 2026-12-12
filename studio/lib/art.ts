// Flat drawings of the heist video: money, screens, signs, the map. Each is 400 x 600, like the characters.
const INK = '#1D1420';
const wrap = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${inside}</svg>`;
const text = (x: number, y: number, size: number, s: string, fill = INK, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Arial" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 14, edge = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${edge}"/>`;

/** One dollar bill. */
export const bill = wrap(box(40, 220, 320, 160, '#7FCB78', 12, 14) + `<rect x="70" y="246" width="260" height="108" rx="8" fill="none" stroke="#2F7A39" stroke-width="9"/><circle cx="200" cy="300" r="42" fill="#D9F2C9" stroke="#2F7A39" stroke-width="8"/>` + text(200, 326, 74, '$', '#2F7A39'));

/** Big words that burn: amounts and names. */
export function amount(words: string, fill = '#FFD93A') {
  const size = Math.floor(Math.min(120, 500 / Math.max(3, words.length)));
  return wrap(text(200, 300 + size * .36, size, words, fill, `stroke="${INK}" stroke-width="20" stroke-linejoin="round" paint-order="stroke"`));
}

/** A round red stop sign with a word. */
export const stop = (word: string) => wrap(`<path d="M135 130 H265 L370 235 V365 L265 470 H135 L30 365 V235 Z" fill="#E3271C" stroke="#fff" stroke-width="20"/><path d="M135 130 H265 L370 235 V365 L265 470 H135 L30 365 V235 Z" fill="none" stroke="${INK}" stroke-width="7"/>` + text(200, 322, Math.min(80, 420 / word.length), word, '#fff'));

/** A green street name plate. */
export const streetSign = wrap(`<rect x="188" y="330" width="24" height="270" fill="#8A93A0" stroke="${INK}" stroke-width="9"/>` + box(16, 190, 368, 150, '#1F7A4D', 18, 12) + `<rect x="34" y="208" width="332" height="114" rx="8" fill="none" stroke="#fff" stroke-width="6"/>` + text(200, 270, 58, 'JUPITER', '#fff') + text(200, 310, 32, 'STREET', '#fff'));

/** A cargo ship with its name on the side. */
export const ship = wrap(`<path d="M20 340 H380 L330 450 H80 Z" fill="#8E2F2A" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>` + box(70, 268, 60, 72, '#E8A23C', 4, 8) + box(136, 268, 60, 72, '#3F7FC4', 4, 8) + box(103, 200, 60, 68, '#5BAA52', 4, 8) + box(258, 230, 86, 110, '#F1EEE4', 6, 9) + box(278, 180, 34, 52, '#3A3A44', 3, 8)
  + [274, 308].map(x => `<rect x="${x}" y="252" width="22" height="22" fill="#6FB6E8" stroke="${INK}" stroke-width="5"/>`).join('') + text(200, 420, 56, 'JUPITER', '#fff'));

/** A computer screen full of green code, with a mail icon blinking in the corner (the clue that pays off later). */
export function codeScreen(t: number, mail = true) {
  const lines = Array.from({length: 11}, (_, i) => {const n = (i + Math.floor(t * 7)) % 13; return `<rect x="${52 + (n % 3) * 22}" y="${182 + i * 22}" width="${70 + ((n * 53) % 190)}" height="9" rx="4" fill="${n % 4 ? '#4CFF8F' : '#C8FFE0'}"/>`;}).join('');
  const blink = mail && Math.floor(t * 2.5) % 2 === 0 ? `<g transform="translate(292 180)">${box(0, 0, 56, 38, '#FFE14D', 5, 5)}<path d="M3 5 L28 24 L53 5" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="54" cy="2" r="12" fill="#E3271C"/></g>` : '';
  return wrap(box(24, 150, 352, 300, '#06180F', 16, 14) + lines + blink);
}

/** The fake order on a screen. */
export const orderScreen = wrap(box(24, 130, 352, 340, '#F7F7FA', 18, 13) + `<rect x="30" y="136" width="340" height="62" rx="10" fill="#27407A"/>` + text(200, 179, 34, 'TRANSFER ORDER', '#fff')
  + text(200, 262, 40, 'ILIPAT:', '#5A6070') + text(200, 330, 56, '$951,000,000', '#128A3A') + box(100, 372, 200, 62, '#E3271C', 12, 7) + text(200, 416, 40, 'SEND', '#fff'));

/** A job application email; `pressed` shows the button being clicked. */
export function emailScreen(pressed: boolean) {
  return wrap(box(14, 70, 372, 470, '#FFFFFF', 22, 13) + `<rect x="21" y="77" width="358" height="76" rx="14" fill="#C9362C"/>` + text(200, 128, 42, 'NEW EMAIL', '#fff')
    + text(200, 205, 32, 'Mag-a-apply po!', INK) + `<circle cx="200" cy="278" r="44" fill="#E8D2B8" stroke="${INK}" stroke-width="8"/><path d="M170 266 q30 -44 60 0" fill="#3A2A20"/><circle cx="186" cy="278" r="6" fill="${INK}"/><circle cx="214" cy="278" r="6" fill="${INK}"/><path d="M182 297 q18 14 36 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    + [350, 374].map(y => `<rect x="80" y="${y}" width="240" height="10" rx="5" fill="#B8BCC8"/>`).join('')
    + box(66, 420, 268, 76, pressed ? '#14562A' : '#2FA84F', 16, pressed ? 14 : 8) + text(200, 470, 34, 'BUKSAN CV', '#fff'));
}

/** A pointing cartoon hand. */
export const finger = wrap(`<path d="M150 590 L142 460 Q96 420 108 368 Q122 346 160 378 L164 150 Q166 116 192 116 Q220 116 220 150 L222 320 Q244 296 264 322 Q290 302 308 332 Q344 318 348 360 Q356 470 300 520 L296 590 Z" fill="#FFF6E8" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>`);

/** The link on a phone, crossed by a warning. */
export const phoneLink = wrap(box(70, 60, 260, 480, '#1C2438', 40, 13) + box(92, 112, 216, 360, '#F4F6FA', 10, 6) + text(200, 190, 30, 'Panalo ka!', INK) + box(112, 230, 176, 54, '#DCE8FF', 10, 5) + text(200, 266, 25, 'click-dito.xyz', '#1D55C9', 'text-decoration="underline"')
  + `<path d="M200 310 L268 432 H132 Z" fill="#FFD93A" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` + text(200, 418, 76, '!', INK) + `<circle cx="200" cy="506" r="18" fill="#8A93AA"/>`);

/** Sea map: Bangladesh on the left, the Philippines on the right (simplified shapes). */
export function map(k: number) {
  const land = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  const path = 'M92 258 Q210 130 305 282';
  return wrap(box(6, 100, 388, 410, '#4FA8DE', 26, 10)
    + land('M12 150 L130 120 L170 190 L120 250 L108 300 L80 270 L60 340 L30 280 L12 270 Z', '#C9D78A') + land('M66 232 L112 226 L122 262 L96 282 L72 270 Z', '#E8A23C')
    + land('M290 250 L322 238 L336 280 L318 306 L330 330 L306 322 L300 292 Z', '#FFD93A') + land('M312 346 L338 340 L350 366 L330 374 Z', '#FFD93A') + land('M318 388 L356 384 L368 430 L338 444 L310 420 Z', '#FFD93A') + land('M270 372 L290 360 L276 410 L254 420 Z', '#FFD93A')
    + `<path d="${path}" pathLength="100" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(100 * Math.min(1, Math.max(0, k))).toFixed(1)} 100"/>`
    + text(95, 322, 24, 'BANGLADESH', INK, 'stroke="#fff" stroke-width="6" paint-order="stroke"') + text(300, 482, 26, 'PILIPINAS', INK, 'stroke="#fff" stroke-width="6" paint-order="stroke"')
    + (k >= 1 ? `<circle cx="305" cy="282" r="20" fill="#E3271C" stroke="#fff" stroke-width="8"/>` : ''));
}

/** A day on a tear-off calendar. */
export const calendar = (top: string, big: string, small: string, red = '#C9362C') => wrap(box(40, 150, 320, 320, '#FFFCF2', 22, 13) + `<rect x="47" y="157" width="306" height="82" rx="12" fill="${red}"/>` + text(200, 215, Math.min(44, 440 / top.length), top, '#fff') + text(200, 366, Math.min(104, 390 / big.length), big, INK) + text(200, 434, Math.min(36, 420 / small.length), small, '#5A6070') + [110, 290].map(x => `<rect x="${x - 10}" y="128" width="20" height="56" rx="9" fill="#9AA2B0" stroke="${INK}" stroke-width="7"/>`).join(''));

/** A printed sheet. */
export const paper = wrap(box(90, 150, 220, 300, '#FFFFFF', 6, 11) + [200, 235, 270, 305, 340, 375].map(y => `<rect x="120" y="${y}" width="${y % 70 ? 160 : 120}" height="11" rx="5" fill="#9AA2B0"/>`).join(''));
