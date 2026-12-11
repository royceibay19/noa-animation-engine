// Balut thumbnails: Facebook, TikTok and Instagram (1080x1920), YouTube (1280x720).
//   node --no-warnings --experimental-strip-types v58-balut-thumb\make.mjs
// Instagram and Facebook crop tall pictures on the profile, so the words and faces stay in the middle.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {noaSvg, NOA_DESIGN} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {toonSvg} from '../v58-balut/toon.ts';
import {candled} from '../v58-balut/art.ts';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'out', `balut-thumbs-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});

const nodeModules = path.resolve(here, '../../noa-engine/node_modules'), req = createRequire(path.join(nodeModules, 'noop.js'));
const {bundle} = req('@remotion/bundler'), api = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(here, 'cutouts.tsx'), enableCaching: false, publicDir: path.join(here, '..', 'v58-phase7', 'public'),
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nodeModules, 'node_modules']}})});
async function picture(id, name, scale = 1) {
  const output = path.join(dir, `${name}.png`);
  await api.renderStill({serveUrl, composition: await api.selectComposition({serveUrl, id, browserExecutable: CHROME}), output, scale,
    imageFormat: 'png', browserExecutable: CHROME, chromiumOptions: {gl: 'angle'}, timeoutInMilliseconds: 120000});
  return `data:image/png;base64,${fs.readFileSync(output).toString('base64')}`;
}
const food = await picture('Food', 'food'), nena = await picture('Nena', 'nena');
const uri = svg => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const magbabalut = uri(toonSvg({who: 'magbabalut', face: 'shocked', arms: 'cheer'}));
const glowing = uri(candled({veins: 1, shadow: 1}).replace(/<svg (?![^>]*width=)/, '<svg width="800" height="1200" '));
const storeTall = await picture('StoreTall', 'store-tall', 2), storeWide = await picture('StoreWide', 'store-wide', 2);

/** The older Aling Nena from the video, placed like everyone else. */
const alingNena = (x, y, h, facing = 1) => img(nena, Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow + (facing < 0 ? ';transform:scaleX(-1)' : ''));
/** The balut maker from the video. */
const vendor = (x, y, h, facing = 1) => img(magbabalut, Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow + (facing < 0 ? ';transform:scaleX(-1)' : ''));
/** Someone from the barangay, with their middle at x, their feet at y, h pixels tall. */
const stand = (who, gesture, face, x, y, h, facing = 1) => img(`data:image/svg+xml;base64,${Buffer.from(noaSvg({design: NOA_DESIGN, who, view: 'front', face, facing, pose: poseFor(gesture, 'front', facing, .22)})).toString('base64')}`,
  Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow);
const img = (src, x, y, w, h, more = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}">`;
const glow = 'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 5px #fff) drop-shadow(0 18px 24px rgba(60,20,0,.55))';
/** The egg held up to the light, with its middle at x, y. The halo goes behind the basket so the eggs stay clear. */
const halo = (x, y, h) => `<div style="position:absolute;left:${x - h * .6}px;top:${y - h * .6}px;width:${h * 1.2}px;height:${h * 1.2}px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,110,.95) 0%,rgba(255,150,30,.6) 40%,transparent 70%)"></div>`;
const bigEgg = (x, y, h) => img(glowing, Math.round(x - h / 3), Math.round(y - h / 2), Math.round(h * 2 / 3), h, glow);
const words = (text, x, y, w, size, color) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;text-align:center;font-size:${size}px;line-height:1;color:${color};-webkit-text-stroke:${Math.round(size * .17)}px #1a0c02;paint-order:stroke fill;text-shadow:0 ${Math.round(size * .08)}px 0 rgba(0,0,0,.35);white-space:nowrap">${text}</div>`;
const badge = (text, cx, y, size) => `<div style="position:absolute;left:${cx - 520}px;width:1040px;top:${y}px;text-align:center"><span style="display:inline-block;background:#D7261E;color:#fff;border:8px solid #fff;border-radius:60px;padding:14px 40px;font-size:${size}px;box-shadow:0 10px 24px rgba(0,0,0,.4);white-space:nowrap">${text}</span></div>`;

/** A fat yellow arrow along a curve; the head sits at [x, y] pointing `angle` degrees (0 = right). `k` = size. */
const arrow = (w, h, curve, x, y, angle, k = 1) => {
  const head = `M-10 ${-62 * k} L${95 * k} 0 L-10 ${62 * k} Z`, at = `translate(${x},${y}) rotate(${angle})`;
  return `<svg style="position:absolute;left:0;top:0;filter:drop-shadow(0 10px 10px rgba(0,0,0,.45))" width="${w}" height="${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">`
    + `<path d="${curve}" stroke="#1a0c02" stroke-width="${68 * k}"/><path d="${head}" transform="${at}" stroke="#1a0c02" stroke-width="${26 * k}" fill="#1a0c02"/>`
    + `<path d="${curve}" stroke="#FFE14D" stroke-width="${42 * k}"/><path d="${head}" transform="${at}" fill="#FFE14D"/></svg>`;
};

function shoot(name, w, h, store, body) {
  const html = path.join(dir, `${name}.html`), png = path.join(dir, `${name}.png`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Arial Black',Arial,sans-serif}</style><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden">${img(store, 0, 0, w, h)}<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(40,15,0,.45) 100%)"></div>${body}</div>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(html).href], {stdio: 'ignore', timeout: 60000});
  console.log(png);
}

const tall = line =>
  // the neighbours at the back
  stand('lola', 'talk', 'happy', 110, 1500, 500) + stand('rico', 'point', 'shocked', 355, 1470, 500) + stand('man', 'show', 'happy', 730, 1470, 500, -1) + stand('woman', 'talk', 'happy', 975, 1500, 500, -1)
  // the cast in front, Noa biggest, the balut maker right beside
  + stand('liza', 'talk', 'happy', 105, 1760, 560) + vendor(840, 1690, 800)
  + stand('noa', 'shrug', 'shocked', 270, 1730, 860)
  + halo(570, 1405, 500) + img(food, 150, 1300, 840, 840, glow)
  + bigEgg(570, 1405, 500)
  + alingNena(140, 1925, 600) + stand('bea', 'jump', 'happy', 945, 1925, 480, -1)
  + words('BALUT', 0, 495, 1080, 215, '#fff') + words('ANO ANG', 0, 715, 1080, 140, '#FFE14D') + words('NASA LOOB?!', 0, 875, 1080, 130, '#FFE14D')
  + arrow(1080, 1920, 'M570 1060 C535 1130 545 1175 565 1220', 563, 1214, 76)
  + badge(line, 540, 1750, 54);
shoot('facebook', 1080, 1920, storeTall, tall('PAANO NIYA NALAMAN? 🤔'));
shoot('tiktok', 1080, 1920, storeTall, tall('PANOORIN MO! 👀'));
shoot('instagram', 1080, 1920, storeTall, tall('ALAMIN ANG SIKRETO! 🥚'));
shoot('youtube', 1280, 720, storeWide,
  stand('rico', 'point', 'shocked', 665, 610, 360) + stand('lola', 'talk', 'happy', 975, 590, 350) + stand('man', 'show', 'happy', 1110, 575, 350, -1)
  + stand('liza', 'talk', 'happy', 80, 760, 330) + vendor(1135, 655, 540)
  + stand('noa', 'shrug', 'shocked', 755, 765, 560)
  + halo(975, 420, 340) + img(food, 725, 345, 520, 520, glow)
  + bigEgg(975, 420, 340)
  + alingNena(1215, 770, 360, -1) + stand('bea', 'jump', 'happy', 635, 760, 330)
  + words('BALUT', 20, 160, 640, 145, '#fff') + words('ANO ANG', 20, 315, 640, 96, '#FFE14D') + words('NASA LOOB?!', 20, 430, 640, 82, '#FFE14D')
  + arrow(1280, 720, 'M630 540 C660 615 760 640 835 570', 831, 573, -40, .65)
  + badge('PAANO NIYA NALAMAN? 🥚', 340, 610, 32));
