// Animated karaoke captions in the approved style (yellow Arial 900, black stroke, 65% height).
import React, {useMemo} from 'react';
import {interpolate} from 'remotion';
import {groupCaptions52} from '../lang/captions52.ts';
import type {Lang} from '../lang/strings.ts';
// V5.2 fork of m5/render/Captions.tsx: grouping per language (English = M3 grouping, unchanged).

type W = {text: string; start: number; end: number; s: number; i: number};
export function KaraokeCaptions({words, t, emphasis, lang = 'en'}: {words: W[]; t: number; emphasis: string[]; lang?: Lang}) {
  const groups = useMemo(() => groupCaptions52(words, lang), [words, lang]);
  const keyOf = useMemo(() => new Map(words.map(w => [w, `${w.s}:${w.i}`])), [words]);
  const g = groups.find(x => t >= x.start && t < x.end);
  if (!g) return null;
  const enter = interpolate(t - g.start, [0, .12], [.88, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', top: '65%', left: 70, right: 70, textAlign: 'center', fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 76, lineHeight: 1.18, WebkitTextStroke: '4px #111', paintOrder: 'stroke fill', textShadow: '0 4px 8px #000', zIndex: 20, transform: `scale(${enter})`}}>
    {g.words.map((w, k) => {
      const active = t >= w.start && t < w.end + .04, spoken = t >= w.start;
      const emph = emphasis.includes(keyOf.get(w as W) ?? '');
      const pop = active ? interpolate(t - w.start, [0, .07, .16], [1, 1.16, 1.08], {extrapolateRight: 'clamp'}) : 1;
      const color = active ? '#ffffff' : emph && spoken ? '#ff6b4a' : '#ffe45b';
      return <span key={k} style={{display: 'inline-block', margin: '0 10px', color, transform: `scale(${pop})`, opacity: spoken ? 1 : .55}}>{w.text.toUpperCase()}</span>;
    })}
  </div>;
}
