// Part 4's drawn things: the torn photo and bowl of Part 3, the old title with a name, the baby, the money, the keys, the box.
import {uri} from '../lata2/stage.tsx';

const INK = '#17121F';

// ---- the old photograph: her half (young Lola with a baby), his half (a little boy at her side), and the two together
const TEAR = '200,0 182,40 214,82 188,124 216,168 186,210 204,240';
const PICTURE = `<rect width="400" height="240" fill="#D9C08C"/><rect x="12" y="12" width="376" height="216" fill="#C4A470"/>
  <g stroke="#3A2414" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M84 240 C86 160 112 138 140 138 C168 138 194 160 196 240 Z" fill="#8A6A48"/>
  <circle cx="140" cy="54" r="22" fill="#3A2414"/><circle cx="140" cy="96" r="44" fill="#D8B080"/><path d="M96 92 C98 46 182 46 184 92 C164 70 120 70 96 92 Z" fill="#3A2414"/>
  <path d="M122 94 q8 -7 16 0 M148 94 q8 -7 16 0 M128 114 q14 12 28 0" fill="none"/>
  <ellipse cx="112" cy="178" rx="36" ry="26" fill="#EBDDB8" transform="rotate(-24 112 178)"/><circle cx="96" cy="162" r="19" fill="#D8B080"/><path d="M90 162 h5 M101 160 h5 M94 170 q4 3 8 0" fill="none"/>
  <path d="M86 196 q34 24 82 -2" fill="none"/>
  <path d="M254 240 C256 196 272 184 292 184 C312 184 328 196 330 240 Z" fill="#6A5238"/><circle cx="292" cy="146" r="36" fill="#D8B080"/><path d="M256 142 C254 100 330 100 328 142 C312 126 272 126 256 142 Z" fill="#3A2414"/>
  <path d="M278 148 h9 M297 148 h9 M282 164 q10 8 20 0" fill="none"/></g>`;
const photo = (part: 'hers' | 'his' | 'whole') => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
  <clipPath id="c"><polygon points="${part === 'hers' ? '0,0 ' + TEAR + ' 0,240' : part === 'his' ? '400,0 ' + TEAR + ' 400,240' : '0,0 400,0 400,240 0,240'}"/></clipPath>
  <g clip-path="url(#c)">${PICTURE}${part === 'whole' ? '' : `<polyline points="${TEAR}" fill="none" stroke="#FBF3DC" stroke-width="12"/>`}</g></svg>`);
export const HERS = photo('hers'), HIS = photo('his'), WHOLE = photo('whole');
export const BOWL = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M14 46 Q22 112 100 112 Q178 112 186 46 Z" fill="#F4EEDF"/><ellipse cx="100" cy="46" rx="86" ry="24" fill="#D8922A"/><circle cx="74" cy="44" r="9" fill="#7AB83A"/><circle cx="122" cy="48" r="11" fill="#E8701C"/></g></svg>`);
export const oldTitle = (name: string) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="390" viewBox="0 0 300 390"><path d="M8 10 L292 4 L286 382 L12 386 Z" fill="#D8B86A" stroke="${INK}" stroke-width="5"/>
  <rect x="22" y="22" width="256" height="344" fill="none" stroke="#6A4A1A" stroke-width="4"/><circle cx="60" cy="330" r="26" fill="#A8782A" opacity=".45"/><circle cx="240" cy="70" r="20" fill="#A8782A" opacity=".4"/>
  <text x="150" y="70" text-anchor="middle" font-family="Arial Black, Arial" font-size="26" fill="#3A2A0A">TITULO NG LUPA</text><text x="150" y="104" text-anchor="middle" font-family="Arial Black, Arial" font-size="24" fill="#8A1A1A">1975</text>
  <text x="150" y="180" text-anchor="middle" font-family="Arial Black, Arial" font-size="20" fill="#3A2A0A">May-ari:</text><text x="150" y="224" text-anchor="middle" font-family="Arial Black, Arial" font-size="${name.startsWith('?') ? 30 : 40}" fill="#3A2A0A">${name}</text>
  ${[260, 282, 304, 326].map(y => `<path d="M48 ${y} h204" stroke="#6A4A1A" stroke-width="5"/>`).join('')}</svg>`);
/** A baby in a white blanket; `cry` opens its mouth and lets the tears go. */
export const baby = (cry: boolean) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="170" viewBox="0 0 200 170"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
  <path d="M30 70 Q10 150 100 162 Q190 150 170 70 Q140 96 100 96 Q60 96 30 70 Z" fill="#EBDDB8"/><circle cx="100" cy="62" r="50" fill="#D8A878"/>
  <path d="M82 18 q18 -18 30 2" fill="none"/><path d="M50 112 q50 26 100 2" fill="none" stroke="#B8A880"/></g>
  <g stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round">${cry ? '<path d="M70 52 l18 8 M130 52 l-18 8"/><ellipse cx="100" cy="86" rx="16" ry="15" fill="#571A1E"/>' : '<path d="M72 58 q9 6 18 0 M110 58 q9 6 18 0 M90 84 q10 6 20 0"/>'}</g>
  ${cry ? [56, 144].map(x => `<path d="M${x} 66 q-11 17 0 24 q12 -5 0 -24 Z" fill="#8FD6FA" stroke="${INK}" stroke-width="4"/>`).join('') : ''}</svg>`);
export const MONEY = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90" viewBox="0 0 160 90"><g stroke="${INK}" stroke-width="5"><rect x="8" y="10" width="144" height="70" rx="6" fill="#9AC88A"/><circle cx="80" cy="45" r="20" fill="#C8E0B0"/></g>
  <text x="80" y="53" text-anchor="middle" font-family="Arial Black, Arial" font-size="22" fill="#2E5A2A">₱</text></svg>`);
export const COINS = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="70" viewBox="0 0 120 70"><g stroke="${INK}" stroke-width="5" fill="#E8C050"><circle cx="34" cy="40" r="24"/><circle cx="66" cy="34" r="24"/><circle cx="90" cy="44" r="22"/></g></svg>`);
export const LADLE = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="180" viewBox="0 0 90 180"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M45 12 V120" fill="none" stroke-width="16"/><path d="M45 14 V118" fill="none" stroke="#C8CCD4" stroke-width="7"/><path d="M14 122 h62 q-2 44 -31 46 q-29 -2 -31 -46 Z" fill="#C8CCD4"/></g></svg>`);
/** Half a key: the bow and shank (left), or the shank end and teeth (right); `whole` is the two together. */
export const key = (part: 'left' | 'right' | 'whole') => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160" viewBox="0 0 400 160"><clipPath id="k"><polygon points="${part === 'left' ? '0,0 210,0 186,62 214,92 190,160 0,160' : part === 'right' ? '400,0 210,0 186,62 214,92 190,160 400,160' : '0,0 400,0 400,160 0,160'}"/></clipPath>
  <g clip-path="url(#k)" fill="#D8A83A" stroke="${INK}" stroke-width="9" stroke-linejoin="round"><path d="M80 22 C44 22 20 46 20 80 C20 114 44 138 80 138 C110 138 132 120 138 98 H306 V134 H332 V110 H346 V128 H376 V98 L390 80 L376 62 H138 C132 40 110 22 80 22 Z"/><circle cx="76" cy="80" r="22" fill="#5A3A10"/></g></svg>`);
export const BOX = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220" viewBox="0 0 300 220"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M20 80 L60 30 H240 L280 80 Z" fill="#8A5424"/><rect x="20" y="80" width="260" height="126" fill="#6A3C18"/>
  <path d="M70 80 V206 M230 80 V206" fill="none" stroke="#3A2410" stroke-width="16"/><rect x="128" y="96" width="44" height="52" rx="8" fill="#D8A83A"/></g><circle cx="150" cy="116" r="8" fill="${INK}"/><path d="M150 118 v18" stroke="${INK}" stroke-width="7"/></svg>`);
