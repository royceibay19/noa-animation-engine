// A Chrome of its own for the checks: opens the studio page and uses it the way a person does.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const wait = ms => new Promise(ok => setTimeout(ok, ms));

export async function openChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-check-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=default', '--window-size=1400,1400', '--hide-scrollbars', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
  const [root, port] = await new Promise((ok, no) => {let text = ''; const late = setTimeout(() => no(Error('Chrome did not start')), 20000);
    chrome.stderr.on('data', d => {text += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)\S+/.exec(text); if (m) {clearTimeout(late); ok(m);}});});
  const main = new WebSocket(root);
  await new Promise(ok => {main.onopen = ok;});
  /** A window of its own: Chrome pauses a tab that is hidden behind another one. */
  const newWindow = () => new Promise(ok => {
    const id = Math.floor(Math.random() * 1e9), hear = e => {const m = JSON.parse(e.data); if (m.id === id) {main.removeEventListener('message', hear); ok(m.result.targetId);}};
    main.addEventListener('message', hear);
    main.send(JSON.stringify({id, method: 'Target.createTarget', params: {url: 'about:blank', newWindow: true}}));
  });
  return {
    async page(url, [width, height] = [1400, 1300]) {
      const tab = await newWindow(), ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${tab}`), waiting = new Map(), errors = [], questions = [];
      await new Promise(ok => {ws.onopen = ok;});
      let n = 0;
      const call = (method, params = {}) => new Promise(ok => {waiting.set(++n, ok); ws.send(JSON.stringify({id: n, method, params}));});
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.id) {waiting.get(m.id)(m.result); waiting.delete(m.id);}
        if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        // a question box stops the page until it is answered: always "Cancel", and remembered
        if (m.method === 'Page.javascriptDialogOpening') {questions.push(m.params.message); call('Page.handleJavaScriptDialog', {accept: false});}
      };
      await call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
      await call('Page.enable'); await call('Runtime.enable');
      await call('Page.navigate', {url});
      const js = async code => {
        const r = await call('Runtime.evaluate', {expression: `(async () => {${code}})()`, awaitPromise: true, returnByValue: true});
        if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      return {call, js, errors, questions, close: async () => {ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${tab}`);}};
    },
    async close() {
      chrome.kill(); await wait(500);
      try {fs.rmSync(profile, {recursive: true, force: true});} catch { /* Chrome may still hold a file in its temporary profile */ }
    },
  };
}
