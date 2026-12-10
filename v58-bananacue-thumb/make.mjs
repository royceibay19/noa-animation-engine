// Banana Cue thumbnails: Facebook, TikTok and Instagram (1080x1920), YouTube (1280x720).
//   node --no-warnings --experimental-strip-types v58-bananacue-thumb\make.mjs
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
const dir = path.join(here, '..', 'out', `bananacue-thumbs-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});

const nodeModules = path.resolve(here, '../../noa-engine/node_modules'), req = createRequire(path.join(nodeModules, 'noop.js'));
const {bundle} = req('@remotion/bundler'), api = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(here, 'banana-only.tsx'), enableCaching: false, publicDir: path.join(here, '..', 'v58-phase7', 'public'),
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nodeModules, 'node_modules']}})});
async function picture(id, name, scale = 1) {
  const output = path.join(dir, `${name}.png`);
  await api.renderStill({serveUrl, composition: await api.selectComposition({serveUrl, id, browserExecutable: CHROME}), output, scale,
    imageFormat: 'png', browserExecutable: CHROME, chromiumOptions: {gl: 'angle'}, timeoutInMilliseconds: 120000});
  return `data:image/png;base64,${fs.readFileSync(output).toString('base64')}`;
}
const banana = await picture('Banana', 'banana');
const storeTall = await picture('StoreTall', 'store-tall', 2), storeWide = await picture('StoreWide', 'store-wide', 2);

const noa = `data:image/svg+xml;base64,${Buffer.from(noaSvg({design: NOA_DESIGN, who: 'noa', view: 'front', face: 'shocked', pose: poseFor('shrug', 'front', 1, .22)})).toString('base64')}`;
const img = (src, x, y, w, h, more = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}">`;
const glow = 'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 5px #fff) drop-shadow(0 18px 24px rgba(60,20,0,.55))';
const words = (text, x, y, w, size, color) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;text-align:center;font-size:${size}px;line-height:1;color:${color};-webkit-text-stroke:${Math.round(size * .17)}px #1a0c02;paint-order:stroke fill;text-shadow:0 ${Math.round(size * .08)}px 0 rgba(0,0,0,.35);white-space:nowrap">${text}</div>`;
const badge = (text, cx, y, size) => `<div style="position:absolute;left:${cx - 520}px;width:1040px;top:${y}px;text-align:center"><span style="display:inline-block;background:#D7261E;color:#fff;border:8px solid #fff;border-radius:60px;padding:14px 40px;font-size:${size}px;box-shadow:0 10px 24px rgba(0,0,0,.4);white-space:nowrap">${text}</span></div>`;

function shoot(name, w, h, store, body) {
  const html = path.join(dir, `${name}.html`), png = path.join(dir, `${name}.png`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Arial Black',Arial,sans-serif}</style><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden">${img(store, 0, 0, w, h)}<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(40,15,0,.45) 100%)"></div>${body}</div>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(html).href], {stdio: 'ignore', timeout: 60000});
  console.log(png);
}

const tall = line => img(noa, -75, 1050, 600, 900, glow) + img(banana, 285, 860, 940, 940, glow)
  + words('BAKIT', 0, 540, 1080, 160, '#fff') + words('BROWN', 0, 700, 1080, 185, '#FFE14D') + words('SUGAR?', 0, 880, 1080, 185, '#FFE14D')
  + badge(line, 540, 1555, 58);
shoot('facebook', 1080, 1920, storeTall, tall('ALAM MO BA? 🤔'));
shoot('tiktok', 1080, 1920, storeTall, tall('PANOORIN MO! 👀'));
shoot('instagram', 1080, 1920, storeTall, tall('4 NA HAKBANG! 🍌'));
shoot('youtube', 1280, 720, storeWide,
  img(noa, 630, 150, 400, 600, glow) + img(banana, 760, 60, 640, 640, glow)
  + words('BAKIT', 20, 190, 640, 125, '#fff') + words('BROWN', 20, 325, 640, 135, '#FFE14D') + words('SUGAR?', 20, 465, 640, 135, '#FFE14D')
  + badge('BANANA CUE 🍌', 340, 605, 38));
