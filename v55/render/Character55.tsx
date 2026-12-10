// V5.5 character drawing entry point.
//   front view (and every Noa / V4-cast pose)  -> the APPROVED drawings, unchanged (V5.3 CustomSvg / M3 RigSvg)
//   three-quarter / profile / back (custom characters with turn artwork, pose.view.kind) -> TurnSvg below.
// TurnSvg is DRAFT ARTWORK, NOT APPROVED: generated from the same profile (skin, hair, outfit, accessories), same flat
// ink style, never a mirrored front drawing. Asymmetric details are never mirrored: front-only details (badges, name
// plates, pockets, lanyard card, buttons) compress toward the side they are on and disappear in the back view; the
// watch stays on rig 'L' = the character's anatomical right wrist (as approved in V5.3).
import React, {useEffect, useMemo} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide} from 'three';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {RigSvg} from '../../m3/render/RigSvg';
import {CustomSvg, lookOf, Sleeve, Watch, Lower, Clothes, TorsoAccessories, Butterfly, bodyPath, hemY, INK, HEAD_EDGE_150} from './Character55base';
import type {Look, CastEntry} from './Character55base';
import type {Pose} from '../rig/performer55.ts';
import type {Limb} from '../../m3/rig/skeleton.ts';
import {bodyOf} from '../../v53/characters/schema.ts';
import type {Profile} from '../../v53/characters/schema.ts';

const f = (n: number) => +n.toFixed(2);
const curve = (l: {root: {x: number; y: number}; ctrl: {x: number; y: number}; end: {x: number; y: number}}) => `M${f(l.root.x)} ${f(l.root.y)} Q${f(l.ctrl.x)} ${f(l.ctrl.y)} ${f(l.end.x)} ${f(l.end.y)}`;
const bodyXf = (pose: Pose) => `translate(${f(pose.xf.dx)},${f(pose.xf.dy)}) rotate(${f(pose.xf.lean)},200,550)`;
export const TURN_ART_STATUS = 'DRAFT - pending the project owner\'s visual approval';

function Leg({pose, s, c}: {pose: Pose; s: 'L' | 'R'; c: Look}) {
  const l = pose.legs[s], th = pose.view.theta, sn = Math.sin(th), cs = Math.abs(Math.cos(th));
  const out = Math.sign(l.root.x - 200) || (s === 'L' ? -1 : 1), toe = Math.sign(sn) || 1;
  const cx = l.end.x + out * 7 * cs + toe * 10 * Math.abs(sn);   // toes outward in the front view, toward the facing side in profile
  return <g><path d={curve(l)} fill="none" stroke={INK} strokeWidth={c.build.limb} strokeLinecap="round" />
    <ellipse cx={f(cx)} cy={f(l.end.y + 2)} rx={f(15 + 3 * Math.abs(sn))} ry={6} fill={INK} /></g>;
}
function Arm({pose, s, c, front}: {pose: Pose; s: 'L' | 'R'; c: Look; front?: boolean}) {
  const a: Limb = pose.arms[s], fore = {...a, root: a.joint};
  return <g>
    {front ? <path d={`M${f(a.joint.x)} ${f(a.joint.y)} L${f(a.end.x)} ${f(a.end.y)}`} stroke={INK} strokeWidth={c.build.limb} strokeLinecap="round" />
      : <path d={curve(a)} fill="none" stroke={INK} strokeWidth={c.build.limb} strokeLinecap="round" />}
    {c.long && <Sleeve a={front ? {...fore, joint: a.joint} : a} c={c} />}
    {c.p.accessories.includes('watch') && s === 'L' && <Watch a={a} />}
    <circle cx={f(a.end.x)} cy={f(a.end.y)} r={c.build.hand} fill={INK} />
  </g>;
}

/** Back of the torso: plain garment, collar, hem; backpack body when worn. No front details, no text. */
function BackDetails({c}: {c: Look}) {
  const hy = hemY(c), a = c.p.accessories;
  return <g>
    <path d="M172 214 Q200 226 228 214" fill="none" strokeWidth={6} />
    {c.p.outfit.style === 'hoodie' && <path d="M160 222 Q200 262 240 222" fill={c.trim} strokeWidth={5} />}
    {c.p.outfit.style === 'police-uniform' && <path d={`M141 ${hy - 26} Q200 ${hy - 8} 259 ${hy - 26}`} fill="none" stroke={INK} strokeWidth={11} />}
    <path d={`M149 ${hy - 22} Q200 ${hy - 4} 251 ${hy - 22}`} fill="none" strokeWidth={2.5} strokeDasharray="7 5" />
    {a.includes('backpack') && <g><rect x={162} y={236} width={76} height={98} rx={18} fill="#6E5A4A" strokeWidth={6} /><path d="M172 268 H228" fill="none" strokeWidth={4} /></g>}
  </g>;
}

function HeadTurn({pose, c}: {pose: Pose; c: Look}) {
  const p = c.p, th = pose.view.theta, back = pose.view.kind === 'back', sn = Math.sin(th), sg = Math.sign(sn) || 1, as = Math.abs(sn);
  const fc = pose.face, hs = p.hair.style, hc = c.hair;
  const scaled = c.headScale !== 1 ? `translate(200,215) scale(${f(c.headScale)}) translate(-200,-215)` : undefined;
  const rx = p.head === 'oval' ? 78 : 94;
  const shape = p.head === 'square' ? <rect x="112" y="36" width="176" height="188" rx="40" fill={c.skin} strokeWidth="9" />
    : p.head === 'heart' ? <path d="M200 228 Q126 196 112 120 Q110 40 200 36 Q290 40 288 120 Q274 196 200 228 Z" fill={c.skin} strokeWidth="9" />
    : <ellipse cx="200" cy="130" rx={rx} ry="94" fill={c.skin} strokeWidth="9" />;
  const hat = p.accessories.find(x => ['cap', 'police-cap', 'hard-hat'].includes(x));
  const hatEl = hat === 'cap' ? <g><path d="M116 64 Q114 12 200 10 Q286 12 284 64 Z" fill="#B74444" strokeWidth={6} />{!back && <path d={`M${f(200 + sg * 20 * as - 92)} 64 Q200 52 ${f(200 + sg * 20 * as + 100)} 60 L${f(212 + sg * 30 * as + 100)} 66 Q200 58 ${f(200 + sg * 20 * as - 96)} 68 Z`} fill="#B74444" strokeWidth={5} />}</g>
    : hat === 'police-cap' ? <g><path d="M112 54 Q104 14 200 8 Q296 14 288 54 Z" fill="#2F3E5C" strokeWidth={6} /><path d="M118 50 H282 V62 H118 Z" fill={INK} strokeWidth={3} />{!back && <circle cx={f(200 + sn * 40)} cy={32} r={9} fill="#C9A25B" strokeWidth={2.5} />}</g>
    : hat === 'hard-hat' ? <g><path d="M118 60 Q116 4 200 4 Q284 4 282 60 Z" fill="#F2C230" strokeWidth={6} /><path d="M100 60 Q200 50 300 60 Q304 65 296 67 Q200 59 104 67 Q96 65 100 60 Z" fill="#F2C230" strokeWidth={4} /></g> : null;
  if (back) {
    // back of the head: the hair covers it (bald: skin), ears at the sides; no face
    const cap = hs === 'bald' ? null : hs === 'curly' ? <g>{[-60, -30, 0, 30, 60].map(x => <circle key={x} cx={200 + x} cy={70 + Math.abs(x) * .3} r="34" fill={hc} strokeWidth="5" />)}<ellipse cx="200" cy="120" rx={rx - 8} ry="70" fill={hc} stroke="none" /></g>
      : <path d={hs === 'long' || hs === 'straight' ? 'M104 118 Q92 22 200 22 Q308 22 296 118 L300 245 Q200 258 100 245 Z' : 'M110 140 Q100 30 200 28 Q300 30 290 140 Q284 186 200 192 Q116 186 110 140 Z'} fill={hc} strokeWidth="7" />;
    return <g transform={`rotate(${f(pose.headTilt)},200,210)`}><g transform={scaled}>
      {[-1, 1].map(s => <ellipse key={s} cx={200 + s * (rx + 4)} cy={136} rx={9} ry={14} fill={c.skin} strokeWidth={5} />)}
      {shape}{cap}{hatEl}
    </g></g>;
  }
  // three-quarter / profile: features slide toward the facing side and narrow; the far eye hides in profile
  const fx = `translate(${f(200 + sn * 38)},0) scale(${f(1 - .45 * as)},1) translate(-200,0)`;
  const eyeRy = (p.eyes === 'sleepy' ? 7 : 17) * Math.max(.4, fc.eye / 16) * pose.blink;
  const k = Math.max(0, Math.min(1, (fc.mouth - 158) / 13)), happy = Math.max(0, fc.mouth - 171);
  const ends = 180 - 10 * k, ctrl = Math.min(205, 164 + 26 * k + happy * .6), open = pose.mouth.speaking ? pose.mouth.open : fc.openMouth ? .6 : 0;
  const d = (v: number, base: number) => v - base;
  const glasses = p.accessories.includes('glasses'), round = p.accessories.includes('round-glasses');
  const edge = HEAD_EDGE_150[p.head] ?? 92;
  return <g transform={`rotate(${f(pose.headTilt)},200,210)`}><g transform={scaled}>
    {(hs === 'long' || hs === 'straight') && <path d={`M${f(106 - sn * 16)} 120 Q96 24 200 24 Q304 24 ${f(294 - sn * 16)} 120 L${f(298 - sn * 30)} ${hs === 'long' ? 245 : 214} L${f(102 - sn * 30)} ${hs === 'long' ? 245 : 214} Z`} fill={hc} strokeWidth="7" />}
    <ellipse cx={f(200 - sg * (rx - 30) * as)} cy={138} rx={9} ry={14} fill={c.skin} strokeWidth={5} opacity={as > .45 ? 1 : 0} />
    {shape}
    {as > .45 && <path d={`M${f(200 + sg * (edge + 4))} 124 q${f(sg * 11)} 10 ${f(-sg * 1)} 20`} fill={c.skin} strokeWidth={5} />}
    {hs === 'short' && <path d={`M${f(122 + sn * 10)} 105 Q100 25 190 24 Q285 18 ${f(278 + sn * 6)} 103 Q264 58 238 58 L${f(198 + sn * 20)} 66 L162 56 Q136 58 ${f(122 + sn * 10)} 105 Z`} fill={hc} strokeWidth="7" />}
    {hs === 'curly' && [-60, -30, 0, 30, 60].map(x => <circle key={x} cx={f(200 + x - sn * 10)} cy={38 + Math.abs(x) * .1} r="25" fill={hc} strokeWidth="5" />)}
    {(hs === 'long' || hs === 'straight') && <path d={`M108 112 Q92 24 200 24 Q308 24 292 112 Q270 56 ${f(200 + sn * 24)} 50 Q130 56 108 112Z`} fill={hc} strokeWidth="7" />}
    {p.accessories.includes('earrings') && <circle cx={f(200 - sg * (rx - 30) * as)} cy={156} r={5} fill="#E0B44C" strokeWidth={2} opacity={as > .45 ? 1 : 0} />}
    {hatEl}
    <g transform={fx}>
      {[-1, 1].map(s => {const far = s * sg < 0, hide = far && as > .8; return hide ? null : <g key={s}>
        <path d={s < 0 ? `M151 ${f(93 + d(fc.b0, 89))} Q168 ${f(Math.min(93 + d(fc.b0, 89), 93 + d(fc.b1, 89)) - 7)} 185 ${f(93 + d(fc.b1, 89))}` : `M215 ${f(93 + d(fc.b2, 89))} Q232 ${f(Math.min(93 + d(fc.b2, 89), 93 + d(fc.b3, 92)) - 7)} 249 ${f(93 + d(fc.b3, 92))}`} fill="none" strokeWidth="5" />
        <g transform={`translate(${f(200 + s * 32 + pose.gaze.x * 3)},${f(120 + pose.gaze.y * 2)})`}>
          <ellipse cy="7" rx="11" ry={f(eyeRy)} fill={INK} />
          {p.presentation === 'female' && <path d={`M${s * 10} ${f(7 - eyeRy * .78)} l${s * 6} -3`} fill="none" strokeWidth={2.5} />}
          {glasses && <rect x="-26" y="-17" width="52" height="48" rx="10" fill="none" strokeWidth="4" />}
          {round && <circle cx="0" cy="7" r="24" fill="none" strokeWidth="4" />}
        </g></g>;})}
      {(glasses || round) && as <= .8 && <path d="M194 120 H206" strokeWidth="4" />}
      {open > 0 ? <ellipse cx="200" cy="174" rx="17" ry={f(4 + 12 * open)} fill="#702626" strokeWidth="4" />
        : <path d={`M${f(184 - 2 * k)} ${f(ends)} Q200 ${f(ctrl)} ${f(216 + 2 * k)} ${f(ends)}`} fill="none" strokeWidth="4" />}
    </g>
    {(glasses || round) && as > .8 && <path d={`M${f(200 + sg * 20)} 122 L${f(200 - sg * 40)} 130`} fill="none" strokeWidth={4} />}
  </g></g>;
}

/** DRAFT turn artwork (three-quarter / profile / back) for a custom profile. */
export function TurnSvg({pose, profile}: {pose: Pose; profile: Profile}) {
  const c = lookOf(profile), h = bodyOf(profile).height, v = pose.view, th = v.theta;
  const cs = Math.cos(th), sn = Math.sin(th), back = v.kind === 'back', acs = Math.abs(cs);
  const wT = .6 + .4 * acs, shift = back ? 0 : sn * 8;
  const torso = `translate(${f(200 + shift)},0) scale(${f(c.torso * wT)},1) translate(-200,0)`;
  // front-only details compress toward the side they sit on (never mirrored) and slide toward the facing side
  const detail = `translate(${f(200 + sn * 26 * (1 - acs))},0) scale(${f(Math.max(.34, acs / wT))},1) translate(-200,0)`;
  const sides = (['L', 'R'] as const), far = sides.filter(s => !v.near[s]), near = sides.filter(s => v.near[s]);
  const order = far.length ? [...far, ...near] : sides;   // both near (three-quarter front): either order
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">
    <g transform={`translate(200,556) scale(${f(h)}) translate(-200,-556)`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <g transform={bodyXf(pose)}>
        {far.map(s => <g key={'f' + s}><Leg pose={pose} s={s} c={c} /><Arm pose={pose} s={s} c={c} /></g>)}
        {!far.length && order.map(s => <Leg key={'l' + s} pose={pose} s={s} c={c} />)}
        {!far.length && order.map(s => <Arm key={'a' + s} pose={pose} s={s} c={c} />)}
        <g transform={torso}><Lower c={c} /><path d={bodyPath(c)} fill={c.main} strokeWidth="7" />
          {!back && <path d="M245 305 L255 356 Q252 379 200 382 Z" fill="#000000" opacity="0.12" stroke="none" />}
          {back ? <BackDetails c={c} /> : <g transform={detail}><Clothes c={c} /><TorsoAccessories c={c} /><Butterfly c={c} /></g>}
        </g>
        {far.length > 0 && near.map(s => <g key={'n' + s}><Leg pose={pose} s={s} c={c} /><Arm pose={pose} s={s} c={c} /></g>)}
        {!far.length && sides.filter(s => pose.handFront[s]).map(s => <Arm key={'h' + s} pose={pose} s={s} c={c} front />)}
        <HeadTurn pose={pose} c={c} />
      </g>
    </g>
  </svg>;
}

/** One drawing entry point for every character kind (V5.5). */
export function RigSvg55({pose, entry}: {pose: Pose; entry: CastEntry}) {
  if (entry.profile.kind === 'custom') return pose.view?.turn && pose.view.kind !== 'front' ? <TurnSvg pose={pose} profile={entry.profile} /> : <CustomSvg pose={pose} profile={entry.profile} />;
  return <RigSvg pose={pose as never} character={entry.profile.kind === 'noa-original' ? 'noa' : entry.id} />;   // unchanged M3 / V4 drawing (front-only)
}
export const svgMarkup55 = (pose: Pose, entry: CastEntry) => renderToStaticMarkup(<RigSvg55 pose={pose} entry={entry} />);

/** Same billboard + material as V5.3 RigBillboard53, fed by RigSvg55. */
export function RigBillboard55({pose, entry}: {pose: Pose; entry: CastEntry}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800; c.height = 1200; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  const svg = useMemo(() => svgMarkup55(pose, entry), [pose, entry]);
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
