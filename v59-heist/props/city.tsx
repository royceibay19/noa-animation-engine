// Outdoors: buildings with real windows and shop fronts, street things, the cargo ship, New York and the cut-open sea.
import React from 'react';
import {Shape, ExtrudeGeometry} from 'three';
import {dice} from '../../v58-balut/noise.ts';
import {RB, Cy, Orb, Ring, Art, words, Mat, INK} from './base.tsx';
import type {V, Draw} from './base.tsx';

const TAU = Math.PI * 2;
const facade = (seed: number, wall: string, lit: string, dark: string, share: number, cols: number, rows: number): Draw => (x, w, h) => {
  const r = dice(seed);
  x.fillStyle = wall; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,.12)';
  for (let y = 0; y < h; y += 12) x.fillRect(0, y, w, 2);                                   // brick courses
  const cw = w / cols, ch = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = i * cw + cw * .2, b = j * ch + ch * .18, ww = cw * .6, hh = ch * .6;
    x.fillStyle = '#F2EEE0'; x.fillRect(a - 4, b - 4, ww + 8, hh + 8);
    x.fillStyle = r() < share ? lit : dark; x.fillRect(a, b, ww, hh);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(a, b + hh * .7); x.lineTo(a + ww * .6, b); x.lineTo(a + ww * .85, b); x.lineTo(a, b + hh); x.fill();
    x.fillStyle = '#F2EEE0'; x.fillRect(a + ww / 2 - 2, b, 4, hh);
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a - 6, b + hh + 4, ww + 12, 6);               // sill shadow
  }
};
export type BuildingProps = {at: V; w: number; h: number; seed: number; wall: string; lit?: string; dark?: string; share?: number; shop?: string; awning?: string; glow?: number; roof?: boolean};
/** A building with windows, ledges, a roof with its tank, and (optionally) a shop with an awning at the bottom. */
export function Building({at, w, h, seed, wall, lit = '#FFF0B8', dark = '#6E94B8', share = .3, shop, awning = '#C9382C', glow = 0, roof = true}: BuildingProps) {
  const d = w * .62, cols = Math.max(2, Math.round(w / .24)), rows = Math.max(2, Math.round((h - (shop ? .55 : 0)) / .32));
  const base = shop ? .55 : 0, key = `fac${seed}-${wall}-${lit}-${share}-${cols}-${rows}`;
  return <group position={at}>
    <RB at={[0, h / 2, 0]} size={[w, h, d]} r={.015} color={wall} rough={.8} />
    <group position={[0, base + (h - base) / 2, d / 2 + .004]}>
      <Art at={[0, 0, 0]} w={w - .06} h={h - base - .06} id={key} px={384} draw={facade(seed, wall, lit, dark, share, cols, rows)} lit={glow > 0} />
    </group>
    <RB at={[0, h + .03, 0]} size={[w + .08, .07, d + .08]} color="#E8E2D2" />
    <RB at={[0, base + .02, d / 2]} size={[w + .05, .055, .08]} color="#E8E2D2" />
    {roof && <group position={[(seed % 3 - 1) * w * .2, h + .06, 0]}>{seed % 2 ? <><Cy at={[0, .13, 0]} r={.1} h={.2} color="#9A6A48" /><Cy at={[0, .27, 0]} r={.12} top={.01} h={.09} color="#6A4A38" /></>
      : <><RB at={[0, .06, 0]} size={[.22, .12, .16]} color="#B8BEC6" /><Cy at={[.07, .22, 0]} r={.008} h={.24} color="#444" line={0} /></>}</group>}
    {shop && <group position={[0, 0, d / 2]}>
      <RB at={[0, .22, .01]} size={[w * .86, .42, .03]} color="#3A2A22" />
      <Art at={[0, .2, .03]} w={w * .76} h={.32} id={'shopwin' + seed} px={192} draw={(x, W, H) => {x.fillStyle = '#BFE4F0'; x.fillRect(0, 0, W, H); x.fillStyle = '#3A2A22'; x.fillRect(W / 2 - 3, 0, 6, H); const r = dice(seed); for (let i = 0; i < 9; i++) {x.fillStyle = ['#E0503A', '#F2B830', '#4A9A58', '#7A5AB0'][Math.floor(r() * 4)]; x.fillRect(10 + i * W / 9.4, H * (.6 - r() * .1), W / 13, H * .35);}}} />
      <group position={[0, .46, .12]} rotation={[.5, 0, 0]}>{Array.from({length: 7}, (_, i) => <RB key={i} at={[(i - 3) * w * .13, 0, 0]} size={[w * .128, .03, .24]} r={.008} color={i % 2 ? '#F8F2E4' : awning} line={.004} />)}</group>
      <RB at={[0, .62, .04]} size={[w * .8, .13, .04]} color="#233A5A" />
      <Art at={[0, .62, .063]} w={w * .74} h={.1} id={'shopname' + shop} px={384} lit draw={(x, W, H) => {x.fillStyle = '#233A5A'; x.fillRect(0, 0, W, H); words(x, shop, W / 2, H / 2, H * .72, '#FFE070', W * .92);}} />
    </group>}
  </group>;
}
export function StreetLamp({at, lit = false}: {at: V; lit?: boolean}) {
  return <group position={at}>
    <Cy at={[0, .05, 0]} r={.07} top={.05} h={.1} color="#25303A" />
    <Cy at={[0, .72, 0]} r={.022} h={1.35} color="#25303A" />
    <Ring at={[.12, 1.39, 0]} r={.12} thick={.016} arc={Math.PI} color="#25303A" />
    <Cy at={[.24, 1.33, 0]} r={.08} top={.03} h={.09} color="#25303A" />
    <mesh position={[.24, 1.28, 0]}><sphereGeometry args={[.045, 14, 10]} /><meshBasicMaterial color={lit ? '#FFE6A0' : '#F4F0DC'} toneMapped={false} /></mesh>
  </group>;
}
export function Tree({at, s = 1, seed = 1}: {at: V; s?: number; seed?: number}) {
  const r = dice(seed);
  return <group position={at} scale={s}>
    <Cy at={[0, .36, 0]} r={.08} top={.045} h={.72} color="#7A4E2C" />
    {Array.from({length: 7}, (_, i) => <Orb key={i} at={[(r() - .5) * .55, .82 + r() * .38, (r() - .5) * .35]} r={.17 + r() * .09} color={['#3E9A48', '#52B455', '#2F8040'][i % 3]} rough={.95} />)}
  </group>;
}
/** A little car, side on. It faces +x. */
export function Car({at, color = '#E0463A', turn = 0, s = 1}: {at: V; color?: string; turn?: number; s?: number}) {
  return <group position={at} rotation={[0, turn, 0]} scale={s}>
    <RB at={[0, .19, 0]} size={[.8, .2, .38]} r={.08} color={color} rough={.25} />
    <RB at={[-.05, .35, 0]} size={[.46, .19, .35]} r={.08} color={color} rough={.25} />
    {[-.16, .07].map(x => <RB key={x} at={[x, .36, .178]} size={[.18, .11, .008]} r={.02} color="#BDE6F8" rough={.15} metal={.4} />)}
    {[-.25, .25].map(x => <group key={x} position={[x, .1, .18]}><Cy at={[0, 0, 0]} r={.095} h={.08} turn={[Math.PI / 2, 0, 0]} color="#15161A" /><Cy at={[0, 0, .045]} r={.045} h={.01} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.9} rough={.25} line={0} /></group>)}
    <Orb at={[.4, .2, .12]} r={.03} color="#FFF4C0" glow="#B09030" line={.003} />
  </group>;
}
/** An armoured money truck. */
export function Truck({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <RB at={[-.14, .42, 0]} size={[.72, .52, .44]} r={.05} color="#4A6A8A" metal={.4} rough={.35} />
    <RB at={[.35, .34, 0]} size={[.28, .36, .42]} r={.07} color="#4A6A8A" metal={.4} rough={.35} />
    <RB at={[.39, .42, .212]} size={[.16, .13, .01]} color="#BDE6F8" rough={.15} />
    <Art at={[-.14, .45, .226]} w={.6} h={.24} id="trucksign" px={384} draw={(x, w, h) => {x.fillStyle = '#F4EFE0'; x.fillRect(0, 0, w, h); words(x, '$ ARMORED $', w / 2, h / 2, h * .46, '#1F3A5A', w * .9);}} />
    {[-.35, .02, .36].map(x => <group key={x} position={[x, .13, .22]}><Cy at={[0, 0, 0]} r={.12} h={.1} turn={[Math.PI / 2, 0, 0]} color="#15161A" /><Cy at={[0, 0, .056]} r={.05} h={.01} turn={[Math.PI / 2, 0, 0]} color="#D8DCE4" metal={.9} rough={.25} line={0} /></group>)}
  </group>;
}
/** Asphalt with a kerb and painted lines, running left to right. */
export function Street({z = .9}: {z?: number}) {
  return <group>
    <RB at={[0, .006, z]} size={[14, .012, .9]} r={.002} color="#4A4E58" line={0} />
    {Array.from({length: 18}, (_, i) => <RB key={i} at={[-6 + i * .7, .015, z]} size={[.32, .006, .05]} r={.001} color="#F8E070" line={0} />)}
    {[-.47, .47].map(o => <RB key={o} at={[0, .035, z + o]} size={[14, .06, .07]} color="#D8D4C8" line={.004} />)}
  </group>;
}
/** The green street name plate on its pole. About 1.9 tall at s = 1. */
export function StreetSign({at, name, sub = 'STREET', s = 1}: {at: V; name: string; sub?: string; s?: number}) {
  const plate: Draw = (x, w, h) => {x.fillStyle = '#1E7A4C'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(16, 16, w - 32, h - 32); words(x, name, w / 2, h * .41, h * .38, '#fff', w * .82); words(x, sub, w / 2, h * .74, h * .17, '#fff', w * .8);};
  return <group position={at} scale={s}>
    <Cy at={[0, .06, 0]} r={.1} top={.07} h={.12} color="#8A929E" metal={.7} rough={.35} />
    <Cy at={[0, .72, 0]} r={.03} h={1.36} color="#B8C0CC" metal={.8} rough={.3} />
    <RB at={[0, 1.56, 0]} size={[.9, .38, .06]} r={.025} color="#1E7A4C" />
    <Art at={[0, 1.56, .033]} w={.86} h={.34} id={'street' + name} draw={plate} />
    <Orb at={[0, 1.8, 0]} r={.045} color="#E5B850" metal={.85} rough={.3} />
  </group>;
}
/** A real eight-sided stop sign. `r` is its radius. */
export function StopSign({at, r = .55, word, turn = 0, pole = false}: {at: V; r?: number; word: string; turn?: number; pole?: boolean}) {
  return <group position={at} rotation={[0, 0, turn]}>
    {pole && <Cy at={[0, -r - .5, -.06]} r={.045} h={1.2} color="#B8C0CC" metal={.8} rough={.3} />}
    <Cy at={[0, 0, -.02]} r={r * 1.07} h={.07} sides={8} turn={[Math.PI / 2, Math.PI / 8, 0]} color="#F6F4EE" />
    <Cy at={[0, 0, .022]} r={r * .93} h={.03} sides={8} turn={[Math.PI / 2, Math.PI / 8, 0]} color="#D7261A" rough={.35} />
    <Art at={[0, 0, .042]} w={r * 1.65} h={r * .6} id={'stop' + word} alpha draw={(x, w, h) => words(x, word, w / 2, h / 2, h * .8, '#fff', w * .96)} />
    {[.68, -.68].map(y => <Orb key={y} at={[0, y * r, .045]} r={r * .035} color="#D8DCE4" metal={.9} rough={.25} line={.002} />)}
  </group>;
}
/** A cargo ship with containers, a bridge and a funnel; its name painted on the hull. About 1.5 long. */
export function Ship({at, name, s = 1, t = 0}: {at: V; name: string; s?: number; t?: number}) {
  const hull = React.useMemo(() => {
    const p = new Shape(); p.moveTo(-.75, .3); p.lineTo(.9, .34); p.quadraticCurveTo(.72, -.02, .55, -.04); p.lineTo(-.62, -.04); p.quadraticCurveTo(-.72, .05, -.75, .3);
    const g = new ExtrudeGeometry(p, {depth: .34, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2}); g.translate(0, 0, -.17); return g;
  }, []);
  return <group position={at} scale={s} rotation={[0, 0, Math.sin(t * 2.2) * .03]}>
    <mesh geometry={hull} castShadow receiveShadow><Mat color="#A8332A" rough={.45} /></mesh>
    <RB at={[.05, .335, 0]} size={[1.58, .05, .4]} color="#2A2E38" />
    <RB at={[-.02, .02, .005]} size={[1.18, .07, .41]} color="#2A2E38" line={0} />
    <Art at={[.06, .175, .2]} w={.82} h={.17} id={'ship' + name} alpha lit draw={(x, w, h) => words(x, name, w / 2, h / 2, h * .86, '#fff', w * .96)} />
    {[['#E8A23C', -.12, .45], ['#3F7FC4', .12, .45], ['#5BAA52', .36, .45], ['#D85A4A', 0, .625], ['#8A6AC0', .24, .625]].map(([c, x, y], i) => <group key={i}>
      <RB at={[x as number, y as number, 0]} size={[.22, .165, .3]} color={c as string} />
      {[-.05, 0, .05].map(o => <RB key={o} at={[(x as number) + o, y as number, .152]} size={[.014, .13, .006]} r={.002} color="#00000066" line={0} />)}
    </group>)}
    <RB at={[-.46, .55, 0]} size={[.3, .38, .3]} color="#F4F0E4" />
    {[-.55, -.46, -.37].map(x => <RB key={x} at={[x, .64, .153]} size={[.06, .07, .008]} color="#7FCBF0" line={.003} />)}
    <Cy at={[-.5, .84, 0]} r={.06} h={.2} color="#2A2E38" /><Cy at={[-.5, .92, 0]} r={.065} h={.05} color="#D7261A" />
    {[0, 1, 2].map(i => {const u = (t * .5 + i / 3) % 1; return <Orb key={i} at={[-.5 - u * .35, 1.02 + u * .3, 0]} r={.04 + u * .07} color="#E8E8EC" line={0} />;})}
    <Cy at={[.74, .55, 0]} r={.01} h={.38} color="#2A2E38" line={0} />
  </group>;
}
/** A tall New York tower with a spire. */
export function Spire({at, h = 2}: {at: V; h?: number}) {
  return <group position={at}>
    <Building at={[0, 0, 0]} w={.5} h={h * .6} seed={41} wall="#8A96AA" lit="#FFE49A" dark="#2A3454" share={.55} glow={1} roof={false} />
    <Building at={[0, h * .6, 0]} w={.34} h={h * .25} seed={42} wall="#98A4B8" lit="#FFE49A" dark="#2A3454" share={.6} glow={1} roof={false} />
    <RB at={[0, h * .9, 0]} size={[.18, h * .1, .14]} color="#B8C2D4" metal={.6} rough={.35} />
    <Cy at={[0, h * 1.05, 0]} r={.04} top={.004} h={h * .2} color="#E8ECF4" metal={.8} rough={.25} />
    <mesh position={[0, h * 1.16, 0]}><sphereGeometry args={[.025, 10, 8]} /><meshBasicMaterial color="#FF3020" toneMapped={false} /></mesh>
  </group>;
}
/** A bank with steps, columns and a triangle top. About 1.4 wide. */
export function BankFront({at, name, s = 1}: {at: V; name: string; s?: number}) {
  const roof = React.useMemo(() => {const p = new Shape(); p.moveTo(-.74, 0); p.lineTo(.74, 0); p.lineTo(0, .34); p.closePath(); const g = new ExtrudeGeometry(p, {depth: .3, bevelEnabled: false}); g.translate(0, 0, -.15); return g;}, []);
  return <group position={at} scale={s}>
    {[0, 1, 2].map(i => <RB key={i} at={[0, .035 + i * .07, .05 - i * .03]} size={[1.6 - i * .1, .07, .55 - i * .06]} color="#CFC8B6" />)}
    <RB at={[0, .66, -.12]} size={[1.2, .92, .16]} color="#E4DCC6" />
    <RB at={[0, .45, -.03]} size={[.3, .5, .04]} color="#5A3A22" />
    <Orb at={[.08, .45, 0]} r={.022} color="#E5B850" metal={.85} rough={.3} line={.003} />
    {[-.52, -.28, .28, .52].map(x => <group key={x}><RB at={[x, .25, .08]} size={[.16, .06, .16]} color="#F2ECDA" /><Cy at={[x, .66, .08]} r={.055} h={.8} color="#F2ECDA" sides={14} flat /><RB at={[x, 1.08, .08]} size={[.16, .06, .16]} color="#F2ECDA" /></group>)}
    <RB at={[0, 1.2, 0]} size={[1.42, .18, .34]} color="#E4DCC6" />
    <Art at={[0, 1.2, .176]} w={1.2} h={.13} id={'bank' + name} px={640} draw={(x, w, h) => {x.fillStyle = '#E4DCC6'; x.fillRect(0, 0, w, h); words(x, name, w / 2, h / 2, h * .8, '#4A3A18', w * .95);}} />
    <mesh geometry={roof} position={[0, 1.29, 0]} castShadow><Mat color="#D8CFB6" /></mesh>
    <Cy at={[0, 1.42, .16]} r={.075} h={.02} turn={[Math.PI / 2, 0, 0]} color="#E5B850" metal={.85} rough={.3} />
  </group>;
}
/** A band of earth with a wavy top edge and an ink line, with pebbles in it. For cut-open views. */
export function Strata({at, w, h, color, seed, pebbles = 0, stone = '#E4D4B0', wave = .05}: {at: V; w: number; h: number; color: string; seed: number; pebbles?: number; stone?: string; wave?: number}) {
  const geo = React.useMemo(() => {
    const p = new Shape(), n = 40, top = (i: number) => h / 2 + Math.sin(i * .9 + seed) * wave + Math.sin(i * .37 + seed * 2) * wave * .7;
    p.moveTo(-w / 2, -h / 2 - wave * 2);
    for (let i = 0; i <= n; i++) p.lineTo(-w / 2 + w * i / n, top(i));
    p.lineTo(w / 2, -h / 2 - wave * 2); p.closePath();
    return {fill: new ExtrudeGeometry(p, {depth: .12, bevelEnabled: false}), line: Array.from({length: n}, (_, i) => ({x: -w / 2 + w * (i + .5) / n, y: (top(i) + top(i + 1)) / 2, a: Math.atan2(top(i + 1) - top(i), w / n), len: Math.hypot(w / n, top(i + 1) - top(i)) + .006}))};
  }, [w, h, seed, wave]);
  const r = dice(seed + 7);
  return <group position={at}>
    <mesh geometry={geo.fill} receiveShadow><Mat color={color} rough={.95} /></mesh>
    {geo.line.map((s, i) => <mesh key={i} position={[s.x, s.y, .125]} rotation={[0, 0, s.a]}><planeGeometry args={[s.len, .018]} /><meshBasicMaterial color={INK} /></mesh>)}
    {Array.from({length: pebbles}, (_, i) => {const s = .02 + r() * .035; return <Orb key={i} at={[(r() - .5) * w * .95, (r() - .65) * h * .8, .13]} r={s} scale={[1.3, .8, .4]} color={stone} line={.005} />;})}
  </group>;
}
export function Fish({at, color = '#FF9A3C', s = 1, flip = false}: {at: V; color?: string; s?: number; flip?: boolean}) {
  return <group position={at} scale={[flip ? -s : s, s, s]}>
    <Orb at={[0, 0, 0]} r={.08} scale={[1.5, .85, .5]} color={color} />
    <Cy at={[-.15, 0, 0]} r={.065} top={.004} h={.09} sides={3} turn={[0, 0, -Math.PI / 2]} color={color} />
    <Orb at={[.07, .018, .04]} r={.016} color="#fff" line={.003} /><Orb at={[.075, .018, .055]} r={.007} color={INK} line={0} />
  </group>;
}
export function Weed({at, t, seed}: {at: V; t: number; seed: number}) {
  return <group position={at}>{Array.from({length: 5}, (_, i) => <Orb key={i} at={[Math.sin(t * 2 + seed + i * .8) * .03 * i, .06 + i * .075, 0]} r={.05} scale={[.7 - i * .07, 1.3, .3]} color={i % 2 ? '#2E9A62' : '#3CB874'} line={.004} />)}</group>;
}
export {TAU};
