// Aling Nena's tindahan up close, from the user's reference picture: wooden posts and shelves, jars of
// wrapped candy, hanging packets, cans and bottles, hand-written signs, a hanging scale and the street beside it.
import React, {useMemo} from 'react';
import {CanvasTexture, DoubleSide, LatheGeometry, PlaneGeometry, SRGBColorSpace, Vector2, BufferAttribute} from 'three';
import {Box, Rod} from '../v58-bananacue/kit.tsx';
import type {V} from '../v58-bananacue/kit.tsx';
import {Board} from '../v58-bananacue/banana.tsx';

function label(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const write = (x: CanvasRenderingContext2D, text: string, cx: number, cy: number, size: number, color: string, max: number, font = 'Arial Black, Arial') => {
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${size}px ${font}`; x.fillText(text, cx, cy, max);
};

/** A bag of chichirya: puffed in the middle, crimped at both ends, with its own printed front. */
function Packet({at, name, color, w = .17, h = .21, turn = 0}: {at: V; name: string; color: string; w?: number; h?: number; turn?: number}) {
  const map = useMemo(() => label(150, 200, x => {
    x.fillStyle = color; x.fillRect(0, 0, 150, 200);
    x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(18, 0, 16, 200);
    x.fillStyle = '#FFE14D'; x.beginPath(); x.ellipse(75, 66, 68, 34, -.15, 0, 7); x.fill();
    write(x, name, 75, 66, 34, '#7A1410', 126);
    x.fillStyle = '#E9A52F'; for (let i = 0; i < 9; i++) {x.beginPath(); x.ellipse(40 + (i % 3) * 34, 122 + Math.floor(i / 3) * 18, 18, 10, i, 0, 7); x.fill();}
    x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 15; i++) {x.fillRect(i * 10, 0, 3, 14); x.fillRect(i * 10, 186, 3, 14);}
  }), [name, color]);
  const g = useMemo(() => {
    const g = new PlaneGeometry(w, h, 12, 16), p = g.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setZ(i, .045 * Math.max(0, 1 - u * u) * Math.max(0, 1 - Math.pow(v, 4)));}
    g.computeVertexNormals(); return g;
  }, [w, h]);
  return <mesh position={at} rotation={[0, 0, turn]} geometry={g} castShadow><meshStandardMaterial map={map} roughness={.35} side={DoubleSide} /></mesh>;
}
function Can({at, name, color, r = .06, h = .13}: {at: V; name: string; color: string; r?: number; h?: number}) {
  const map = useMemo(() => label(384, 128, x => {
    x.fillStyle = color; x.fillRect(0, 0, 384, 128); x.fillStyle = '#FFF6DC'; x.fillRect(0, 40, 384, 50);
    for (const cx of [96, 288]) write(x, name, cx, 66, 36, '#8A1C12', 150);
  }), [name, color]);
  return <group position={at}>
    <mesh position={[0, h / 2, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow><cylinderGeometry args={[r, r, h, 28, 1, true]} /><meshStandardMaterial map={map} roughness={.4} /></mesh>
    {[0, h].map(y => <Rod key={y} at={[0, y, 0]} r={r * 1.04} h={.012} color="#C7CDD2" />)}
  </group>;
}
const lathe = (pts: number[][]) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 28);
function Bottle({at, drink, cap, name}: {at: V; drink: string; cap: string; name: string}) {
  const g = useMemo(() => lathe([[0, 0], [.05, .005], [.055, .04], [.05, .08], [.055, .17], [.05, .2], [.022, .27], [.02, .31], [0, .31]]), []);
  const map = useMemo(() => label(256, 64, x => {x.fillStyle = '#FFF6DC'; x.fillRect(0, 0, 256, 64); for (const cx of [64, 192]) write(x, name, cx, 33, 30, '#B3261E', 100);}), [name]);
  return <group position={at}>
    <mesh geometry={g} castShadow><meshStandardMaterial color={drink} roughness={.15} /></mesh>
    <mesh position={[0, .125, 0]} rotation={[0, -Math.PI / 2, 0]}><cylinderGeometry args={[.0575, .0575, .06, 28, 1, true]} /><meshStandardMaterial map={map} /></mesh>
    <Rod at={[0, .32, 0]} r={.025} h={.025} color={cap} />
  </group>;
}
const CANDY = [['#E74C3C', '#FFFFFF', '#F1C40F'], ['#E86A92', '#8E44AD', '#FFFFFF'], ['#2E9E5A', '#F5E6C8', '#E67E22']];
/** A big glass jar of wrapped candies with a red lid. */
function CandyJar({at, kind = 0, scale = 1}: {at: V; kind?: number; scale?: number}) {
  const g = useMemo(() => lathe([[0, 0], [.11, .005], [.135, .05], [.135, .25], [.115, .29], [.085, .31], [.085, .33]]), []);
  return <group position={at} scale={scale}>
    {Array.from({length: 46}, (_, i) => {
      const a = i * 2.4, d = .095 * Math.sqrt(((i * 13) % 17) / 17), c = CANDY[kind % 3][i % 3];
      return <group key={i} position={[Math.cos(a) * d, .025 + (i / 46) * .22, Math.sin(a) * d]} rotation={[i, i * 1.7, i * .6]}>
        <mesh scale={[.036, .024, .024]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={c} roughness={.3} /></mesh>
        {[-1, 1].map(s => <mesh key={s} position={[s * .042, 0, 0]} rotation={[0, 0, s * Math.PI / 2]}><coneGeometry args={[.016, .022, 8]} /><meshStandardMaterial color={c} /></mesh>)}
      </group>;
    })}
    <mesh geometry={g} renderOrder={2}><meshStandardMaterial color="#DFF3F8" transparent opacity={.22} roughness={.05} depthWrite={false} side={DoubleSide} /></mesh>
    {[[-.075, .15], [.05, .12]].map(([x, y], i) => <mesh key={i} position={[x, y, .128 - Math.abs(x) * .45]}><planeGeometry args={[.012, .15 - i * .05]} /><meshBasicMaterial color="#ffffff" transparent opacity={.55} /></mesh>)}
    <Rod at={[0, .35, 0]} r={.1} h={.05} color="#C0392B" /><Rod at={[0, .382, 0]} r={.075} h={.015} color="#D9483A" />
  </group>;
}
/** A piece of cardboard with writing, taped up. */
function Note({at, lines, w = .26, turn = 0}: {at: V; lines: string[]; w?: number; turn?: number}) {
  const map = useMemo(() => label(260, 220, x => {
    x.fillStyle = '#E8CF98'; x.fillRect(0, 0, 260, 220); x.strokeStyle = '#B9975C'; x.lineWidth = 6; x.strokeRect(3, 3, 254, 214);
    lines.forEach((s, i) => write(x, s, 130, 220 * (i + .5) / lines.length, 54, i ? '#A5231A' : '#2B1A0C', 232, 'Comic Sans MS, Arial'));
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(100, 0, 60, 22);
  }), [lines.join('|')]);
  return <mesh position={at} rotation={[0, 0, turn]} castShadow><planeGeometry args={[w, w * .846]} /><meshStandardMaterial map={map} roughness={.9} /></mesh>;
}
function StoreSign({at}: {at: V}) {
  const map = useMemo(() => label(1000, 160, x => {
    x.fillStyle = '#A8321F'; x.fillRect(0, 0, 1000, 160); x.strokeStyle = '#FFD25A'; x.lineWidth = 10; x.strokeRect(10, 10, 980, 140);
    write(x, 'TINDAHAN NI ALING NENA', 500, 84, 80, '#FFF6DC', 920);
  }), []);
  return <mesh position={at} castShadow><planeGeometry args={[1.5, .24]} /><meshStandardMaterial map={map} roughness={.6} /></mesh>;
}
function Scale({at, t}: {at: V; t: number}) {
  return <group position={at} rotation={[0, 0, Math.sin(t * 1.3) * .02]}>
    <Box at={[0, .38, 0]} size={[.012, .45, .012]} color="#555b60" />
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.17, .17, .08, 36]} /><meshStandardMaterial color="#A9B0B6" metalness={.4} roughness={.35} /></mesh>
    <mesh position={[0, 0, .045]}><circleGeometry args={[.14, 36]} /><meshStandardMaterial color="#F6F3E8" /></mesh>
    {Array.from({length: 24}, (_, i) => <mesh key={i} position={[Math.sin(i * Math.PI / 12) * .112, Math.cos(i * Math.PI / 12) * .112, .05]} rotation={[0, 0, -i * Math.PI / 12]}><boxGeometry args={[.006, i % 2 ? .014 : .026, .004]} /><meshBasicMaterial color="#222222" /></mesh>)}
    <group position={[0, 0, .056]} rotation={[0, 0, -.45]}><Box at={[0, .05, 0]} size={[.01, .11, .004]} color="#C0392B" /></group>
    <Rod at={[0, -.2, 0]} r={.012} h={.08} color="#555b60" />
  </group>;
}
const Leaves = ({at, r, c = '#4E8F3A'}: {at: V; r: number; c?: string}) => <group position={at}>
  {Array.from({length: 26}, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * r * ((i % 5) / 4), Math.sin(i * 1.7) * r * .6, Math.sin(i * 2.4) * r * ((i % 3) / 3)]} scale={r * (.34 + (i % 3) * .08)} castShadow><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={i % 3 ? c : '#6FAF4C'} roughness={1} flatShading /></mesh>)}
</group>;
/** The street to the left of the store, far enough to sit softly behind her. */
function Road() {
  const houses: [number, number, string][] = [[-3.4, -6, '#E9C46A'], [-1.5, -8, '#8FB8A8'], [-4.8, -9.5, '#E8A07A'], [.6, -9.5, '#C9D6E0']];
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#C7BCA8" roughness={1} /></mesh>
    <Box at={[-2.2, .01, -3]} size={[1.8, .02, 14]} color="#8F8A82" />
    {houses.map(([x, z, c], i) => <group key={i} position={[x, 0, z]}>
      <Box at={[0, 1.2, 0]} size={[1.8, 2.4, 1]} color={c} />
      <Box at={[0, 2.5, .2]} size={[2.1, .18, 1.5]} color="#9B5B45" />
      {[-.45, .45].map(wx => <React.Fragment key={wx}><Box at={[wx, 1.5, .52]} size={[.46, .55, .04]} color="#4A6272" /><Box at={[wx, 1.5, .55]} size={[.03, .55, .02]} color="#F2EEE2" /></React.Fragment>)}
      <Box at={[0, .55, .52]} size={[.55, 1.1, .04]} color="#6B4A33" />
    </group>)}
    {/* a tricycle parked down the road */}
    <group position={[-2.1, 0, -4.4]}><Box at={[0, .48, 0]} size={[.75, .42, .5]} color="#2F6DB0" /><Box at={[0, .98, 0]} size={[.85, .07, .6]} color="#E8E2D6" />
      {[-.3, .3].map(x => <mesh key={x} position={[x, .18, .28]}><torusGeometry args={[.14, .05, 10, 24]} /><meshStandardMaterial color="#222222" /></mesh>)}
      {[-.36, .36].map(x => <Box key={x} at={[x, .8, .24]} size={[.035, .34, .035]} color="#C7CDD2" />)}</group>
    <Rod at={[-1.35, 1.1, -4.6]} r={.11} h={2.2} color="#6B4A33" /><Leaves at={[-1.35, 2.55, -4.6]} r={.75} />
    <Rod at={[-2.6, 1.4, -6.4]} r={.12} h={2.8} color="#6B4A33" /><Leaves at={[-2.6, 3.1, -6.4]} r={1} c="#3F7F36" />
  </group>;
}

export function Tindahan({t}: {t: number}) {
  const bags: [string, string][] = [['KROPEK', '#D62828'], ['MANI', '#1D70D6'], ['CORNIK', '#F08A24'], ['PUSIT', '#7B3FA0'], ['KENDI', '#2A9D4B']];
  const cans: [string, string][] = [['SARDINAS', '#B3261E'], ['GATAS', '#1D70D6'], ['TUNA', '#2A7F62'], ['CORNED', '#8A3B12']];
  return <group>
    <Road />
    {/* the wooden wall of the store, on the right, with a post at its edge */}
    {Array.from({length: 12}, (_, i) => <Box key={i} at={[1.15, .12 + i * .27, -1.25]} size={[1.9, .25, .06]} color={i % 2 ? '#8A5A32' : '#956339'} />)}
    <Box at={[.22, 1.55, -1.1]} size={[.11, 3.1, .13]} color="#6B4121" />
    {[.72, 1.3, 1.86, 2.36].map(y => <Board key={y} at={[1.05, y, -1.02]} width={1.55} depth={.34} />)}
    {/* shelves: bottles, candy jars, cans */}
    {[0, 1, 2].map(i => <CandyJar key={i} at={[.46 + i * .28, 1.36, -.96]} kind={i} scale={.95} />)}
    {Array.from({length: 7}, (_, i) => <Can key={i} at={[.38 + i * .135, 1.92, -1.0]} name={cans[i % 4][0]} color={cans[i % 4][1]} />)}
    {[0, 1, 2].map(i => <Can key={i} at={[.45 + i * .135, 2.062, -1.0]} name={cans[(i + 2) % 4][0]} color={cans[(i + 2) % 4][1]} />)}
    {Array.from({length: 6}, (_, i) => <Bottle key={i} at={[.38 + i * .145, .78, -.95]} drink={['#3A1608', '#E8861E', '#C61F2A', '#D9C24A'][i % 4]} cap={['#D62828', '#F2F2F2'][i % 2]} name={['SOFTDRINK', 'TOYO', 'SUKA'][i % 3]} />)}
    {/* strips of bags hanging from the roof */}
    {[.53, .74].map((x, k) => <group key={x} position={[x, 2.62, -.72]} rotation={[0, 0, Math.sin(t * 1.6 + k * 2) * .025]}>
      <Box at={[0, -.22, -.02]} size={[.008, .66, .008]} color="#8b8f93" />
      {[0, 1, 2].map(i => <Packet key={i} at={[0, -.09 - i * .215, i * .004]} name={bags[(i + k * 2) % 5][0]} color={bags[(i + k * 2) % 5][1]} turn={(i % 2 ? .05 : -.05)} />)}
    </group>)}
    {/* price cards pinned to the front of her table */}
    <Note at={[-.3, .6, 1.045]} lines={['TURON', '₱15']} turn={-.05} w={.32} />
    <Note at={[.32, .58, 1.045]} lines={['BAWAL', 'UTANG!']} turn={.06} w={.32} />
    {/* roof, store name, scale */}
    <Box at={[.55, 3.02, -.9]} size={[3.2, .14, .7]} color="#7B4A28" />
    <StoreSign at={[0, 2.77, -.52]} />
    <Scale at={[-.62, 2.12, -.45]} t={t} />
    {/* a potted plant by the table */}
    <Rod at={[-1.02, .55, -.35]} r={.13} top={.17} h={.5} color="#B8613A" /><Leaves at={[-1.02, 1.0, -.35]} r={.22} />
  </group>;
}
