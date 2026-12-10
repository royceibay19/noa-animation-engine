// Renders a still of a V5.5 composition:  node v55/tools/sheet.mjs <COMPOSITION> <out.png> [frame] [scale]
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const V55 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V55, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V55, 'render', 'index.ts'), publicDir: path.join(ROOT, 'v54', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: process.argv[2], browserExecutable: CHROME});
await renderStill({composition: comp, serveUrl, frame: +(process.argv[4] ?? 0), output: process.argv[3], browserExecutable: CHROME, scale: +(process.argv[5] ?? .5)});
console.log('ok', process.argv[3]);
