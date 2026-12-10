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
const serveUrl = await bundle({entryPoint: path.join(here, 'banana-only.tsx'), enableCaching: false,
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nodeModules, 'node_modules']}})});
const cutout = path.join(dir, 'banana.png');
await api.renderStill({serveUrl, composition: await api.selectComposition({serveUrl, id: 'Banana', browserExecutable: CHROME}), output: cutout,
  imageFormat: 'png', browserExecutable: CHROME, chromiumOptions: {gl: 'angle'}, timeoutInMilliseconds: 120000});

const noa = `data:image/svg+xml;base64,${Buffer.from(noaSvg({design: NOA_DESIGN, who: 'noa', view: 'front', face: 'shocked', pose: poseFor('shrug', 'front', 1, .22)})).toString('base64')}`;
const banana = `data:image/png;base64,${fs.readFileSync(cutout).toString('base64')}`;
const img = (src, x, y, w, h, more = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}">`;
const glow = 'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 5px #fff) drop-shadow(0 18px 24px rgba(60,20,0,.55))';
const words = (text, x, y, w, size, color) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;text-align:center;font-size:${size}px;line-height:1;color:${color};-webkit-text-stroke:${Math.round(size * .17)}px #1a0c02;paint-order:stroke fill;text-shadow:0 ${Math.round(size * .08)}px 0 rgba(0,0,0,.35);white-space:nowrap">${text}</div>`;
const badge = (text, cx, y, size) => `<div style="position:absolute;left:${cx - 520}px;width:1040px;top:${y}px;text-align:center"><span style="display:inline-block;background:#D7261E;color:#fff;border:8px solid #fff;border-radius:60px;padding:14px 40px;font-size:${size}px;box-shadow:0 10px 24px rgba(0,0,0,.4);white-space:nowrap">${text}</span></div>`;

function shoot(name, w, h, cx, cy, body) {
  const html = path.join(dir, `${name}.html`), png = path.join(dir, `${name}.png`);
  const rays = `repeating-conic-gradient(from 0deg at ${cx}px ${cy}px, rgba(255,255,255,.2) 0 7deg, transparent 7deg 18deg)`;
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Arial Black',Arial,sans-serif}</style><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${rays},radial-gradient(circle at ${cx}px ${cy}px,#FFE45C 0,#FF9F1C 38%,#B8480A 100%)">${body}</div>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(html).href], {stdio: 'ignore', timeout: 60000});
  console.log(png);
}

const tall = line => img(noa, -95, 800, 720, 1080, glow) + img(banana, 245, 690, 1000, 1000, glow)
  + words('BAKIT', 0, 285, 1080, 200, '#fff') + words('BROWN', 0, 485, 1080, 215, '#FFE14D') + words('SUGAR?', 0, 695, 1080, 215, '#FFE14D')
  + badge(line, 540, 1540, 62);
shoot('facebook', 1080, 1920, 620, 1180, tall('ALAM MO BA? 🤔'));
shoot('tiktok', 1080, 1920, 620, 1180, tall('PANOORIN MO! 👀'));
shoot('instagram', 1080, 1920, 620, 1180, tall('4 NA HAKBANG! 🍌'));
shoot('youtube', 1280, 720, 960, 360,
  img(noa, 560, 70, 480, 720, glow) + img(banana, 700, -40, 700, 700, glow)
  + words('BAKIT', 20, 50, 640, 150, '#fff') + words('BROWN', 20, 215, 640, 150, '#FFE14D') + words('SUGAR?', 20, 375, 640, 150, '#FFE14D')
  + badge('BANANA CUE 🍌', 340, 575, 46));
