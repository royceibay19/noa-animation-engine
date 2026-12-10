// Bundles v53/tools/svg-entry.tsx with V4's esbuild into the OS temp folder and imports it (no files written in the project).
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), V4NM = path.resolve(HERE, '..', '..', '..', 'noa-engine', 'node_modules');
export async function loadSvgKit() {
  const esbuild = createRequire(path.join(V4NM, 'noop.js'))('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'noa53-')), 'svgkit.mjs');
  await esbuild.build({entryPoints: [path.join(HERE, 'svg-entry.tsx')], bundle: true, platform: 'node', format: 'esm', outfile: out, jsx: 'automatic', nodePaths: [V4NM], logLevel: 'error',
    banner: {js: "import {createRequire as __cr} from 'module'; const require = __cr(import.meta.url);"}});
  return import(pathToFileURL(out).href);
}
