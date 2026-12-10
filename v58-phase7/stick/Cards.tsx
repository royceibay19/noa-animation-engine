// The big cards that show what Noa is saying: money amounts, lists, stamped words. Drawn in the top third.
import React from 'react';
import {useVideoConfig} from 'remotion';
import type {Card} from './narrated.ts';

const FONT = "Montserrat, 'Arial Black', Arial, sans-serif";
const TONE = {gold: '#FFD23F', green: '#6EE06E', red: '#FF6B5E', blue: '#7EC8FF'};

export function CardView({card, age}: {card: Card; age: number}) {
  const {width} = useVideoConfig(), k = width / 540;
  const u = Math.min(1, age / .22), pop = 1 + .35 * (1 - u) * (1 - u);
  const box: React.CSSProperties = {background: '#fff', border: `${5 * k}px solid #111`, borderRadius: 22 * k, boxShadow: `0 ${8 * k}px 0 rgba(0,0,0,.35)`, overflow: 'hidden', textAlign: 'center'};
  const head = (text: string, bg: string) => <div style={{background: bg, borderBottom: `${4 * k}px solid #111`, padding: `${7 * k}px ${22 * k}px`, fontSize: 25 * k, color: '#111'}}>{text}</div>;
  let body: React.ReactNode;
  if (card.type === 'amount') body = <div style={{...box, minWidth: 300 * k}}>
    {head(card.title, TONE[card.tone])}
    <div style={{fontSize: (card.value.length > 7 ? 66 : 80) * k, color: card.tone === 'red' ? '#C7261B' : '#111', padding: `0 ${24 * k}px`}}>{card.value}</div>
    {card.note && <div style={{fontSize: 22 * k, color: '#555', paddingBottom: 8 * k}}>{card.note}</div>}
  </div>;
  else if (card.type === 'list') body = <div style={{...box, width: 360 * k}}>
    {head(card.title, TONE.gold)}
    {card.rows.map(r => <div key={r.label} style={{display: 'flex', justifyContent: 'space-between', padding: `${3 * k}px ${20 * k}px`, fontSize: 27 * k, color: r.done ? '#2B8A3E' : '#111'}}>
      <span style={{textDecoration: r.done ? 'line-through' : 'none'}}>{r.label}</span><span>{r.done ? '✓' : r.value}</span>
    </div>)}
    {card.total && <div style={{borderTop: `${4 * k}px solid #111`, background: TONE.red, fontSize: 32 * k, padding: `${6 * k}px 0`, color: '#111'}}>{card.total}</div>}
  </div>;
  else if (card.type === 'stamp') body = <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 * k}}>
    {card.words.map((w, i) => <div key={i} style={{background: i % 2 ? '#fff' : TONE.gold, border: `${5 * k}px solid #111`, borderRadius: 12 * k, padding: `${2 * k}px ${20 * k}px`,
      fontSize: (w.length > 12 ? 36 : 50) * k, color: '#111', transform: `rotate(${(i % 2 ? 1 : -1) * 4}deg)`, opacity: age > i * .25 ? 1 : 0}}>{w}</div>)}
  </div>;
  else body = <div style={{display: 'flex', alignItems: 'center', gap: 8 * k}}>
    {card.words.map((w, i) => <React.Fragment key={w}>
      {i > 0 && <span style={{fontSize: 36 * k, color: '#fff', WebkitTextStroke: `${6 * k}px #111`, paintOrder: 'stroke fill'}}>→</span>}
      <span style={{...box, padding: `${10 * k}px ${12 * k}px`, fontSize: 22 * k, background: Math.floor(age / .45) % card.words.length === i ? TONE.red : '#fff', color: '#111'}}>{w}</span>
    </React.Fragment>)}
  </div>;
  return <div style={{position: 'absolute', left: 0, right: 0, top: 60 * k, display: 'flex', justifyContent: 'center', transform: `scale(${pop})`, opacity: Math.min(1, .4 + u), fontFamily: FONT, fontWeight: 900, lineHeight: 1.2}}>{body}</div>;
}
