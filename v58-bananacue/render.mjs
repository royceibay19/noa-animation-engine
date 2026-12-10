// Bundles the Banana Cue compositions once and renders videos or single pictures from them.
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nodeModules = path.resolve(here, '../../noa-engine/node_modules'), req = createRequire(path.join(nodeModules, 'noop.js'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export async function openRenderer() {
  const {bundle} = req('@remotion/bundler'), api = req('@remotion/renderer');
  const serveUrl = await bundle({entryPoint: path.join(here, 'index.tsx'), publicDir: path.join(here, '..', 'v58-phase7', 'public'), enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [nodeModules, 'node_modules']}})});
  const compose = (id, inputProps) => api.selectComposition({serveUrl, id, inputProps, browserExecutable: CHROME});
  const common = {serveUrl, browserExecutable: CHROME, timeoutInMilliseconds: 120000, chromiumOptions: {gl: 'angle'}};
  return {
    async video(id, outputLocation, {inputProps = {}, scale = 1, concurrency = 2, frameRange, onProgress} = {}) {
      await api.renderMedia({...common, composition: await compose(id, inputProps), inputProps, codec: 'h264', scale, concurrency, outputLocation, frameRange, onProgress});
    },
    async still(id, frame, output, {inputProps = {}, scale = 1} = {}) {
      await api.renderStill({...common, composition: await compose(id, inputProps), inputProps, frame, scale, output});
    },
  };
}
