// A shop sign: a round badge with the shop's logo, then its name.
import React, {useMemo} from 'react';
import {CanvasTexture, SRGBColorSpace} from 'three';
import {LOGOS, logoFor} from './logos.ts';
import type {Shape} from './logos.ts';

export function LogoSign({p, w, h, bg, fg = '#ffffff', text}: {p: [number, number, number]; w: number; h: number; bg: string; fg?: string; text: string}) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d')!, H = c.height;
    g.fillStyle = bg; g.fillRect(0, 0, c.width, H);
    g.strokeStyle = '#2a1a12'; g.lineWidth = H * .08; g.strokeRect(0, 0, c.width, H);
    const logo = logoFor(text), badge = logo ? H * .84 : 0, left = H * .1;
    if (logo) {
      g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(left + badge / 2, H / 2, badge / 2, 0, Math.PI * 2); g.fill();
      g.save(); g.translate(left + badge * .08, H / 2 - badge * .42); g.scale(badge * .84 / 100, badge * .84 / 100);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const s of LOGOS[logo] as Shape[]) {
        const path = new Path2D(s.d);
        if (s.fill) {g.fillStyle = s.fill; g.fill(path);}
        if (s.stroke) {g.strokeStyle = s.stroke; g.lineWidth = s.width ?? 5; g.stroke(path);}
      }
      g.restore();
    }
    const start = logo ? left + badge : 0, room = c.width - start;
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = H * .58; g.font = `900 ${size}px Arial`;
    const wide = g.measureText(text).width; if (wide > room * .9) size *= room * .9 / wide;
    g.font = `900 ${size}px Arial`; g.fillText(text, start + room / 2, H / 2);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
  }, [w, h, bg, fg, text]);
  return <mesh position={p}><planeGeometry args={[w, h]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>;
}
