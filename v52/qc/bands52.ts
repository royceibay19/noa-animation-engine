// V5.2 on-screen text bands at a video frame (fork of m6 bandsAtVideo): identical zones; the caption band is visible
// exactly when the renderer shows a caption, using the SAME language grouping as v52/render/Captions52.tsx.
import {ZONES6} from '../../m6/rig/hook6.ts';
import {FPS} from '../../m5/rig/hook.ts';
import type {HookPlan6} from '../../m6/rig/hook6.ts';
import {groupCaptions52} from '../lang/captions52.ts';
import type {Lang} from '../lang/strings.ts';

const cache = new WeakMap<object, ReturnType<typeof groupCaptions52>>();
export function bandsAtVideo52(h: HookPlan6, words: {text: string; start: number; end: number}[], f: number, lang: Lang = 'en'): {name: string; y0: number; y1: number}[] {
  const out: {name: string; y0: number; y1: number}[] = [];
  if (f < h.teaser) out.push({name: 'hook title', y0: ZONES6.titleBig[0], y1: ZONES6.titleBig[1]});
  if (f >= h.offset && f < h.hookEnd) out.push({name: 'hook banner', y0: ZONES6.banner[0], y1: ZONES6.banner[1]});
  const t = (f - h.offset) / FPS;
  let groups = cache.get(words);
  if (!groups) {groups = groupCaptions52(words as never, lang); cache.set(words, groups);}
  if (f >= h.offset && f < h.outroPlan.from && groups.some(g => t >= g.start && t < g.end)) out.push({name: 'captions', y0: ZONES6.captions[0], y1: ZONES6.captions[1]});
  if (f >= h.comment.from && f < h.outroPlan.from) out.push({name: 'comment CTA', y0: ZONES6.comment[0], y1: ZONES6.comment[1]});
  return out;
}
