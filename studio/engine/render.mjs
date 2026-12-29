// Bundles one video folder with the engine and renders it, or single pictures from it.
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nodeModules = path.resolve(here, '../../../noa-engine/node_modules'), req = createRequire(path.join(nodeModules, 'noop.js'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/** `alias`: more import names, for an entry that needs them. */
export async function openRenderer(videoDir, inputProps, entry = 'index.tsx', alias = {}) {
  const {bundle} = req('@remotion/bundler'), api = req('@remotion/renderer');
  const serveUrl = await bundle({entryPoint: path.join(here, entry), enableCaching: false,
    webpackOverride: c => ({...c, resolve: {...c.resolve, alias: {...c.resolve?.alias, '@video': videoDir, ...alias}, modules: [nodeModules, 'node_modules']}})});
  const compose = (props = inputProps) => api.selectComposition({serveUrl, id: 'Video', inputProps: props, browserExecutable: CHROME});
  const common = {serveUrl, inputProps, browserExecutable: CHROME, timeoutInMilliseconds: 120000, chromiumOptions: {gl: 'angle'}};
  return {
    /** `cancelWith` is given a function that stops the render. */
    async video(outputLocation, {scale = 1, concurrency = 2, onProgress, frameRange = null, cancelWith} = {}) {
      const {cancelSignal, cancel} = cancelWith ? api.makeCancelSignal() : {};
      cancelWith?.(cancel);
      await api.renderMedia({...common, composition: await compose(), codec: 'h264', frameRange, scale, concurrency, outputLocation, onProgress, ...(cancelSignal && {cancelSignal})});
    },
    async still(seconds, output, {scale = 1, props} = {}) {
      const all = {...inputProps, ...props}, composition = await compose(all);
      await api.renderStill({...common, inputProps: all, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(seconds * 30)), scale, output});
    },
  };
}
