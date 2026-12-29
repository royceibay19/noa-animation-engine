// Renders one finished video for the studio page, in a process of its own, so that the page keeps working meanwhile.
// Started by renders.mjs: `scene.json` is ready in the folder it is given. Tells how far it is with messages, and stops when asked or when the page's server is gone.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {safeExec} from '../lib/proc.mjs';
import {scaleOf, sizeOf} from './format.ts';
import {openDoc, renderVideo} from './render.mjs';

const PATIENCE = 90000;
const dir = process.argv[2], tell = m => process.connected && process.send(m);
let cancel = null, stopping = false, failed = false, waiting = null;
const stop = () => {
  if (stopping) return;
  stopping = true;
  if (!cancel) process.exit(3);
  // the renderer closes its own browser; if it cannot, do not wait for ever
  cancel(); setTimeout(() => process.exit(3), 15000);
};
const fail = e => {
  if (failed) return;
  failed = true; clearTimeout(waiting);
  if (stopping) process.exit(3);
  tell({step: 'failed', error: /page crashed|target closed/i.test(e.message) ? 'The picture was too heavy for this PC. Close other programs or choose a smaller size, and render again.' : String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 400)});
  // renders.mjs now ends this process with all it started: a crashed browser does not go away by itself
  setTimeout(() => process.exit(1), 6000);
};
// the crash of a page is sometimes not reported at all: then no new picture comes
const alive = () => {clearTimeout(waiting); waiting = setTimeout(() => fail(Error('page crashed')), PATIENCE);};
// a crash of the renderer's browser is not always given to whoever waits for the render
process.on('uncaughtException', fail); process.on('unhandledRejection', fail);
process.on('message', m => {if (m === 'stop') stop();});
process.on('disconnect', stop);

try {
  const doc = JSON.parse(fs.readFileSync(path.join(dir, 'scene.json'), 'utf8')), short = doc.resolution ?? 1080, scale = scaleOf(short), [w, h] = sizeOf(doc).map(n => Math.round(n * scale));
  tell({step: 'preparing'});
  const renderer = await openDoc(doc);
  // one picture at a time where memory is short: 2K needs twice as much as Full HD
  const concurrency = short > 1080 || os.freemem() < 5e9 ? 1 : 2;
  let seen = -1; alive();
  await renderVideo(doc, renderer, dir, {scale, concurrency, step: step => {if (step === 'joining') clearTimeout(waiting); tell({step});}, onProgress: p => {if (p.renderedFrames !== seen) {seen = p.renderedFrames; alive();} tell({step: 'drawing', done: seen});}, cancelWith: c => {cancel = c;}});
  const {streams} = JSON.parse(safeExec('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets,duration', '-of', 'json', path.join(dir, 'video.mp4')]).toString());
  const picture = streams.find(s => s.codec_type === 'video'), sound = streams.find(s => s.codec_type === 'audio'), found = picture && `${picture.width}x${picture.height}, ${picture.nb_read_packets} frames at ${picture.r_frame_rate}`;
  if (found !== `${w}x${h}, ${doc.durationInFrames} frames at 30/1` || !sound) throw Error(`The finished file is not as it should be: ${found ?? 'no picture'}${sound ? '' : ', no sound'}.`);
  tell({step: 'done', width: w, height: h});
  process.exit(0);
} catch (e) {fail(e);}
