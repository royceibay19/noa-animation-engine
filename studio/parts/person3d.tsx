// A character in real 3D: round head and body with the same drawn face and clothes wrapped on, tube limbs, shoes, and hair or hat in 3D.
// It moves with the same rig as the flat ones (lib/rig.ts). Arms and legs are always black, as in the other videos (the user's locked choice).
import React, {useEffect, useMemo} from 'react';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {BackSide, DoubleSide, CanvasTexture, SRGBColorSpace, LinearFilter, TubeGeometry, QuadraticBezierCurve3, Vector3, LatheGeometry, Vector2} from 'three';
import {parts3d} from '../lib/toon.ts';
import type {Who, Face, Arms} from '../lib/toon.ts';
import {pose} from '../lib/rig.ts';
import type {Key, How} from '../lib/rig.ts';
import {probeColour} from '../lib/probe.ts';
import type {V} from './base3d.tsx';
import {surface} from './places/kit3d.tsx';

export type Who3D = Extract<Who, 'migo' | 'ramon' | 'lupita' | 'kapitan' | 'nanay' | 'bunso' | 'lolo' | 'mateo' | 'rosa' | 'pepe' | 'marino' | 'kusinero' | 'bosun' | 'mira' | 'pilar' | 'dodong' | 'charm' | 'kapben'>;
const K = 2.13 / 600, INK = '#33190F', SKIN = '#FFF9EE', LIMB = '#141012';
/** A point of the 400 x 600 drawing, in the character's own space (feet on the floor at y = 0). */
const P = (px: number, py: number, z = 0): V => [(px - 200) * K, (587 - py) * K, z];
const HEAD = {cy: 178, rx: 108 * K, ry: 102 * K, rz: 98 * K};

/** A drawing turned into a texture; the frame is not taken until it is ready. */
function useDrawing(svgBody: string, box: [number, number, number, number]) {
  const [x0, y0, w, h] = box;
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * h / w); return c;}, [w, h]);
  const map = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  useEffect(() => {
    const handle = delayRender('3d drawing'), img = new Image();
    let done = false;
    const finish = () => {if (!done) {done = true; continueRender(handle);}};
    img.onload = () => {if (done) return; const x = canvas.getContext('2d')!; x.clearRect(0, 0, canvas.width, canvas.height); x.drawImage(img, 0, 0, canvas.width, canvas.height); map.needsUpdate = true; finish();};
    img.onerror = () => cancelRender(new Error('could not draw a 3D character'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="${x0} ${y0} ${w} ${h}">${svgBody}</svg>`);
    return () => {img.onload = null; img.onerror = null; finish();};
  }, [svgBody, canvas]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}
/** A soft solid ball or egg with an ink edge. */
function Egg({at, r, scale = [1, 1, 1], color, turn, edge = .011, glow = .22, rough = .65, metal = 0}: {at: V; r: number; scale?: V; color: string; turn?: V; edge?: number; glow?: number; rough?: number; metal?: number}) {
  return <group position={at} rotation={turn} scale={scale}>
    <mesh castShadow><sphereGeometry args={[r, 32, 24]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={rough} metalness={metal} toneMapped={false} /></mesh>
    {edge > 0 && <mesh><sphereGeometry args={[r + edge, 32, 24]} /><meshBasicMaterial color={INK} side={BackSide} /></mesh>}
  </group>;
}
/** A bendy limb from a through b to c. */
function Limb({a, b, c, r, color, edge = .008}: {a: V; b: V; c: V; r: number; color: string; edge?: number}) {
  const curve = new QuadraticBezierCurve3(new Vector3(...a), new Vector3(...b), new Vector3(...c));
  return <group>
    <mesh geometry={new TubeGeometry(curve, 20, r, 12)} castShadow><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.18} roughness={.7} toneMapped={false} /></mesh>
    {edge > 0 && <mesh geometry={new TubeGeometry(curve, 20, r + edge, 12)}><meshBasicMaterial color={INK} side={BackSide} /></mesh>}
  </group>;
}
/** A glossy blue drop standing clear of the face, sliding a little, so it is never cut off by the round head or the hair. */
function Teardrop({at, size, turn, slide}: {at: V; size: number; turn: number; slide: number}) {
  const g = useMemo(() => new LatheGeometry([[0, -38], [8, -36.5], [12.5, -31], [13, -25], [10, -18], [4.5, -8], [0, 0]].map(([r, y]) => new Vector2(r * K, y * K)), 24), []);
  const s = size * 1.5, a = -turn * Math.PI / 180, run = slide * 18 * K;
  return <group position={[at[0] + Math.sin(a) * run, at[1] - Math.cos(a) * run, at[2]]} rotation={[0, 0, a]} scale={s}>
    <mesh geometry={g}><meshStandardMaterial color="#59C2FF" emissive="#2A8AD8" emissiveIntensity={.65} roughness={.12} toneMapped={false} /></mesh>
    <mesh geometry={g} position={[0, 1.6 * K, -.004]} scale={[1.28, 1.1, 1.1]}><meshBasicMaterial color={INK} side={BackSide} /></mesh>
    <mesh position={[-4.5 * K, -26 * K, 13 * K]} scale={[1, 1.7, .5]}><sphereGeometry args={[3 * K, 12, 10]} /><meshBasicMaterial color="#FFFFFF" toneMapped={false} /></mesh>
  </group>;
}
/** Body half-width (drawing units) at drawing height py. */
const BODY: [number, number][] = [[268, 0], [272, 28], [280, 45], [295, 58], [320, 66], [350, 68], [410, 68], [430, 63], [443, 50], [450, 30], [453, 0]];
const wide = (py: number) => {
  if (py <= BODY[0][0]) return BODY[1][1];
  const i = BODY.findIndex(([y]) => y >= py);
  if (i < 0) return 66;
  const [y0, r0] = BODY[i - 1] ?? BODY[0], [y1, r1] = BODY[i];
  return r0 + (r1 - r0) * (py - y0) / Math.max(1, y1 - y0);
};
const DEPTH = .82;

function Hair({who, t}: {who: Who3D; t: number}) {
  const cap = (color: string, open: number, grow = 1.05, tip = -.42) => <group rotation={[tip, 0, 0]} scale={[HEAD.rx * grow, HEAD.ry * grow, HEAD.rz * grow]}>
    <mesh castShadow><sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI * open]} /><meshStandardMaterial color={color} roughness={.55} side={DoubleSide} /></mesh></group>;
  const spike = (a: number, b: number, len: number, color: string, i: number) => {
    const dir = new Vector3(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)).normalize();
    const base = new Vector3(dir.x * HEAD.rx * .94, dir.y * HEAD.ry * .94, dir.z * HEAD.rz * .94);
    const at = base.clone().addScaledVector(dir, len / 2);
    const up = new Vector3(0, 1, 0), axis = new Vector3().crossVectors(up, dir).normalize(), angle = up.angleTo(dir);
    return <mesh key={i} position={at} onUpdate={m => m.quaternion.setFromAxisAngle(axis, angle)} castShadow><coneGeometry args={[len * .34, len, 10]} /><meshStandardMaterial color={color} roughness={.55} /></mesh>;
  };
  if (who === 'migo') return <>{cap('#241612', .42)}{[[-1.05, -.1], [-.7, .1], [-.35, -.15], [0, .15], [.36, -.05], [.72, .12], [1.08, -.15], [-.5, -.6], [.25, -.65], [-.18, .5], [.5, .45]]
    .map(([a, b], i) => spike(a, b, (44 + (i % 3) * 14) * K, '#241612', i))}</>;
  const ball = (x: number, y: number, z: number, r: number, color: string, scale: V = [1, 1, 1], key?: number) => <Egg key={key} at={[x * K, y * K, z]} r={r * K} scale={scale} color={color} edge={.006} glow={.08} />;
  const brim = (y: number, r: number, color: string, tall = .1) => <Egg at={[0, y, 0]} r={r * K} scale={[1, tall, .8]} color={color} glow={.08} />;
  if (who === 'nanay') return <>{cap('#24160F', .48, 1.06, -.48)}{ball(0, 96, -.16, 46, '#24160F')}
    <mesh position={[0, HEAD.ry * .62, .02]} rotation={[Math.PI / 2 - .35, 0, 0]} scale={[HEAD.rx * .92, HEAD.rz * .96, HEAD.ry]}><torusGeometry args={[1, .075, 10, 48]} /><meshStandardMaterial color="#F6C440" /></mesh></>;
  if (who === 'mira') return <>{cap('#1D130F', .5, 1.06, -.5)}{ball(108, 30, -.24, 30, '#1D130F')}{ball(132, -16, -.22, 40, '#1D130F', [.8, 1.3, .9])}{ball(106, 34, -.16, 15, '#F6C440')}</>;
  if (who === 'pilar') return <>{cap('#C9CCD4', .42)}{ball(0, 108, -.1, 42, '#C9CCD4')}{[-1, 1].map(k => <group key={k}>{ball(k * 98, -10, -.05, 26, '#C9CCD4', [.7, 1.2, 1])}</group>)}</>;
  if (who === 'dodong') return <>{cap('#2E5AA8', .36, 1.09, -.3)}{ball(0, 66, HEAD.rz * .86, 54, '#24488A', [1.2, .18, .8])}{ball(0, 112, -.05, 11, '#F6C440')}</>;
  if (who === 'charm') return <>{cap('#4A2414', .5, 1.07, -.52)}{[-1, 1].map(k => <group key={k}>{ball(k * 100, -30, -.08, 36, '#4A2414', [.8, 1.6, 1])}{ball(k * 108, -44, .07, 9, '#F2C14E')}</group>)}</>;
  if (who === 'kapben') return <>{cap('#3A3636', .38)}{[-1, 1].map(k => <group key={k}>{ball(k * 98, 10, -.02, 18, '#B8BCC4', [.6, 1.4, 1])}</group>)}</>;
  if (who === 'bunso') return <>{cap('#1C1210', .42)}{spike(0, .1, 46 * K, '#1C1210', 0)}{spike(.4, .25, 34 * K, '#1C1210', 1)}</>;
  if (who === 'lolo') return <>{[-1, 1].map(k => <group key={k}>{ball(k * 96, 12, -.04, 34, '#E4E6EC', [.7, 1.2, 1])}{ball(k * 82, 52, -.1, 28, '#E4E6EC')}</group>)}{ball(0, 40, -.28, 46, '#E4E6EC', [1.4, 1, .7])}</>;
  if (who === 'rosa') return <>{cap('#20130D', .5, 1.06, -.5)}{ball(70, 40, -.2, 56, '#20130D')}{ball(88, 66, .25, 26, '#E8303A', [1, 1, .6])}{ball(88, 66, .31, 9, '#F6C440')}</>;
  if (who === 'mateo') return <group position={[0, HEAD.ry * .72, 0]} rotation={[-.12, 0, 0]}>{brim(.02, 190, '#E0B860', .09)}
    <mesh position={[0, .18, 0]} castShadow><cylinderGeometry args={[54 * K, 90 * K, .32, 32]} /><meshStandardMaterial color="#E8C470" roughness={.9} /></mesh>
    <mesh position={[0, .09, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[84 * K, 9 * K, 10, 40]} /><meshStandardMaterial color="#C8323E" /></mesh></group>;
  if (who === 'pepe') return <>{cap('#5A6A8A', .36, 1.09, -.3)}{ball(0, 60, HEAD.rz * .86, 50, '#4A5A78', [1.2, .2, .8])}{ball(0, 110, -.05, 11, '#4A5A78')}</>;
  if (who === 'marino') return <>{cap('#B8302A', .4, 1.07, -.4)}{ball(-112, 26, -.08, 18, '#B8302A')}<Limb a={[-112 * K, 26 * K, -.08]} b={[-150 * K, 0, -.1]} c={[-138 * K, -40 * K, -.05]} r={9 * K} color="#B8302A" /></>;
  if (who === 'kusinero') return <group position={[0, HEAD.ry * .78, -.02]}>
    <mesh position={[0, .08, 0]} castShadow><cylinderGeometry args={[72 * K, 68 * K, .18, 32]} /><meshStandardMaterial color="#F4F1E8" roughness={.8} /></mesh>
    {[-52, 0, 52].map((x, i) => ball(x, 66 + (i === 1 ? 16 : 0), 0, 50, '#FBF8F0', [1, .9, 1], i))}</group>;
  if (who === 'bosun') return <>{cap('#6A4426', .37, 1.08, -.34)}{brim(HEAD.ry * .66, 122, '#5A3820', .08)}</>;
  if (who === 'ramon') return <>{cap('#1C1412', .4)}<Egg at={[14 * K, HEAD.ry * .92, HEAD.rz * .3]} r={30 * K} scale={[1.5, .6, 1]} color="#1C1412" edge={0} glow={.05} /></>;
  if (who === 'lupita') return <>
    {cap('#2A1610', .5, 1.06, -.5)}
    {[-1, 1].map(s => <group key={s}>
      {Array.from({length: 6}, (_, k) => <Egg key={k} at={[s * (118 + k * 3) * K, -(4 + k * 30) * K + Math.sin(t * 3 + k * .6 + s) * .006 * k, -.02 + k * .018]} r={(25 - k * 1.8) * K} scale={[1, 1.15, .9]} color="#2A1610" edge={.006} glow={.05} />)}
      <Egg at={[s * 137 * K, -184 * K, .085]} r={19 * K} scale={[1.4, .7, 1]} color="#D4487E" />
      <Egg at={[s * 138 * K, -205 * K, .09]} r={12 * K} scale={[1, 1.7, 1]} color="#2A1610" edge={0} glow={.05} />
    </group>)}
  </>;
  // the captain's hat: a wide turned-up brim, a tall crown, a band, a badge and a feather
  return <group position={[0, HEAD.ry * .74, -.01]} rotation={[-.1, 0, 0]}>
    <Egg at={[0, .02, 0]} r={166 * K} scale={[1, .11, .72]} color="#43291A" glow={.08} />
    <Egg at={[0, .09, -.01]} r={88 * K} scale={[1, .86, .86]} color="#53331F" glow={.08} />
    <mesh position={[0, .08, -.01]} rotation={[Math.PI / 2, 0, 0]} scale={[1, .86, 1]}><torusGeometry args={[86 * K, 7 * K, 10, 40]} /><meshStandardMaterial color="#E8AE45" metalness={.6} roughness={.35} /></mesh>
    <Egg at={[0, .12, 80 * K]} r={15 * K} color="#F2C14E" metal={.6} rough={.3} />
    <Limb a={[52 * K, .14, .2]} b={[130 * K, .5, .1]} c={[178 * K, .34, -.05]} r={13 * K} color="#C8323E" />
  </group>;
}

export function Person3D({who, at, size = 1, t, turn = 0, keys, walk, sit, shake, seed, face = 'happy', arms = 'rest', talk, hop = 0}:
  {who: Who3D; at: V; size?: number; t: number; turn?: number; keys?: Key[]; face?: Face; arms?: Arms; talk?: number; hop?: number} & How) {
  const p = pose(keys ?? [{at: 0, face, arms}], t, {walk, sit, shake, seed});
  const art = parts3d(who, p, talk);
  const probe = probeColour();
  // the face: beard or stubble first, so the mouth is drawn on top of it
  const glasses = '<g transform="translate(0 14)" fill="none" stroke="#7A3A2A" stroke-width="7"><circle cx="158" cy="178" r="40"/><circle cx="244" cy="178" r="40"/><path d="M198 174 q3 -8 6 0"/></g>';
  const moustache = '<path d="M200 226 Q176 210 146 230 Q132 242 122 228 Q134 258 166 250 Q188 246 200 236 Q212 246 236 250 Q266 258 278 228 Q268 242 254 230 Q224 210 200 226 Z" fill="#2A1A10"/>';
  const over = who === 'lolo' || who === 'pilar' ? glasses : who === 'mateo' || who === 'bosun' || who === 'kapben' ? moustache : '';
  const under = who === 'kapitan' ? '<path d="M112 206 Q120 292 200 300 Q280 292 288 206 Q262 256 236 250 Q200 232 164 250 Q138 256 112 206 Z" fill="#5A3A22" stroke="#33190F" stroke-width="7"/>'
    : who === 'ramon' ? [[152, 258], [168, 268], [186, 273], [214, 273], [232, 268], [248, 258]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#5A4038"/>`).join('') : '';
  const faceMap = useDrawing(under + art.face + over, [92, 76, 216, 232]);
  // marks that fly off the face (question mark, sweat drops, action lines) stay beside the head
  const emoteMap = useDrawing(`<defs><mask id="out"><rect x="0" y="0" width="400" height="400" fill="#fff"/><ellipse cx="200" cy="178" rx="110" ry="104" fill="#000"/></mask></defs><g mask="url(#out)">${art.face}</g>`, [0, 0, 400, 400]);
  const overMap = useDrawing(art.over, [106, 268, 188, 202]);
  const faceG = useMemo(() => surface(36, 36, (u, v) => {
    const px = 92 + u * 216, py = 76 + (1 - v) * 232, x = (px - 200) * K, y = (HEAD.cy - py) * K;
    const z = HEAD.rz * Math.sqrt(Math.max(.04, 1 - (x / HEAD.rx) ** 2 - (y / HEAD.ry) ** 2));
    return [x, y, z + .006];
  }), []);
  const overG = useMemo(() => surface(30, 30, (u, v) => {
    const px = 106 + u * 188, py = 268 + (1 - v) * 202, w = wide(Math.min(py, 440)), x = px - 200;
    const z = Math.sqrt(Math.max(0, w * w - x * x)) * DEPTH + (py > 420 ? 6 : 0);
    return P(px, py, z * K + .007);
  }), []);
  const bodyG = useMemo(() => new LatheGeometry([...BODY].reverse().map(([py, r]) => new Vector2(r * K, (587 - py) * K)), 40), []);
  const lean = -p.lean * Math.PI / 180, tilt = -p.tilt * Math.PI / 180, bob = -p.bob * K;
  const leg = (i: number) => {
    const s = i ? 1 : -1, [fx, fy] = p.feet[i], [kx, ky] = p.knees[i];
    return <group key={i}>
      <Limb a={P(200 + s * 26, 440 + p.bob)} b={P(kx, ky, sit ? .2 : .035)} c={P(fx, fy - 8, .01)} r={8.5 * K} color={LIMB} edge={0} />
      <Egg at={P(fx + s * 12, fy - 2, .05)} r={22 * K} scale={[1.25, .62, 1.55]} turn={[0, s * .35, 0]} color={art.slipper} />
    </group>;
  };
  const armAt = (i: number) => {
    const s = i ? 1 : -1, from = P(200 + s * 52, 312, .01), elbow = P(...(i ? p.re : p.le), .09), hand = P(...(i ? p.rh : p.lh), .17);
    const mid = from.map((v, j) => v + (elbow[j] - v) * .55) as V;
    return <group key={i}>
      <Limb a={from} b={elbow} c={hand} r={8.5 * K} color={LIMB} edge={0} />
      <Limb a={from} b={from.map((v, j) => (v + mid[j]) / 2) as V} c={mid} r={17 * K} color={art.torso} />
      <Egg at={hand} r={17 * K} color={SKIN} />
      <Egg at={[hand[0] - s * 12 * K, hand[1] + 11 * K, hand[2] + .01]} r={8 * K} color={SKIN} edge={.006} />
    </group>;
  };
  return <group position={[at[0], at[1] + hop, at[2]]} rotation={[0, turn, 0]} scale={size}>
    <mesh position={[0, .014, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .62, 1]}><circleGeometry args={[.42, 32]} /><meshBasicMaterial color="#000" transparent opacity={.34} depthWrite={false} /></mesh>
    <group rotation={[0, 0, lean]}>
      {leg(0)}{leg(1)}
      <group position={[0, bob, 0]}>
        {/* shorts, then the body over them */}
        <Egg at={P(200, 440)} r={60 * K} scale={[1, .6, DEPTH]} color={art.shorts} />
        {[-1, 1].map(s => <Limb key={s} a={P(200 + s * 24, 444)} b={P(200 + s * 27, 458)} c={P(200 + s * 30, 470)} r={21 * K} color={art.shorts} />)}
        {who === 'lupita' && <mesh position={P(200, 428)} scale={[1, 1, DEPTH]} castShadow><cylinderGeometry args={[60 * K, 100 * K, 72 * K, 36, 1, true]} /><meshStandardMaterial color="#C8323E" side={DoubleSide} roughness={.7} /></mesh>}
        <group scale={[1, 1, DEPTH]}>
          <mesh geometry={bodyG} castShadow><meshStandardMaterial color={art.torso} emissive={art.torso} emissiveIntensity={.14} roughness={.7} toneMapped={false} /></mesh>
          <mesh geometry={bodyG} position={[0, -.001, 0]} scale={[1.07, 1.012, 1.07]}><meshBasicMaterial color={INK} side={BackSide} /></mesh>
        </group>
        <mesh geometry={overG}><meshBasicMaterial map={overMap} transparent alphaTest={.4} side={DoubleSide} toneMapped={false} /></mesh>
        {armAt(0)}{armAt(1)}
        <group position={P(200, 280)} rotation={[0, 0, tilt]}>
          <group position={[0, (280 - HEAD.cy) * K, .02]} scale={[1 / p.stretch, p.stretch, 1]}>
            <Egg at={[0, 0, 0]} r={1} scale={[HEAD.rx, HEAD.ry, HEAD.rz]} color={probe ?? SKIN} edge={0} glow={probe ? 1 : .34} />
            <mesh scale={[HEAD.rx + .013, HEAD.ry + .013, HEAD.rz + .013]}><sphereGeometry args={[1, 32, 24]} /><meshBasicMaterial color={INK} side={BackSide} /></mesh>
            {!probe && <mesh geometry={faceG}><meshBasicMaterial map={faceMap} transparent alphaTest={.35} side={DoubleSide} toneMapped={false} /></mesh>}
            {!probe && <mesh position={[0, (HEAD.cy - 200) * K, HEAD.rz * .5]}><planeGeometry args={[400 * K, 400 * K]} /><meshBasicMaterial map={emoteMap} transparent alphaTest={.35} side={DoubleSide} toneMapped={false} /></mesh>}
            <Hair who={who} t={t} />
            {!probe && art.tears.map(([px, py, size, turn], i) => <Teardrop key={i} at={[(px - 200) * K, (HEAD.cy - py) * K, HEAD.rz * 1.05 + .02]} size={size} turn={turn} slide={(t * 1.3 + i * .37) % 1} />)}
          </group>
        </group>
      </group>
    </group>
  </group>;
}
