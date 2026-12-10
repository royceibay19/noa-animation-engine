import React, {useEffect, useMemo} from 'react';
import {CanvasTexture, SRGBColorSpace, CatmullRomCurve3, Vector3} from 'three';
import {Box, Cylinder, ToonMaterial} from './v4';

export type V = [number, number, number];
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => {const u = clamp(x); return u * u * (3 - 2 * u);};
export const mix = (a: V, b: V, u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

/** Plane with canvas-drawn text (signs, bills, calendars). */
export function TextPanel({p, r = [0, 0, 0], w, h, draw, deps, basic = true}: {p: V; r?: V; w: number; h: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; deps: string; basic?: boolean}) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = Math.round(1024 * h / w);
    draw(c.getContext('2d')!, c.width, c.height);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps, w, h]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh position={p} rotation={r}><planeGeometry args={[w, h]} />{basic ? <meshBasicMaterial map={tex} toneMapped={false} transparent /> : <meshStandardMaterial map={tex} roughness={.8} />}</mesh>;
}

/** Stickman-style arm + ball hand (matches the black ink hands of V4 characters). */
export function InsertHand({from, to, radius = .045}: {from: V; to: V; radius?: number}) {
  const curve = useMemo(() => new CatmullRomCurve3([new Vector3(...from), new Vector3(...mix(from, to, .5)).add(new Vector3(0, .04, 0)), new Vector3(...to)]), [from.join(), to.join()]);
  return <group>
    <mesh><tubeGeometry args={[curve, 12, radius * .32, 8, false]} /><meshBasicMaterial color="#1c1818" /></mesh>
    <mesh position={to}><sphereGeometry args={[radius, 16, 12]} /><meshBasicMaterial color="#1c1818" /></mesh>
  </group>;
}

const drawBill = (value: string) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = '#e8c547'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#8a6d12'; c.lineWidth = 14; c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = '#6b520c'; c.font = 'bold 190px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('₱' + value, W / 2, H / 2);
};

/** Kraft envelope with cartoon ₱500 bills fanned out of the open flap. */
export function Envelope({p, r = [0, 0, 0], open = 1, scale = 1}: {p: V; r?: V; open?: number; scale?: number}) {
  return <group position={p} rotation={r} scale={scale}>
    <Box position={[0, 0, 0]} size={[.34, .2, .018]} color="#c49a62" />
    <group position={[0, .1, .01]} rotation={[-.9 * open, 0, 0]}><Box position={[0, .045, 0]} size={[.34, .09, .006]} color="#b0874f" /></group>
    {[-1, 0, 1].map(i => <TextPanel key={i} p={[i * .05, .1 + .05 * open + Math.abs(i) * -.015, .002 - i * .003]} r={[0, 0, -i * .18]} w={.3} h={.13} deps={'bill500'} draw={drawBill('500')} basic={false} />)}
  </group>;
}

export function PesoBill({p, r = [0, 0, 0], scale = 1}: {p: V; r?: V; scale?: number}) {
  return <group position={p} rotation={r} scale={scale}><TextPanel p={[0, 0, 0]} w={.3} h={.13} deps="bill100" draw={(c, W, H) => {c.fillStyle = '#c96a5d'; c.fillRect(0, 0, W, H); c.fillStyle = '#5c231c'; c.font = 'bold 190px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₱100', W / 2, H / 2);}} basic={false} /></group>;
}

/** Translucent rice dispenser; level 0..1. */
export function RiceContainer({p, level}: {p: V; level: number}) {
  return <group position={p}>
    <mesh position={[0, .17, 0]}><cylinderGeometry args={[.13, .13, .34, 24, 1, true]} /><meshStandardMaterial color="#cfe3ea" transparent opacity={.35} roughness={.2} /></mesh>
    <Cylinder position={[0, .345, 0]} radiusTop={.135} radiusBottom={.135} height={.025} color="#3c7fb0" />
    <Cylinder position={[0, .01 + .16 * level, 0]} radiusTop={.122} radiusBottom={.122} height={Math.max(.01, .32 * level)} color="#f3eee0" />
  </group>;
}

export function Plate({p, rice}: {p: V; rice: number}) {
  return <group position={p}>
    <Cylinder position={[0, .01, 0]} radiusTop={.15} radiusBottom={.11} height={.02} color="#f4f4f0" />
    {rice > 0 && <mesh position={[0, .025, 0]} scale={[1, .45, 1]}><sphereGeometry args={[.07 * Math.sqrt(rice), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><ToonMaterial color="#fbf7ea" /></mesh>}
  </group>;
}

export function Ladle({p, tilt}: {p: V; tilt: number}) {
  return <group position={p} rotation={[0, 0, tilt]}>
    <Box position={[0, .12, 0]} size={[.018, .24, .018]} color="#c8c8c0" />
    <mesh position={[0, 0, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d8d8d0" metalness={.4} roughness={.3} /></mesh>
  </group>;
}

export function Coin({p, r = [0, 0, 0]}: {p: V; r?: V}) {
  return <mesh position={p} rotation={r} castShadow><cylinderGeometry args={[.032, .032, .008, 24]} /><meshStandardMaterial color="#c9b26a" metalness={.7} roughness={.35} /></mesh>;
}

const MONTH = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export function WallCalendar({p, flip}: {p: V; flip: number}) {
  // Hinged at the top edge: the page swings up and over, ending face-down against the wall.
  return <group position={[p[0], p[1] + .32, p[2] + .02]} rotation={[-Math.PI * .93 * flip, 0, 0]}>
    <group position={[0, -.32, 0]}>
      <TextPanel p={[0, 0, .005]} w={.5} h={.62} deps="calendar" basic={false} draw={(c, W, H) => {
        c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, W, H);
        c.fillStyle = '#b8342d'; c.fillRect(0, 0, W, H * .2);
        c.fillStyle = '#fff'; c.font = 'bold 110px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAY', W / 2, H * .1);
        c.fillStyle = '#333'; c.font = 'bold 54px Arial';
        MONTH.forEach((d, i) => c.fillText(d, (i + .5) * W / 7, H * .27));
        c.font = '58px Arial';
        for (let n = 1; n <= 31; n++) {
          const k = n + 2, col = k % 7, row = Math.floor(k / 7);
          const x = (col + .5) * W / 7, y = H * .36 + row * H * .12;
          c.fillText(String(n), x, y);
          if (n === 12) {c.strokeStyle = '#d63b2f'; c.lineWidth = 12; c.beginPath(); c.arc(x, y, 64, 0, Math.PI * 2); c.stroke();}
        }
        c.fillStyle = '#d63b2f'; c.font = 'bold 60px Arial'; c.fillText('ELECTION DAY', W / 2, H * .96);
      }} />
      <Box position={[0, 0, 0]} size={[.52, .64, .008]} color="#d8d0c0" />
    </group>
  </group>;
}

/** Roadside project billboard on two posts. */
export function Billboard({p, lines}: {p: V; lines: string[]}) {
  return <group position={p}>
    {[-1.35, 1.35].map(x => <Box key={x} position={[x, -p[1] / 2, -.1]} size={[.12, p[1], .12]} color="#5c5249" />)}
    <Box position={[0, .1, -.05]} size={[3.3, 1.75, .08]} color="#3b4a59" />
    <TextPanel p={[0, .1, .0]} w={3.2} h={1.65} deps={'bb' + lines.join('|')} draw={(c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1f5f99'); g.addColorStop(1, '#16416c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#f4c430'; c.fillRect(0, H * .78, W, H * .22);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fff'; c.font = 'bold 120px Arial'; c.fillText(lines[0], W / 2, H * .25, W * .92);
      c.font = 'bold 96px Arial'; c.fillText(lines[1] ?? '', W / 2, H * .52, W * .92);
      c.fillStyle = '#16416c'; c.font = 'bold 70px Arial'; c.fillText(lines[2] ?? '', W / 2, H * .89, W * .92);
    }} />
  </group>;
}

/** Survey stakes with orange flagging tape: a project that never progressed beyond marking. */
export function SurveyStakes({t}: {t: number}) {
  const xs = [-3.4, -2.6, -1.8, -1.0, -0.2];
  return <group>
    {xs.map((x, i) => <group key={x} position={[x, 0, -1.1 - (i % 2) * .12]} rotation={[0, 0, (i % 2 ? .06 : -.05)]}>
      <Box position={[0, .5, 0]} size={[.07, 1.0, .07]} color="#c9a26c" />
      <group position={[0, .95, 0]} rotation={[0, 0, Math.sin(t * 6 + i) * .45]}><Box position={[.11, -.06, 0]} size={[.22, .05, .006]} color="#ff7a1a" /></group>
    </group>)}
    {xs.slice(1).map((x, i) => <Box key={'tape' + i} position={[x - .4, .8, -1.16]} size={[.8, .022, .006]} color="#ff8a2a" />)}
    <TextPanel p={[-1.8, .38, -1.02]} w={.7} h={.22} deps="nobarrier" basic={false} draw={(c, W, H) => {c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, W, H); c.fillStyle = '#7a2a1f'; c.font = 'bold 120px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BARRIER LINE', W / 2, H / 2);}} />
  </group>;
}

export function Bucket({p, tilt = 0, water = .6}: {p: V; tilt?: number; water?: number}) {
  return <group position={p} rotation={[0, 0, tilt]}>
    <mesh position={[0, -.1, 0]}><cylinderGeometry args={[.14, .11, .22, 20, 1, true]} /><meshStandardMaterial color="#3d7fb8" side={2} /></mesh>
    <mesh position={[0, -.21, 0]}><cylinderGeometry args={[.11, .11, .01, 20]} /><meshStandardMaterial color="#336d9e" /></mesh>
    {water > 0 && <mesh position={[0, -.2 + .2 * water, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[.105 + .03 * water, 20]} /><meshStandardMaterial color="#7a6146" transparent opacity={.85} /></mesh>}
    <mesh position={[0, .02, 0]}><torusGeometry args={[.13, .006, 6, 20, Math.PI]} /><meshStandardMaterial color="#888" /></mesh>
  </group>;
}

export function PaperBag({p}: {p: V}) {
  return <group position={p}>
    <Box position={[0, -.12, 0]} size={[.26, .22, .14]} color="#c9a06a" />
    <Box position={[0, -.005, 0]} size={[.27, .02, .15]} color="#b88d57" />
    {[-.06, .06].map(x => <mesh key={x} position={[x, .03, 0]}><torusGeometry args={[.035, .006, 6, 12, Math.PI]} /><meshStandardMaterial color="#7a5a35" /></mesh>)}
  </group>;
}
