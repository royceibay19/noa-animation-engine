// The things of Part 2, drawn in the same ink style as the people.
import {uri} from './stage.tsx';

const svg = (w: number, h: number, body: string) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="#17121F" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`);
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const words = (x: number, y: number, size: number, s: string, fill = '#3A2418') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Arial" font-size="${size}" fill="${fill}" stroke="none">${s}</text>`;
const lines = (x: number, y: number, w: number, n: number, gap: number) => Array.from({length: n}, (_, i) => `<path d="M${x} ${y + i * gap} h${i % 3 === 2 ? w * .6 : w}" stroke="#8A7A6A" stroke-width="5" fill="none"/>`).join('');

export const ENVELOPE = svg(200, 140, rect(5, 5, 190, 130, '#E8CE9A') + path('M8 10 L100 82 L192 10') + words(100, 116, 20, 'PARA KAY APO'));
export const LETTER = svg(200, 260, rect(5, 5, 190, 250, '#FBF3DC') + words(100, 40, 19, 'Mahal kong apo,') + lines(26, 70, 148, 7, 24));
export const TITLE = svg(300, 390, rect(5, 5, 290, 380, '#F6EBC8') + rect(18, 18, 264, 354, 'none') + words(150, 70, 26, 'TITULO NG LUPA', '#1C4A2A')
  + circle(150, 130, 34, '#E8B83A') + words(150, 141, 30, '★') + words(150, 205, 20, 'May-ari:') + words(150, 245, 34, 'CHRISTIAN', '#8A1A1A') + lines(46, 280, 208, 4, 22));
export const PHONE = svg(100, 180, rect(5, 5, 90, 170, '#23232E', 18) + rect(16, 24, 68, 122, '#8FD6FA', 6) + circle(50, 162, 7, '#888'));
export const THERMOS = svg(120, 170, rect(22, 30, 70, 132, '#C83828', 18) + rect(34, 8, 46, 26, '#D8DCE4', 8) + path('M92 56 q26 6 18 66 l-16 4') + rect(22, 84, 70, 20, '#F2C14E', 2));
export const CUP = svg(90, 90, path('M14 18 H68 L60 80 H22 Z', '#F8F4EA') + path('M66 30 q24 0 12 26 l-14 2') + `<ellipse cx="41" cy="20" rx="27" ry="8" fill="#6A3A1A"/>`);
export const CARD = svg(80, 110, rect(5, 5, 70, 100, '#FBFAF4', 8) + words(24, 36, 30, 'A', '#C8202A') + path('M40 46 q-22 22 0 40 q22 -18 0 -40 Z', '#C8202A'));
export const FAN = svg(170, 130, [-30, -10, 10, 30].map((a, i) => `<g transform="rotate(${a} 85 130)">${rect(55, 14, 60, 90, '#FBFAF4', 8)}${words(70, 42, 22, ['K', 'Q', 'J', 'A'][i], i % 2 ? '#C8202A' : '#16161C')}</g>`).join(''));
export const BASKET = svg(220, 170, path('M40 76 q70 -92 140 0') + circle(70, 76, 30, '#C8302A') + circle(122, 64, 32, '#F2A81E') + circle(166, 80, 26, '#7AB83A') + path('M84 50 q40 -34 66 4 q-34 22 -66 -4 Z', '#F2D23A')
  + path('M20 84 H200 L176 160 H44 Z', '#B8823C') + path('M30 108 H190 M38 134 H182 M70 84 v76 M110 84 v76 M150 84 v76'));
export const CAKE = svg(220, 170, `<ellipse cx="110" cy="146" rx="100" ry="16" fill="#D8DCE4"/>` + rect(30, 66, 160, 80, '#E890A8', 14) + path('M30 80 q20 30 40 0 q20 30 40 0 q20 30 40 0 q20 30 40 0 v-16 H30 Z', '#FFF4E0')
  + [70, 110, 150].map(x => rect(x - 5, 28, 10, 36, '#8FD6FA', 2) + path(`M${x} 6 q-10 14 0 20 q10 -6 0 -20 Z`, '#FFB030')).join(''));
export const PLATE = svg(160, 100, `<ellipse cx="80" cy="50" rx="74" ry="42" fill="#F8F6EE"/><ellipse cx="80" cy="48" rx="48" ry="24" fill="#E4E8EC"/>` + circle(62, 50, 8, '#C8782A') + circle(100, 44, 5, '#C8782A'));
export const SPONGE = svg(100, 70, rect(8, 16, 84, 44, '#F2D23A', 12) + rect(8, 46, 84, 16, '#3E9A4A', 6));
export const TRAY = svg(300, 120, path('M10 80 H290 L270 106 H30 Z', '#8A8E98') + [70, 210].map(x => `<ellipse cx="${x}" cy="78" rx="52" ry="14" fill="#F8F6EE"/>` + path(`M${x - 34} 72 q34 -46 68 0 Z`, x > 100 ? '#C8782A' : '#FFFDF6')).join('') + rect(132, 40, 36, 40, '#D8922A', 6));
export const PEN = svg(40, 130, rect(12, 6, 16, 96, '#2A4A8A', 6) + path('M12 100 L20 124 L28 100 Z', '#E8D8A0'));
export const SPOON = svg(80, 130, `<ellipse cx="40" cy="30" rx="24" ry="28" fill="#E8ECF4"/>` + rect(34, 54, 12, 70, '#D8DCE4', 6) + `<ellipse cx="40" cy="28" rx="14" ry="16" fill="#C8782A"/>`);
export const BUTTONS = ['#C8382A', '#2A6A9A', '#E8B83A', '#3E9A4A', '#E8E0D0', '#8A4AA8'];
