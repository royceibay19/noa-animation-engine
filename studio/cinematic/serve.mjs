// The studio page, on this PC only: http://127.0.0.1:4747
//   node --no-warnings --experimental-strip-types studio\cinematic\serve.mjs [--port 4747] [--open]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {fileOf, listScenes, loadScene, saveScene, V4, wordsOf} from './load.mjs';
import {catalog, mixFile, mixOf, peaksOf, recordingFile, suggest} from './mix.mjs';
import {problems} from './format.ts';
import {renders} from './renders.mjs';
import {previewFile, scan} from './scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, 'app');
const modules = path.join(V4, 'node_modules'), req = createRequire(path.join(modules, 'noop.js'));
const TYPES = {'.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav'};

/** The page's code, built from the same files the renderer uses. */
export async function buildApp(entry = 'main.tsx') {
  const done = await req('esbuild').build({entryPoints: [path.join(app, entry)], bundle: true, write: false, format: 'esm', target: 'es2022', jsx: 'automatic', sourcemap: 'inline',
    nodePaths: [modules], alias: {'@v4': path.join(V4, 'src')}, define: {'process.env.NODE_ENV': '"production"'}, logLevel: 'silent'});
  return done.outputFiles[0].text;
}

/** Sends a sound or video file, or the part of it the player asks for. */
function sendSound(file, request, response) {
  const size = fs.statSync(file).size, part = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  let from = 0, to = size - 1;
  if (part && (part[1] || part[2])) {
    from = part[1] ? Number(part[1]) : Math.max(0, size - Number(part[2]));
    if (part[1] && part[2]) to = Math.min(to, Number(part[2]));
    if (from > to) return response.writeHead(416, {'Content-Range': `bytes */${size}`}).end();
    response.writeHead(206, {'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', 'Content-Type': TYPES[path.extname(file)]});
  } else response.writeHead(200, {'Content-Length': size, 'Accept-Ranges': 'bytes', 'Content-Type': TYPES[path.extname(file)]});
  if (request.method === 'HEAD') return response.end();
  fs.createReadStream(file, {start: from, end: to}).pipe(response);
}

const soundsOf = doc => ({...(doc.voice && {voice: doc.voice}), ...(doc.scenes.some(s => s.weather?.rain) && {rain: 'v4:rain.mp3', thunder: 'v4:thunder.mp3'})});

const MOST = 5e6;
/** The body of a request, or null when it is too large. */
async function bodyOf(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {size += part.length; if (size <= MOST) parts.push(part);}
  return size > MOST ? null : Buffer.concat(parts).toString('utf8');
}

const show = dir => spawn('explorer', [dir], {stdio: 'ignore', detached: true}).unref();
/** `dir` is the folder of scene files, `out` the one for finished videos, `reveal` opens a folder on the desktop; checks use their own. */
export function startServer(port = 4747, dir = undefined, {out, reveal = show} = {}) {
  const work = renders(out);
  const send = (response, code, type, body) => response.writeHead(code, {'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store'}).end(body);
  const server = http.createServer(async (request, response) => {
    try {
      // other websites open in the browser must not be able to read the project through this address
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(request.headers.host ?? '')) return send(response, 403, 'text/plain', 'only for this PC');
      const url = new URL(request.url, 'http://127.0.0.1'), id = url.searchParams.get('id') ?? '';
      if (request.method === 'POST' && ['/api/save', '/api/mix', '/api/suggest', '/api/render', '/api/render/stop', '/api/render/folder'].includes(url.pathname)) {
        // the browser says which page is asking: only this one may write
        if (request.headers.origin !== `http://${request.headers.host}` || request.headers['content-type'] !== 'application/json') return send(response, 403, 'text/plain', 'only the studio page can do this');
        const body = await bodyOf(request);
        if (body === null) return send(response, 413, 'application/json', JSON.stringify({error: 'This scene file is too large.'}));
        const asked = JSON.parse(body);
        if (url.pathname === '/api/render/stop') return send(response, 200, 'application/json', JSON.stringify(work.stop()));
        if (url.pathname === '/api/render/folder') {const file = work.file(); if (!file) throw Error('The finished video is not there any more.'); reveal(path.dirname(file)); return send(response, 200, 'application/json', '{}');}
        if (url.pathname === '/api/save') return send(response, 200, 'application/json', JSON.stringify({id: saveScene(asked, dir)}));
        const wrong = problems(asked.doc);
        if (wrong.length) throw Error(wrong.join('\n'));
        if (url.pathname === '/api/suggest') return send(response, 200, 'application/json', JSON.stringify({sound: suggest(asked.doc, wordsOf(asked.doc))}));
        if (url.pathname === '/api/render') {
          // what would only go wrong after minutes is found now
          for (const [name, kind] of [[asked.doc.speech, 'speech'], [asked.doc.voice, 'voice']]) if (name) fileOf(name, kind);
          return send(response, 200, 'application/json', JSON.stringify(work.start(asked.doc, asked.title)));
        }
        const {key, report} = await mixOf(asked.doc);
        return send(response, 200, 'application/json', JSON.stringify({url: `/mix?key=${key}`, report}));
      }
      if (!['GET', 'HEAD'].includes(request.method)) return send(response, 405, 'text/plain', 'not allowed');
      if (url.pathname === '/') return send(response, 200, 'text/html', fs.readFileSync(path.join(app, 'index.html')));
      if (url.pathname === '/style.css') return send(response, 200, 'text/css', fs.readFileSync(path.join(app, 'style.css')));
      if (url.pathname === '/app.js') return send(response, 200, 'text/javascript', await buildApp());
      if (url.pathname === '/api/scenes') return send(response, 200, 'application/json', JSON.stringify(listScenes(dir)));
      if (url.pathname === '/api/assets') return send(response, 200, 'application/json', JSON.stringify(scan(dir)));
      if (url.pathname === '/preview') {
        // the name only chooses among the finished pictures; it can never lead out of their folder
        const file = previewFile(url.searchParams.get('name') ?? '');
        if (!fs.existsSync(file)) return send(response, 404, 'text/plain', 'no preview yet');
        return response.writeHead(200, {'Content-Type': 'image/webp', 'Cache-Control': 'max-age=31536000, immutable'}).end(fs.readFileSync(file));
      }
      if (url.pathname === '/api/scene') {
        const {doc, words} = loadScene(id, dir), media = {};
        for (const [kind, name] of Object.entries(soundsOf(doc))) {fileOf(name, 'sound'); media[kind] = `/sound?id=${encodeURIComponent(id)}&kind=${kind}`;}
        return send(response, 200, 'application/json', JSON.stringify({doc, words, media, peaks: doc.voice ? await peaksOf(fileOf(doc.voice, 'voice')) : []}));
      }
      if (url.pathname === '/api/render') return send(response, 200, 'application/json', JSON.stringify(work.status()));
      if (url.pathname === '/finished') {const file = work.file(); return file ? sendSound(file, request, response) : send(response, 404, 'text/plain', 'The finished video is not there any more.');}
      if (url.pathname === '/api/sounds') return send(response, 200, 'application/json', JSON.stringify(catalog()));
      if (url.pathname === '/recording') return sendSound(recordingFile(url.searchParams.get('name') ?? ''), request, response);
      if (url.pathname === '/mix') {const file = mixFile(url.searchParams.get('key') ?? ''); return file ? sendSound(file, request, response) : send(response, 404, 'text/plain', 'mix it again');}
      if (url.pathname === '/sound') {
        const name = soundsOf(loadScene(id, dir).doc)[url.searchParams.get('kind')];
        return name ? sendSound(fileOf(name, 'sound'), request, response) : send(response, 404, 'text/plain', 'no such sound');
      }
      return send(response, 404, 'text/plain', 'not found');
    } catch (e) {
      if (!response.headersSent) send(response, 400, 'application/json', JSON.stringify({error: e.message})); else response.destroy();
    }
  });
  return new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', () =>
    done({url: `http://127.0.0.1:${server.address().port}`, close: () => work.close().then(() => new Promise(ok => {server.close(ok); server.closeAllConnections();}))})));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), at = args.indexOf('--port'), port = at < 0 ? 4747 : Number(args[at + 1]);
  try {
    const {url} = await startServer(port);
    console.log(`NOA Cinematic Studio: ${url}\nKeep this window open while you work. Ctrl+C stops it.`);
    if (args.includes('--open')) spawn('cmd', ['/c', 'start', '', url], {stdio: 'ignore', windowsHide: true});
  } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. NOA Cinematic Studio may already be open: http://127.0.0.1:${port}` : e.message);
    process.exit(1);
  }
}
