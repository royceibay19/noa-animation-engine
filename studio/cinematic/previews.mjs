// Takes the pictures the Asset Explorer shows, and measures every asset. Only what is new or has changed, unless told otherwise.
//   node --no-warnings --experimental-strip-types studio\cinematic\previews.mjs [--all] [<asset name> ...]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {openChrome, wait} from './chrome.mjs';
import {buildApp} from './serve.mjs';
import {PREVIEWS, previewFile, readIndex, scan} from './scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--'));
const {assets} = scan(), index = readIndex(), todo = assets.filter(a => only.length ? only.includes(a.name) : args.includes('--all') || !a.preview || a.old);
const fileOf = a => path.join(a.file.startsWith('noa-engine/') ? path.join(root, '..') : root, a.file), hashOf = a => createHash('sha1').update(fs.readFileSync(fileOf(a))).digest('hex').slice(0, 16);
fs.mkdirSync(PREVIEWS, {recursive: true});
const round = n => Math.round(n * 100) / 100 + 0, failed = [];

for (const a of todo.filter(a => a.kind === 'picture')) {
  execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', fileOf(a), '-vf', 'scale=240:-2', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', previewFile(a.name)], {timeout: 30000});
  index[a.name] = {hash: hashOf(a)};
}
const drawn = todo.filter(a => a.kind !== 'picture');
if (drawn.length) {
  const code = await buildApp('shoot.tsx'), server = http.createServer((q, r) => q.url === '/app.js' ? r.writeHead(200, {'Content-Type': 'text/javascript'}).end(code) : r.writeHead(200, {'Content-Type': 'text/html'}).end('<!doctype html><link rel="icon" href="data:,"><div id="root"></div><script type="module" src="/app.js"></script>'));
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const chrome = await openChrome(), queue = [...drawn];
  // a fresh window now and then: a browser only allows a few 3D pictures at once
  const work = async () => {
    while (queue.length) {
      const p = await chrome.page(`http://127.0.0.1:${server.address().port}/`, [240, 427]);
      for (let i = 0; i < 300 && !(await p.js('return !!window.shoot')); i++) await wait(50);
      for (const a of queue.splice(0, 10)) {
        p.errors.length = 0;
        await p.js(`window.shoot(${JSON.stringify(a.name)}, ${JSON.stringify(a.kind)})`);
        let last = '', same = 0;
        const solid = ['prop', 'material', 'character'].includes(a.kind), height = a.kind === 'place' ? 427 : 240;
        for (let i = 0; i < 200 && same < 2; i++) {
          await wait(70);
          if (!(await p.js(`return !!document.querySelector('#shot canvas')${solid ? ' && !!window.measured()' : ''}`))) continue;
          const {data} = await p.call('Page.captureScreenshot', {format: 'webp', quality: 82, clip: {x: 0, y: 0, width: 240, height, scale: 1}});
          same = data === last ? same + 1 : 0; last = data;
        }
        if (same < 2 || p.errors.length) {failed.push(`${a.name}: ${p.errors[0]?.split('\n')[0] ?? 'the picture never settled'}`); continue;}
        fs.writeFileSync(previewFile(a.name), Buffer.from(last, 'base64'));
        const box = a.kind === 'prop' ? await p.js('return window.measured()') : null;
        index[a.name] = {hash: hashOf(a), ...(box && {box: {lo: box.lo.map(round), hi: box.hi.map(round)}})};
      }
      await p.close();
    }
  };
  await Promise.all([work(), work(), work()]);
  await chrome.close(); server.close(); server.closeAllConnections();
}
const names = Object.keys(index).filter(n => assets.some(a => a.name === n)).sort();
fs.writeFileSync(path.join(PREVIEWS, 'index.json'), `{\n${names.map(n => `${JSON.stringify(n)}: ${JSON.stringify(index[n])}`).join(',\n')}\n}\n`);
// the camera and the placing need the sizes too, and the renderer cannot read files
fs.writeFileSync(path.join(here, 'boxes.ts'), `// Made by previews.mjs: the space every prop takes at size 1, in metres. Do not edit.\nimport type {Box} from './library.ts';\nexport const BOXES: Record<string, Box> = {\n${names.filter(n => index[n].box).map(n => `  '${n}': {lo: [${index[n].box.lo.join(', ')}], hi: [${index[n].box.hi.join(', ')}]},`).join('\n')}\n};\n`);
console.log(`${todo.length - failed.length} pictures made, ${assets.length - todo.length} were up to date.`);
if (failed.length) {console.log(`WRONG:\n- ${failed.join('\n- ')}`); process.exit(1);}
process.exit(0);
