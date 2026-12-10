// The scene list: one entry per spoken line, rendered exactly as written. Anything unknown is refused, never guessed.
import fs from 'node:fs';

export class SceneError extends Error {}

/** Allowed values. The first one is the default (place and say must always be written). */
export const ALLOWED = {
  place: ['work', 'home', 'store', 'street', 'office', 'mind', 'kalsada'],
  time: ['day', 'evening', 'night'],
  action: ['idle', 'walk-in', 'walk-out', 'walk-across', 'point', 'shrug', 'slump', 'jump', 'count', 'hold', 'give', 'sit'],
  view: ['front', 'side', 'back'],
  face: ['neutral', 'happy', 'sad', 'worried', 'shocked', 'angry'],
  prop: [null, 'envelope', 'wallet', 'bill', 'paper', 'coin'],
  camera: ['push-in', 'pull-out', 'drift-left', 'drift-right'],
  transition: ['cut', 'whip', 'dissolve'],
  effects: ['sweat', 'tears', 'bulb', 'question', 'exclaim', 'coins', 'calendar', 'anger'],
};
const FIELDS = ['say', ...Object.keys(ALLOWED), 'card', 'split'];
const CHOICE = ['time', 'action', 'view', 'face', 'prop', 'camera', 'transition'];
const VOICE = {id: 'fil-PH-AngeloNeural', rate: '+0%', pitch: '+0Hz'};

const oneOf = (n, field, value, allowed) => {
  if (!allowed.includes(value)) throw new SceneError(`scene ${n}: ${field} "${value}" is not allowed. Choose one of: ${allowed.map(String).join(', ')}`);
};
const isText = v => typeof v === 'string' && v.trim() !== '';
const isAmount = v => Number.isFinite(v);

function checkCard(n, c) {
  if (c === null) return;
  const need = (ok, what) => {if (!ok) throw new SceneError(`scene ${n}: card is missing or has a wrong "${what}"`);};
  const item = (x, what) => {need(x && isText(x.label), `${what}.label`); need(isAmount(x.amount), `${what}.amount`);};
  if (c.type === 'money') {need(isText(c.label), 'label'); need(isAmount(c.from), 'from'); need(isAmount(c.to), 'to'); oneOf(n, 'card tone', c.tone ?? 'plain', ['plain', 'loss', 'gain']);}
  else if (c.type === 'ledger') {need(Array.isArray(c.rows) && c.rows.length >= 1 && c.rows.length <= 5, 'rows (1 to 5)'); c.rows.forEach((r, i) => item(r, `rows[${i}]`));}
  else if (c.type === 'compare') {item(c.before, 'before'); item(c.after, 'after');}
  else oneOf(n, 'card type', c.type, ['money', 'ledger', 'compare']);
}

function readScene(raw, i) {
  const n = i + 1;
  if (!raw || typeof raw !== 'object') throw new SceneError(`scene ${n}: must be an object`);
  for (const key of Object.keys(raw)) if (!FIELDS.includes(key)) throw new SceneError(`scene ${n}: unknown field "${key}". Fields are: ${FIELDS.join(', ')}`);
  if (!isText(raw.say)) throw new SceneError(`scene ${n}: "say" (the spoken line) is missing`);
  if (raw.place === undefined) throw new SceneError(`scene ${n}: "place" is missing. Choose one of: ${ALLOWED.place.join(', ')}`);
  oneOf(n, 'place', raw.place, ALLOWED.place);
  const s = {say: raw.say.trim(), place: raw.place};
  for (const key of CHOICE) {s[key] = raw[key] === undefined ? ALLOWED[key][0] : raw[key]; oneOf(n, key, s[key], ALLOWED[key]);}
  s.effects = raw.effects ?? [];
  if (!Array.isArray(s.effects)) throw new SceneError(`scene ${n}: effects must be a list`);
  for (const e of s.effects) oneOf(n, 'effects', e, ALLOWED.effects);
  s.card = raw.card ?? null; checkCard(n, s.card);
  s.split = null;
  if (raw.split) {
    const p = raw.split;
    for (const key of Object.keys(p)) oneOf(n, 'split field', key, ['place', 'face', 'action']);
    s.split = {place: p.place, face: p.face ?? 'neutral', action: p.action ?? 'idle'};
    oneOf(n, 'split place', s.split.place, ALLOWED.place); oneOf(n, 'split face', s.split.face, ALLOWED.face); oneOf(n, 'split action', s.split.action, ALLOWED.action);
  }
  return s;
}

export function loadScenes(file) {
  let data;
  try {data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));}
  catch (e) {throw new SceneError(e.code === 'ENOENT' ? `scene file not found: ${file}` : `the scene file is not valid JSON: ${e.message}`);}
  if (!Array.isArray(data?.scenes) || !data.scenes.length) throw new SceneError('the scene file has no scenes');
  return {title: String(data.title ?? 'story'), voice: {...VOICE, ...(data.voice ?? {})}, spelling: data.spelling ?? {}, scenes: data.scenes.map(readScene)};
}

export const scriptText = list => list.scenes.map(s => s.say).join('\n');

const letters = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

/** Gives every scene its words and frame range. Words may be split differently by the voice, so letters are compared. */
export function timeScenes(list, words, duration, fps = 30) {
  let k = 0;
  const groups = list.scenes.map((s, i) => {
    const want = letters(s.say), mine = [];
    let got = '';
    while (k < words.length && got.length < want.length) {got += letters(words[k].text); mine.push(words[k]); k++;}
    if (got !== want || !mine.length) throw new SceneError(`scene ${i + 1} "${s.say}" does not match the voice (the voice says "${mine.map(w => w.text).join(' ')}"). Make the voice again with stick-voice.`);
    return mine;
  });
  const extra = words.slice(k).filter(w => letters(w.text));
  if (extra.length) throw new SceneError(`the end of the scene list does not match the voice: it also says "${extra.map(w => w.text).join(' ')}". Make the voice again with stick-voice.`);
  const starts = [];
  groups.forEach((g, i) => starts.push(i === 0 ? 0 : Math.max(starts[i - 1] + 1, Math.round(g[0].start * fps))));
  const end = Math.max(starts.at(-1) + 1, Math.ceil((duration + .5) * fps));
  return list.scenes.map((s, i) => ({...s, from: starts[i], to: i + 1 < starts.length ? starts[i + 1] : end, words: groups[i]}));
}
