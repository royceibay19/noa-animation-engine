// New Year's Eve at Lola's: her phone with the message from her child, the fireworks, and the family that celebrates in the street.
import React, {useEffect, useMemo} from 'react';
import {AdditiveBlending, CanvasTexture, CatmullRomCurve3, Object3D, SRGBColorSpace, TubeGeometry, Vector3} from 'three';
import {Art, Cy, Lines, Orb, RB} from './base.tsx';
import type {Draw, V} from './base.tsx';
import {Card, Glow} from '../cards.tsx';
import {dice} from '../../lib/noise.ts';

const LIMB = '#1B1526';
/** Word for word from the approved script. */
export const MESSAGE = 'Ma, sorry po. Hindi kami makakarating ngayon. Next year babawi kami. Happy New Year!', REPLY = 'Okay lang, anak. Ingat kayo. Mahal na mahal ko kayo.';

/** The text in lines no wider than `max`. */
function lines(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {const last = out[out.length - 1]; if (last !== undefined && x.measureText(`${last} ${word}`).width <= max) out[out.length - 1] = `${last} ${word}`; else out.push(word);}
  return out;
}
/** The chat with "Anak": the message, and the first `said` words of the reply. */
const chat = (got: boolean, said: number): Draw => (x, w, h) => {
  x.fillStyle = '#EAF0F4'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#2E7C78'; x.fillRect(0, 0, w, h * .165);
  x.strokeStyle = '#fff'; x.lineWidth = w * .016; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(w * .1, h * .088); x.lineTo(w * .055, h * .112); x.lineTo(w * .1, h * .136); x.stroke();
  x.fillStyle = '#F2D9B4'; x.beginPath(); x.arc(w * .23, h * .112, w * .075, 0, 7); x.fill(); x.save(); x.clip();
  x.fillStyle = '#8A5A3A'; x.beginPath(); x.arc(w * .23, h * .104, w * .03, 0, 7); x.fill(); x.beginPath(); x.ellipse(w * .23, h * .15, w * .055, h * .024, 0, 0, 7); x.fill(); x.restore();
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `800 ${w * .105}px "Segoe UI", Arial`; x.fillText('Anak', w * .35, h * .114);
  const size = w * .083, gap = size * 1.3, pad = w * .05;
  const bubble = (text: string, words: number, top: number, mine: boolean) => {
    x.font = `600 ${size}px "Segoe UI", Arial`;
    // laid out with all its words, so nothing moves while they appear
    const all = lines(x, text, w * .7), wide = Math.max(...all.map(l => x.measureText(l).width)) + pad * 2, high = all.length * gap + pad * 1.5, left = mine ? w * .955 - wide : w * .045;
    x.shadowColor = 'rgba(30,50,60,.22)'; x.shadowBlur = w * .02; x.shadowOffsetY = w * .008; x.fillStyle = mine ? '#BFE8D2' : '#FFFFFF'; x.beginPath(); x.roundRect(left, top, wide, high, w * .05); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#1C2A30'; let left_ = words;
    all.forEach((l, i) => {const some = l.split(' ').slice(0, Math.max(0, left_)); left_ -= l.split(' ').length; x.fillText(some.join(' '), left + pad, top + pad * .75 + gap * (i + .5));});
    return top + high;
  };
  const end = got ? bubble(MESSAGE, 99, h * .2, false) : h * .2;
  if (said > 0) bubble(REPLY, said, end + h * .035, true);
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(w * .045, h * .915, w * .74, h * .06, h * .03); x.fill();
  x.fillStyle = '#2E7C78'; x.beginPath(); x.arc(w * .885, h * .945, h * .031, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * .86, h * .928); x.lineTo(w * .925, h * .945); x.lineTo(w * .86, h * .962); x.closePath(); x.fill();
};
/** Lola's phone in a sage green case; the middle is at 0 and the screen looks towards +z. */
function Phone({screen, id}: {screen: Draw; id: string}) {
  return <group>
    <RB at={[0, 0, -.004]} size={[.135, .245, .02]} r={.016} color="#7FA08A" rough={.6} />
    <RB at={[0, 0, .003]} size={[.126, .236, .018]} r={.014} color="#17191F" rough={.25} />
    <Art at={[0, 0, .0128]} w={.116} h={.222} id={id} px={720} draw={screen} lit />
    <RB at={[-.036, .083, -.017]} size={[.042, .046, .008]} r={.01} color="#5E7F6A" /><Cy at={[-.036, .092, -.0215]} r={.0095} h={.004} turn={[Math.PI / 2, 0, 0]} color="#10131A" rough={.1} /><Cy at={[-.036, .072, -.0215]} r={.0065} h={.004} turn={[Math.PI / 2, 0, 0]} color="#10131A" rough={.1} />
  </group>;
}
/** Lola's two hands round the phone: the same round black hands and thin arms as in the drawing, with a thumb on the edge. */
function Hands() {
  const arms = useMemo(() => [-1, 1].map(k => new TubeGeometry(new CatmullRomCurve3([[k * .07, -.115, -.03], [k * .105, -.2, -.02], [k * .12, -.32, .0], [k * .1, -.5, .03]].map(p => new Vector3(...p))), 40, .017, 14)), []);
  return <group>{[-1, 1].map((k, i) => <group key={k}>
    <mesh geometry={arms[i]}><meshStandardMaterial color={LIMB} roughness={.55} /></mesh>
    <Orb at={[k * .074, -.112, -.022]} r={.036} color={LIMB} rough={.5} /><Orb at={[k * .062, -.103, .018]} r={.0145} scale={[1, 1.35, .75]} color={LIMB} rough={.45} /><Orb at={[k * .06, -.095, .0285]} r={.004} scale={[1, 1.3, .5]} color="#6A5A80" />
  </group>)}</group>;
}
/** The message from "Anak" comes in half a second into the scene. */
export function PhoneMessage({t}: {t: number}) {
  const got = t >= .5;
  return <Lines.Provider value={false}><group rotation={[0, 0, got && t < .8 ? Math.sin(t * 90) * .008 : 0]}><Phone id={`anak${got}`} screen={chat(got, 0)} /></group><Hands /></Lines.Provider>;
}
/** Lola's reply appears word by word under the message, from half a second into the scene. */
export function PhoneReply({t}: {t: number}) {
  const said = Math.max(0, Math.min(REPLY.split(' ').length, Math.floor((t - .5) / .42) + 1));
  return <Lines.Provider value={false}><Phone id={`sagot${said}`} screen={chat(true, said)} /><Hands /></Lines.Provider>;
}
/** The phone seen from behind, for when Lola reads it: its light falls towards her. */
export function PhoneBack() {
  return <Lines.Provider value={false}><group rotation={[.25, Math.PI, 0]}><Phone id="anaktrue" screen={chat(true, 0)} /></group><Glow at={[0, .16, -.03]} size={.8} color="#BFE4F0" strength={.42} /></Lines.Provider>;
}

type Burst = {at: number; x: number; y: number; r: number; hue: number; seed: number};
const HUES = ['255,190,70', '255,92,84', '122,220,255', '255,140,220', '150,240,140', '255,236,190'], LIFE = 2.1, ROUND = 4.8;
/** Eleven bursts that follow each other; every round they come at other places. */
function bursts(t: number): Burst[] {
  return [0, 1].flatMap(back => {const round = Math.floor(t / ROUND) - back, r = dice(90 + round * 7);
    return Array.from({length: 11}, (_, i) => ({at: t - round * ROUND - i * .43 - r() * .15, x: .14 + ((i * 4) % 11) / 11 * .76 + r() * .05, y: .2 + r() * .34, r: .16 + r() * .1, hue: i % 2 ? (i * 5 + round * 2 + 60) % HUES.length : 0, seed: round * 31 + i}));});
}
function paintSky(x: CanvasRenderingContext2D, w: number, h: number, t: number) {
  x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  for (const b of bursts(t)) {
    const c = HUES[b.hue], cx = b.x * w, cy = b.y * h, R = b.r * w;
    if (b.at > -.6 && b.at < 0) {const u = 1 + b.at / .6, y = h - (h - cy) * u, g = x.createLinearGradient(0, y, 0, y + h * .16); g.addColorStop(0, `rgba(${c},.9)`); g.addColorStop(1, `rgba(${c},0)`); x.strokeStyle = g; x.lineWidth = w * .003; x.beginPath(); x.moveTo(cx, y); x.lineTo(cx, y + h * .16); x.stroke();}
    if (b.at < 0 || b.at > LIFE) continue;
    const u = b.at / LIFE, fade = Math.pow(1 - u, .8), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5); g.addColorStop(0, `rgba(${c},${.55 * fade * fade})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - R * 1.5, cy - R * 1.5, R * 3, R * 3);
    const far = (v: number) => 1 - Math.exp(-4.2 * Math.max(0, v)), r = dice(b.seed + 500);
    for (const [n, k] of [[34, 1], [20, .56]]) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * .12, long = R * k * (.88 + r() * .2), p = (v: number): [number, number] => [cx + Math.cos(a) * long * far(v), cy + Math.sin(a) * long * far(v) + R * .5 * v * v];
      const [x0, y0] = p(u - .16), [x1, y1] = p(u), s = x.createLinearGradient(x0, y0, x1 + .01, y1); s.addColorStop(0, `rgba(${c},0)`); s.addColorStop(1, `rgba(${c},${fade})`);
      x.strokeStyle = s; x.lineWidth = w * .0034 * (1 - u * .5); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      x.fillStyle = `rgba(255,250,232,${fade * (.6 + .4 * Math.sin(t * 40 + i * 2))})`; x.beginPath(); x.arc(x1, y1, w * .0026, 0, 7); x.fill();
    }
  }
  // the picture has no edge: its glow ends before the border
  x.globalCompositeOperation = 'source-over';
  for (const [x0, y0, x1, y1] of [[0, 0, w * .12, 0], [w, 0, w * .88, 0], [0, 0, 0, h * .16], [0, h, 0, h * .84]]) {const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);}
}
/** Fireworks in the night sky, 9 wide and 6 high, with the middle at 0. */
export function Fireworks({t}: {t: number}) {
  const map = useMemo(() => {const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const m = new CanvasTexture(c); m.colorSpace = SRGBColorSpace; return m;}, []);
  useMemo(() => {const c = map.image as HTMLCanvasElement; paintSky(c.getContext('2d')!, c.width, c.height, t); map.needsUpdate = true;}, [map, t]);
  useEffect(() => () => map.dispose(), [map]);
  // the second one is not seen: light has no size, and the studio measures a thing to place it
  return <group><mesh renderOrder={5}><planeGeometry args={[9, 6]} /><meshBasicMaterial map={map} transparent blending={AdditiveBlending} fog={false} depthWrite={false} toneMapped={false} /></mesh>
    <mesh><planeGeometry args={[9, 6]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh></group>;
}
/** The same fireworks behind the window of the dining room, and their colours that flicker over the table. Belongs at 0, 0, 0 in that room. */
export function WindowFireworks({t}: {t: number}) {
  const target = useMemo(() => {const o = new Object3D(); o.position.set(-.1, .8, -.2); return o;}, []);
  const now = bursts(t).filter(b => b.at >= 0 && b.at < 1.1).sort((a, b) => a.at - b.at)[0], much = now ? (1 - now.at / 1.1) ** 1.5 : 0;
  return <group><group position={[-1.3, 2.2, -11]} scale={.7}><Fireworks t={t} /></group>
    <primitive object={target} /><spotLight position={[-1.3, 3, -5.4]} target={target} color={now ? `rgb(${HUES[now.hue]})` : '#000000'} intensity={1.3 * much} angle={.34} penumbra={.5} decay={0} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-.0004} shadow-normalBias={.02} shadow-camera-near={2} shadow-camera-far={12} /></group>;
}

/** Father, mother and child in the street, dark against the light of the fireworks: he holds her, both wave, and the child jumps with a paper horn. */
export function Neighbours({t}: {t: number}) {
  const DARK = '#070A1C', hop = Math.abs(Math.sin(t * 5.2)) * 34, sway = Math.sin(t * 2.6) * 2.5, wave = Math.sin(t * 7) * 9;
  const limb = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`, hand = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="13"/>`;
  // eyes shut with laughing, and an open mouth
  const joy = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#FFC27A" stroke-width="6" stroke-linecap="round" opacity=".8"><path d="M-34 -2 Q-23 -14 -12 -2 M12 -2 Q23 -14 34 -2"/><path d="M-18 16 Q0 22 18 16 Q14 38 0 38 Q-14 38 -18 16 Z" fill="#FFC27A"/></g>`;
  const dad = `<g transform="rotate(${sway} 130 562)">${limb('M116 470 Q112 520 108 554')}${limb('M150 470 Q154 520 158 554')}<ellipse cx="100" cy="557" rx="19" ry="8"/><ellipse cx="166" cy="557" rx="19" ry="8"/><path d="M132 330 C170 330 176 360 176 396 L172 478 H92 L88 396 C88 360 94 330 132 330 Z"/><ellipse cx="132" cy="276" rx="60" ry="58"/><path d="M72 268 C66 214 104 200 124 206 C150 192 194 210 192 262 Z"/>${limb(`M96 356 Q30 320 ${30 + wave} 176`)}${hand(30 + wave, 172)}${limb('M168 360 Q214 384 250 402')}${hand(252, 404)}</g>`;
  const mom = `<g transform="rotate(${-5 - sway} 232 562)">${limb('M220 500 Q218 530 216 554')}${limb('M246 500 Q248 530 250 554')}<ellipse cx="209" cy="557" rx="17" ry="7"/><ellipse cx="258" cy="557" rx="17" ry="7"/><path d="M233 356 C264 356 270 380 270 410 L288 508 Q233 526 178 508 L196 410 C196 380 202 356 233 356 Z"/><ellipse cx="233" cy="306" rx="54" ry="52"/><path d="M178 318 C166 250 206 238 234 240 C276 240 304 266 292 318 C296 356 290 374 278 384 C280 344 276 316 262 300 L200 300 Z"/>${limb(`M264 388 Q318 330 ${304 - wave} 190`)}${hand(304 - wave, 186)}</g>`;
  const child = `<g transform="translate(6 ${-hop})">${limb('M326 520 Q320 540 316 556')}${limb('M348 520 Q356 540 362 554')}<ellipse cx="310" cy="559" rx="14" ry="6"/><ellipse cx="368" cy="557" rx="14" ry="6"/><path d="M337 446 C360 446 366 460 366 478 L370 528 H304 L308 478 C308 460 314 446 337 446 Z"/><ellipse cx="337" cy="408" rx="42" ry="40"/><path d="M314 376 L340 322 L360 376 Z"/><circle cx="340" cy="320" r="8"/>${limb('M312 466 Q284 430 286 350')}${hand(286, 348)}${limb('M362 466 Q384 430 380 350')}${hand(380, 348)}</g>`;
  // each with an own edge of light, so they stay three people
  const lit = (one: string) => [['#FFC27A', 3, -5], ['#FFC27A', -3, -5], [DARK, 0, 0]].map(([c, x, y]) => `<g fill="${c}" color="${c}" transform="translate(${x} ${y})">${one}</g>`).join('');
  return <group><mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.35, .32, 1]}><circleGeometry args={[.5, 32]} /><meshBasicMaterial color="#000" transparent opacity={.4} depthWrite={false} /></mesh>
    <Card s={2.13} at={[0, 1.0, 0]} detail={2} svg={`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 400 600">${lit(dad)}<g transform="rotate(${sway} 130 562)">${joy(132, 282, .92)}</g>${lit(mom)}<g transform="rotate(${-5 - sway} 232 562)">${joy(233, 316, .84)}</g>${lit(child)}<g transform="translate(6 ${-hop})">${joy(337, 410, .66)}</g></svg>`} /></group>;
}
