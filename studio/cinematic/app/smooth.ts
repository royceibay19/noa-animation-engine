// Dragging in a place that is slow to draw: the box follows the mouse at once, and the picture follows when the mouse rests.
import {useEffect, useRef, useState} from 'react';

/** Brings the controls of what was picked on the timeline into sight. */
export function useInSight<T extends HTMLElement>(on: string | false) {
  const ref = useRef<T>(null);
  useEffect(() => {if (on) ref.current?.scrollIntoView({block: 'start'});}, [on]);
  return ref;
}

/** `shown` is the scene (or file) to draw from, `send` takes every step of a drag, `end` the last one. */
export function useSmooth<T extends object>(s: T, change: (s: T) => void) {
  const [ahead, setAhead] = useState<T | null>(null), later = useRef(0), slow = useRef(false), latest = useRef(change); latest.current = change;
  useEffect(() => () => clearTimeout(later.current), []);
  const give = (next: T) => {
    const from = performance.now();
    latest.current(next);
    // the frame after the next one comes when this has been drawn
    requestAnimationFrame(() => requestAnimationFrame(() => {slow.current = performance.now() - from > 90;}));
  };
  const send = (next: T) => {
    clearTimeout(later.current); setAhead(next);
    if (slow.current) later.current = window.setTimeout(() => give(next), 140); else give(next);
  };
  const end = (next?: T) => {clearTimeout(later.current); setAhead(null); if (next) latest.current(next);};
  return {shown: ahead ?? s, send, end};
}
