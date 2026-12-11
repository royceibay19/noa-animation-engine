// The bank vault: the great round door, walls of deposit boxes, money, gold and security things.
import React from 'react';
import {RB, Cy, Orb, Ring, Art, words, INK} from './base.tsx';
import type {V, Draw} from './base.tsx';

const TAU = Math.PI * 2;
const STEEL = {color: '#C3CBD6', metal: .85, rough: .32};
const GOLD = {color: '#E0AE3C', metal: .85, rough: .3};
const round = (n: number, r: number, f: (x: number, y: number, a: number, i: number) => React.ReactNode) =>
  Array.from({length: n}, (_, i) => {const a = i / n * TAU; return f(Math.cos(a) * r, Math.sin(a) * r, a, i);});

/** Gold face of the door: rays from the middle, rings, rivets. */
const face: Draw = (x, w) => {
  const c = w / 2;
  x.save(); x.beginPath(); x.arc(c, c, c, 0, TAU); x.clip();
  x.fillStyle = '#D9A93A'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 48; i++) {x.beginPath(); x.moveTo(c, c); x.arc(c, c, c, i / 48 * TAU, (i + .5) / 48 * TAU); x.fillStyle = '#E8BE55'; x.fill();}
  for (const [r, lw, col] of [[.96, 14, '#8A6418'], [.78, 8, '#FFE29A'], [.74, 5, '#8A6418'], [.34, 10, '#8A6418']] as const) {x.beginPath(); x.arc(c, c, c * r, 0, TAU); x.lineWidth = lw; x.strokeStyle = col; x.stroke();}
  for (let i = 0; i < 40; i++) {x.beginPath(); x.arc(c + Math.cos(i / 40 * TAU) * c * .87, c + Math.sin(i / 40 * TAU) * c * .87, 9, 0, TAU); x.fillStyle = '#FFE7A8'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#7A5610'; x.stroke();}
  x.restore();
};
const dial: Draw = (x, w) => {
  const c = w / 2;
  x.fillStyle = '#F6F2E4'; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill();
  x.strokeStyle = INK; x.lineWidth = w * .04;
  for (let i = 0; i < 12; i++) {const a = i / 12 * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * c * .72, c + Math.sin(a) * c * .72); x.lineTo(c + Math.cos(a) * c * .9, c + Math.sin(a) * c * .9); x.stroke();}
  x.lineWidth = w * .08; x.beginPath(); x.moveTo(c, c); x.lineTo(c + c * .5, c - c * .38); x.moveTo(c, c); x.lineTo(c - c * .1, c - c * .62); x.stroke();
};

/** A round vault door, 2.5 units wide at s = 1. `open` swings it aside, `spin` turns the wheel. */
export function VaultDoor({at, s = 1, open = 0, spin = 0, label = 'CENTRAL VAULT'}: {at: V; s?: number; open?: number; spin?: number; label?: string}) {
  return <group position={at} scale={s}>
    {/* the frame in the wall, with its ring of bolt housings */}
    <Ring at={[0, 0, 0]} r={1.15} thick={.17} {...STEEL} />
    <Ring at={[0, 0, .1]} r={1.04} thick={.045} color="#8C96A6" metal={.8} rough={.35} />
    <Ring at={[0, 0, .06]} r={1.33} thick={.035} {...GOLD} />
    {round(18, 1.22, (x, y, a, i) => <group key={i} position={[x, y, .12]} rotation={[0, 0, a]}>
      <RB at={[.04, 0, 0]} size={[.2, .12, .12]} {...STEEL} />
      <Cy at={[.17, 0, 0]} r={.034} h={.08} turn={[0, 0, Math.PI / 2]} {...GOLD} />
    </group>)}
    {/* dark inside, seen when the door is open */}
    <mesh position={[0, 0, -.1]}><circleGeometry args={[1.06, 64]} /><meshBasicMaterial color="#160D04" /></mesh>
    {[-.55, -.15, .25].map(y => <group key={y}><RB at={[0, y, -.06]} size={[1.4, .035, .05]} {...GOLD} />{[-.45, -.15, .15, .45].map(x => <RB key={x} at={[x, y + .08, -.05]} size={[.22, .11, .05]} color="#4E9A48" />)}</group>)}
    <group position={[-1.12, 0, .16]} rotation={[0, -open * 2.2, 0]}><group position={[1.12, 0, 0]}>
      <Cy at={[0, 0, 0]} r={1.01} h={.22} sides={64} turn={[Math.PI / 2, 0, 0]} {...STEEL} />
      <Cy at={[0, 0, .13]} r={.86} h={.06} sides={64} turn={[Math.PI / 2, 0, 0]} {...GOLD} />
      <Art at={[0, 0, .165]} w={1.68} h={1.68} id="vaultface" px={768} draw={face} alpha />
      {round(24, .935, (x, y, _a, i) => <Orb key={i} at={[x, y, .12]} r={.032} {...GOLD} />)}
      {/* the four time-lock clocks and the name plate */}
      <RB at={[0, .47, .2]} size={[.78, .22, .05]} {...GOLD} />
      {[-.27, -.09, .09, .27].map(x => <group key={x}><Ring at={[x, .47, .235]} r={.072} thick={.012} {...STEEL} /><Art at={[x, .47, .232]} w={.14} h={.14} id="dial" px={128} draw={dial} alpha /></group>)}
      <RB at={[0, -.52, .2]} size={[.82, .14, .04]} color="#241A10" />
      <Art at={[0, -.52, .224]} w={.76} h={.11} id={'plate' + label} draw={(x, w, h) => {x.fillStyle = '#241A10'; x.fillRect(0, 0, w, h); words(x, label, w / 2, h / 2, h * .7, '#FFD772', w * .94);}} />
      {/* the big spoked wheel */}
      <Cy at={[0, -.02, .22]} r={.1} h={.14} turn={[Math.PI / 2, 0, 0]} {...STEEL} />
      <group position={[0, -.02, .31]} rotation={[0, 0, spin]}>
        <Ring at={[0, 0, 0]} r={.33} thick={.033} {...STEEL} />
        {round(6, .22, (x, y, a, i) => <group key={i}><Cy at={[x * .95, y * .95, 0]} r={.018} h={.42} turn={[0, 0, a - Math.PI / 2]} {...STEEL} line={.003} /><Orb at={[x * 1.86, y * 1.86, 0]} r={.045} {...STEEL} /></group>)}
        <Orb at={[0, 0, .03]} r={.075} {...GOLD} />
      </group>
      {[-.55, .55].map(x => <group key={x}><Cy at={[x, -.02, .2]} r={.095} h={.07} turn={[Math.PI / 2, 0, 0]} {...STEEL} /><Art at={[x, -.02, .242]} w={.13} h={.13} id="dial" px={128} draw={dial} alpha /></group>)}
    </group></group>
    {/* hinge */}
    {[.55, -.55].map(y => <group key={y}><RB at={[-1.28, y, .18]} size={[.3, .22, .16]} {...STEEL} /><Cy at={[-1.36, y, .24]} r={.07} h={.32} {...GOLD} /></group>)}
  </group>;
}

/** A wall of numbered safe-deposit boxes. */
export function BoxWall({at, cols, rows, turn}: {at: V; cols: number; rows: number; turn?: V}) {
  return <group position={at} rotation={turn}>
    <RB at={[0, rows * .13, -.07]} size={[cols * .26 + .08, rows * .26 + .08, .08]} color="#7A5A1E" metal={.6} rough={.45} />
    {Array.from({length: cols * rows}, (_, i) => {
      const x = (i % cols - (cols - 1) / 2) * .26, y = Math.floor(i / cols) * .26 + .13;
      return <group key={i} position={[x, y, 0]}>
        <RB at={[0, 0, 0]} size={[.235, .235, .06]} r={.012} color={i % 7 === 3 ? '#B98E34' : '#D3A743'} metal={.75} rough={.34} line={.005} />
        <Cy at={[-.055, -.02, .04]} r={.022} h={.025} turn={[Math.PI / 2, 0, 0]} {...STEEL} line={.003} />
        <RB at={[.045, -.02, .045]} size={[.07, .016, .02]} {...STEEL} line={.003} />
        <RB at={[0, .06, .033]} size={[.09, .035, .006]} color="#F6EDD2" line={.002} />
      </group>;
    })}
  </group>;
}

const note: Draw = (x, w, h) => {
  x.fillStyle = '#8FCB82'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#2E6B34'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24);
  x.beginPath(); x.ellipse(w / 2, h / 2, h * .3, h * .32, 0, 0, TAU); x.fillStyle = '#CDEBBE'; x.fill(); x.stroke();
  words(x, '$', w / 2, h / 2 + 3, h * .46, '#2E6B34');
  words(x, '100', 44, 36, 28, '#2E6B34'); words(x, '100', w - 44, h - 36, 28, '#2E6B34');
};
/** A bundle of banknotes with a printed top and a paper band. */
export function Cash({at, s = 1, turn = 0}: {at: V; s?: number; turn?: number}) {
  return <group position={at} scale={s} rotation={[0, turn, 0]}>
    <RB at={[0, 0, 0]} size={[.28, .09, .15]} r={.008} color="#7DB96F" glow="#0A220A" line={.005} />
    {[-.022, 0, .022].map(y => <RB key={y} at={[0, y, 0]} size={[.283, .004, .153]} r={.001} color="#3F7A3C" line={0} />)}
    <Art at={[0, .0465, 0]} w={.27} h={.14} turn={[-Math.PI / 2, 0, 0]} id="note" px={256} draw={note} />
    <RB at={[.02, .001, 0]} size={[.065, .099, .157]} r={.006} color="#F7EBC4" line={.003} />
  </group>;
}
/** A heap of bundles, stacked like a pyramid. `k` (0 to 1) is how much of it is still there. */
export function Pile({at, w = 4, high = 4, k = 1, s = 1}: {at: V; w?: number; high?: number; k?: number; s?: number}) {
  const spots: V[] = [];
  for (let y = 0; y < high; y++) for (let i = 0; i < w - y; i++) for (let z = 0; z < 2; z++) spots.push([(i - (w - y - 1) / 2) * .3, .05 + y * .1, z * .17 - .08]);
  return <group position={at} scale={s}>{spots.slice(0, Math.round(spots.length * k)).map((p, i) => <Cash key={i} at={p} turn={Math.sin(i * 9) * .14} />)}</group>;
}
/** A canvas money bag tied at the top. */
export function MoneyBag({at, s = 1}: {at: V; s?: number}) {
  return <group position={at} scale={s}>
    <Orb at={[0, .18, 0]} r={.19} scale={[1, .95, .85]} color="#D8B878" rough={.95} />
    <Cy at={[0, .37, 0]} r={.07} top={.045} h={.07} color="#D8B878" />
    <Ring at={[0, .385, 0]} r={.055} thick={.016} turn={[Math.PI / 2, 0, 0]} color="#7A3A1E" />
    <Cy at={[0, .44, 0]} r={.045} top={.095} h={.08} color="#D8B878" />
    <Art at={[0, .18, .17]} w={.2} h={.2} id="bagmark" px={128} alpha draw={(x, w) => words(x, '$', w / 2, w / 2, w * .85, '#2E6B34')} />
  </group>;
}
export function GoldBars({at, n = 6, s = 1}: {at: V; n?: number; s?: number}) {
  const spots: V[] = [];
  for (let y = 0, row = n; row > 0; y++, row--) for (let i = 0; i < row; i++) spots.push([(i - (row - 1) / 2) * .19, .04 + y * .08, 0]);
  return <group position={at} scale={s}>{spots.map((p, i) => <RB key={i} at={p} size={[.17, .07, .28]} r={.018} color="#FFC83C" metal={.92} rough={.24} />)}</group>;
}
/** A velvet rope between brass posts. */
export function Ropes({at, wide = 1.4}: {at: V; wide?: number}) {
  return <group position={at}>
    {[-wide / 2, wide / 2].map(x => <group key={x} position={[x, 0, 0]}>
      <Cy at={[0, .025, 0]} r={.12} top={.09} h={.05} {...GOLD} /><Cy at={[0, .38, 0]} r={.028} h={.72} {...GOLD} /><Orb at={[0, .77, 0]} r={.052} {...GOLD} />
    </group>)}
    <Ring at={[0, .72 + wide * .12, 0]} r={wide * .52} thick={.032} turn={[0, 0, Math.PI + .28]} arc={Math.PI - .56} color="#B01E28" rough={.9} />
  </group>;
}
export function SecurityCam({at, look = 0, t = 0}: {at: V; look?: number; t?: number}) {
  return <group position={at}>
    <RB at={[0, .09, -.06]} size={[.1, .1, .04]} color="#E8EAEE" />
    <group rotation={[.35, look, 0]}>
      <RB at={[0, 0, .05]} size={[.13, .12, .26]} r={.04} color="#E8EAEE" />
      <Cy at={[0, 0, .19]} r={.042} h={.04} turn={[Math.PI / 2, 0, 0]} color="#161A22" rough={.2} metal={.4} />
      <mesh position={[.04, .04, .185]}><sphereGeometry args={[.012, 10, 8]} /><meshBasicMaterial color={Math.floor(t * 3) % 2 ? '#FF2418' : '#4A0A06'} toneMapped={false} /></mesh>
    </group>
  </group>;
}
/** A stone column. */
export function Column({at, h = 3, r = .17, color = '#E9E2D2'}: {at: V; h?: number; r?: number; color?: string}) {
  return <group position={at}>
    <RB at={[0, .06, 0]} size={[r * 2.9, .12, r * 2.9]} color={color} />
    <Cy at={[0, h / 2, 0]} r={r} top={r * .85} h={h} color={color} sides={18} flat />
    <Cy at={[0, .16, 0]} r={r * 1.2} h={.07} color={color} /><Cy at={[0, h - .06, 0]} r={r * 1.15} h={.08} color={color} />
    <RB at={[0, h + .04, 0]} size={[r * 2.7, .1, r * 2.7]} color={color} />
  </group>;
}
/** A round brass emblem set into the floor. */
export function FloorSeal({at, r = .9, text = 'CENTRAL BANK  •  EST. 1949  •  '}: {at: V; r?: number; text?: string}) {
  return <Art at={at} w={r * 2} h={r * 2} turn={[-Math.PI / 2, 0, 0]} id={'seal' + text} px={768} alpha draw={(x, w) => {
    const c = w / 2;
    for (const [k, col] of [[1, '#7A5610'], [.96, '#D9A93A'], [.7, '#7A5610'], [.67, '#E8C065'], [.3, '#7A5610'], [.27, '#D9A93A']] as const) {x.beginPath(); x.arc(c, c, c * k, 0, TAU); x.fillStyle = col; x.fill();}
    const letters = (text + text).split('');
    letters.forEach((ch, i) => {x.save(); x.translate(c, c); x.rotate(i / letters.length * TAU); words(x, ch, 0, -c * .83, c * .1, '#4A3208'); x.restore();});
    words(x, '₱ $', c, c, c * .2, '#4A3208');
  }} />;
}
