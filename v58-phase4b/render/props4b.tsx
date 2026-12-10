// V5.8 Phase 4A/4B prop + metaphor visuals (procedural three.js primitives; no assets, no paid services).
// Every visual is a pure function of (props p, animation values `ve`, time t) so it renders deterministically per frame.
import React from 'react';
import {TextPanel, Envelope} from '../../m3/render/props';
import {FoodBowl} from '../../v55/render/props55';
import type {V} from '../../m3/render/props';

const G1 = '#7aa36b', G2 = '#6a9460', PAPER = '#f1ead3', INK = '#2b2b2b';
const Bx = ({p, s, c, r, e}: {p: V; s: V; c: string; r?: V; e?: string}) => <mesh position={p} rotation={r ?? [0, 0, 0]} castShadow><boxGeometry args={s} /><meshStandardMaterial color={c} emissive={e ?? '#000'} /></mesh>;
type VE = (key: string, def: number) => number;
export type P4 = {id: string; visual: string; text?: string; p: V; f: number; ve: VE};

const Label = ({p, w, h, text, bg = PAPER, fg = INK}: {p: V; w: number; h: number; text: string; bg?: string; fg?: string}) =>
  <TextPanel p={p} w={w} h={h} deps={'l4b' + text + bg} basic={false} draw={(c, W, H) => {c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + Math.min(H * .5, W / Math.max(4, text.length) * 1.5) + 'px Arial'; c.fillText(text.toUpperCase(), W / 2, H / 2, W * .9);}} />;

function Bills({n, w = .17, h = .075, spread = 0, riffle = 0}: {n: number; w?: number; h?: number; spread?: number; riffle?: number}) {
  return <>{Array.from({length: Math.max(0, Math.round(n))}, (_, i) => <group key={i} position={[-w / 2, 0, i * .0035]} rotation={[0, 0, (i - (n - 1) / 2) * .11 * spread + Math.sin(i * 1.7 + riffle * 9) * .025 * riffle]}><Bx p={[w / 2, 0, 0]} s={[w, h, .002]} c={i % 2 ? G1 : G2} /></group>)}</>;
}

export function Prop4B({v, p, f, ve}: {v: P4 | any; p: V; f: number; ve: VE}): React.ReactElement | null {
  const t = f / 30;
  switch (v.visual) {
    case 'wallet4b': {   // open 0..1, bills n, coin 0/1 (an "empty" wallet = open, 0 bills, at most one small coin)
      const u = ve('open', 0), n = ve('bills', 0);
      return <group position={p}>
        <Bx p={[0, 0, 0]} s={[.22, .13, .025]} c="#573a29" /><Bx p={[0, 0, .015]} s={[.19, .10, .006]} c="#ae8864" />
        {u > .5 && <group position={[0, -.01, .02]}><Bills n={n} w={.15} h={.07} /></group>}
        {u > .5 && ve('coin', 0) > .5 && <mesh position={[.05, -.02, .022]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.016, .016, .004, 16]} /><meshStandardMaterial color="#d4ac0d" metalness={.5} /></mesh>}
        <group position={[0, -.065, .02]} rotation={[Math.PI * (1 - u) * .92, 0, 0]}><Bx p={[0, -.065, 0]} s={[.22, .13, .022]} c="#69452e" /><Bx p={[0, -.065, .014]} s={[.18, .085, .006]} c="#bb9672" /></group>
      </group>;
    }
    case 'envelope4b': {   // open 0..1 (flap), out 0..1 (bills pulled out), bills n
      if (ve('gone', 0) > .5) return <group />;   // the bills have been taken out: the bill fan (same hand) takes over
      const o = ve('open', 0), out = ve('out', 0), n = ve('bills', 4);
      return <group position={p} rotation={[0, 0, 0]}>
        <Bx p={[0, 0, 0]} s={[.27, .16, .012]} c={PAPER} />
        {n > 0 && o > .3 && <group position={[0, .02 + out * .09, .008]}><Bills n={n} w={.17} h={.075} /></group>}
        <Bx p={[0, 0, .008]} s={[.27, .09, .004]} c="#e7dcbc" />
        <group position={[0, .08, .006]} rotation={[-o * 2.6, 0, 0]}><Bx p={[0, -.04, 0]} s={[.27, .08, .004]} c="#e0d4b0" /></group>
      </group>;
    }
    case 'billfan': return <group position={p}><Bills n={ve('n', 5)} spread={ve('spread', 1)} riffle={ve('riffle', 0) * Math.sin(t * 14)} /></group>;
    case 'debtslip': return <group position={p}><Label p={[0, 0, 0]} w={.2} h={.13} text={v.text ?? 'UTANG'} bg="#f6d9d2" fg="#8a1f1f" /></group>;
    case 'debtpile': {const n = Math.round(ve('n', 4)); return <group position={p}>{Array.from({length: n}, (_, i) => <group key={i} position={[((i * 37) % 7 - 3) * .006, i * .006, ((i * 53) % 5 - 2) * .008]} rotation={[-Math.PI / 2, 0, ((i * 29) % 9 - 4) * .05]}><Bx p={[0, 0, 0]} s={[.2, .14, .003]} c={i % 2 ? '#f6d9d2' : '#f2e0c8'} /><Bx p={[0, .05, .002]} s={[.14, .012, .001]} c="#8a1f1f" /></group>)}</group>;}
    case 'ledger': {const n = Math.round(ve('lines', 0)); return <group position={p} rotation={[-.25, 0, 0]}>
      <Bx p={[0, 0, 0]} s={[.3, .02, .21]} c="#7a2a24" /><Bx p={[0, .013, 0]} s={[.27, .008, .185]} c={PAPER} /><Bx p={[0, .014, 0]} s={[.004, .008, .185]} c="#c9bd9c" />
      {Array.from({length: n}, (_, i) => <Bx key={i} p={[-.07 + (i % 2) * .15, .019, -.07 + Math.floor(i / 2) * .03]} s={[.1, .002, .008]} c={INK} />)}</group>;}
    case 'pencil': return <group position={p} rotation={[0, 0, -.5]}><mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.006, .006, .13, 8]} /><meshStandardMaterial color="#e3b33a" /></mesh><mesh position={[-.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[.006, .02, 8]} /><meshStandardMaterial color="#d8b48a" /></mesh></group>;
    case 'block': return <group position={p}><Bx p={[0, 0, 0]} s={[.2, .11, .1]} c="#a9a59b" /><Bx p={[0, .0, .052]} s={[.17, .08, .004]} c="#98948a" /></group>;
    case 'blockpile': {const n = Math.round(ve('n', 6)); return <group position={p}>{Array.from({length: n}, (_, i) => <Bx key={i} p={[((i % 3) - 1) * .21, Math.floor(i / 3) * .115 + .055, 0]} s={[.2, .11, .1]} c={i % 2 ? '#a9a59b' : '#9d998f'} />)}</group>;}
    case 'scale4b': {   // tilt 0..1: balanced -> bills side down (income cannot cover expenses)
      const a = ve('tilt', 0) * .3, L = .3, y0 = .62, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
      return <group position={p}>
        <Bx p={[0, .03, 0]} s={[.5, .06, .22]} c="#6b5440" /><Bx p={[0, .33, 0]} s={[.05, .6, .05]} c="#8a7050" />
        <group position={[0, y0, 0]} rotation={[0, 0, -a]}><Bx p={[0, 0, 0]} s={[L * 2, .035, .04]} c="#8a7050" /></group>
        <group position={[-dx, y0 + dy, 0]}><Bx p={[0, -.2, 0]} s={[.3, .012, .22]} c="#9aa7ad" /><Bx p={[-.13, -.1, 0]} s={[.006, .2, .006]} c="#555" /><Bx p={[.13, -.1, 0]} s={[.006, .2, .006]} c="#555" />
          <group position={[0, -.185, 0]}><Envelope p={[0, .015, 0]} r={[-Math.PI / 2, 0, 0]} open={0} scale={.5} /></group></group>
        <group position={[dx, y0 - dy, 0]}><Bx p={[0, -.2, 0]} s={[.3, .012, .22]} c="#9aa7ad" /><Bx p={[-.13, -.1, 0]} s={[.006, .2, .006]} c="#555" /><Bx p={[.13, -.1, 0]} s={[.006, .2, .006]} c="#555" />
          {Array.from({length: 7}, (_, i) => <group key={i} position={[((i % 3) - 1) * .06, -.19 + Math.floor(i / 3) * .03, ((i * 31) % 5 - 2) * .02]} rotation={[-Math.PI / 2, 0, ((i * 23) % 7 - 3) * .1]}><Bx p={[0, 0, 0]} s={[.17, .1, .008]} c={i % 2 ? '#f6d9d2' : '#f2e0c8'} /></group>)}</group>
      </group>;
    }
    case 'jar': {const fill = ve('fill', .15), glow = ve('glow', 1); return <group position={p}>
      <mesh position={[0, .13, 0]}><cylinderGeometry args={[.09, .09, .26, 20]} /><meshStandardMaterial color="#cfe9f2" transparent opacity={.38} emissive="#bfe8ff" emissiveIntensity={.25 * glow} /></mesh>
      <Bx p={[0, .275, 0]} s={[.11, .03, .11]} c="#c0392b" />
      {Array.from({length: Math.round(fill * 18)}, (_, i) => <mesh key={i} position={[((i % 3) - 1) * .04, .02 + Math.floor(i / 3) * .028, ((i * 7) % 3 - 1) * .03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.024, .024, .008, 14]} /><meshStandardMaterial color="#e6b422" metalness={.5} emissive="#8a6a10" emissiveIntensity={.3 * glow} /></mesh>)}</group>;}
    case 'futurehouse': return <group position={p}>
      <Bx p={[0, .2, 0]} s={[.5, .4, .4]} c="#f0d7a8" e="#3a2a10" /><group position={[0, .4, 0]} rotation={[0, Math.PI / 4, 0]}><mesh position={[0, .13, 0]}><coneGeometry args={[.42, .26, 4]} /><meshStandardMaterial color="#c0553a" /></mesh></group>
      <Bx p={[0, .12, .205]} s={[.12, .24, .01]} c="#7a5236" /><Bx p={[.15, .24, .205]} s={[.1, .1, .01]} c="#ffe9a8" e="#ffcf5a" /><Bx p={[-.15, .24, .205]} s={[.1, .1, .01]} c="#ffe9a8" e="#ffcf5a" /></group>;
    case 'cycle_ring': {const sp = t * 1.1; return <group position={p} rotation={[0, sp, 0]}>
      {[0, 1, 2].map(i => {const a0 = i * Math.PI * 2 / 3, col = ['#d9a441', '#6a9460', '#c0553a'][i], R = 1.15;
        return <group key={i}><mesh rotation={[-Math.PI / 2, 0, a0 + .12]}><torusGeometry args={[R, .035, 8, 40, Math.PI * 2 / 3 - .5]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={.25} /></mesh>
          <mesh position={[Math.sin(a0 + 2.0) * R * 1, 0, Math.cos(a0 + 2.0) * R * 1]} rotation={[Math.PI / 2, 0, -(a0 + 2.0) - Math.PI / 2 + Math.PI]}><coneGeometry args={[.09, .2, 10]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={.25} /></mesh></group>;})}</group>;}
    case 'worry_orbit': {   // close 0..1: necessities crowd in around the head (tunnel focus)
      const c = ve('close', 0), R = 1.0 - .35 * c, sc = .8 + .6 * c;
      return <group position={p}>{Array.from({length: 6}, (_, i) => {const a = t * .9 + i * Math.PI / 3, k = i % 3;
        return <group key={i} position={[(Math.cos(a) >= 0 ? 1 : -1) * (.4 + .17 * Math.abs(Math.cos(a))), Math.sin(a) * .42 * R + .05, .12]} scale={sc}>
          {k === 0 && <Bx p={[0, 0, 0]} s={[.17, .075, .006]} c={G1} />}{k === 1 && <Label p={[0, 0, 0]} w={.2} h={.12} text={v.text?.split('|')[0] ?? 'BILLS'} bg="#f6d9d2" fg="#8a1f1f" />}{k === 2 && <FoodBowl p={[0, -.03, 0]} full={1} />}</group>;})}</group>;}
    case 'title_card': return <group position={[p[0], p[1] + Math.sin(f / 22) * .015, p[2]]}><Label p={[0, 0, 0]} w={1.05} h={.26} text={v.text ?? ''} bg="#1f2a44" fg="#ffe45b" /></group>;
    case 'budget_piles': {const names = (v.text ?? 'A|B|C').split('|'); return <group position={p}>{names.map((nm, i) => <group key={i} position={[(i - 1) * .3, 0, 0]}><Bx p={[0, .02, 0]} s={[.2, .035, .14]} c="#d8c9a4" /><Bills n={2 + i} w={.15} h={.07} /><Label p={[0, .13, .02]} w={.22} h={.07} text={nm} bg="#e7f0d8" fg="#2d4a3e" /></group>)}</group>;}
    case 'workbench': return <group position={p}><Bx p={[0, .55, 0]} s={[.7, .04, .4]} c="#a8814f" />{[-.3, .3].flatMap(x => [-.15, .15].map(z => <Bx key={x + '_' + z} p={[x, .27, z]} s={[.05, .54, .05]} c="#7f6246" />))}</group>;
    case 'icon_ring': {const a0 = t * .7; return <group position={p}>{[0, 1, 2].map(i => {const a = a0 + i * Math.PI * 2 / 3; return <group key={i} position={[Math.sin(a) * 1.3, Math.sin(t * 1.4 + i * 2) * .06, Math.cos(a) * 1.3 * .6]} rotation={[0, -a * .3, 0]}>
      {i === 0 && <group scale={2.2}><Bx p={[0, 0, 0]} s={[.2, .11, .1]} c="#a9a59b" /></group>}{i === 1 && <group scale={1.6}><Envelope p={[0, 0, 0]} open={0} scale={1} /></group>}{i === 2 && <group scale={1.7}><Label p={[0, 0, 0]} w={.2} h={.13} text={v.text ?? 'UTANG'} bg="#f6d9d2" fg="#8a1f1f" /></group>}</group>;})}</group>;}
    case 'stamp_check': return <Bx p={p} s={[.05, .05, .01]} c="#2e8b57" />;
    default: return null;
  }
}
