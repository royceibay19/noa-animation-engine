// YouTube profile picture (800x800) and channel banner (2560x1440) for "Kwento ni Noa".
//   node --no-warnings --experimental-strip-types v58-youtube\make.mjs
// YouTube shows only the middle 1546x423 of the banner on phones, so the words and Noa stay inside it.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {noaSvg, NOA_DESIGN} from '../v58-phase7/stick/noa.ts';
import {poseFor} from '../v58-phase7/stick/acting.ts';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', 'out', `youtube-art-${Date.now()}`);
fs.mkdirSync(dir, {recursive: true});

const person = (who, gesture, face, facing = 1) => noaSvg({design: NOA_DESIGN, who, view: 'front', face, facing, pose: poseFor(gesture, 'front', facing, .22)});
const uri = svg => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
/** Someone standing with their middle at x and their feet on the ground line. */
const stand = (who, gesture, face, x, h, facing = 1) => `<img src="${uri(person(who, gesture, face, facing))}" style="position:absolute;left:${x - h / 3}px;top:${915 - h * .93}px;width:${h * 2 / 3}px;height:${h}px">`;

function shoot(name, w, h, body) {
  const html = path.join(dir, `${name}.html`), png = path.join(dir, `${name}.png`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:'Arial Black',Arial,sans-serif}</style>${body}`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(html).href], {stdio: 'ignore', timeout: 60000});
  console.log(png);
}

// profile picture: head and shoulders, centred so the round crop keeps all of it
const face = person('noa', 'idle', 'happy').replace('viewBox="0 0 400 600" width="800" height="1200"', 'viewBox="45 -5 310 310" width="800" height="800"');
shoot('profile', 800, 800, `<div style="width:800px;height:800px;background:radial-gradient(circle at 50% 38%,#FFF3B0 0,#FFD23F 45%,#F39A1F 100%)"><img src="${uri(face)}" style="width:800px;height:800px"></div>`);

const cloud = (x, y, s) => `<svg style="position:absolute;left:${x}px;top:${y}px" width="${300 * s}" height="${130 * s}" viewBox="0 0 300 130"><path d="M40 110 Q0 105 12 75 Q25 55 60 62 Q70 15 130 22 Q180 10 200 55 Q270 45 282 85 Q290 115 245 112 Z" fill="#fff"/></svg>`;
const house = (x, wall, roof, w) => `<svg style="position:absolute;left:${x}px;top:${915 - w}px" width="${w}" height="${w}" viewBox="0 0 200 200" opacity=".92"><rect x="22" y="80" width="156" height="120" fill="${wall}"/><path d="M6 86 L100 22 L194 86 Z" fill="${roof}"/><rect x="82" y="134" width="38" height="66" fill="#6B4226"/><rect x="40" y="108" width="30" height="30" fill="#BFE6FF"/><rect x="132" y="108" width="30" height="30" fill="#BFE6FF"/></svg>`;
const outline = (px, c) => `-webkit-text-stroke:${px}px ${c};paint-order:stroke fill`;
shoot('banner', 2560, 1440, `<div style="position:relative;width:2560px;height:1440px;background:linear-gradient(#1f7fe0 0,#52adf2 40%,#c8ecff 63%)">
  ${cloud(180, 150, 1.3)}${cloud(1050, 280, .9)}${cloud(1880, 120, 1.5)}${cloud(2250, 480, .8)}${cloud(300, 520, .7)}
  ${house(0, '#F4A261', '#B23A2E', 330)}${house(330, '#8ECF8E', '#2F6DB0', 250)}${house(2020, '#F6D365', '#B23A2E', 260)}${house(2240, '#E9A0B0', '#4A6A3A', 330)}
  <div style="position:absolute;left:0;top:915px;width:2560px;height:525px;background:linear-gradient(#6DBE45 0,#3F8F2E 100%)"></div>
  <div style="position:absolute;left:0;top:915px;width:2560px;height:26px;background:#D9B26F"></div>
  ${stand('liza', 'talk', 'happy', 190, 380)}${stand('bea', 'jump', 'happy', 405, 380)}
  ${stand('noa', 'show', 'happy', 665, 430)}
  <div style="position:absolute;left:810px;top:520px;width:940px;text-align:center;line-height:1">
    <div style="font-size:120px;color:#fff;${outline(24, '#161616')}">KWENTO NI</div>
    <div style="font-size:196px;color:#FFD23F;${outline(30, '#161616')};margin-top:6px">NOA</div>
    <div style="display:inline-block;margin-top:14px;background:#fff;border:7px solid #161616;border-radius:40px;padding:10px 30px;font-size:35px;color:#161616;white-space:nowrap">Pera • Buhay • Kasaysayan</div>
  </div>
  ${stand('nena', 'talk', 'happy', 1860, 400, -1)}
  ${stand('jun', 'show', 'happy', 2150, 380, -1)}${stand('rico', 'idle', 'happy', 2375, 380, -1)}
</div>`);
