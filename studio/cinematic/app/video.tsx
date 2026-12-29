// The finished video: its format, size and quality, and the Render button. It works in the background, so the page stays free.
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {FRAMES, RESOLUTIONS, scaleOf, sizeOf} from '../format.ts';
import type {Doc, Frame, Resolution} from '../format.ts';

export type Job = {title: string; frame: Frame; resolution: Resolution; step: 'preparing' | 'sound' | 'drawing' | 'joining' | 'stopping' | 'done' | 'stopped' | 'failed'; busy: boolean; done: number; total: number; left: number | null; seconds?: number; folder: string; error?: string; width?: number; height?: number};
const time = (s: number) => s < 60 ? `${Math.max(1, Math.round(s))} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s`;
const STEP: Partial<Record<Job['step'], string>> = {preparing: 'Preparing the scenes...', sound: 'Mixing the sound...', joining: 'Putting picture and sound together...', stopping: 'Stopping...'};
export const share = (j: Job) => Math.floor(100 * j.done / j.total);

/** How the render is doing, also when it was started before this page was opened. */
export function useRender() {
  const [job, set] = useState<Job | null>(null), [wrong, setWrong] = useState(''), turn = useRef(0);
  const ask = useCallback(async (url: string, body?: object) => {
    const mine = ++turn.current;
    try {
      const answer = await fetch(url, body && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}), got = await answer.json();
      if (mine !== turn.current) return;
      if (!answer.ok) return setWrong(got.error);
      setWrong(''); if (!url.endsWith('/folder')) set(got);
    } catch {if (mine === turn.current) setWrong('The studio is not running any more. Start cinematic-studio.cmd again.');}
  }, []);
  useEffect(() => {ask('/api/render');}, []);
  const busy = !!job?.busy;
  useEffect(() => {
    if (!busy) return;
    const often = setInterval(() => ask('/api/render'), 1000);
    return () => clearInterval(often);
  }, [busy]);
  return {job, wrong, start: (doc: Doc, title: string) => ask('/api/render', {doc, title}), stop: () => ask('/api/render/stop', {}), folder: () => ask('/api/render/folder', {})};
}

const SHAPES: [Frame, string, string][] = [['9:16', 'Vertical', 'Reels, TikTok, Shorts'], ['16:9', 'Wide', 'YouTube']];
const SIZES: Record<Resolution, string> = {540: 'Quick', 720: 'HD', 1080: 'Full HD', 1440: '2K'};
const dots = (d: Doc, r: Resolution) => sizeOf(d).map(n => Math.round(n * scaleOf(r))).join(' x ');

export function Video({doc, title, edit, render: {job, wrong, start, stop, folder}}: {doc: Doc; title: string; edit: (d: Doc) => void; render: ReturnType<typeof useRender>}) {
  const size = doc.resolution ?? 1080, quality = doc.quality, frames = doc.durationInFrames;
  const setSize = (r: Resolution) => {const {resolution: _, ...d} = doc; if (r !== size) edit(r === 1080 ? d : {...d, resolution: r});};
  const setQuality = (q: Doc['quality']) => {const {quality: _, ...d} = doc; if (q !== quality) edit(q ? {...d, quality: q} : d);};
  return <div className="video">
    <header><h2>Finished video</h2></header>
    <div className="shapes" role="group" aria-label="Format">{SHAPES.map(([f, name, use]) => <button key={f} aria-pressed={doc.frame === f} onClick={() => f !== doc.frame && edit({...doc, frame: f})}>
      <i style={{aspectRatio: FRAMES[f].join('/')}} /><span><b>{name} {f}</b><small>{use}</small></span></button>)}</div>
    <div className="sizes" role="group" aria-label="Resolution">{RESOLUTIONS.map(r => <button key={r} aria-pressed={size === r} onClick={() => setSize(r)}>{SIZES[r]}</button>)}</div>
    <p className="soft">{dots(doc, size)}, 30 frames a second, {(frames / doc.fps).toFixed(1)} s.{size === 540 ? ' For checking, not for posting.' : size === 1440 ? ' The largest this PC can make. Takes about twice as long as Full HD.' : ''}</p>
    <fieldset><legend>Quality of the whole video</legend>
      <div className="choices" role="group" aria-label="Quality">{([['draft', 'Draft'], [undefined, 'Standard'], ['high', 'High']] as const).map(([q, n]) => <button key={n} aria-pressed={quality === q} onClick={() => setQuality(q)}>{n}</button>)}</div>
      <p className="soft">{quality === 'draft' ? 'Rough edges and soft shadows, easier on the graphics card. Change it back before the final render.' : quality === 'high' ? 'Smoothest edges and sharpest shadows. Slower to play and render.' : 'As the scenes were designed.'}</p>
    </fieldset>
    {job?.busy ? <div className="job">
      <p role="status">{job.step === 'drawing' ? <><b>{share(job)}%</b> {job.done} of {job.total} frames{job.left !== null && `, about ${time(job.left)} left`}</> : STEP[job.step]}</p>
      <progress aria-label="Render" max={job.total} value={job.step === 'joining' ? job.total : job.done} />
      <p className="soft">{job.title}, {job.frame}. You can keep working: your changes from now on are not in this video.</p>
      <button className="wide" disabled={job.step === 'stopping'} onClick={stop}>Stop rendering</button>
    </div> : <>
      <button className="main wide" onClick={() => start(doc, title)}>Render video</button>
      {job?.step === 'done' && <div className="job"><p role="status"><b>Finished</b> in {time(job.seconds ?? 0)}: {job.title}, {job.width} x {job.height}.</p>
        <div className="choices two"><a href={`/finished?${job.folder}`} target="_blank" rel="noreferrer">Watch</a><button onClick={folder}>Open folder</button></div>
        <p className="soft">out\{job.folder}\video.mp4</p></div>}
      {job?.step === 'stopped' && <p role="status" className="soft">Stopped. Nothing was kept.</p>}
      {job?.step === 'failed' && <p role="alert" className="bad">The render failed: {job.error}</p>}
    </>}
    {wrong && <p role="alert" className="bad">{wrong}</p>}
  </div>;
}
