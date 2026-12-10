// Bundles the stickman composition once and renders videos or single pictures from it.
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nodeModules = path.resolve(here, '../../../noa-engine/node_modules'), req = createRequire(path.join(nodeModules, 'noop.js'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export async function openRenderer() {
  const {bundle} = req('@remotion/bundler'), api = req('@remotion/renderer');
  const serveUrl = await bundle({entryPoint: path.join(here, 'index.tsx'), publicDir: path.join(here, '..', 'public'), enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nodeModules, 'node_modules']}})});
  const compose = (inputProps, id = 'NOA-Stick') => api.selectComposition({serveUrl, id, inputProps, browserExecutable: CHROME});
  return {
    async video(inputProps, outputLocation, {scale = 1, concurrency = 2, frameRange, onProgress, id} = {}) {
      await api.renderMedia({composition: await compose(inputProps, id), serveUrl, inputProps, codec: 'h264', scale, concurrency, outputLocation, frameRange, onProgress, browserExecutable: CHROME, timeoutInMilliseconds: 120000});
    },
    async still(inputProps, frame, output, {scale = 1, id} = {}) {
      await api.renderStill({composition: await compose(inputProps, id), serveUrl, inputProps, frame, scale, output, browserExecutable: CHROME, timeoutInMilliseconds: 120000});
    },
  };
}
