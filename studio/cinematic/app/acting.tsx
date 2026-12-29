// What the picked character does over time: face, pose, mouth, sitting and walking.
import React from 'react';
import {beats, lengthOf, removeBeat, setBeat, setWalk} from '../timing.ts';
import type {Channel} from '../timing.ts';
import {REACH} from '../place.ts';
import type {Actor, Scene, V3} from '../format.ts';
import type {ArmsName, Face} from '../../lib/rig.ts';
import {Slider, Switch} from './panel.tsx';
import {useInSight} from './smooth.ts';
import type {Sel} from './timeline.tsx';

export const FACE_NAMES: Record<Face, string> = {happy: 'Happy', smug: 'Smug', shocked: 'Shocked', sweat: 'Nervous', angry: 'Angry', think: 'Thinking', laugh: 'Laughing', sleep: 'Asleep', sad: 'Sad', tear: 'One tear', weep: 'Tears of joy'};
export const ARM_NAMES: Record<ArmsName, string> = {rest: 'At rest', holdUp: 'Hand up', chin: 'Hand on chin', hips: 'Hands on hips', cheer: 'Cheering', reach: 'Reaching', cup: 'Holding a cup', hammerUp: 'Hammer up', hammerDown: 'Hammer down', lap: 'Hands in lap', hold: 'Holding', drive: 'Driving', phone: 'Reading a phone', pack: 'Closing a lid', wipe: 'Wiping a tear', knock: 'Knocking', embrace: 'Hugging someone', cling: 'Holding on'};
// the ones V4 draws differently from each other
const EMOTIONS = ['neutral', 'happy', 'hopeful', 'sad', 'worried', 'angry', 'fear', 'shocked', 'thinking', 'determined'], MOTIONS = ['idle', 'gesture', 'point', 'think', 'slump', 'celebrate', 'surprised', 'sit', 'walk', 'run'];
/** The list, and what the file has when that is not in it. */
const withNow = (all: string[], now: string) => all.includes(now) ? all : [...all, now];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), metres = (v: number) => `${v.toFixed(2)} m`;

export function Acting({s, a, local, fps, sel, select, change, show}: {s: Scene; a: Actor; local: number; fps: number; sel: Sel | null; select: (s: Sel | null) => void; change: (s: Scene) => void; /** Shows a moment of the scene. */ show: (local: number) => void}) {
  const old = a.who.startsWith('v4:'), length = lengthOf(s), here = sel?.kind === 'beat' && sel.actor === a.id ? sel.channel : false, sight = useInSight<HTMLFieldSetElement>(here && `${here} ${a.id} ${s.id}`), seconds = (f: number) => `${(f / fps).toFixed(1)} s`;
  const put = (more: Partial<Actor>) => change({...s, actors: s.actors.map(x => {if (x.id !== a.id) return x; const out = {...x, ...more}; for (const k of ['speaks', 'sit'] as const) if (!out[k]) delete out[k]; return out;})});
  const group = <T extends string>(channel: Channel, title: string, names: Record<T, string>) => {
    const all = beats(a, channel, length), mine = sel?.kind === 'beat' && sel.scene === s.id && sel.actor === a.id && sel.channel === channel ? all.find(b => b.frame === sel.frame) : undefined;
    const at = mine?.frame ?? local, on = mine ?? all.filter(b => b.frame <= local).pop()!;
    // picking the one that is already on changes nothing
    const use = (name: T) => {
      if (name === on.name) return;
      const next = setBeat(s, a.id, channel, at, name), now = beats(next.actors.find(x => x.id === a.id)!, channel, length).some(b => b.frame === at);
      change(next); select(now ? {kind: 'beat', scene: s.id, actor: a.id, channel, frame: at} : null);
      // a new pose takes a third of a second to reach
      show(Math.min(length - 1, at + Math.round(fps * .4)));
    };
    return <fieldset className={channel} ref={here === channel ? sight : undefined}><legend>{title}</legend>
      <p className="soft">{mine ? `Changes the one that begins at ${seconds(at)}.` : `Changes it from here on, at ${seconds(at)} in this scene.`}</p>
      <div className="grades" role="group" aria-label={title}>{(Object.keys(names) as T[]).map(n => <button key={n} aria-pressed={on.name === n} onClick={() => use(n)}>{names[n]}</button>)}</div>
      {mine && mine.frame > 0 && <button className="wide" onClick={() => {change(removeBeat(s, a.id, channel, mine.frame)); select(null);}}>Remove this change</button>}
    </fieldset>;
  };
  const to = a.to, walk = (more: Parameters<typeof setWalk>[2]) => change(setWalk(s, a.id, more));
  const pace = (yes: boolean) => {
    const next = setWalk(s, a.id, yes ? {to: [Math.round((a.at[0] + (a.at[0] > 0 ? -.8 : .8)) * 100) / 100, a.at[1], a.at[2]]} : null);
    // a V4 character needs to be told to move its legs
    change(old ? {...next, actors: next.actors.map(x => x.id === a.id ? {...x, motion: yes ? 'walk' : 'idle'} : x)} : next);
  };
  return <div className="acting">
    {old ? <fieldset ref={sight}><legend>Acting in this scene</legend>
      <label className="pick"><span>Face</span><select value={a.emotion ?? 'neutral'} onChange={e => put({emotion: e.target.value})}>{withNow(EMOTIONS, a.emotion ?? 'neutral').map(n => <option key={n} value={n}>{cap(n)}</option>)}</select></label>
      <label className="pick"><span>Body</span><select value={a.motion ?? 'idle'} onChange={e => put({motion: e.target.value})}>{withNow(MOTIONS, a.motion ?? 'idle').map(n => <option key={n} value={n}>{cap(n)}</option>)}</select></label>
      <p className="soft">V4 characters keep one face and one movement for a whole scene. Split the scene to change them halfway.</p></fieldset>
      : <>{group('face', 'Face', FACE_NAMES)}{group('arms', 'Body', ARM_NAMES)}</>}
    <Switch name="Mouth follows the narration" on={!!a.speaks} set={on => put({speaks: on || undefined})} />
    {!old && <Switch name="Sits" on={!!a.sit} set={on => put({sit: on || undefined})} />}
    <Switch name="Walks" on={!!to} set={pace} />
    {to && <>
      {([['Walks to, left or right', 0], ['Walks to, back or front', 2]] as const).map(([n, i]) => <Slider key={n} name={n} value={to[i]} limits={REACH.across} step={.01} show={metres} set={v => walk({to: to.map((o, j) => i === j ? v : o) as V3})} />)}
      <Slider name="Sets off" value={Math.max(0, a.leave ?? 0)} limits={[0, length - 2]} step={1} show={seconds} set={v => walk({leave: v, arrive: Math.max(a.arrive ?? 1, v + 1)})} />
      <Slider name="Arrives" value={Math.min(length - 1, a.arrive ?? 1)} limits={[1, length - 1]} step={1} show={seconds} set={v => walk({arrive: v, leave: Math.min(a.leave ?? 0, v - 1)})} />
    </>}
  </div>;
}
