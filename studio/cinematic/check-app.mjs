// Uses every control on the studio page with a real mouse and keyboard, and measures that the picture really changes. Then saves, and opens what was saved.
//   node --no-warnings --experimental-strip-types studio\cinematic\check-app.mjs [camera,light,look,render,v4,save,assets]
// Works on copies in a temporary folder: your own scene files are not touched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openChrome, wait} from './chrome.mjs';
import {startServer} from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../out', `cinematic-app-${Date.now()}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-scenes-'));
fs.mkdirSync(out, {recursive: true});
fs.copyFileSync(path.join(here, 'scenes/sample-champorado.json'), path.join(dir, 'sample-champorado.json'));
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), {url, close} = await startServer(0, dir), chrome = await openChrome();
let bad = 0;
const say = (good, text) => {if (!good) bad++; console.log(`${good ? 'ok   ' : 'WRONG'} ${text}`);};

const pixels = png => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', '-', '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {input: Buffer.from(png, 'base64'), timeout: 30000});
  if (r.status) throw Error(String(r.stderr));
  return r.stdout;
};
const apart = (a, b) => {const [x, y] = [pixels(a), pixels(b)]; let sum = 0; for (let i = 0; i < x.length; i++) sum += Math.abs(x[i] - y[i]); return sum / x.length;};

async function open(id, frame, size) {
  const page = await chrome.page(`${url}/?scene=${encodeURIComponent(id)}&frame=${frame}`, size), {call, js} = page;
  /** The picture, once it has stopped changing. */
  const picture = async () => {
    let last = '', same = 0;
    for (let i = 0; i < 120 && same < 2; i++) {
      await wait(90);
      const box = await js(`const v = document.querySelector('.view'); if (!v?.querySelector('canvas')) return null; const r = v.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height};`);
      if (!box) continue;
      const {data} = await call('Page.captureScreenshot', {format: 'png', clip: {...box, scale: 1}});
      same = data === last ? same + 1 : 0; last = data;
    }
    if (same < 2) throw Error('the picture never settled');
    return last;
  };
  /** Scrolls to a control and gives the middle of it. `find` is code for the element. */
  const middle = find => js(`const e = ${find}; if (!e) throw Error('not on the page: ' + ${JSON.stringify(find)}); e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width];`);
  const mouse = (type, x, y, buttons = 0) => call('Input.dispatchMouseEvent', {type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1});
  const click = async (find, off = 0) => {const [x, y, w] = await middle(find); await mouse('mouseMoved', x + off * w, y); await mouse('mousePressed', x + off * w, y, 1); await mouse('mouseReleased', x + off * w, y);};
  const drag = async (find, dx, dy) => {
    const [x, y] = await middle(find);
    await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, 1);
    for (let i = 1; i <= 5; i++) await mouse('mouseMoved', x + dx * i / 5, y + dy * i / 5, 1);
    await mouse('mouseReleased', x + dx, y + dy);
  };
  const key = async (name, code = name, more = {}) => {for (const type of ['keyDown', 'keyUp']) await call('Input.dispatchKeyEvent', {type, key: name, code, ...more});};
  const type = text => call('Input.insertText', {text});
  const button = (text, inside = 'body') => `[...document.querySelectorAll('${inside} button')].find(b => b.textContent === ${JSON.stringify(text)})`;
  const tab = n => `document.getElementById('tab-${n}')`, toggle = n => `document.querySelector('[role=switch][aria-label="${n}"]')`;
  const named = (text, kind) => `[...document.querySelectorAll('label')].find(l => l.querySelector('span')?.textContent === ${JSON.stringify(text)})?.querySelector('${kind}')`;
  /** Picks from a list with the keyboard, as its own menu cannot be clicked from here. */
  const pick = async (text, option) => {
    const steps = await js(`const s = ${named(text, 'select')}; s.scrollIntoView({block: 'center'}); s.focus(); const o = [...s.options].filter(o => !o.disabled), to = o.findIndex(o => o.text === ${JSON.stringify(option)}); if (to < 0) throw Error('no such choice: ${option}'); return to - o.indexOf(s.selectedOptions[0]);`);
    for (let i = 0; i < Math.abs(steps); i++) await key(steps > 0 ? 'ArrowDown' : 'ArrowUp', undefined, {windowsVirtualKeyCode: steps > 0 ? 40 : 38});
    const now = await js(`return ${named(text, 'select')}.selectedOptions[0].text`);
    if (now !== option) throw Error(`${text} shows ${now}, not ${option}`);
  };
  const note = () => js(`return document.querySelector('.bar [role=status]').textContent`);
  const ready = async () => {for (let i = 0; i < 300; i++) {if (await js(`const b = ${button('Play')}; return !!b && !b.disabled`)) return; await wait(100);} throw Error('the scenes were never ready');};
  await ready();
  return {...page, picture, click, drag, key, type, button, tab, toggle, named, pick, note};
}

/** Uses one control at a time, each from the untouched scene. */
async function controls(id, frame, list) {
  const p = await open(id, frame), start = await p.picture(), name = id.replace(/[^\w-]+/g, '-');
  for (const [what, use, least = .5, tab] of list(p)) {
    try {
      if (tab) await p.click(p.tab(tab));
      await use();
      const now = await p.picture(), by = apart(start, now);
      fs.writeFileSync(path.join(out, `${name}-${what.replace(/[^\w]+/g, '-')}.png`), Buffer.from(now, 'base64'));
      for (const [tab, b] of [['Camera', 'Reset camera'], ['Light', 'Reset light'], ['Look', 'Reset look'], ['Render', 'Reset render']]) {await p.click(p.tab(tab)); if (await p.js(`return !${p.button(b)}.disabled`)) await p.click(p.button(b));}
      if (what.startsWith('quality')) await p.click(p.button('Standard'));
      const back = apart(start, await p.picture());
      say(by >= least && back < .05, `${name}: ${what} changed the picture by ${by.toFixed(2)}, back to ${back.toFixed(2)} after reset`);
    } catch (e) {say(false, `${name}: ${what}: ${e.message}`);}
  }
  say(!p.errors.length, `${name}: no errors on the page ${p.errors.join(' | ')}`);
  await p.close();
}

async function saving() {
  const p = await open('sample-champorado', 300);
  const title = async text => {await p.click(`document.querySelector('.bar input')`); await p.js(`document.querySelector('.bar input').select()`); await p.type(text);};
  const said = async text => {for (let i = 0; i < 40; i++) {if ((await p.note()).includes(text)) return true; await wait(50);} return false;};
  say(await p.js(`return ${p.button('Save')}.disabled`), 'saving: nothing to save at first');
  await p.click(p.button('Left')); await p.click(p.tab('Light')); await p.click(p.button('Night')); await p.click(p.tab('Look')); await p.click(p.button('Old memory')); await p.click(p.tab('Render')); await p.click(p.toggle('Ink outlines'));
  say(await said('Not saved yet'), 'saving: the page says there are changes');
  await p.js(`const s = document.querySelector('.bar select'); s.focus();`); await p.key('ArrowDown', undefined, {windowsVirtualKeyCode: 40}); await wait(300);
  say(p.questions.length === 1 && await p.js(`return document.querySelector('.bar select').value`) === 'sample-champorado', 'saving: opening another file asks first, and Cancel stays here');
  const before = fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8');
  await title('Check one'); await p.click(p.button('Save'));
  say(await said('Saved as check-one.json'), 'saving: the Save button makes a new file');
  const one = read('check-one.json').scenes[1];
  say(one.view?.view === 'left' && one.light.preset === 'night' && one.look?.grade === 'memory' && one.render?.ink === 1.5, 'saving: the file has the new camera, light, look and render settings');
  say(fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8') === before, 'saving: the file it came from is unchanged');
  await p.click(p.tab('Camera')); await p.click(p.button('Top')); await p.key('s', 'KeyS', {modifiers: 2, windowsVirtualKeyCode: 83}); await wait(500);
  say(read('check-one.json').scenes[1].view?.view === 'top' && fs.readdirSync(path.join(dir, 'history')).length === 1, 'saving: Ctrl+S saves again and keeps the version before');
  await title('Sample champorado'); await p.click(p.button('Save'));
  say(await said('already a scene file called'), 'saving: a name in use is refused, with the reason');
  await title('Check one');
  const shown = await p.picture(), q = await open('check-one', 300), again = await q.picture();
  say(apart(shown, again) < .05, 'saving: opening the saved file shows the same picture');
  say(!p.errors.length && !q.errors.length, `saving: no errors on the page ${[...p.errors, ...q.errors].join(' | ')}`);
  await p.close(); await q.close();
}

async function assets() {
  const p = await open('sample-champorado', 300), before = fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8'), shot = async (name, png) => fs.writeFileSync(path.join(out, `assets-${name}.png`), Buffer.from(png, 'base64'));
  for (let i = 0; i < 100 && !(await p.js(`return document.querySelectorAll('.tiles button').length`)); i++) await wait(100);
  const kind = n => `[...document.querySelectorAll('.kinds button')].find(b => b.firstChild.textContent === '${n}')`, tile = n => `document.querySelector('.tiles button[title=${JSON.stringify(n)}]')`, names = () => p.js(`return [...document.querySelectorAll('.here b')].map(b => b.textContent)`);
  const find = async text => {await p.click(`document.querySelector('.explorer input')`); await p.js(`document.querySelector('.explorer input').select()`); await p.type(text); await wait(80);};
  const whole = async name => {const {data} = await p.call('Page.captureScreenshot', {format: 'png'}); await shot(`page-${name}`, data);};
  const counts = {Characters: 35, Places: 22, Props: 179, Textures: 17, Materials: 5};
  for (const [n, many] of Object.entries(counts)) {
    await p.click(kind(n)); await wait(150);
    const got = await p.js(`const all = [...document.querySelectorAll('.tiles img')]; all.forEach(i => {i.loading = 'eager';}); await Promise.all(all.map(i => i.decode().catch(() => 0))); return [document.querySelectorAll('.tiles button').length, all.filter(i => i.naturalWidth > 0).length]`);
    say(got[0] === many && got[1] === many, `assets: ${n} shows ${got[0]} of ${many}, ${got[1]} with a picture`);
    await whole(n.toLowerCase());
  }
  const start = await p.picture();
  /** Finds a thing, picks it, uses it, and takes it back with Undo. */
  const use = async (what, title, button, least = .15) => {
    await find(title); await p.click(tile(title)); await p.click(p.button(button, '.chosen'));
    const now = await p.picture(), by = apart(start, now); await shot(title.replace(/\W+/g, '-'), now);
    await p.click(p.button('Undo', '.explorer'));
    const back = apart(start, await p.picture());
    say(by >= least && back < .05, `assets: ${what} (${title}) changed the picture by ${by.toFixed(2)}, back to ${back.toFixed(2)} after Undo`);
  };
  await use('add a prop', 'Cacao basket', 'Add to scene'); await use('add a small prop', 'Mug', 'Add to scene', .05); await use('add a large prop', 'Jeepney', 'Add to scene'); await use('add a V4 prop', 'Laptop (V4)', 'Add to scene', .05);
  await use('add a character', 'Lupita', 'Add to scene'); await use('add a flat character', 'Noa', 'Add to scene'); await use('add a V4 character', 'Sam (V4)', 'Add to scene');
  await use('change the place', 'Mexican plaza', 'Use as the place', 2); await use('change to a V4 place', 'Classroom (V4)', 'Use as the place', 2); await use('floor pattern', 'Cobbles', 'Put on the studio floor');
  await find('zzz'); say(await p.js(`return document.querySelector('.stock').textContent.includes('Nothing here is called')`), 'assets: a search without results says so');
  await find('TURRON'); say(await p.js(`return document.querySelectorAll('.tiles button').length`) === 2, 'assets: the search does not mind capitals or accents');
  // add, look at it, take it away, save
  await find('Clay jar'); await p.click(tile('Clay jar')); await p.click(p.button('Add to scene')); await p.click(p.button('Add to scene')); await find('Lupita'); await p.click(tile('Lupita')); await p.click(p.button('Add to scene')); await find(' '); await p.click(kind('In scene'));
  const had = await names(); say(['jar', 'jar-2', 'lupita'].every(n => had.includes(n)), `assets: the scene list shows what was added: ${had.join(', ')}`);
  await whole('in-scene');
  await p.click(p.tab('Camera')); await p.pick('Look at', 'jar'); const near = await p.picture();
  await p.click(`document.querySelector('[aria-label="Remove jar"]')`); say(!(await names()).includes('jar') && apart(near, await p.picture()) > .5, 'assets: Remove takes it away, and the camera that looked at it goes back');
  await p.click(`document.querySelector('.bar input')`); await p.js(`document.querySelector('.bar input').select()`); await p.type('With assets'); await p.click(p.button('Save')); await wait(600);
  const saved = read('with-assets.json').scenes[1]; say(saved.props.some(x => x.id === 'jar-2') && saved.actors.some(x => x.who === 'lupita') && !saved.props.some(x => x.id === 'jar'), 'assets: the saved file has what was added and not what was removed');
  const shown = await p.picture(), q = await open('with-assets', 300); say(apart(shown, await q.picture()) < .05, 'assets: opening the saved file shows the same picture');
  say(fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8') === before, 'assets: the file it came from is unchanged');
  say(!p.errors.length && !q.errors.length, `assets: no errors on the page ${[...p.errors, ...q.errors].join(' | ')}`);
  await p.close(); await q.close();
}

const slide = (p, name, off) => [`slider ${name}`, () => p.click(p.named(name, 'input[type=range]'), off)];
const studio = p => [
  ...['Front', 'Left', 'Right', 'Top', 'Wide'].map(n => [`view ${n}`, () => p.click(p.button(n, '.camera')), .5, 'Camera']),
  ...['tatay', 'migo'].map(n => [`look at ${n}`, () => p.pick('Look at', n)]),
  slide(p, 'Distance', .2), slide(p, 'Turn', .1), slide(p, 'Height', .1), slide(p, 'Field of view', .2), slide(p, 'Left or right', .05), slide(p, 'Down or up', .1), slide(p, 'Back or front', .05),
  ['drag the camera', () => p.drag(`document.querySelector('.floor .eye')`, 30, -12)], ['drag the target', () => p.drag(`document.querySelector('.floor .target')`, 18, 6)],
  ...['Auto-orbit', 'Push in', 'Pull back', 'Slide left', 'Slide right', 'Rise'].map(n => [`movement ${n}`, () => p.pick('Movement', n)]),
  ['movement strength', async () => {await p.pick('Movement', 'Auto-orbit'); const a = await p.picture(); await p.click(p.named('Movement strength', 'input'), .4); const by = apart(a, await p.picture()); if (by < .5) throw Error(`strength changed it by ${by}`);}],
].map(([n, use, least]) => [n, use, least, 'Camera']);
const lamps = p => [
  ...['Day', 'Golden hour', 'Workshop', 'Night'].map(n => [`light ${n}`, () => p.click(p.button(n, '.light'))]),
  slide(p, 'Main light', .2), slide(p, 'Ambient light', .2), [...slide(p, 'Shadows', -.45), .1],
].map(([n, use, least]) => [n, use, least, 'Light']);
const looks = p => [
  slide(p, 'Exposure', .2), slide(p, 'Contrast', .2), slide(p, 'Saturation', -.3), slide(p, 'Warmth', .2),
  ...['Warm film', 'Teal and orange', 'Cold storm', 'Old memory', 'Soft dream', 'Black and white'].map(n => [`grading ${n}`, () => p.click(p.button(n))]),
  ['grading strength', async () => {await p.click(p.button('Black and white')); const a = await p.picture(); await p.click(p.named('Grading strength', 'input'), -.2); const by = apart(a, await p.picture()); if (by < .5) throw Error(`strength changed it by ${by}`);}],
  ...[0, 1, 2].map(i => [`drag curve point ${i + 1}`, () => p.drag(`document.querySelectorAll('.curve g')[${i}]`, 0, -22)]), ...['Shadows', 'Midtones', 'Highlights'].map(n => slide(p, n, -.3)),
  ['haze', () => p.click(p.toggle('Haze in the air')), .4],
  ...[['Haze distance', -.45], ['Haze intensity', .4]].map(([n, off]) => [n.toLowerCase(), async () => {await p.click(p.toggle('Haze in the air')); const a = await p.picture(); await p.click(p.named(n, 'input'), off); const by = apart(a, await p.picture()); if (by < .3) throw Error(`${n} changed it by ${by}`);}]),
].map(([n, use, least]) => [n, use, least, 'Look']);
const renders = p => [
  ...[['Ink outlines', 'Line width', .4], ['Ground fog', 'Fog thickness', .4], ['Atmospheric depth', 'Depth strength', .4]].flatMap(([n, by, off]) => [[n.toLowerCase(), () => p.click(p.toggle(n)), .3],
    [by.toLowerCase(), async () => {await p.click(p.toggle(n)); const a = await p.picture(); await p.click(p.named(by, 'input'), off); const much = apart(a, await p.picture()); if (much < .3) throw Error(`${by} changed it by ${much}`);}, .3]]),
  ['studio floor', () => p.click(p.toggle('Studio floor'))], ['floor pattern', async () => {await p.click(p.toggle('Studio floor')); const a = await p.picture(); await p.pick('Floor pattern', 'Weave'); const by = apart(a, await p.picture()); if (by < .3) throw Error(`the pattern changed it by ${by}`);}], ...['Clay', 'Dark wood', 'Stone', 'Night blue', 'White'].map(n => [`floor ${n}`, async () => {await p.click(p.toggle('Studio floor')); await p.click(p.button(n));}]),
  ['quality Draft', () => p.click(p.button('Draft')), .1], ['quality High', () => p.click(p.button('High')), .02],
].map(([n, use, least]) => [n, use, least, 'Render']);
const old = p => [
  ...['Left', 'Top'].map(n => [`view ${n}`, () => p.click(p.button(n, '.camera')), .5, 'Camera']), ...[['light Day', () => p.click(p.button('Day', '.light'))],
  ...['Warm', 'Cool', 'Memory', 'Neutral', 'Dramatic', 'Hopeful'].map(n => [`V4 light ${n}`, () => p.pick('V4 light', n)]),
  slide(p, 'Main light', .2), slide(p, 'Ambient light', .2), [...slide(p, 'Shadows', -.45), .1],
  ].map(([n, use, least]) => [n, use, least, 'Light']),
  ['ink outlines', () => p.click(p.toggle('Ink outlines')), .3, 'Render'], ['grading Black and white', () => p.click(p.button('Black and white')), .5, 'Look'],
];
try {
  // two pages at a time: more than that and they wait for each other's graphics
  const parts = {camera: () => controls('sample-champorado', 300, studio), save: saving, assets, light: () => controls('sample-champorado', 300, lamps), look: () => controls('sample-champorado', 300, looks), render: () => controls('sample-champorado', 300, renders), v4: () => controls('v4:episode.json', 80, old)};
  const queue = Object.entries(parts).filter(([n]) => !process.argv[2] || process.argv[2].split(',').includes(n)).map(([, run]) => run);
  const done = [], work = async () => {for (let run; (run = queue.shift());) done.push(...await Promise.allSettled([run()]));};
  await Promise.all([work(), work()]);
  for (const d of done) if (d.status === 'rejected') say(false, d.reason.message);
} finally {await chrome.close(); await close(); fs.rmSync(dir, {recursive: true, force: true});}
console.log(`${out}\n${bad ? `${bad} WRONG` : 'every control works'}`);
process.exit(bad ? 1 : 0);
