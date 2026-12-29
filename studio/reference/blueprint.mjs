// The recreation blueprint: checking it, changing only what was asked, comparing it with the reference.
export const MODES = ['original-adaptation', 'faithful-with-permission'];

export function check(bp) {
  const bad = [];
  if (!MODES.includes(bp.mode)) bad.push(`mode must be one of: ${MODES.join(', ')}`);
  if (bp.mode === 'faithful-with-permission' && !bp.permission) bad.push('a faithful copy needs "permission": who gave it, in the user\'s words');
  for (const key of ['characters', 'scenes']) {
    if (!Array.isArray(bp[key]) || !bp[key].length) {bad.push(`"${key}" must be a non-empty list`); continue;}
    const ids = bp[key].map(x => x?.id);
    if (ids.some(id => !id)) bad.push(`every item of "${key}" needs an id`);
    if (new Set(ids).size !== ids.length) bad.push(`ids in "${key}" must be different`);
  }
  if (bad.length) throw Error('blueprint is not valid:\n- ' + bad.join('\n- '));
  return bp;
}

const step = (node, part, where) => {
  const m = /^([^[\]]+)(?:\[([^\]]+)\])?$/.exec(part);
  if (!m) throw Error(`bad path "${where}"`);
  return {key: m[1], id: m[2]};
};

/**
 * changes: [{op: 'set'|'add'|'remove', path, value}]. Lists are addressed by id: scenes[s3].dialogue,
 * characters[vendor].name. Returns a new blueprint and the before/after of each change; the input is not touched.
 */
export function revise(bp, changes) {
  if (!Array.isArray(changes) || !changes.length) throw Error('no changes given');
  const next = structuredClone(bp), diff = [];
  for (const {op = 'set', path, value} of changes) {
    if (!path) throw Error('every change needs a path');
    const parts = path.split(/\.(?![^[]*\])/);
    let node = next;
    for (let i = 0; i < parts.length; i++) {
      const {key, id} = step(node, parts[i], path), last = i === parts.length - 1;
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error(`bad path "${path}"`);
      if (id !== undefined) {
        const list = node[key], at = Array.isArray(list) ? list.findIndex(x => x.id === id) : -1;
        if (at < 0) throw Error(`nothing with id "${id}" in "${key}" (${path})`);
        if (!last) {node = list[at]; continue;}
        diff.push({op, path, before: list[at], after: op === 'remove' ? undefined : value});
        if (op === 'remove') list.splice(at, 1);
        else if (op === 'set') list[at] = {...value, id};
        else throw Error(`use add on the list, not on one item (${path})`);
      } else if (!last) {
        if (node[key] === null || typeof node[key] !== 'object') throw Error(`"${path}" does not exist`);
        node = node[key];
      } else if (op === 'add') {
        if (!Array.isArray(node[key])) throw Error(`"${path}" is not a list`);
        diff.push({op, path, after: value});
        node[key].push(value);
      } else {
        if (op === 'remove' && !(key in node)) throw Error(`"${path}" does not exist`);
        diff.push({op, path, before: node[key], after: op === 'remove' ? undefined : value});
        if (op === 'remove') delete node[key]; else node[key] = value;
      }
    }
  }
  return {blueprint: check(next), diff};
}

const words = text => String(text ?? '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
const runs = (list, n = 5) => new Set(list.slice(0, Math.max(0, list.length - n + 1)).map((_, i) => list.slice(i, i + n).join(' ')));

/** share of the blueprint's spoken lines that repeat the reference word for word (runs of 5 words) */
export function copiedShare(bp, referenceText) {
  const mine = runs(words(bp.scenes.map(s => s.dialogue ?? '').join(' '))), theirs = runs(words(referenceText));
  if (!mine.size) return 0;
  return [...mine].filter(x => theirs.has(x)).length / mine.size;
}

export function compare(bp, observations, referenceText) {
  const ref = new Map((observations.scenes ?? []).map(s => [s.id, s]));
  const rows = bp.scenes.map(s => ({id: s.id, reference: ref.get(s.from ?? s.id)?.action ?? '(new scene)', planned: s.action ?? ''}));
  const dropped = [...ref.keys()].filter(id => !bp.scenes.some(s => (s.from ?? s.id) === id));
  const warnings = [];
  const copied = copiedShare(bp, referenceText);
  if (bp.mode === 'original-adaptation') {
    if (copied > 0.15) warnings.push(`${Math.round(copied * 100)}% of the planned lines repeat the reference word for word; rewrite them`);
    const names = new Set((observations.characters ?? []).map(c => String(c.name ?? '').toLowerCase()).filter(Boolean));
    for (const c of bp.characters) if (names.has(String(c.name ?? '').toLowerCase())) warnings.push(`character "${c.name}" keeps the reference's name`);
    const same = bp.scenes.filter(s => ref.has(s.from ?? s.id) && s.time === ref.get(s.from ?? s.id).time).length;
    if (same === bp.scenes.length && bp.scenes.length > 1) warnings.push('every scene keeps the reference timing: this is close to shot-for-shot');
  }
  return {rows, dropped, copied, warnings};
}
