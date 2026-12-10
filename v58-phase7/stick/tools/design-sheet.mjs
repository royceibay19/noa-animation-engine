// Writes the three Noa design options side by side (HTML + PNG) so the user can pick one.
// Run: node --no-warnings --experimental-strip-types v58-phase7/stick/tools/design-sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {noaSvg, DESIGNS, FACES} from '../noa.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root, 'out', `stick-designs-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});
const svg = (o, w) => noaSvg(o).replace('width="800" height="1200"', `width="${w}" height="${w * 1.5}"`);
const NOTES = {a: 'Classic tuft, star shirt', b: 'Side-swept hair, hoodie', c: 'Spiky hair, open overshirt'};
// Gradient ids repeat per design: every copy defines the same gradient, so sharing ids in one page is harmless.
const column = d => `<div class="col"><h1>${d.toUpperCase()}</h1><p>${NOTES[d]}</p>${svg({design: d, view: 'front', face: 'neutral'}, 340)}
<div class="faces">${FACES.map(face => `<figure><div class="crop">${svg({design: d, view: 'front', face}, 150)}</div><figcaption>${face}</figcaption></figure>`).join('')}</div></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:linear-gradient(#F6DFB4,#E9BE86);font-family:Arial,sans-serif;color:#1C1818}
.row{display:flex;justify-content:space-around;padding:16px}.col{width:370px;text-align:center;background:#ffffff66;border-radius:24px;padding:8px 0 16px}
h1{margin:6px 0 0;font-size:54px}p{margin:2px 0 8px;font-size:21px}.faces{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
figure{margin:0;width:112px}.crop{width:112px;height:98px;overflow:hidden;position:relative}.crop svg{position:absolute;left:-19px;top:0}figcaption{font-size:15px}
</style><div class="row">${DESIGNS.map(column).join('')}</div>`;
const page = path.join(dir, 'sheet.html'), png = path.join(dir, 'sheet.png');
fs.writeFileSync(page, html);
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  `--user-data-dir=${path.join(dir, 'chrome-profile')}`, '--window-size=1200,920', `--screenshot=${png}`, pathToFileURL(page).href], {stdio: 'ignore', timeout: 90000});
console.log(png);
