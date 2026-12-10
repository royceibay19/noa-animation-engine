// V5.3 character drawing, driven by the unchanged M3/M4 rig Pose (same skeleton, IK, blink, gaze, lip sync, hands).
//   noa-original / v4-legacy -> the UNCHANGED M3 RigSvg (so Noa and the V4 cast draw byte-identically)
//   custom                   -> V5.3 drawing in the same 400x600 flat-ink style: body build (torso width, limb weight),
//                               age (head scale, stature), presentation, head shape, hair, skin, clothing, accessories.
// Everything is FRONT-FACING flat 2D (a cutout on a billboard): no true side / back views, no 3D.
import React, {useEffect, useMemo} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide} from 'three';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {RigSvg} from '../../m3/render/RigSvg';
import type {Pose} from '../../m4/rig/performer.ts';
import type {Limb} from '../../m3/rig/skeleton.ts';
import {OUTFITS, SKIN_TONES, HAIR_COLORS, BUILD_BODY, AGE_BODY, bodyOf, clothingHex} from '../characters/schema.ts';
import type {AnyProfile, Profile} from '../characters/schema.ts';

const INK = '#1C1818';
const f = (n: number) => +n.toFixed(2);
const curve = (l: {root: {x: number; y: number}; ctrl: {x: number; y: number}; end: {x: number; y: number}}) => `M${f(l.root.x)} ${f(l.root.y)} Q${f(l.ctrl.x)} ${f(l.ctrl.y)} ${f(l.end.x)} ${f(l.end.y)}`;
const bodyXf = (pose: Pose) => `translate(${f(pose.xf.dx)},${f(pose.xf.dy)}) rotate(${f(pose.xf.lean)},200,550)`;
const squash = (pose: Pose) => `translate(200,0) scale(${f(pose.xf.bs)},1) translate(-200,0)`;
const faceXf = (yaw: number, k = 18) => `translate(${f(200 + yaw * k)},0) scale(${f(1 - Math.abs(yaw) * .24)},1) translate(-200,0)`;
const lerp = (a: {x: number; y: number}, b: {x: number; y: number}, u: number) => ({x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u});

/** Long-sleeve outfits: the sleeve is a fabric tube along the rig's arm bones (follows every arm pose). */
const LONG_SLEEVES = new Set(['barong', 'doctor-coat', 'business-long']);
/** Feature zones the clothing / hair / accessories must stay clear of (head-local drawing units). Used by the tests
 *  and the raster clearance check (v53/tools/clearance53.mjs). Glasses are frames only (no fill), by design. */
export const FACE_ZONE = {x0: 145, x1: 255, y0: 72, y1: 194};

type Look = {p: Profile; skin: string; hair: string; main: string; trim: string; build: typeof BUILD_BODY[string]; headScale: number; torso: number; long: boolean};
export function lookOf(p: Profile): Look {
  const o = OUTFITS[p.outfit.style] ?? OUTFITS.tshirt;
  return {p, skin: SKIN_TONES[p.skin] ?? SKIN_TONES['light-medium'], hair: HAIR_COLORS[p.hair.color] ?? HAIR_COLORS.black,
    main: clothingHex(p.outfit.color, o.color), trim: clothingHex(p.outfit.trim, o.trim), build: BUILD_BODY[p.build] ?? BUILD_BODY.average,
    headScale: (AGE_BODY[p.age] ?? AGE_BODY.adult).headScale, torso: bodyOf(p).torso, long: LONG_SLEEVES.has(p.outfit.style)};
}

// ---------------------------------------------------------------- limbs (V4 cast geometry, build-dependent weight)
function Sleeve({a, c, k = .8}: {a: Limb; c: Look; k?: number}) {
  const e = lerp(a.joint, a.end, k), w = c.build.limb;
  const d = `M${f(a.root.x)} ${f(a.root.y)} L${f(a.joint.x)} ${f(a.joint.y)} L${f(e.x)} ${f(e.y)}`;
  return <g><path d={d} fill="none" stroke={INK} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c.main} strokeWidth={w + 6} strokeLinecap="round" strokeLinejoin="round" /></g>;
}
function Watch({a}: {a: Limb}) {
  const e = lerp(a.joint, a.end, .66), ang = Math.atan2(a.end.y - a.joint.y, a.end.x - a.joint.x) * 180 / Math.PI;
  return <g transform={`translate(${f(e.x)},${f(e.y)}) rotate(${f(ang + 90)})`}><rect x={-8} y={-5} width={16} height={10} rx={3} fill="#3F3A36" stroke={INK} strokeWidth={2} /><circle r={3.2} fill="#D9D6D0" stroke="none" /></g>;
}
function Limbs53({pose, c}: {pose: Pose; c: Look}) {
  const {legs, arms} = pose, w = c.build.limb, hasWatch = c.p.accessories.includes('watch');
  const legCurve = (s: 'L' | 'R') => curve({...legs[s], ctrl: {x: legs[s].ctrl.x + (s === 'L' ? -1 : 1), y: legs[s].ctrl.y}});   // V4 cast legs
  return <>
    {(['L', 'R'] as const).map(s => <g key={'leg' + s}>
      <path d={legCurve(s)} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />
      <ellipse cx={f(legs[s].end.x + (s === 'L' ? -7 : 7))} cy={f(legs[s].end.y + 2)} rx={15} ry={6} fill={INK} />
    </g>)}
    {(['L', 'R'] as const).map(s => <g key={'arm' + s}>
      <path d={curve(arms[s])} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />
      {c.long && <Sleeve a={arms[s]} c={c} />}
      {hasWatch && s === 'L' && <Watch a={arms[s]} />}
      <circle cx={f(arms[s].end.x)} cy={f(arms[s].end.y)} r={c.build.hand} fill={INK} />
    </g>)}
  </>;
}
function FrontHands53({pose, c}: {pose: Pose; c: Look}) {
  return <>{(['L', 'R'] as const).filter(s => pose.handFront[s]).map(s => {
    const a: Limb = pose.arms[s];
    const fore = {...a, root: a.joint};
    return <g key={s}><path d={`M${f(a.joint.x)} ${f(a.joint.y)} L${f(a.end.x)} ${f(a.end.y)}`} stroke={INK} strokeWidth={c.build.limb} strokeLinecap="round" />
      {c.long && <Sleeve a={{...fore, joint: a.joint}} c={c} k={.8} />}
      {c.p.accessories.includes('watch') && s === 'L' && <Watch a={a} />}
      <circle cx={f(a.end.x)} cy={f(a.end.y)} r={c.build.hand} fill={INK} /></g>;
  })}</>;
}

// ---------------------------------------------------------------- torso outline + clothing (drawn inside the torso-width transform)
function bodyPath(c: Look) {
  const shape = c.p.build === 'heavy' ? 'heavy' : c.p.presentation === 'female' ? 'taper' : 'v4';
  const top = 'M160 215 Q200 202 240 215 L278 259 L252 283 L244 268 ';
  if (shape === 'heavy') return top + 'Q276 318 262 362 Q256 394 200 396 Q144 394 138 362 Q124 318 156 268 L148 283 L122 259 Z';
  if (shape === 'taper') return top + 'Q234 312 258 356 Q262 386 200 388 Q138 386 142 356 Q166 312 156 268 L148 283 L122 259 Z';
  return top + 'L260 355 Q262 385 200 387 Q138 385 140 355 L156 268 L148 283 L122 259 Z';   // = V4 WardrobeSystem BODY
}
const hemY = (c: Look) => c.p.build === 'heavy' ? 394 : 386;
const V4_SLEEVES = 'M128 253 L150 270 M250 270 L272 253';

/** Lower garments drawn BEHIND the torso (over the upper legs). Rigid shapes: they do not swing with the legs. */
function Lower({c}: {c: Look}) {
  const s = c.p.outfit.style;
  if (s === 'dress') return <path d="M142 345 L118 452 Q200 468 282 452 L258 345 Z" fill={c.main} strokeWidth={6} />;
  if (s === 'doctor-coat') return <path d="M140 345 L132 454 Q200 462 268 454 L260 345 Z" fill={c.main} strokeWidth={6} />;
  if (s === 'filipiniana') return <path d="M142 350 L126 472 Q200 484 274 472 L258 350 Z" fill={c.main} strokeWidth={6} />;
  if (s === 'baro-saya') return <g><path d="M142 350 L128 478 Q200 490 272 478 L258 350 Z" fill={c.trim} strokeWidth={6} />
    {[162, 186, 214, 238].map(x => <path key={x} d={`M${x} 358 L${x + (x - 200) * .25} 480`} fill="none" stroke="#000" strokeOpacity={.18} strokeWidth={5} />)}</g>;
  return null;
}
function Clothes({c}: {c: Look}) {
  const {main, trim} = c, s = c.p.outfit.style, hy = hemY(c);
  const hem = <path d={`M149 ${hy - 24} Q200 ${hy - 4} 251 ${hy - 24}`} fill="none" strokeWidth={2.5} strokeDasharray="7 5" />;
  switch (s) {
    case 'tshirt': return <g><path d="M170 215 Q200 260 230 215" fill="none" strokeWidth={13} /><path d="M170 215 Q200 260 230 215" fill="none" stroke={trim} strokeWidth={8} /><path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={8} />{hem}</g>;
    case 'hoodie': return <g><path d="M156 225 Q145 190 200 195 Q255 190 244 225 L200 255 Z" fill={trim} strokeWidth={5} /><path d="M186 246 V294 M214 246 V294" fill="none" stroke="#E9DFCA" strokeWidth={5} />
      <path d="M174 326 H226 L243 357 Q200 372 157 357 Z" fill={trim} strokeWidth={4} /><path d={`M149 ${hy - 18} Q200 ${hy + 2} 251 ${hy - 18}`} fill="none" stroke={trim} strokeWidth={9} /></g>;
    case 'cardigan': return <g><path d="M169 215 L200 280 L231 215 Z" fill="#F5E9D0" strokeWidth={3} /><path d={`M169 215 L200 280 L231 215 M200 280 V${hy - 4}`} fill="none" stroke={trim} strokeWidth={10} />
      <path d="M155 326 H181 V354 H155 Z M219 326 H245 V354 H219 Z" fill={main} stroke={trim} strokeWidth={4} />{[292, 317, 342, 367].map(y => <circle key={y} cx={200} cy={y} r={4} fill={trim} strokeWidth={2} />)}</g>;
    case 'polo': return <g><path d="M168 214 L186 242 L200 226 L214 242 L232 214 Q200 206 168 214 Z" fill={trim} strokeWidth={4} /><path d="M200 226 V272" fill="none" strokeWidth={3} />
      {[242, 258].map(y => <circle key={y} cx={200} cy={y} r={3.2} fill={trim} strokeWidth={1.5} />)}<path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={8} />{hem}</g>;
    case 'dress': return <g><path d="M172 216 Q200 248 228 216" fill="none" stroke={trim} strokeWidth={6} /><path d="M148 320 Q200 334 252 320" fill="none" stroke={trim} strokeWidth={8} /><path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={7} /></g>;
    case 'business': return <g><path d="M170 215 L200 335 L230 215 Z" fill="#FFFFFF" strokeWidth={4} /><path d="M190 230 L210 230 L206 246 L214 300 L200 320 L186 300 L194 246 Z" fill="#B74444" strokeWidth={3} />
      <path d="M165 216 L153 255 L178 269 L165 284 L200 335 L174 215 Z" fill={trim} strokeWidth={4} /><path d="M235 216 L247 255 L222 269 L235 284 L200 335 L226 215 Z" fill={trim} strokeWidth={4} />
      <path d="M222 282 L242 282 L238 274 L231 279 L225 273 Z" fill="#F5E9D0" strokeWidth={2} />{[345, 367].map(y => <circle key={y} cx={200} cy={y} r={5} fill="#C9A25B" strokeWidth={2} />)}</g>;
    case 'blouse': return <g><path d="M200 222 Q182 246 162 224 Q178 210 200 222 Z M200 222 Q218 246 238 224 Q222 210 200 222 Z" fill="#FFFFFF" strokeWidth={3.5} />
      <path d="M200 234 L186 226 L186 242 Z M200 234 L214 226 L214 242 Z" fill={trim} strokeWidth={2.5} />{[264, 292, 320].map(y => <circle key={y} cx={200} cy={y} r={3} fill={trim} strokeWidth={1.5} />)}
      <path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={6} /></g>;
    case 'barong': return <g><path d="M176 224 Q200 246 224 224" fill="none" stroke="#FFFFFF" strokeOpacity={.75} strokeWidth={4} />
      <path d="M172 214 Q200 224 228 214 L226 206 Q200 214 174 206 Z" fill={main} strokeWidth={3} /><path d="M200 220 V264" fill="none" strokeWidth={2.5} />
      {[234, 248, 262].map(y => <circle key={y} cx={200} cy={y} r={2.6} fill="#E8E2CC" strokeWidth={1.5} />)}
      {[174, 226].map(x => <g key={x}><path d={`M${x} 238 V${hy - 26}`} fill="none" stroke={trim} strokeWidth={1.6} />
        {Array.from({length: 8}, (_, i) => 246 + i * 14).filter(y => y < hy - 30).map(y => <path key={y} d={`M${x - 9} ${y} Q${x} ${y - 7} ${x + 9} ${y}`} fill="none" stroke={trim} strokeWidth={2} />)}</g>)}
      <path d={`M146 ${hy - 14} Q200 ${hy + 4} 254 ${hy - 14}`} fill="none" stroke={trim} strokeWidth={2} /></g>;
    case 'filipiniana': return <g><path d="M172 216 Q200 242 228 216" fill="none" strokeWidth={4} /><path d="M150 330 Q200 344 250 330" fill="none" stroke={trim} strokeWidth={6} /></g>;
    case 'baro-saya': return <g><path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={5} /><path d="M160 214 Q176 262 200 300 Q224 262 240 214 L230 213 Q216 252 200 278 Q184 252 170 213 Z" fill={trim} strokeWidth={3.5} /></g>;
    case 'school-uniform': return <g><path d="M165 215 L200 255 L235 215 L225 263 L200 249 L175 263 Z" fill={trim} strokeWidth={4} /><path d={`M200 255 V${hy - 5}`} fill="none" stroke={trim} strokeWidth={4} />
      <path d={V4_SLEEVES} fill="none" stroke={trim} strokeWidth={8} /><path d="M221 278 H245 V298 L233 310 L221 298 Z" fill={trim} strokeWidth={3} /><path d="M226 287 L233 294 L240 287" fill="none" stroke="#FFFFFF" strokeWidth={3} />
      {[280, 315, 350].map(y => <circle key={y} cx={200} cy={y} r={3} fill={trim} stroke="none" />)}</g>;
    case 'doctor-coat': return <g><path d="M172 215 L200 292 L228 215 Z" fill={trim} strokeWidth={3} /><path d="M166 216 L152 262 L176 276 L200 342 L184 215 Z" fill={main} strokeWidth={3.5} /><path d="M234 216 L248 262 L224 276 L200 342 L216 215 Z" fill={main} strokeWidth={3.5} />
      <path d={`M200 342 V${hy}`} fill="none" strokeWidth={3} /><path d="M150 330 H180 V356 H150 Z M220 298 H246 V320 H220 Z" fill={main} strokeWidth={3} /><path d="M228 292 V306" fill="none" stroke="#2F3E5C" strokeWidth={3} /></g>;
    case 'police-uniform': return <g><path d="M168 214 L184 238 L200 222 L216 238 L232 214 Q200 206 168 214 Z" fill={main} strokeWidth={4} /><path d={`M200 222 V${hy - 26}`} fill="none" strokeWidth={2.5} />
      {[250, 280, 310, 340].map(y => <circle key={y} cx={200} cy={y} r={3} fill={trim} strokeWidth={1.5} />)}<path d="M128 253 L150 270 M250 270 L272 253" fill="none" stroke="#1C2840" strokeWidth={8} />
      <path d="M156 268 H186 V282 H156 Z" fill={main} strokeWidth={2.5} /><path d="M160 288 H184 V295 H160 Z" fill="#ECE6D2" strokeWidth={1.5} />
      <path d="M218 256 H240 V270 Q229 284 218 270 Z" fill={trim} strokeWidth={2} /><path d={`M141 ${hy - 26} Q200 ${hy - 8} 259 ${hy - 26}`} fill="none" stroke={INK} strokeWidth={11} />
      <rect x={191} y={hy - 23} width={18} height={12} rx={2} fill={trim} strokeWidth={2} /></g>;
    case 'work-vest': return <g><path d="M170 215 Q200 252 230 215" fill="none" strokeWidth={10} /><path d="M170 215 Q200 252 230 215" fill="none" stroke={main} strokeWidth={6} />
      <path d={`M164 216 L150 262 L146 ${hy - 30} Q170 ${hy - 20} 188 ${hy - 18} L188 238 Z M236 216 L250 262 L254 ${hy - 30} Q230 ${hy - 20} 212 ${hy - 18} L212 238 Z`} fill={trim} strokeWidth={4} />
      <path d="M149 300 H188 M212 300 H251 M148 334 H188 M212 334 H252" fill="none" stroke="#D9D6D0" strokeWidth={6} /></g>;
    default: return hem;
  }
}
/** Accessories worn on the torso (inside the torso-width transform). */
function TorsoAccessories({c}: {c: Look}) {
  const a = c.p.accessories, out: React.ReactNode[] = [];
  if (a.includes('backpack')) out.push(<g key="bp"><path d="M166 218 Q158 272 166 334 M234 218 Q242 272 234 334" fill="none" stroke={INK} strokeWidth={12} /><path d="M166 218 Q158 272 166 334 M234 218 Q242 272 234 334" fill="none" stroke="#6E5A4A" strokeWidth={7} /></g>);
  if (a.includes('necktie') && c.p.outfit.style !== 'business') out.push(<path key="tie" d="M192 228 L208 228 L205 244 L212 300 L200 318 L188 300 L195 244 Z" fill="#7E3A43" strokeWidth={3} />);
  if (a.includes('stethoscope')) out.push(<g key="st"><path d="M170 216 Q160 264 186 298 Q200 314 214 298 Q240 264 230 216" fill="none" stroke="#5A5F66" strokeWidth={5} /><circle cx={200} cy={316} r={8} fill="#C9CDD2" strokeWidth={2.5} /></g>);
  if (a.includes('id-lanyard')) out.push(<g key="id"><path d="M172 216 L196 292 M228 216 L204 292" fill="none" stroke="#2F6FB0" strokeWidth={4} /><rect x={186} y={290} width={28} height={38} rx={3} fill="#FFFFFF" strokeWidth={2.5} />
    <rect x={192} y={296} width={16} height={14} fill="#C8B68A" stroke="none" /><path d="M192 316 H208 M192 322 H204" fill="none" stroke="#8A8C90" strokeWidth={2} /></g>);
  return <>{out}</>;
}
/** Butterfly sleeves of the Filipiniana: in front of the torso, behind the head (the head is drawn after). */
const Butterfly = ({c}: {c: Look}) => c.p.outfit.style !== 'filipiniana' ? null : <g>
  <path d="M232 216 Q246 176 286 198 Q292 232 270 258 Q252 236 232 216 Z" fill={c.trim} strokeWidth={5} /><path d="M168 216 Q154 176 114 198 Q108 232 130 258 Q148 236 168 216 Z" fill={c.trim} strokeWidth={5} />
  <path d="M244 206 Q262 214 276 236 M156 206 Q138 214 124 236" fill="none" strokeWidth={2.5} opacity={.5} /></g>;

// ---------------------------------------------------------------- head (V4 cast face, extended)
// Hair front edges are the V4 shapes raised slightly (short fringe point, long fringe, curly circles) so that no hair
// touches the brows in any expression (checked on pixels by v53/tools/preview53.mjs clearance). The V4 cast itself is
// drawn by the unchanged M3 code and keeps the original shapes.
const HEAD_EDGE_150: Record<string, number> = {round: 92, oval: 76, square: 86, heart: 81};   // half width at y=150 (earrings)
function Head53({pose, c}: {pose: Pose; c: Look}) {
  const fc = pose.face, p = c.p, hs = p.hair.style, hc = c.hair;
  const d = (v: number, base: number) => v - base;
  const eyeRy = (p.eyes === 'sleepy' ? 7 : 17) * Math.max(.4, fc.eye / 16) * pose.blink;
  const k = Math.max(0, Math.min(1, (fc.mouth - 158) / 13)), happy = Math.max(0, fc.mouth - 171);
  const ends = 180 - 10 * k, ctrl = Math.min(205, 164 + 26 * k + happy * .6);
  const open = pose.mouth.speaking ? pose.mouth.open : fc.openMouth ? .6 : 0;
  const glasses = p.accessories.includes('glasses'), round = p.accessories.includes('round-glasses');
  const hat = p.accessories.find(a => ['cap', 'police-cap', 'hard-hat'].includes(a));
  const scaled = c.headScale !== 1 ? `translate(200,215) scale(${f(c.headScale)}) translate(-200,-215)` : undefined;
  return <g transform={`rotate(${f(pose.headTilt)},200,210)`}><g transform={scaled}>
    {hs === 'long' && <path d="M110 115 Q90 20 200 22 Q310 20 290 115 L300 245 L100 245 Z" fill={hc} strokeWidth="7" />}
    {hs === 'straight' && <path d="M106 124 Q96 30 200 28 Q304 30 294 124 L298 214 Q252 222 200 220 Q148 222 102 214 Z" fill={hc} strokeWidth="7" />}
    {p.head === 'square' ? <rect x="112" y="36" width="176" height="188" rx="40" fill={c.skin} strokeWidth="9" />
      : p.head === 'heart' ? <path d="M200 228 Q126 196 112 120 Q110 40 200 36 Q290 40 288 120 Q274 196 200 228 Z" fill={c.skin} strokeWidth="9" />
      : <ellipse cx="200" cy="130" rx={p.head === 'oval' ? 78 : 94} ry="94" fill={c.skin} strokeWidth="9" />}
    {p.age === 'child' && [152, 248].map(x => <ellipse key={x} cx={x} cy={162} rx={12} ry={7} fill="#E58A8A" opacity={.25} stroke="none" />)}
    {p.age === 'elderly' && <g fill="none" strokeWidth={2} opacity={.42}><path d="M168 64 Q200 58 232 64" /><path d="M150 112 l-8 -4 M150 122 l-9 0 M250 112 l8 -4 M250 122 l9 0" /><path d="M172 156 Q166 168 172 180 M228 156 Q234 168 228 180" /></g>}
    {hs === 'short' && <path d="M122 105 Q100 25 190 24 Q285 18 278 103 Q264 58 238 58 L198 66 L162 56 Q136 58 122 105 Z" fill={hc} strokeWidth="7" />}
    {hs === 'curly' && [-60, -30, 0, 30, 60].map(x => <circle key={x} cx={200 + x} cy={38 + Math.abs(x) * .1} r="25" fill={hc} strokeWidth="5" />)}
    {hs === 'long' && <path d="M108 110 Q90 22 200 22 Q310 22 292 110 Q270 56 200 48 Q130 56 108 110Z" fill={hc} strokeWidth="7" />}
    {hs === 'straight' && <path d="M110 120 Q100 28 200 26 Q300 28 290 120 Q284 82 264 64 Q232 54 200 56 Q168 54 136 64 Q116 82 110 120 Z" fill={hc} strokeWidth="7" />}
    {p.accessories.includes('earrings') && [-1, 1].map(s => <circle key={s} cx={200 + s * (HEAD_EDGE_150[p.head] - 2)} cy={152} r={5} fill="#E0B44C" strokeWidth={2} />)}
    {hat === 'cap' && <g><path d="M116 64 Q114 12 200 10 Q286 12 284 64 Z" fill="#B74444" strokeWidth={6} /><path d="M108 64 Q200 52 300 60 L312 66 Q200 58 104 68 Z" fill="#B74444" strokeWidth={5} /><circle cx={200} cy={12} r={5} fill="#B74444" strokeWidth={3} /></g>}
    {hat === 'police-cap' && <g><path d="M112 54 Q104 14 200 8 Q296 14 288 54 Z" fill="#2F3E5C" strokeWidth={6} /><path d="M118 50 H282 V62 H118 Z" fill={INK} strokeWidth={3} /><path d="M136 62 Q200 72 264 62 Z" fill={INK} strokeWidth={3} /><circle cx={200} cy={32} r={9} fill="#C9A25B" strokeWidth={2.5} /></g>}
    {hat === 'hard-hat' && <g><path d="M118 60 Q116 4 200 4 Q284 4 282 60 Z" fill="#F2C230" strokeWidth={6} /><path d="M200 8 V58" fill="none" strokeWidth={4} /><path d="M100 60 Q200 50 300 60 Q304 65 296 67 Q200 59 104 67 Q96 65 100 60 Z" fill="#F2C230" strokeWidth={4} /></g>}
    <g transform={faceXf(pose.yaw, 18)}>
      <path d={`M151 ${f(93 + d(fc.b0, 89))} Q168 ${f(Math.min(93 + d(fc.b0, 89), 93 + d(fc.b1, 89)) - 7)} 185 ${f(93 + d(fc.b1, 89))}`} fill="none" strokeWidth="5" />
      <path d={`M215 ${f(93 + d(fc.b2, 89))} Q232 ${f(Math.min(93 + d(fc.b2, 89), 93 + d(fc.b3, 92)) - 7)} 249 ${f(93 + d(fc.b3, 92))}`} fill="none" strokeWidth="5" />
      {[-1, 1].map(s => <g key={s} transform={`translate(${f(200 + s * 32 + pose.gaze.x * 3)},${f(120 + pose.gaze.y * 2)})`}>
        <ellipse cy="7" rx="11" ry={f(eyeRy)} fill={INK} />
        {p.presentation === 'female' && <path d={`M${s * 10} ${f(7 - eyeRy * .78)} l${s * 6} -3`} fill="none" strokeWidth={2.5} />}
        {glasses && <rect x="-26" y="-17" width="52" height="48" rx="10" fill="none" strokeWidth="4" />}
        {round && <circle cx="0" cy="7" r="24" fill="none" strokeWidth="4" />}
      </g>)}
      {(glasses || round) && <path d="M194 120 H206" strokeWidth="4" />}
      {open > 0 ? <ellipse cx="200" cy="174" rx="17" ry={f(4 + 12 * open)} fill="#702626" strokeWidth="4" />
        : <path d={`M${f(184 - 2 * k)} ${f(ends)} Q200 ${f(ctrl)} ${f(216 + 2 * k)} ${f(ends)}`} fill="none" strokeWidth="4" />}
    </g>
  </g></g>;
}

/** Custom character SVG in the M3 frame (400 x 600 drawing, 800 x 1200 texture). */
export function CustomSvg({pose, profile}: {pose: Pose; profile: Profile}) {
  const c = lookOf(profile), h = bodyOf(profile).height;
  const torso = `translate(200,0) scale(${f(c.torso)},1) translate(-200,0)`;
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">
    <g transform={`translate(200,556) scale(${f(h)}) translate(-200,-556)`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <g transform={bodyXf(pose)}>
        <g transform={squash(pose)}>
          <Limbs53 pose={pose} c={c} />
          <g transform={torso}><Lower c={c} /><path d={bodyPath(c)} fill={c.main} strokeWidth="7" /><path d="M245 305 L255 356 Q252 379 200 382 Z" fill="#000000" opacity="0.12" stroke="none" />
            <Clothes c={c} /><TorsoAccessories c={c} /><Butterfly c={c} /></g>
          <FrontHands53 pose={pose} c={c} />
        </g>
        <Head53 pose={pose} c={c} />
      </g>
    </g>
  </svg>;
}

export type CastEntry = {id: string; profile: AnyProfile};
/** One drawing entry point for every character kind. */
export function RigSvg53({pose, entry}: {pose: Pose; entry: CastEntry}) {
  if (entry.profile.kind === 'custom') return <CustomSvg pose={pose} profile={entry.profile} />;
  return <RigSvg pose={pose} character={entry.profile.kind === 'noa-original' ? 'noa' : entry.id} />;   // unchanged M3 / V4 drawing
}
export const svgMarkup = (pose: Pose, entry: CastEntry) => renderToStaticMarkup(<RigSvg53 pose={pose} entry={entry} />);

/** Same billboard + material as M3 RigBillboard (V4 NoaHybrid look), fed by RigSvg53. */
export function RigBillboard53({pose, entry}: {pose: Pose; entry: CastEntry}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800; c.height = 1200; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  const svg = useMemo(() => svgMarkup(pose, entry), [pose, entry]);
  useEffect(() => {
    const handle = delayRender('Drawing rigged character');
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    const ctx = canvas.getContext('2d');
    if (!ctx) {finish(); return;}
    const img = new Image();
    img.onload = () => {if (done) return; ctx.clearRect(0, 0, 800, 1200); ctx.drawImage(img, 0, 0, 800, 1200); texture.needsUpdate = true; finish();};
    img.onerror = () => {if (done) return; finish(); cancelRender(new Error('Unable to draw rig SVG'));};
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svg, canvas, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group>
    <mesh position={[0, .015, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .5, 1]}><circleGeometry args={[.38, 32]} /><meshBasicMaterial color="#151515" transparent opacity={.18} depthWrite={false} /></mesh>
    <mesh position={[0, .98, 0]} castShadow>
      <planeGeometry args={[1.6, 2.4]} />
      <meshStandardMaterial roughness={.8} metalness={0} emissive="#ffffff" emissiveMap={texture} emissiveIntensity={.48} map={texture} transparent alphaTest={.02} side={DoubleSide} toneMapped={false} />
    </mesh>
  </group>;
}
