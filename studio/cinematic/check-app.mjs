// Uses every control on the studio page with a real mouse and keyboard, and measures that the picture really changes. Then saves, and opens what was saved.
//   node --no-warnings --experimental-strip-types studio\cinematic\check-app.mjs [camera,light,look,render,v4,save,assets,edit,edit2,timeline,acting,shots,sound,format,video]
// Works on copies in a temporary folder: your own scene files are not touched.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openChrome, wait} from './chrome.mjs';
import {startServer} from './serve.mjs';
import {problems} from './format.ts';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../out', `cinematic-app-${Date.now()}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-scenes-'));
fs.mkdirSync(out, {recursive: true});
fs.copyFileSync(path.join(here, 'scenes/sample-champorado.json'), path.join(dir, 'sample-champorado.json'));
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), made = path.join(dir, 'finished'), revealed = [], {url, close} = await startServer(0, dir, {out: made, reveal: d => revealed.push(d)}), chrome = await openChrome();
let bad = 0;
const say = (good, text) => {if (!good) bad++; console.log(`${good ? 'ok   ' : 'WRONG'} ${text}`);};

const pixels = png => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', '-', '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {input: Buffer.from(png, 'base64'), timeout: 30000});
  if (r.status) throw Error(String(r.stderr));
  return r.stdout;
};
const apart = (a, b) => {const [x, y] = [pixels(a), pixels(b)]; let sum = 0; for (let i = 0; i < x.length; i++) sum += Math.abs(x[i] - y[i]); return sum / x.length;};

async function open(id, frame, size = [1400, 1500]) {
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
    if (same < 2) {fs.writeFileSync(path.join(out, 'never-settled.png'), Buffer.from(last || '', 'base64')); throw Error('the picture never settled');}
    return last;
  };
  /** Scrolls to a control and gives the middle of it. `find` is code for the element. */
  const middle = find => js(`const e = ${find}; if (!e) throw Error('not on the page: ' + ${JSON.stringify(find)}); e.scrollIntoView({block: 'center', inline: e.closest('.track') && e.matches('.word') ? 'center' : 'nearest'}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width];`);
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
  /** Points in the picture, from 0 to 540 and 0 to 960. */
  const inView = async (x, y) => js(`const r = document.querySelector('.view').getBoundingClientRect(); return [r.x + ${x} / 540 * r.width, r.y + ${y} / 960 * r.height];`);
  const press = async (x, y, dx = 0, dy = 0) => {
    const [a, b] = await inView(x, y), [c, d] = await inView(x + dx, y + dy);
    await mouse('mouseMoved', a, b); await mouse('mousePressed', a, b, 1);
    if (dx || dy) for (let i = 1; i <= 8; i++) {await mouse('mouseMoved', a + (c - a) * i / 8, b + (d - b) * i / 8, 1); await wait(20);}
    await mouse('mouseReleased', c, d); await wait(60);
  };
  return {...page, picture, press, click, drag, key, type, button, tab, toggle, named, pick, note};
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
  for (const [n, png] of [['shown', shown], ['reopened', again]]) fs.writeFileSync(path.join(out, `save-${n}.png`), Buffer.from(png, 'base64'));
  say(apart(shown, again) < .05, `saving: opening the saved file shows the same picture (${apart(shown, again).toFixed(3)} apart)`);
  say(!p.errors.length && !q.errors.length, `saving: no errors on the page ${[...p.errors, ...q.errors].join(' | ')}`);
  await p.close(); await q.close();
}

async function assets() {
  const p = await open('sample-champorado', 300), before = fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8'), shot = async (name, png) => fs.writeFileSync(path.join(out, `assets-${name}.png`), Buffer.from(png, 'base64'));
  for (let i = 0; i < 100 && !(await p.js(`return document.querySelectorAll('.tiles button').length`)); i++) await wait(100);
  const kind = n => `[...document.querySelectorAll('.kinds button')].find(b => b.firstChild.textContent === '${n}')`, tile = n => `document.querySelector('.tiles button[title=${JSON.stringify(n)}]')`, names = () => p.js(`return [...document.querySelectorAll('.here b')].map(b => b.textContent)`);
  const find = async text => {await p.click(`document.querySelector('.explorer input')`); await p.js(`document.querySelector('.explorer input').select()`); await p.type(text); await wait(80);};
  const whole = async name => {const {data} = await p.call('Page.captureScreenshot', {format: 'png'}); await shot(`page-${name}`, data);};
  const counts = {Characters: 38, Places: 26, Props: 195, Textures: 17, Materials: 5};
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
  // what was added is picked; its box is on the page only, so put it away before comparing
  await p.js(`document.activeElement.blur()`); await p.key('Escape', 'Escape', {windowsVirtualKeyCode: 27}); say(!(await p.js(`return document.querySelector('.hands .edge')`)), 'assets: Escape puts the selection box away');
  const shown = await p.picture(), q = await open('with-assets', 300); say(apart(shown, await q.picture()) < .05, 'assets: opening the saved file shows the same picture');
  say(fs.readFileSync(path.join(dir, 'sample-champorado.json'), 'utf8') === before, 'assets: the file it came from is unchanged');
  say(!p.errors.length && !q.errors.length, `assets: no errors on the page ${[...p.errors, ...q.errors].join(' | ')}`);
  await p.close(); await q.close();
}

const picked = p => p.js(`return ${p.named('Picked', 'select')}?.value ?? ''`), values = p => p.js(`return Object.fromEntries([...document.querySelectorAll('.object .slider')].map(l => [l.querySelector('span').textContent, Number(l.querySelector('input').value)]))`);
/** The selection box is hidden for comparing pictures; it still listens to the mouse. */
const bare = (p, on) => p.js(`document.querySelector('.hands').style.opacity = ${on ? 0 : 1}`);
async function edit() {
  const p = await open('sample-champorado', 300);
  const shot = async n => {await bare(p, false); fs.writeFileSync(path.join(out, `edit-${n}.png`), Buffer.from(await p.picture(), 'base64')); await bare(p, true);};
  await bare(p, true);
  const start = await p.picture(), undo = `document.querySelector('.steps button:first-child')`, redo = `document.querySelector('.steps button:last-child')`, still = async () => p.js(`return document.querySelector('.steps button').disabled`);
  for (const [id, x, y] of [['tatay', 160, 350], ['migo', 410, 600], ['mesa', 60, 555], ['', 300, 200]]) {await p.press(x, y); say(await picked(p) === id, `edit: a click on ${id || 'the window'} in the picture picks ${await picked(p) || 'nothing'}`);}
  say(await still(), 'edit: picking alone is not a change');
  await p.press(410, 600); say(await p.js(`return ${p.tab('Object')}.getAttribute('aria-selected')`) === 'true', 'edit: picking opens the Object tab'); await shot('picked');
  /** Does something, sees the picture and the numbers change, and goes back with one Undo. */
  const use = async (what, act, changes, least = .3) => {
    const was = await values(p); await act();
    const now = await values(p), png = await p.picture(), by = apart(start, png), moved = Object.keys(was).filter(k => Math.abs(was[k] - now[k]) > 1e-6);
    await shot(what.replace(/\W+/g, '-'));
    await p.click(undo); const back = apart(start, await p.picture()), alone = await still();
    await p.click(redo); const again = apart(png, await p.picture()); await p.click(undo);
    say(by >= least && back < .05 && again < .05 && alone && String(moved) === String(changes), `edit: ${what} changed ${moved.join(' and ') || 'nothing'}, the picture by ${by.toFixed(2)}; one Undo goes back (${back.toFixed(2)}), Redo again (${again.toFixed(2)})`);
  };
  const knob = async (n, dx, dy) => {const [x, y] = await p.js(`const v = document.querySelector('.view').getBoundingClientRect(), r = document.querySelector('.hands .${n}').getBoundingClientRect(); return [(r.x + r.width / 2 - v.x) / v.width * 540, (r.y + r.height / 2 - v.y) / v.height * 960];`); await p.press(x, y, dx, dy);};
  await use('drag in the picture', () => p.press(410, 600, -150, 30), ['Left or right', 'Back or front']);
  await use('lift handle', () => knob('lift', 0, -90), ['Down or up']); await use('turn handle', () => knob('spin', 120, 0), ['Turn']); await use('size handle', () => knob('grow', 0, -70), ['Size']);
  for (const [n, off] of [['Left or right', -.02], ['Down or up', .1], ['Back or front', -.04], ['Turn', .2], ['Size', .1]]) await use(`slider ${n}`, () => p.click(p.named(n, 'input[type=range]'), off), [n]);
  await use('drag on the plan', () => p.drag(`document.querySelector('.plan [data-id=migo]')`, -25, -4), ['Left or right', 'Back or front']);
  await use('arrow keys on a slider', async () => {await p.js(`${p.named('Turn', 'input[type=range]')}.focus()`); for (let i = 0; i < 25; i++) await p.key('ArrowRight', undefined, {windowsVirtualKeyCode: 39});}, ['Turn'], .1);
  say(!p.errors.length, `edit: no errors on the page ${p.errors.join(' | ')}`);
  await p.close();
}
async function edit2() {
  const p = await open('sample-champorado', 40), undo = `document.querySelector('.steps button:first-child')`, redo = `document.querySelector('.steps button:last-child')`, off = b => p.js(`return ${b}.disabled`), names = () => p.js(`return [...document.querySelectorAll('.here b')].map(b => b.textContent)`);
  const z = more => p.key(more ? 'Z' : 'z', 'KeyZ', {modifiers: more ? 10 : 2, windowsVirtualKeyCode: 90});
  await bare(p, true); const start = await p.picture(), pick = id => p.pick('Picked', id);
  await p.click(p.tab('Object')); await pick('mesa'); say(await p.js(`return document.querySelector('.object').textContent.includes('Carries champorado')`), 'edit: the table says what it carries');
  await p.click(p.named('Left or right', 'input[type=range]'), .04); const table = (await values(p))['Left or right']; await pick('champorado');
  say(table > .3 && Math.abs((await values(p))['Left or right'] - (-.16 + table)) < .02, 'edit: the bowl moves with its table');
  say((await p.note()).length > 0 && !(await off(undo)), 'edit: the page says there are changes'); await z(); say((await p.note()) === 'Undone: move mesa and what is on it' && apart(start, await p.picture()) < .05, `edit: Ctrl+Z goes back and says so: ${await p.note()}`);
  await z(true); await pick('mesa'); say((await values(p))['Left or right'] === table, 'edit: Ctrl+Shift+Z does it again'); await z();
  await pick('champorado'); await p.click(p.named('Down or up', 'input[type=range]'), .2); const high = (await values(p))['Down or up']; await p.click(p.button('Set down')); const low = (await values(p))['Down or up'];
  say(high > 1.5 && Math.abs(low - .8) < .04, `edit: Set down puts the bowl back on the table, from ${high} to ${low} m`);
  await p.click(p.button('Copy')); say(await picked(p) === 'champorado-2', 'edit: Copy makes a second one and picks it'); const two = await p.picture(); fs.writeFileSync(path.join(out, 'edit-copy.png'), Buffer.from(two, 'base64'));
  await p.click(p.button('Remove', '.object')); await p.click(`[...document.querySelectorAll('.kinds button')][0]`); say(!(await names()).includes('champorado-2'), 'edit: Remove takes it away');
  await p.click(`[...document.querySelectorAll('.here .name')].find(b => b.textContent.startsWith('migo'))`); say(await picked(p) === 'migo', 'edit: the scene list picks too');
  await p.js(`document.activeElement.blur()`); await p.key('Delete', 'Delete', {windowsVirtualKeyCode: 46}); say(!(await names()).includes('migo'), 'edit: the Delete key removes what is picked'); await p.click(undo); say((await names()).includes('migo'), 'edit: and Undo brings it back');
  // other scenes, and settings
  await p.click(`document.querySelector('.strip button:nth-child(3)')`); await wait(400); await p.click(p.tab('Light')); await p.click(p.button('Night')); await p.click(`document.querySelector('.strip button:nth-child(1)')`); await wait(400);
  await p.click(undo); await wait(400); say(await p.js(`return document.querySelector('.strip [aria-current=true]').textContent`) === 'mexico' && (await p.note()) === 'Undone: change the light', 'edit: undoing a change in another scene goes to that scene');
  await p.click(redo); await p.click(p.tab('Render')); await p.click(p.button('Draft')); await p.click(undo); say((await p.note()) === 'Undone: change the quality', 'edit: the quality can be undone');
  while (!(await off(undo))) await p.click(undo);
  await p.click(`document.querySelector('.strip button:nth-child(1)')`); await p.click(`document.querySelector('.bar input')`); await wait(200);
  say((await p.note()).startsWith('Undone') && await off(p.button('Save')), 'edit: everything undone means nothing to save'); await p.type('x'); await z(); say(await off(redo) === false, 'edit: Ctrl+Z while typing the name leaves the scene alone');
  // save after moving, go on undoing after it
  while (!(await off(redo))) await p.click(redo);
  await p.click(p.tab('Object')); await p.click(`document.querySelector('.strip button:nth-child(1)')`); await wait(300); await pick('migo'); await p.click(p.named('Turn', 'input[type=range]'), .1); const turned = (await values(p)).Turn;
  await p.click(`document.querySelector('.bar input')`); await p.js(`document.querySelector('.bar input').select()`); await p.type('Moved'); await p.click(p.button('Save')); await wait(600);
  say(Math.abs(read('moved.json').scenes[0].actors[0].turn * 180 / Math.PI - turned) < .01 && read('moved.json').scenes[2].light.preset === 'night', 'edit: the saved file has the new positions');
  const now = await p.picture(), frame = await p.js(`return document.querySelector('.timeline input[type=range]').value`), q = await open('moved', frame); say(apart(now, await q.picture()) < .05, 'edit: opening it shows the same picture'); await q.close();
  await p.click(undo); say((await p.note()) === 'Undone: turn migo' && !(await off(p.button('Save'))), 'edit: Undo still works after saving');
  // V4's flat drawings are found in the picture too
  const v = await open('v4:episode.json', 720); await v.click(v.tab('Object')); const who = await v.js(`return [...${v.named('Picked', 'select')}.options].map(o => o.value).filter(Boolean)`);
  let hit = ''; for (const [x, y] of [[270, 480], [270, 560], [200, 480], [340, 480], [270, 400], [160, 520], [380, 520]]) {await v.press(x, y); if ((hit = await picked(v))) {await bare(v, true); const a = await v.picture(); await v.press(x, y, 90, 20); const by = apart(a, await v.picture()); await v.click(undo); say(by > .3 && apart(a, await v.picture()) < .05, `edit: V4's ${hit} is picked and dragged in the picture (${by.toFixed(2)}), and goes back`); await bare(v, false); fs.writeFileSync(path.join(out, 'edit-v4.png'), Buffer.from(await v.picture(), 'base64')); break;}}
  say(!!hit, `edit: found in the V4 picture: ${hit || 'nothing'} of ${who.join(', ')}`);
  say(!p.errors.length && !v.errors.length, `edit: no errors on the page ${[...p.errors, ...v.errors].join(' | ')}`);
  await p.close(); await v.close();
}

/** Tools for the timeline: saves with Ctrl+S and reads the file, as that is what counts in the end. */
async function timed(id, frame, title, part) {
  const p = await open(id, frame), undo = `document.querySelector('.steps button:first-child')`, name = title.toLowerCase().replace(/ /g, '-') + '.json';
  await p.click(`document.querySelector('.bar input')`); await p.js(`document.querySelector('.bar input').select()`); await p.type(title); await p.click(p.button('Light', '.tabs')); await p.click(p.button('Night')); await p.click(p.button('Save'));
  for (let i = 0; i < 100 && !(await p.note()).includes(`Saved as ${name}`); i++) await wait(50);
  await p.click(undo);
  let n = 0; const text = f => JSON.stringify(read(f));
  /** Saves, and gives what the file says now. */
  const file = async () => {
    await p.js(`document.activeElement.blur()`); await wait(220);
    // nothing to save means the file is already right
    if (!(await p.js(`return ${p.button('Save')}.disabled`))) {await p.key('s', 'KeyS', {modifiers: 2, windowsVirtualKeyCode: 83}); for (let i = 0; i < 100 && !(await p.note()).startsWith('Saved as'); i++) await wait(50);}
    const d = read(name), wrong = problems(d); if (wrong.length) throw Error(wrong.join('; ')); return d;
  };
  const block = (row, i) => `document.querySelectorAll('[data-row=${row}] .block')[${i}]`, frameNow = async () => Number(await p.js(`return document.querySelector('.timeline input[type=range]').value`)), go = async f => {await p.js(`const e = document.querySelector('.timeline input[type=range]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${f}); e.dispatchEvent(new Event('input', {bubbles: true}));`); await wait(120);};
  const scale = () => p.js(`return parseFloat(document.querySelectorAll('.strip button')[1].style.left) / ${read(name).scenes[1].startFrame}`);
  const key = (k, code, more = {}) => p.key(k, k, {windowsVirtualKeyCode: code, ...more});
  const shot = async t => {const {data} = await p.call('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(path.join(out, `${part}-${++n}-${t}.png`), Buffer.from(data, 'base64'));};
  const clean = async () => {while (!(await p.js(`return ${undo}.disabled`))) await p.click(undo);};
  /** Each test starts from the untouched file, unless it goes on from the one before. */
  const test = async (what, run, goOn) => {try {if (!goOn) await clean(); const r = await run(); say(r === true || (Array.isArray(r) && r[0]), `${part}: ${what}${Array.isArray(r) ? `: ${r[1]}` : ''}`);} catch (e) {say(false, `${part}: ${what}: ${e.message}`);}};
  const end = async () => {say(!p.errors.length, `${part}: no errors on the page ${p.errors.join(' | ')}`); await p.close();};
  return {p, undo, file, block, frameNow, go, scale, key, shot, test, end, text};
}
const starts = d => d.scenes.map(s => s.startFrame).join(' ');
async function timeline() {
  const {p, undo, file, frameNow, go, scale, shot, test, end} = await timed('sample-champorado', 300, 'Timed', 'timeline'), first = await file(), back = async () => {await p.click(undo); return JSON.stringify(await file()) === JSON.stringify(first);};
  const cut = i => `document.querySelector('.cut[data-cut="${i}"]')`, count = (row, what = '.block') => p.js(`return document.querySelectorAll('[data-row=${row}] ${what}').length`);
  await shot('start');
  await test('every row is there', async () => {const rows = await p.js(`return [...document.querySelectorAll('.lane')].map(l => l.dataset.row).join(' ')`); return [rows === 'scenes camera face body mouth voice music ambience effects', rows];});
  await test('dragging a cut moves it, and Undo puts everything back', async () => {const k = await scale(); await p.drag(cut(1), 50 * k, 0); const d = await file(); return [Math.abs(d.scenes[1].startFrame - 180) <= 7 && d.scenes[0].endFrame === d.scenes[1].startFrame && d.durationInFrames === 680 && await back(), starts(d)];});
  await test('a dragged cut catches on a word', async () => {const words = JSON.parse(fs.readFileSync(path.join(here, '../videos/champorado/speech.json'), 'utf8')).words.map(w => Math.round(w.start * 30)); const k = await scale(), to = words.find(f => f > 170); await p.drag(cut(1), (to - 130 + 2) * k, 0); const d = await file(), at = d.scenes[1].startFrame; return [at === to && await back(), `${at}, the word is at ${to}`];});
  await test('the end of the video is dragged', async () => {const k = await scale(); await p.drag(cut(3), -100 * k, 0); const d = await file(), max = await p.js(`return Number(document.querySelector('.timeline input[type=range]').max)`); return [Math.abs(d.durationInFrames - 580) <= 7 && max === d.durationInFrames - 1 && await back(), d.durationInFrames];});
  await go(260); const same = await p.picture();
  await test('Split scene cuts at the playhead, and the picture stays the same', async () => {await p.click(p.button('Split scene')); const now = await p.picture(), d = await file(); await shot('split'); return [starts(d) === '0 130 260 415' && apart(same, now) < .05 && await back(), `${starts(d)}, picture apart ${apart(same, now).toFixed(3)}`];});
  await go(170); const moving = await p.picture();
  await test('also while the camera travels', async () => {await p.click(p.button('Split scene')); const now = await p.picture(); return [apart(moving, now) < .5 && await back(), apart(moving, now).toFixed(3)];});
  await test('Remove scene gives its time to the one before', async () => {await p.click(p.button('Remove scene')); const d = await file(), note = await p.js(`return document.querySelector('.clock').textContent`); const again = await back(); return [starts(d) === '0 415' && d.scenes[0].id === 'tanong' && again && !!note, `${starts(d)}, ${d.scenes[0].id}, ${again ? 'and Undo brings it back' : 'Undo does not bring it back: ' + starts(await file())}`];});
  await test('a click on a scene goes there', async () => {await p.click(`document.querySelectorAll('.strip button')[2]`); await wait(200); return (await frameNow()) === 415;});
  await test('Zoom shows the words, and a click on one goes to it', async () => {const few = await count('voice', '.word'); await p.click(`document.querySelector('[aria-label=Zoom]')`, .3); await wait(300); const many = await count('voice', '.word'); await shot('zoomed'); const i = 20; await p.click(`document.querySelectorAll('.word')[${i}]`); await wait(200); const w = JSON.parse(fs.readFileSync(path.join(here, '../videos/champorado/speech.json'), 'utf8')).words[i]; const at = await frameNow(); return [!few && many > 30 && at === Math.round(w.start * 30), `${many} words, "${w.text}" at ${at}`];});
  await test('zoomed in, the moment that is on stays in sight while playing', async () => {await go(0); await p.click(p.button('Play')); await wait(6000); await p.click(p.button('Pause')); const [x, a, b] = await p.js(`const r = document.querySelector('.playhead').getBoundingClientRect(), t = document.querySelector('.timeline').getBoundingClientRect(); return [r.x, t.x + 116, t.right];`); return [x >= a - 2 && x <= b && await frameNow() > 60, `frame ${await frameNow()}`];});
  await test('the timeline folds to one row and back', async () => {await p.click(p.button('Smaller')); const one = await p.js(`return [...document.querySelectorAll('.lane')].filter(l => l.offsetHeight).length`); await p.click(p.button('All tracks')); return one === 1 && await p.js(`return [...document.querySelectorAll('.lane')].filter(l => l.offsetHeight).length`) === 9;});
  await test('Space plays after using the timeline', async () => {await go(50); await p.click(`document.querySelectorAll('.strip button')[0]`); await p.key(' ', 'Space', {windowsVirtualKeyCode: 32}); await wait(900); const on = await p.js(`return !!${p.button('Pause')}`); await p.key(' ', 'Space', {windowsVirtualKeyCode: 32}); return on && await frameNow() > 5;});
  await end();
}
async function acting() {
  const {p, undo, file, block, go, scale, key, shot, test, end} = await timed('sample-champorado', 60, 'Acted', 'acting'), first = await file(), back = async () => {await p.click(undo); return JSON.stringify(await file()) === JSON.stringify(first);}, migo = d => d.scenes[0].actors[0];
  const at = (d, c) => migo(d).keys.filter(k => k[c]).map(k => `${k.frame} ${k[c]}`).join(', '), choose = (n, c) => p.click(p.button(n, `.acting .${c}`)), differs = async (what, act, least) => {const a = await p.picture(); await act(); const by = apart(a, await p.picture()); await shot(what); return by >= least ? by : 0;};
  await test('a click on a face opens it on the right', async () => {await p.click(block('face', 1)); await shot('picked'); return await p.js(`return ${p.button('Thinking', '.acting .face')}?.getAttribute('aria-pressed')`) === 'true';});
  await test('another face for that stretch', async () => {await go(70); await p.click(block('face', 1)); const a = await p.picture(); await choose('Laughing', 'face'); await go(70); const by = apart(a, await p.picture()), d = await file(); return [by > .2 && at(d, 'face') === '0 shocked, 45 laugh, 90 shocked' && at(d, 'arms') === at(first, 'arms') && await back(), `${at(d, 'face')}; picture ${by.toFixed(2)}`];});
  await test('a new pose at the playhead', async () => {await go(20); await p.key('Escape', 'Escape', {windowsVirtualKeyCode: 27}); await p.press(330, 640); const by = await differs('pose', () => choose('Hands on hips', 'arms'), .2), d = await file(); return [by && at(d, 'arms').includes('20 hips') && await back(), at(d, 'arms')];});
  await test('dragging a change moves only that one', async () => {const k = await scale(); await p.drag(block('face', 1), 15 * k, 0); const d = await file(), f = migo(d).keys.find(x => x.face === 'think').frame; return [f > 48 && f < 70 && at(d, 'arms') === at(first, 'arms') && await back(), at(d, 'face')];});
  await test('arrow keys move a change by one frame', async () => {await p.click(block('face', 1)); await p.js(`${block('face', 1)}.focus()`); await key('ArrowRight', 39); await key('ArrowRight', 39); const d = await file(); return [at(d, 'face').includes('47 think'), at(d, 'face')];});
  await test('the Delete key takes a change out', async () => {await p.click(block('face', 1)); await key('Delete', 46); const d = await file(); return [at(d, 'face') === '0 shocked, 90 shocked' && d.scenes[0].actors.length === 1 && await back(), at(d, 'face')];});
  await go(0); await p.press(330, 640);
  const talk = JSON.parse(fs.readFileSync(path.join(here, '../videos/champorado/speech.json'), 'utf8')).words.find(w => w.start > .5 && w.end - w.start > .2), mid = Math.round((talk.start + talk.end) / 2 * 30);
  await test('Mouth follows the narration', async () => {await go(mid); const by = await differs('mouth', () => p.click(p.toggle('Mouth follows the narration')), .02), marks = await p.js(`return document.querySelectorAll('.said').length`), d = await file(); return [by && marks > 5 && migo(d).speaks === true && await back(), `picture ${by.toFixed(2)}, ${marks} words marked`];});
  await test('Sits', async () => {const by = await differs('sits', () => p.click(p.toggle('Sits')), .3), d = await file(); return [by && migo(d).sit === true && await back(), by.toFixed(2)];});
  await test('Walks, with a line on the timeline', async () => {await go(100); const by = await differs('walks', () => p.click(p.toggle('Walks')), .3), line = await p.js(`return !!document.querySelector('.walk')`), d = await file(); return [by && line && migo(d).to && migo(d).arrive === 129 && true, `picture ${by.toFixed(2)}, to ${migo(d).to}`];});
  for (const [n, key, off] of [['Walks to, left or right', 'to', .1], ['Walks to, back or front', 'to', -.05], ['Sets off', 'leave', -.3], ['Arrives', 'arrive', -.2]]) await test(n, async () => {const was = JSON.stringify(migo(await file())[key]); const by = await differs(n.replace(/\W+/g, '-'), () => p.click(p.named(n, 'input'), off), .05), now = JSON.stringify(migo(await file())[key]); return [by && now !== was, `${was} to ${now}, picture ${by.toFixed(2)}`];}, true);
  // V4: one face and one movement for a scene
  const v = await open('v4:episode.json', 80); await v.click(v.tab('Object')); const id = await v.js(`return [...${v.named('Picked', 'select')}.options].map(o => o.value).find(x => x && x.includes('sam') || x === 'noa') ?? [...${v.named('Picked', 'select')}.options][1].value`); await v.pick('Picked', id);
  const a = await v.picture(); await v.pick('Face', 'Angry'); const b = await v.picture(); await v.pick('Body', 'Celebrate'); const c = await v.picture(); fs.writeFileSync(path.join(out, 'acting-v4.png'), Buffer.from(c, 'base64'));
  say(apart(a, b) > .02 && apart(b, c) > .1, `acting: a V4 face and movement change the picture by ${apart(a, b).toFixed(2)} and ${apart(b, c).toFixed(2)}`); say(!v.errors.length, `acting: no errors on the V4 page ${v.errors.join(' | ')}`); await v.close();
  await end();
}
async function shots() {
  const {p, undo, file, block, go, scale, key, shot, test, end} = await timed('sample-champorado', 250, 'Shots', 'shots'), first = await file(), cam = d => d.scenes[1].camera.shots.map(h => `${h.frame}${h.glide ? `+${h.glide}` : ''}`).join(' ');
  await go(230); const early = await p.picture(); await go(250); await p.click(p.tab('Camera')); await p.click(p.button('Left', '.camera')); const left = await p.picture();
  const use = `[...document.querySelectorAll('.camera button')].find(b => b.textContent.startsWith('Use this view'))`;
  await test('Use this view keeps the picture, and the scene before it', async () => {await p.click(use); const now = await p.picture(), d = await file(); await shot('added'); await go(230); const was = apart(early, await p.picture()); return [apart(left, now) < .05 && was < .05 && !d.scenes[1].view && cam(d) === '0 15+54 120 203', `${cam(d)}, before ${was.toFixed(3)}, from here ${apart(left, now).toFixed(3)}`];}, true);
  await test('Travel time makes it glide', async () => {await go(255); await p.click(block('camera', 3)); await go(255); const a = await p.picture(); await p.click(block('camera', 3)); await go(255); await p.js(`1`); return [apart(a, await p.picture()) < .05, 'steady'];}, true);
  await test('the slider sets it', async () => {await p.click(block('camera', 3)); await p.click(p.named('Travel time', 'input'), -.2); await wait(200); const d = await file(); await go(258); const mid = await p.picture(), h = d.scenes[1].camera.shots[2]; await shot('travel'); return [h.glide > 10 && apart(left, mid) > .5, `${cam(d)}, halfway ${apart(left, mid).toFixed(2)} apart`];}, true);
  await test('dragging a shot', async () => {const k = await scale(); await p.drag(block('camera', 3), 40 * k, 0); const d = await file(), f = d.scenes[1].camera.shots[2].frame; return [f > 125 && f < 200, cam(d)];}, true);
  await test('Delete takes it out, and the rest is as before', async () => {await p.click(block('camera', 3)); await key('Delete', 46); const d = await file(); return [JSON.stringify(d) === JSON.stringify(first), cam(d)];}, true);
  const v = await open('v4:episode.json', 80); await v.click(v.tab('Camera')); const a = await v.picture(); await v.click(use); const b = await v.picture(); say(apart(a, b) < .05, `shots: a V4 scene keeps its picture when its view becomes a shot (${apart(a, b).toFixed(3)})`); say(!v.errors.length, `shots: no errors on the V4 page ${v.errors.join(' | ')}`); await v.close();
  await end();
}
async function sound() {
  const {p, undo, file, block, go, scale, key, shot, test, end} = await timed('sample-champorado', 100, 'Sounds', 'sound'), first = await file();
  const plays = () => p.js(`return [...document.querySelectorAll('audio')].map(a => a.currentSrc || a.src).filter(s => s.includes('/mix')).pop() ?? ''`), mixed = async () => {await wait(450); for (let i = 0; i < 200; i++) {if (!(await p.js(`return document.querySelector('.sound [role=status]')?.textContent.startsWith('Mixing')`))) return p.js(`return document.querySelector('.sound [role=status]').textContent`); await wait(50);} throw Error('the sound was never mixed');};
  await p.click(p.tab('Sound')); await test('without sounds the narration is as recorded', async () => {const t = await mixed(); return [t.includes('as it was recorded') && !(await file()).sound, t];}); const plain = await plays();
  const row = n => `document.querySelector('[data-sound=${n}]')`;
  await test('Listen plays a recording, and stops', async () => {const b = `${row('rondalla_warm')}.querySelector('button')`; await p.click(b); await wait(500); const on = await p.js(`return ${b}.getAttribute('aria-pressed')`); await p.click(b); return on === 'true' && await p.js(`return ${b}.getAttribute('aria-pressed')`) === 'false';});
  const add = async n => p.click(`${row(n)}.querySelector('button:last-child')`);
  await test('Add puts music in from the playhead to the end', async () => {await add('rondalla_warm'); const t = await mixed(), d = await file(), m = d.sound.music[0]; await shot('music'); return [m.from === 100 && m.to === 680 && t.includes('LUFS'), `${m.from} to ${m.to}. ${t}`];});
  await test('the page now plays the new mix', async () => {const now = await plays(); return [now && now !== plain, now.split('/').pop()];}, true);
  await test('dragging it, whole and by its ends', async () => {const k = await scale(), b = block('music', 0); await p.drag(b, -30 * k, 0); const a = (await file()).sound.music[0]; await p.drag(`${b}.querySelector('.from')`, 60 * k, 0); const c = (await file()).sound.music[0]; await p.drag(`${b}.querySelector('.to')`, -100 * k, 0); const e = (await file()).sound.music[0]; return [a.from < 85 && a.to - a.from === 580 && c.from > a.from + 45 && c.to === a.to && e.to < c.to - 80 && e.from === c.from, [a, c, e].map(x => `${x.from}-${x.to}`).join(', ')];}, true);
  for (const [n, key] of [['Volume', 'gain'], ['Fades in', 'fadeIn'], ['Fades out', 'fadeOut']]) await test(n, async () => {await p.click(p.named(n, 'input'), .1); const v = (await file()).sound.music[0][key]; return [v !== undefined && v !== 0, v];}, true);
  await test('an effect goes in at the playhead', async () => {await go(200); await add('pot_stir'); const d = await file(); return [d.sound.effects[0].at === 200, d.sound.effects[0].sound];}, true);
  await test('two at the same moment are drawn under each other', async () => {await add('impact_deep'); const [a, b] = await p.js(`return [...document.querySelectorAll('[data-row=effects] .block')].map(e => e.getBoundingClientRect().top)`); return a !== b;}, true);
  await test('the Delete key takes the picked one out', async () => {await key('Delete', 46); return (await file()).sound.effects.length === 1;}, true);
  for (const [n, k] of [['Narration', 'voice'], ['Music', 'musicLevel'], ['Places', 'ambienceLevel'], ['Effects', 'effectsLevel']]) await test(`${n} volume`, async () => {await p.click(p.named(`${n} volume`, 'input'), -.2); const v = (await file()).sound[k]; return [v < -5, v];}, true);
  await test('Music softens under the voice', async () => {await p.click(p.named('Music softens under the voice', 'input'), .1); return (await file()).sound.duck > 6;}, true);
  await test('a silent track, from the timeline and the panel', async () => {await p.click(`document.querySelector('[data-row=music] .name button')`); const a = (await file()).sound.off; await p.click(p.toggle('Music')); return String(a) === 'music' && !(await file()).sound.off;}, true);
  await test('Reset sound', async () => {await p.click(p.button('Reset sound')); const d = await file(); return JSON.stringify(d) === JSON.stringify(first) && await mixed() && (await plays()) === plain;}, true);
  await test('Suggest sound for the narration', async () => {await p.click(p.button('Suggest sound for the narration')); for (let i = 0; i < 100 && !(await p.js(`return document.querySelectorAll('.block.music').length`)); i++) await wait(50); const t = await mixed(), d = await file(); await shot('suggested'); return [d.sound.music.length && d.sound.ambience.length && d.sound.effects.length, `${d.sound.music.length} music, ${d.sound.ambience.length} places, ${d.sound.effects.length} effects. ${t}`];});
  await test('playing: the sound is with the picture', async () => {
    await go(0); await p.click(p.button('Play')); await wait(3000); const off = [];
    for (let i = 0; i < 12; i++) {off.push(await p.js(`const a = [...document.querySelectorAll('audio')].find(a => a.currentSrc.includes('/mix') && !a.paused); return a ? a.currentTime - Number(document.querySelector('.timeline input[type=range]').value) / 30 : null`)); await wait(250);}
    await p.click(p.button('Pause')); const most = Math.max(...off.map(v => v === null ? 9 : Math.abs(v))); return [most < .2, `at most ${(most * 1000).toFixed(0)} ms apart`];
  }, true);
  await test('the mouse on Undo brings back the narration alone', async () => {await p.click(undo); return !(await file()).sound;}, true);
  await end();
}

const shape = n => `document.querySelectorAll('.shapes button')[${n}]`;
async function format() {
  const {p, undo, file, go, shot, test, end} = await timed('sample-champorado', 300, 'Shaped', 'format'), first = await file(), upright = await p.picture();
  const box = () => p.js(`const r = document.querySelector('.view').getBoundingClientRect(); return [r.width, r.height]`), is = async want => {const [w, h] = await box(); return Math.abs(w / h - want) < .01;};
  await p.click(p.tab('Render'));
  await test('Wide 16:9 changes the shape of the picture', async () => {await p.click(shape(1)); const now = await p.picture(), d = await file(); fs.writeFileSync(path.join(out, 'format-wide.png'), Buffer.from(now, 'base64')); await shot('wide'); return [await is(16 / 9) && d.frame === '16:9' && JSON.stringify({...d, frame: '9:16'}) === JSON.stringify(first), `${await box()}`];}, true);
  await test('the other scenes are wide too', async () => {await go(500); await p.picture(); await shot('plaza'); const all = await p.js(`return [...document.querySelectorAll('.view canvas')].map(c => c.width / c.height)`); return [all.length >= 3 && all.every(r => Math.abs(r - 16 / 9) < .01), all.map(r => r.toFixed(2)).join(' ')];}, true);
  await test('a character is picked and dragged where the mouse is', async () => {
    await go(300); await p.picture(); await p.click(p.tab('Object')); await p.pick('Picked', 'migo'); await wait(150);
    const [x, y] = await p.js(`const v = document.querySelector('.hands .edge').getBoundingClientRect(); return [v.x + v.width / 2, v.y + v.height * .62]`); await p.key('Escape', 'Escape', {windowsVirtualKeyCode: 27});
    const m = (type, x, y, b = 0) => p.call('Input.dispatchMouseEvent', {type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: b, clickCount: type === 'mouseMoved' ? 0 : 1});
    await m('mouseMoved', x, y); await m('mousePressed', x, y, 1); for (let i = 1; i <= 6; i++) {await m('mouseMoved', x + 20 * i, y, 1); await wait(30);} await m('mouseReleased', x + 120, y); await wait(150);
    const after = await p.js(`const v = document.querySelector('.hands .edge').getBoundingClientRect(); return v.x + v.width / 2`), d = await file(), a = d.scenes[1].actors.find(a => a.id === 'migo').at, b = first.scenes[1].actors.find(a => a.id === 'migo').at; await shot('dragged');
    return [Math.abs(after - x - 120) < 14 && a[0] > b[0] + .2, `the mouse went 120, migo ${(after - x).toFixed(0)}`];
  }, true);
  await test('the size says its dots, and is kept in the file', async () => {await p.click(p.tab('Render')); const said = []; for (const n of ['Quick', 'HD', '2K', 'Full HD']) {await p.click(p.button(n, '.sizes')); said.push((await p.js(`return document.querySelector('.sizes + p').textContent`)).split(',')[0], (await file()).resolution);} return [said.join() === '960 x 540,540,1280 x 720,720,2560 x 1440,1440,1920 x 1080,', said.join(' ')];}, true);
  await test('back to vertical: the same picture as before', async () => {await p.key('Escape', 'Escape', {windowsVirtualKeyCode: 27}); for (let i = 0; i < 12 && JSON.stringify(await file()) !== JSON.stringify(first); i++) await p.click(undo); await go(300); const by = apart(upright, await p.picture()); return [await is(9 / 16) && by < .05, `${by.toFixed(3)} apart`];}, true);
  await end();
}
async function video() {
  const whole = read('sample-champorado.json'), n = 40, short = {...whole, title: 'Short one', durationInFrames: n, scenes: [{...whole.scenes[0], endFrame: n}]}; fs.writeFileSync(path.join(dir, 'short-one.json'), JSON.stringify(short));
  let p = await open('short-one', 10); const test = async (what, run) => {try {const r = await run(), [good, more] = Array.isArray(r) ? r : [r]; say(good, `video: ${what}${more ? ` (${more})` : ''}`);} catch (e) {say(false, `video: ${what}: ${e.message}`);}};
  const go = `document.querySelector('.video .main')`, said = () => p.js(`return document.querySelector('.video .job')?.textContent ?? [...document.querySelectorAll('.video > p:not(.sizes + p)')].map(e => e.textContent).join()`), until = async (re, s = 90) => {for (let i = 0; i < s * 5; i++) {const t = await said(); if (re.test(t)) return t; await wait(200);} throw Error(`still says: ${await said()}`);};
  const shot = async t => {const {data} = await p.call('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(path.join(out, `video-${t}.png`), Buffer.from(data, 'base64'));}, folders = () => fs.existsSync(made) ? fs.readdirSync(made).sort() : [];
  const probe = f => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets', '-of', 'json', f], {encoding: 'utf8', timeout: 30000}).stdout).streams.map(s => s.codec_type === 'video' ? `${s.width}x${s.height} ${s.nb_read_packets} at ${s.r_frame_rate}` : 'sound').join(', ');
  await p.click(p.tab('Render')); await p.click(p.button('Quick', '.sizes')); await p.click(go);
  await test('shows how far it is, also on the other tabs and after a reload', async () => {
    const t = await until(/%/); await shot('busy'); await p.click(p.tab('Light')); const top = await p.js(`return document.querySelector('.working')?.textContent`); p.js(`location.reload()`).catch(() => {}); await wait(1500);
    for (let i = 0; i < 100 && !(await p.js(`return !!document.querySelector('.working')`).catch(() => false)); i++) await wait(100); const again = await p.js(`return document.querySelector('.working')?.textContent`); return [/^Rendering/.test(top) && /^Rendering/.test(again), `${t.slice(0, 40)}; ${top}; ${again}`];
  });
  await test('a second one is refused meanwhile', async () => {const r = await p.js(`return fetch('/api/render', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({title: 'x', doc: ${JSON.stringify(short)}})}).then(r => r.json())`); return /already/.test(r.error);});
  await test('the finished file is right', async () => {for (let i = 0; i < 100 && !(await p.js(`return !!document.getElementById('tab-Render')`)); i++) await wait(100); await p.click(p.tab('Render')); const t = await until(/Finished/); await shot('done'); const [f] = folders(), what = probe(path.join(made, f, 'video.mp4')), has = fs.readdirSync(path.join(made, f)).sort().join(); return [what === `540x960 ${n} at 30/1, sound` && has === 'scene.json,sound.wav,video.mp4', `${what}; ${has}; ${t.slice(0, 60)}`];});
  await test('Watch opens it, Open folder opens its folder', async () => {const link = await p.js(`return document.querySelector('.job a').href`), r = await fetch(link, {headers: {Range: 'bytes=0-99'}}); await p.click(p.button('Open folder')); await wait(200); return r.status === 206 && r.headers.get('content-type') === 'video/mp4' && revealed.length === 1 && path.basename(revealed[0]) === folders()[0];});
  await test('Stop ends it and leaves nothing behind', async () => {await p.click(p.button('Full HD', '.sizes')); await p.click(go); await until(/%/); await p.click(p.button('Stop rendering')); await until(/Stopped/, 25); return [folders().length === 1, folders().join()];});
  await test('wide HD, with a change made while it renders left out', async () => {await p.click(shape(1)); await p.click(p.button('HD', '.sizes')); await p.click(go); await until(/Preparing|Mixing|%/); await p.click(shape(0)); await until(/Finished/); const f = folders().at(-1), what = folders().map(f => probe(path.join(made, f, 'video.mp4'))).join(' | '); return [folders().length === 2 && what.includes(`1280x720 ${n} at 30/1, sound`), what];});
  for (const f of folders()) if (f.includes('16x9')) fs.copyFileSync(path.join(made, f, 'video.mp4'), path.join(out, 'video-wide-hd.mp4'));
  say(!p.errors.length, `video: no errors on the page ${p.errors.join(' | ')}`); await p.close();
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
  const parts = {camera: () => controls('sample-champorado', 300, studio), save: saving, assets, edit, edit2, timeline, acting, shots, sound, format, video, light: () => controls('sample-champorado', 300, lamps), look: () => controls('sample-champorado', 300, looks), render: () => controls('sample-champorado', 300, renders), v4: () => controls('v4:episode.json', 80, old)};
  const queue = Object.entries(parts).filter(([n]) => !process.argv[2] || process.argv[2].split(',').includes(n)).map(([, run]) => run);
  const done = [], work = async () => {for (let run; (run = queue.shift());) done.push(...await Promise.allSettled([run()]));};
  await Promise.all([work(), work()]);
  for (const d of done) if (d.status === 'rejected') say(false, d.reason.message);
} finally {await chrome.close(); await close(); fs.rmSync(dir, {recursive: true, force: true});}
console.log(`${out}\n${bad ? `${bad} WRONG` : 'every control works'}`);
process.exit(bad ? 1 : 0);
