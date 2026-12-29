// The Render button: starts a render, knows how far it is, and stops it. One at a time.
import fs from 'node:fs';
import path from 'node:path';
import {execFile, fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {nameFor} from './load.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(here, '../../out');
const BUSY = new Set(['sound', 'preparing', 'drawing', 'joining', 'stopping']);

/** `out` is the folder the finished videos go into; checks use one of their own. */
export function renders(out = OUT) {
  let now = null, child = null;
  /** Only what this render made itself, by name: a folder with anything else in it stays. */
  const clear = dir => {for (const f of ['scene.json', 'sound.wav', 'video.mp4', 'picture.mp4']) fs.rmSync(path.join(dir, f), {force: true}); try {fs.rmdirSync(dir);} catch {}};
  return {
    /** How the last render is doing, or null. `left`: seconds, once there is something to go by. */
    status() {
      if (!now) return null;
      const {marks, end, dir, ...said} = now, [at, was] = marks[0] ?? [], speed = (now.done - was) / (Date.now() - at), left = now.step === 'drawing' && now.done >= 20 && speed > 0 ? Math.round((now.total - now.done) / speed / 1000) : null;
      return {...said, busy: BUSY.has(now.step), left, folder: path.basename(dir)};
    },
    start(doc, title) {
      if (now && BUSY.has(now.step)) throw Error('A video is being rendered already. Wait for it, or stop it first.');
      let name = 'video';
      try {name = nameFor(title);} catch {}
      const short = doc.resolution ?? 1080, dir = path.join(out, `cinematic-${name}-${doc.frame.replace(':', 'x')}-${short}-${Date.now()}`), job = {title: String(title), frame: doc.frame, resolution: short, dir, step: 'preparing', done: 0, total: doc.durationInFrames, marks: [], started: Date.now()};
      fs.mkdirSync(dir, {recursive: true});
      fs.writeFileSync(path.join(dir, 'scene.json'), JSON.stringify({...doc, title: String(title)}, null, 2) + '\n');
      const mine = fork(path.join(here, 'render-job.mjs'), [dir], {execArgv: ['--no-warnings', '--experimental-strip-types'], stdio: ['ignore', 'ignore', 'pipe', 'ipc'], windowsHide: true});
      let said = '';
      /** Ends this render with everything it started, and nothing else. */
      const end = () => {if (mine.exitCode === null) execFile('taskkill', ['/PID', String(mine.pid), '/T', '/F'], {windowsHide: true}, () => {});};
      job.end = end;
      mine.stderr.on('data', d => {said = (said + d).slice(-2000);});
      mine.on('message', m => {
        if (job.step === 'stopping') return;
        // the speed of the last 15 seconds: a detailed place is much slower than a simple one
        if (m.step === 'drawing') {const t = Date.now(); job.marks.push([t, m.done]); while (job.marks.length > 2 && t - job.marks[0][0] > 15000) job.marks.shift();}
        Object.assign(job, m);
        if (m.step === 'failed') end();
      });
      mine.on('error', e => {said = e.message;});
      mine.on('close', () => {
        if (child === mine) child = null;
        if (job.step === 'stopping') job.step = 'stopped';
        else if (job.step !== 'done' && job.step !== 'failed') Object.assign(job, {step: 'failed', error: said.trim().split('\n').pop() || 'The render stopped by itself.'});
        job.seconds = Math.round((Date.now() - job.started) / 1000);
        // the drawn pictures took the longest: when only the last step failed they are kept
        if (job.step === 'stopped' || (job.step === 'failed' && !fs.existsSync(path.join(dir, 'picture.mp4')))) clear(dir);
      });
      now = job; child = mine;
      return this.status();
    },
    stop() {
      if (child && now.step !== 'stopping' && BUSY.has(now.step)) {now.step = 'stopping'; child.send('stop'); setTimeout(now.end, 25000).unref();}
      return this.status();
    },
    /** The finished video, or null. */
    file: () => now?.step === 'done' && fs.existsSync(path.join(now.dir, 'video.mp4')) ? path.join(now.dir, 'video.mp4') : null,
    async close() {
      const c = child;
      this.stop();
      // a render that has finished or failed may still be going away
      if (c) await new Promise(ok => c.once('close', ok));
    },
  };
}
