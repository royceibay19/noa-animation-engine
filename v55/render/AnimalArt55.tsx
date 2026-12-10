// V5.5 animal artwork: ORIGINAL procedural flat-ink drawings (same ink + flat colour style as the V5 cast), driven by
// the pose of v55/animals/rig.ts. NEW ARTWORK - DRAFT, pending the project owner's visual approval.
// Drawing units: cm, canonical facing-right profile, ground at y = 0 (mirrored for facing left).
import React, {useEffect, useMemo} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide} from 'three';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {SPECIES, designOf} from '../animals/species.ts';
import type {AnimalPose} from '../animals/rig.ts';

const INK = '#1C1818';
const r1 = (n: number) => +n.toFixed(1);
const shade = (hex: string, k: number) => {const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');};
type Pt = {x: number; y: number};

/** Billboard geometry of a design (cm): drawing box around the ground point. */
export function animalBox(designId: string) {
  const d = designOf(designId), sp = SPECIES[d.species], L = sp.length * d.size * 100, HH = sp.headH * d.size * 100;
  const W = Math.max(L * 2.6, 50), top = Math.max(HH * 1.5, 30) + (sp.kind === 'bird' ? L * .8 : 0), bottom = Math.max(12, L * .18);
  return {W, top, bottom, H: top + bottom};
}

export function AnimalSvg({pose, design}: {pose: AnimalPose; design: string}) {
  const d = designOf(design), sp = SPECIES[d.species], coat = sp.coats[d.coat], box = animalBox(design);
  const L = sp.length * d.size * 100, sw = Math.max(1.6, L * .028);     // ink width scales with the animal
  const base = coat.base, acc = coat.accent ?? base, dark = shade(base, .78);
  const P = pose, {body} = P;
  const legW = sp.kind === 'bird' ? Math.max(1, L * .025) : sp.id === 'carabao' || sp.id === 'cow' ? L * .085 : sp.id === 'pig' ? L * .09 : L * .075;
  const leg = (l: AnimalPose['legs'][number], col: string) => {
    const path = `M${r1(l.hip.x)} ${r1(l.hip.y)} L${r1(l.knee.x)} ${r1(l.knee.y)} L${r1(l.foot.x)} ${r1(l.foot.y)}`;
    if (sp.kind === 'bird') return <g key={l.id}><path d={path} fill="none" stroke={sp.id === 'bird' ? '#c98a5a' : '#e0a23a'} strokeWidth={legW * 1.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${r1(l.foot.x - L * .05)} ${r1(l.foot.y)} L${r1(l.foot.x + L * .07)} ${r1(l.foot.y)} M${r1(l.foot.x)} ${r1(l.foot.y)} L${r1(l.foot.x + L * .04)} ${r1(l.foot.y - L * .02)}`} stroke={sp.id === 'bird' ? '#c98a5a' : '#e0a23a'} strokeWidth={legW} strokeLinecap="round" /></g>;
    const hoof = ['cow', 'carabao', 'goat', 'pig'].includes(sp.id);
    return <g key={l.id}>
      <path d={path} fill="none" stroke={INK} strokeWidth={legW + sw * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke={col} strokeWidth={legW} strokeLinecap="round" strokeLinejoin="round" />
      {hoof ? <rect x={r1(l.foot.x - legW * .55)} y={r1(l.foot.y - legW * .55)} width={r1(legW * 1.1)} height={r1(legW * .6)} rx={1} fill={INK} />
        : <ellipse cx={r1(l.foot.x + legW * .35)} cy={r1(l.foot.y - legW * .25)} rx={r1(legW * .75)} ry={r1(legW * .42)} fill={col} stroke={INK} strokeWidth={sw} />}
    </g>;
  };
  const far = P.legs.filter(l => !l.near), near = P.legs.filter(l => l.near);
  // tail
  const ta = P.tail.angle, tx = P.tail.x, ty = P.tail.y;
  const tail = sp.kind === 'bird' ? (() => {
    const n = sp.id === 'rooster' ? 4 : sp.id === 'bird' ? 1 : 3, len = sp.id === 'rooster' ? L * .55 : sp.id === 'bird' ? L * .45 : L * .3;
    return <g>{Array.from({length: n}, (_, i) => {const a = (sp.id === 'bird' ? 2.9 : 2.0) + i * .22 - ta * .2, ex = tx + Math.cos(a) * len * (1 - i * .08), ey = ty - Math.sin(a) * len * (1 - i * .08), cx = tx + Math.cos(a + .5) * len * .6, cy = ty - Math.sin(a + .5) * len * .6;
      return <path key={i} d={`M${r1(tx)} ${r1(ty)} Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`} fill="none" stroke={sp.id === 'rooster' ? (i % 2 ? acc : shade(acc, .7)) : shade(base, .8)} strokeWidth={L * (sp.id === 'rooster' ? .07 : .09)} strokeLinecap="round" />;})}</g>;})()
    : sp.id === 'pig' ? <path d={`M${r1(tx)} ${r1(ty)} q${r1(-L * .06)} ${r1(-L * .02)} ${r1(-L * .04)} ${r1(-L * .07)} q${r1(L * .03)} ${r1(-L * .02)} ${r1(L * .01)} ${r1(L * .04)}`} fill="none" stroke={INK} strokeWidth={sw * 1.3} strokeLinecap="round" />
    : (() => {const len = sp.id === 'cat' ? L * .55 : sp.id === 'cow' || sp.id === 'carabao' ? L * .38 : sp.id === 'goat' ? L * .12 : L * .32;
        const ang = sp.id === 'cow' || sp.id === 'carabao' ? -1.85 + (ta - .35) * .5 : Math.PI - ta - (sp.id === 'goat' ? -.9 : 0);
        const ex = tx + Math.cos(ang) * len, ey = ty - Math.sin(ang) * len, cx = tx + Math.cos(ang - .5) * len * .6, cy = ty - Math.sin(ang - .5) * len * .6;
        const w = sp.id === 'cat' ? L * .05 : sp.id.match(/cow|carabao/) ? L * .02 : L * .055;
        return <g><path d={`M${r1(tx)} ${r1(ty)} Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`} fill="none" stroke={INK} strokeWidth={w + sw * 2} strokeLinecap="round" />
          <path d={`M${r1(tx)} ${r1(ty)} Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`} fill="none" stroke={base} strokeWidth={w} strokeLinecap="round" />
          {sp.id.match(/cow|carabao/) && <ellipse cx={r1(ex)} cy={r1(ey)} rx={L * .025} ry={L * .04} fill={INK} />}</g>;})();
  // body
  const bodyEl = <g transform={`rotate(${r1(body.pitch * 57.3)},${r1(body.cx)},${r1(body.cy)})`}>
    <ellipse cx={r1(body.cx)} cy={r1(body.cy)} rx={r1(body.rx)} ry={r1(body.ry * (1 + body.breathe))} fill={base} stroke={INK} strokeWidth={sw * 1.5} />
    {sp.kind !== 'bird' && <ellipse cx={r1(body.cx)} cy={r1(body.cy + body.ry * .45)} rx={r1(body.rx * .7)} ry={r1(body.ry * .38)} fill={acc} opacity={.55} />}
    {coat.patches && [[-.35, -.2, .28], [.2, -.1, .22], [-.05, .25, .18]].map(([u, v, s], i) => <ellipse key={i} cx={r1(body.cx + u * body.rx)} cy={r1(body.cy + v * body.ry)} rx={r1(s * body.rx)} ry={r1(s * body.ry * 1.3)} fill={acc} opacity={.9} />)}
    {sp.kind === 'bird' && <ellipse cx={r1(body.cx + body.rx * .45)} cy={r1(body.cy + body.ry * .2)} rx={r1(body.rx * .45)} ry={r1(body.ry * .55)} fill={sp.id === 'rooster' ? shade(base, 1.15) : acc} opacity={.7} />}
  </g>;
  // wings (birds): far wing behind the body, near wing in front
  const wing = (nearW: boolean) => {
    if (sp.kind !== 'bird') return null;
    const sx = body.cx + body.rx * .1, sy = body.cy - body.ry * .3, a = P.wing.angle * (nearW ? 1 : .85), spread = P.wing.spread;
    const len = body.rx * (1.3 + spread * .9), w = body.ry * (.75 - spread * .2);
    const fold = <ellipse cx={r1(body.cx - body.rx * .1)} cy={r1(body.cy - body.ry * .05)} rx={r1(body.rx * .7)} ry={r1(body.ry * .55)} fill={shade(base, nearW ? .85 : .7)} stroke={INK} strokeWidth={sw} />;
    if (spread < .05) return nearW ? fold : null;
    return <g transform={`rotate(${r1(-a * 57.3 - 20 * spread)},${r1(sx)},${r1(sy)})`}><path d={`M${r1(sx)} ${r1(sy)} q${r1(-len * .5)} ${r1(-w)} ${r1(-len)} ${r1(-w * .2)} q${r1(len * .45)} ${r1(w * .8)} ${r1(len)} ${r1(w * .2)} Z`} fill={shade(base, nearW ? .85 : .65)} stroke={INK} strokeWidth={sw} /></g>;
  };
  // neck + head
  const hx = P.head.x, hy = P.head.y, hp = P.head.pitch, hr = sp.kind === 'bird' ? L * (sp.id === 'bird' ? .17 : .14) : sp.id === 'puppy' ? L * .21 : sp.id === 'cat' ? L * .17 : sp.id.match(/cow|carabao/) ? L * .1 : L * .13;
  const neckW = sp.kind === 'bird' ? hr * 1.2 : sp.id.match(/cow|carabao|goat/) ? hr * 1.3 : hr * 1.2;
  const neck = <g><path d={`M${r1(body.cx + body.rx * .55)} ${r1(body.cy - body.ry * .2)} L${r1(hx)} ${r1(hy)}`} fill="none" stroke={INK} strokeWidth={neckW + sw * 2} strokeLinecap="round" /><path d={`M${r1(body.cx + body.rx * .55)} ${r1(body.cy - body.ry * .2)} L${r1(hx)} ${r1(hy)}`} fill="none" stroke={base} strokeWidth={neckW} strokeLinecap="round" /></g>;
  const eyeX = hx + hr * (.25 + P.head.turn * .15), eyeY = hy - hr * .2, eyeR = Math.max(.8, hr * (sp.kind === 'bird' ? .16 : .14));
  const eye = P.blink < .35 || P.eyeHalf > .5 ? <path d={`M${r1(eyeX - eyeR)} ${r1(eyeY)} h${r1(eyeR * 2)}`} stroke={INK} strokeWidth={sw} strokeLinecap="round" />
    : <circle cx={r1(eyeX)} cy={r1(eyeY)} r={r1(eyeR * Math.min(1, P.blink))} fill={INK} />;
  const mouthOpen = P.mouth;
  let head: React.ReactNode;
  if (sp.kind === 'bird') {
    const beakL = hr * (sp.id === 'bird' ? .9 : .75);
    head = <g>
      <circle cx={r1(hx)} cy={r1(hy)} r={r1(hr)} fill={base} stroke={INK} strokeWidth={sw} />
      {sp.id !== 'bird' && <path d={`M${r1(hx - hr * .6)} ${r1(hy - hr * .8)} ${Array.from({length: sp.id === 'rooster' ? 4 : 3}, (_, i) => `q${r1(hr * .15)} ${r1(-hr * (sp.id === 'rooster' ? .9 : .5))} ${r1(hr * .35)} 0`).join(' ')} Z`} fill="#c8352b" stroke={INK} strokeWidth={sw * .8} />}
      {sp.id !== 'bird' && <ellipse cx={r1(hx + hr * .7)} cy={r1(hy + hr * .95)} rx={r1(hr * .22)} ry={r1(hr * (sp.id === 'rooster' ? .45 : .3))} fill="#c8352b" stroke={INK} strokeWidth={sw * .7} />}
      <path d={`M${r1(hx + hr * .8)} ${r1(hy - hr * .25)} l${r1(beakL)} ${r1(hr * .25 - mouthOpen * hr * .25)} l${r1(-beakL)} ${r1(hr * .2)} Z`} fill="#e9b23c" stroke={INK} strokeWidth={sw * .7} />
      {mouthOpen > .1 && <path d={`M${r1(hx + hr * .8)} ${r1(hy + hr * .05)} l${r1(beakL * .9)} ${r1(mouthOpen * hr * .35)} l${r1(-beakL * .9)} ${r1(hr * .05)} Z`} fill="#e9b23c" stroke={INK} strokeWidth={sw * .6} />}
      {eye}
    </g>;
  } else {
    const snoutL = sp.id === 'pig' ? hr * .55 : sp.id === 'cat' ? hr * .35 : sp.id === 'puppy' ? hr * .55 : sp.id.match(/cow|carabao/) ? hr * 1.3 : sp.id === 'goat' ? hr * 1.0 : hr * .85;
    const snoutR = sp.id.match(/cow|carabao/) ? hr * .75 : hr * .5;
    const sx = hx + hr * .6 + snoutL * .5, sy = hy + hr * .25;
    const ear = (() => {
      if (sp.id === 'cat') return <path d={`M${r1(hx - hr * .5)} ${r1(hy - hr * .6)} l${r1(hr * .15)} ${r1(-hr * .75)} l${r1(hr * .45)} ${r1(hr * .5)} Z M${r1(hx + hr * .05)} ${r1(hy - hr * .85)} l${r1(hr * .25)} ${r1(-hr * .6)} l${r1(hr * .3)} ${r1(hr * .6)} Z`} fill={base} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
      if (sp.id === 'pig') return <path d={`M${r1(hx - hr * .4)} ${r1(hy - hr * .7)} l${r1(hr * .55)} ${r1(-hr * .35)} l${r1(hr * .05)} ${r1(hr * .6)} Z`} fill={shade(base, .9)} stroke={INK} strokeWidth={sw} />;
      if (sp.id.match(/cow|carabao|goat/)) return <ellipse cx={r1(hx - hr * .5)} cy={r1(hy - hr * .55)} rx={r1(hr * .55)} ry={r1(hr * .22)} transform={`rotate(-20,${r1(hx - hr * .5)},${r1(hy - hr * .55)})`} fill={dark} stroke={INK} strokeWidth={sw} />;
      const droop = .55 + (1 - P.ear) * .15 - (P.mouth > .5 ? .1 : 0);   // dog / puppy: floppy ear
      return <path d={`M${r1(hx - hr * .25)} ${r1(hy - hr * .75)} q${r1(-hr * .55)} ${r1(hr * .1)} ${r1(-hr * .45)} ${r1(hr * (1.0 * droop + .3))} q${r1(hr * .3)} ${r1(hr * .1)} ${r1(hr * .55)} ${r1(-hr * .3)} Z`} fill={dark} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
    })();
    const horns = sp.id === 'carabao' ? <path d={`M${r1(hx + hr * .2)} ${r1(hy - hr * .7)} q${r1(-hr * 1.2)} ${r1(-hr * 1.5)} ${r1(-hr * 2.6)} ${r1(-hr * .5)} q${r1(-hr * .3)} ${r1(hr * .4)} ${r1(-hr * .2)} ${r1(hr * .7)} q${r1(hr * .9)} ${r1(-hr * .9)} ${r1(hr * 2.4)} ${r1(hr * .2)} Z`} fill="#4a423d" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      : sp.id === 'goat' ? <path d={`M${r1(hx)} ${r1(hy - hr * .85)} q${r1(-hr * .6)} ${r1(-hr * .9)} ${r1(-hr * 1.1)} ${r1(-hr * .2)} q${r1(hr * .55)} ${r1(-hr * .35)} ${r1(hr * .85)} ${r1(hr * .35)} Z`} fill="#8b7a63" stroke={INK} strokeWidth={sw} />
      : sp.id === 'cow' ? <path d={`M${r1(hx - hr * .1)} ${r1(hy - hr * .8)} q${r1(-hr * .2)} ${r1(-hr * .6)} ${r1(hr * .15)} ${r1(-hr * .7)} l${r1(hr * .05)} ${r1(hr * .6)} Z`} fill="#e8dcc0" stroke={INK} strokeWidth={sw} /> : null;
    const onTop = sp.id === 'carabao';
    head = <g transform={`rotate(${r1(hp * 57.3)},${r1(hx)},${r1(hy)})`}>
      {!onTop && horns}
      <ellipse cx={r1(sx)} cy={r1(sy)} rx={r1(snoutL * .62 + hr * .2)} ry={r1(snoutR)} fill={sp.id === 'pig' ? base : acc === base ? base : shade(acc, .95)} stroke={INK} strokeWidth={sw} />
      <circle cx={r1(hx)} cy={r1(hy)} r={r1(hr)} fill={base} stroke={INK} strokeWidth={sw * 1.2} />
      <ellipse cx={r1(sx)} cy={r1(sy)} rx={r1(snoutL * .62 + hr * .2 - sw)} ry={r1(snoutR - sw)} fill={sp.id === 'pig' ? base : acc === base ? base : shade(acc, .95)} />
      {sp.id === 'pig' ? <ellipse cx={r1(sx + snoutL * .55)} cy={r1(sy)} rx={r1(hr * .12)} ry={r1(snoutR * .75)} fill={shade(base, .85)} stroke={INK} strokeWidth={sw} />
        : <ellipse cx={r1(sx + snoutL * .55)} cy={r1(sy - snoutR * .45)} rx={r1(hr * .14)} ry={r1(hr * .1)} fill={INK} />}
      {mouthOpen > .08 && <path d={`M${r1(hx + hr * .4)} ${r1(sy + snoutR * .55)} L${r1(sx + snoutL * .55)} ${r1(sy + snoutR * .45)} L${r1(sx + snoutL * .3)} ${r1(sy + snoutR * (.5 + mouthOpen * 1.2))} Z`} fill="#6a2424" stroke={INK} strokeWidth={sw * .8} strokeLinejoin="round" />}
      {sp.id === 'cat' && <path d={`M${r1(sx)} ${r1(sy)} l${r1(hr * .7)} ${r1(-hr * .12)} M${r1(sx)} ${r1(sy + 1)} l${r1(hr * .7)} ${r1(hr * .12)}`} stroke={INK} strokeWidth={sw * .5} />}
      {sp.id === 'goat' && <path d={`M${r1(sx)} ${r1(sy + snoutR * .8)} l${r1(-hr * .1)} ${r1(hr * .55)} l${r1(hr * .25)} ${r1(-hr * .45)} Z`} fill={acc} stroke={INK} strokeWidth={sw * .7} />}
      {ear}
      {onTop && horns}
      {eye}
    </g>;
  }
  const headFirst = P.toward < -.55;    // walking away: the head is behind the body
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${r1(-box.W / 2)} ${r1(-box.top)} ${r1(box.W)} ${r1(box.H)}`} width={Math.round(box.W * 4)} height={Math.round(box.H * 4)}>
    <g transform={P.flip ? 'scale(-1,1)' : undefined} strokeLinecap="round" strokeLinejoin="round">
      {headFirst && neck}{headFirst && head}
      {wing(false)}
      {far.map(l => leg(l, dark))}
      {tail}
      {bodyEl}
      {near.map(l => leg(l, base))}
      {wing(true)}
      {!headFirst && neck}
      {!headFirst && head}
    </g>
  </svg>;
}
export const animalMarkup = (pose: AnimalPose, design: string) => renderToStaticMarkup(<AnimalSvg pose={pose} design={design} />);

/** Billboard for one animal (ground point at the group origin), same material as the character billboards. */
export function AnimalBillboard({pose, design}: {pose: AnimalPose; design: string}) {
  const box = useMemo(() => animalBox(design), [design]);
  const pw = Math.round(box.W * 4), ph = Math.round(box.H * 4);
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = pw; c.height = ph; return c;}, [pw, ph]);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  const svg = useMemo(() => animalMarkup(pose, design), [pose, design]);
  useEffect(() => {
    const handle = delayRender('Drawing animal');
    let done = false; const finish = () => {if (!done) {done = true; continueRender(handle);}};
    const ctx = canvas.getContext('2d'); if (!ctx) {finish(); return;}
    const img = new Image();
    img.onload = () => {if (done) return; ctx.clearRect(0, 0, pw, ph); ctx.drawImage(img, 0, 0, pw, ph); texture.needsUpdate = true; finish();};
    img.onerror = () => {if (done) return; finish(); cancelRender(new Error('Unable to draw animal SVG'));};
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, texture, pw, ph]);
  useEffect(() => () => texture.dispose(), [texture]);
  const W = box.W / 100, H = box.H / 100, cy = (box.top - box.bottom) / 200;
  return <group>
    {pose.alt < .05 && !pose.carried && <mesh position={[0, .012, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .45, 1]}><circleGeometry args={[Math.min(.8, W * .22), 24]} /><meshBasicMaterial color="#151515" transparent opacity={.16} depthWrite={false} /></mesh>}
    <mesh position={[0, cy, 0]} castShadow>
      <planeGeometry args={[W, H]} />
      <meshStandardMaterial roughness={.8} metalness={0} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={.48} map={texture} transparent alphaTest={.02} side={DoubleSide} toneMapped={false} />
    </mesh>
  </group>;
}
