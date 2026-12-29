// Dragging in a place that is slow to draw: the box follows the mouse at once, and the picture follows when the mouse rests.
import {useEffect, useRef, useState} from 'react';
import type {Scene} from '../format.ts';

/** `shown` is the scene to draw the box from, `send` takes every step of a drag, `end` the last one. */
export function useSmooth(s: Scene, change: (s: Scene) => void) {
  const [ahead, setAhead] = useState<Scene | null>(null), later = useRef(0), slow = useRef(false), latest = useRef(change); latest.current = change;
  useEffect(() => () => clearTimeout(later.current), []);
  const give = (next: Scene) => {
    const from = performance.now();
    latest.current(next);
    // the frame after the next one comes when this has been drawn
    requestAnimationFrame(() => requestAnimationFrame(() => {slow.current = performance.now() - from > 90;}));
  };
  const send = (next: Scene) => {
    clearTimeout(later.current); setAhead(next);
    if (slow.current) later.current = window.setTimeout(() => give(next), 140); else give(next);
  };
  const end = (next?: Scene) => {clearTimeout(later.current); setAhead(null); if (next) latest.current(next);};
  return {shown: ahead ?? s, send, end};
}
