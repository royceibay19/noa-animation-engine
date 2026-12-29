// The panel on the left: every asset the project really has, with its picture, and what is in the scene that is on.
import React, {useMemo, useState} from 'react';
import {add, inScene, remove} from '../library.ts';
import type {Box, Kind} from '../library.ts';
import {PATTERNS} from '../names.ts';
import type {PatternName} from '../names.ts';
import type {Eye} from '../view.ts';
import type {Scene} from '../format.ts';

export type Asset = {name: string; kind: Kind; title: string; group: string; file: string; line: number; about: string; preview: string; old: boolean; box?: Box; usedBy?: string[]};
export type Inventory = {assets: Asset[]; missing: string[]; fresh: {name: string; title: string; file: string; line: number}[]; shared: string[][]; copies: string[][]; twins: string[][]; tools: number};

const TABS: [Kind | 'scene', string][] = [['scene', 'In scene'], ['character', 'Characters'], ['place', 'Places'], ['prop', 'Props'], ['texture', 'Textures'], ['material', 'Materials'], ['picture', 'Pictures']];
const metres = (b: Box) => b.hi.map((h, i) => (h - b.lo[i]).toFixed(2)).join(' × ');
const easy = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const Picture = ({a, big}: {a?: Asset; big?: boolean}) => a?.preview
  ? <img src={`/preview?name=${encodeURIComponent(a.name)}&v=${a.preview}`} alt="" loading={big ? 'eager' : 'lazy'} data-kind={a.kind} />
  : <span className="blank">No picture yet</span>;

export function Explorer({s, sight, stock, change, undo, chosen, pick}: {s: Scene; sight: Eye; stock: Inventory | string | null; change: (s: Scene) => void; undo: () => void; chosen: string | null; pick: (id: string | null) => void}) {
  const [tab, setTab] = useState<Kind | 'scene'>(kept.tab), [find, setFind] = useState(kept.find), [picked, setPicked] = useState(kept.picked), [done, setDone] = useState<{text: string; after: Scene} | null>(null);
  Object.assign(kept, {tab, find, picked});
  const all = stock && typeof stock !== 'string' ? stock.assets : [], byName = useMemo(() => new Map(all.map(a => [a.name, a])), [all]), boxes = useMemo(() => Object.fromEntries(all.flatMap(a => a.box ? [[a.name, a.box]] : [])), [all]);
  const words = easy(find).split(/\s+/).filter(Boolean), shown = all.filter(a => (words.length ? true : a.kind === tab) && words.every(w => easy(`${a.title} ${a.name} ${a.group}`).includes(w)));
  const groups = [...new Set(shown.map(a => a.group))].map(g => [g, shown.filter(a => a.group === g)] as const), one = byName.get(picked), here = inScene(s);
  const act = (text: string, after: Scene) => {setDone({text, after}); change(after);};
  const put = (a: Asset) => {
    if (a.kind === 'character' || a.kind === 'prop') {const {scene, id} = add(a.name, a.kind, s, sight, boxes); act(`Added ${id}`, scene); pick(id);}
    if (a.kind === 'place') act(`Place changed to ${a.title}`, {...s, place: a.name});
    if (a.kind === 'texture') act(`${a.title} is on the studio floor`, {...s, render: {...s.render, floor: s.render?.floor ?? 'sand', pattern: a.name as PatternName}});
  };
  const listing = tab !== 'scene' || words.length > 0;
  return <nav className="explorer" aria-label="Assets">
    <div className="kinds" role="group" aria-label="Kind of asset">{TABS.map(([k, n]) => <button key={k} aria-pressed={!words.length && tab === k} onClick={() => {setTab(k); setFind(''); setPicked('');}}>{n}<small>{k === 'scene' ? here.length : all.filter(a => a.kind === k).length || ''}</small></button>)}</div>
    <input type="search" aria-label="Find an asset" placeholder="Find an asset" value={find} onChange={e => setFind(e.target.value)} />
    <div className="stock">
      {stock === null && <p className="soft">Looking through the project...</p>}
      {typeof stock === 'string' && <p className="bad">The assets could not be read: {stock}</p>}
      {!listing && <ul className="here">
        <li><Picture a={byName.get(s.place)} /><span><b>{byName.get(s.place)?.title ?? s.place}</b><small>Place</small></span></li>
        {here.map(x => <li key={x.id}><Picture a={byName.get(x.name)} /><button className="name" aria-pressed={chosen === x.id} onClick={() => pick(x.id)}><b>{x.id}</b><small>{byName.get(x.name)?.title ?? x.name}</small></button><button className="quiet" aria-label={`Remove ${x.id}`} onClick={() => act(`Removed ${x.id}`, remove(x.id, s))}>Remove</button></li>)}
      </ul>}
      {listing && groups.map(([g, list]) => <section key={g} aria-label={g}><h3>{g}</h3><div className="tiles">{list.map(a => <button key={a.name} aria-pressed={picked === a.name} title={a.title} onClick={() => setPicked(a.name)}><Picture a={a} />{a.title}</button>)}</div></section>)}
      {listing && stock !== null && !shown.length && <p className="soft">Nothing here is called "{find}".</p>}
      {!listing && typeof stock === 'object' && stock && <Check stock={stock} />}
    </div>
    {done && done.after === s && <p className="done" role="status">{done.text}<button onClick={() => {undo(); setDone(null);}}>Undo</button></p>}
    {listing && one && <div className="chosen"><Picture a={one} big /><div>
      <h3>{one.title}</h3>
      {one.about && <p>{one.about}</p>}
      {one.box && <p className="soft">{metres(one.box)} m as drawn</p>}
      {one.usedBy && <p className="soft">{one.usedBy.length ? `Used on: ${one.usedBy.join(', ')}` : 'Used inside other parts only.'}</p>}
      <p className="soft file">{one.file}{one.line ? `, line ${one.line}` : ''}</p>
      {(one.kind === 'character' || one.kind === 'prop') && <button className="main" onClick={() => put(one)}>Add to scene</button>}
      {one.kind === 'place' && <button className="main" disabled={s.place === one.name} onClick={() => put(one)}>{s.place === one.name ? 'This is the place now' : 'Use as the place'}</button>}
      {one.kind === 'texture' && (PATTERNS as readonly string[]).includes(one.name) && <button className="main" disabled={s.render?.pattern === one.name} onClick={() => put(one)}>Put on the studio floor</button>}
      {one.kind === 'material' && <p className="soft">A surface that parts are made of. It comes with them, so it is not added by itself.</p>}
      {one.kind === 'picture' && <p className="soft">A finished background of that video. To look at only: scenes here are real 3D.</p>}
    </div></div>}
  </nav>;
}
/** What is open stays open when another scene comes on. */
const kept: {tab: Kind | 'scene'; find: string; picked: string} = {tab: 'character', find: '', picked: ''};

/** What the scan found out about the whole project. */
function Check({stock}: {stock: Inventory}) {
  const old = stock.assets.filter(a => !a.preview || a.old);
  const part = (title: string, list: string[]) => list.length > 0 && <details><summary>{title}: {list.length}</summary><ul>{list.map(l => <li key={l}>{l}</li>)}</ul></details>;
  return <section className="check" aria-label="Asset check"><h3>Asset check</h3>
    <p className={stock.missing.length ? 'bad' : 'soft'}>{stock.assets.length} assets found, {stock.missing.length ? `${stock.missing.length} missing` : 'none missing'}.{stock.copies.length ? '' : ' No picture is in the project twice.'}</p>
    {part('Missing', stock.missing)}
    {part('New, not ready to use yet', stock.fresh.map(f => `${f.title}: ${f.file}, line ${f.line}`))}
    {part('Same picture twice', stock.copies.map(l => l.join(' and ')))}
    {part('One drawing under two names', stock.twins.map(l => l.join(' and ')))}
    {part('Same name, different drawing', stock.shared.map(l => l.join(', ')))}
    {part('Preview missing or out of date', old.map(a => a.title))}
  </section>;
}
