// The tone curve: dark on the left, light on the right. Drag a point up to brighten that part of the picture, down to darken it.
import React, {useRef, useState} from 'react';
import {curveAt, knots} from '../look.ts';
import type {Curve as Points} from '../look.ts';

const W = 288, H = 150, REACH = [.2, .22, .2];
export function Curve({value, set}: {value: Points; set: (c: Points) => void}) {
  const box = useRef<SVGSVGElement>(null), [held, hold] = useState<number | null>(null), y = knots(value);
  const line = Array.from({length: 73}, (_, i) => `${i / 72 * W},${(1 - curveAt(value, i / 72)) * H}`).join(' ');
  const move = (e: React.PointerEvent) => {
    if (held === null) return;
    const r = box.current!.getBoundingClientRect(), up = 1 - (e.clientY - r.top) / r.height, to = (up - .25 * (held + 1)) / REACH[held];
    set(value.map((v, i) => i === held ? Math.max(-1, Math.min(1, Math.round(to * 100) / 100)) : v) as Points);
  };
  return <svg ref={box} className="curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tone curve. The three sliders below do the same as dragging." onPointerMove={move} onPointerUp={() => hold(null)} onPointerCancel={() => hold(null)}>
    <path className="grid" d={`M${W / 4} 0V${H}M${W / 2} 0V${H}M${W * .75} 0V${H}M0 ${H}L${W} 0`} />
    <polyline points={line} />
    {[0, 1, 2].map(i => <g key={i} data-held={held === i || undefined} transform={`translate(${(i + 1) * W / 4} ${(1 - y[i + 1]) * H})`} onPointerDown={e => {e.preventDefault(); box.current!.setPointerCapture(e.pointerId); hold(i);}}>
      <circle r="16" className="grip" /><circle r="5.5" /></g>)}
  </svg>;
}
