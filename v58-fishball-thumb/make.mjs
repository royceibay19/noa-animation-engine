// Fish ball thumbnails: Facebook, TikTok and Instagram (1080x1920), YouTube (1280x720).
//   node --no-warnings --experimental-strip-types v58-fishball-thumb\make.mjs
// Instagram and Facebook crop tall pictures on the profile, so the words and faces stay in the middle.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {noaSvg, NOA_DESIGN} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'out', `fishball-thumbs-${Date.now()}`);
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
const food = await picture('Food', 'food'), nena = await picture('Nena', 'nena'), boyet = await picture('Boyet', 'boyet');
const storeTall = await picture('StoreTall', 'store-tall', 2), storeWide = await picture('StoreWide', 'store-wide', 2);

/** The older Aling Nena from the video, placed like everyone else. */
const alingNena = (x, y, h, facing = 1) => img(nena, Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow + (facing < 0 ? ';transform:scaleX(-1)' : ''));
/** Boyet, her son, with his red bandana. */
const vendor = (x, y, h, facing = 1) => img(boyet, Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow + (facing < 0 ? ';transform:scaleX(-1)' : ''));
/** Someone from the barangay, with their middle at x, their feet at y, h pixels tall. */
const stand = (who, gesture, face, x, y, h, facing = 1) => img(`data:image/svg+xml;base64,${Buffer.from(noaSvg({design: NOA_DESIGN, who, view: 'front', face, facing, pose: poseFor(gesture, 'front', facing, .22)})).toString('base64')}`,
  Math.round(x - h / 3), Math.round(y - h * .93), Math.round(h * 2 / 3), h, glow);
const img = (src, x, y, w, h, more = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}">`;
const glow = 'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 5px #fff) drop-shadow(0 18px 24px rgba(60,20,0,.55))';
const glowFood = glow;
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
  // the cast in front, Noa biggest, Boyet right beside him
  + stand('liza', 'talk', 'happy', 105, 1760, 560) + vendor(825, 1690, 780)
  + stand('noa', 'shrug', 'shocked', 320, 1730, 860)
  + img(food, 200, 1225, 780, 780, glow)
  + alingNena(150, 1925, 600) + stand('bea', 'jump', 'happy', 940, 1925, 480, -1)
  + words('FISHBALL', 0, 495, 1080, 165, '#fff') + words('GAWA SA', 0, 665, 1080, 150, '#FFE14D') + words('AHAS?!', 0, 825, 1080, 185, '#FFE14D')
  + arrow(1080, 1920, 'M570 1060 C535 1170 545 1260 565 1335', 563, 1327, 76)
  + badge(line, 540, 1745, 54);
shoot('facebook', 1080, 1920, storeTall, tall('TOTOO BA? 🤔'));
shoot('tiktok', 1080, 1920, storeTall, tall('PANOORIN MO! 👀'));
shoot('instagram', 1080, 1920, storeTall, tall('ALAMIN ANG TOTOO! 🍢'));
shoot('youtube', 1280, 720, storeWide,
  stand('rico', 'point', 'shocked', 665, 610, 360) + stand('lola', 'talk', 'happy', 975, 590, 350) + stand('man', 'show', 'happy', 1110, 575, 350, -1)
  + stand('liza', 'talk', 'happy', 80, 760, 330) + vendor(1120, 655, 520)
  + stand('noa', 'shrug', 'shocked', 815, 640, 580)
  + img(food, 720, 300, 500, 500, glow)
  + alingNena(1205, 770, 360, -1) + stand('bea', 'jump', 'happy', 635, 760, 330)
  + words('FISHBALL', 20, 185, 640, 108, '#fff') + words('GAWA SA', 20, 310, 640, 100, '#FFE14D') + words('AHAS?!', 20, 425, 640, 140, '#FFE14D')
  + arrow(1280, 720, 'M630 515 C640 600 700 625 760 590', 756, 593, -30, .65)
  + badge('TOTOO BA? 🍢', 340, 610, 38));
