// M4 new sets + prop visuals (procedural, story-agnostic).
import React from 'react';
import {Box, Cylinder, ToonMaterial} from './v4';
import {TextPanel} from '../../m3/render/props';
import type {V} from '../../m3/render/props';

const B = ({p, s, c}: {p: V; s: V; c: string}) => <Box position={p} size={s} color={c} />;

/** Public office: service counter (top at y .8, front edge z .47), desks, filing cabinets, notice board, door at left. */
export function GovOffice() {
  return <group>
    {Array.from({length: 10}, (_, i) => Array.from({length: 8}, (_, j) => <mesh key={`${i}-${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[-4.5 + i, 0, -3.5 + j]} receiveShadow><planeGeometry args={[1, 1]} /><ToonMaterial color={(i + j) % 2 ? '#cfd3cc' : '#b9beb6'} /></mesh>))}
    <B p={[0, 1.7, -2.6]} s={[10, 3.4, .1]} c="#c9d6cf" />
    <B p={[0, .5, -2.54]} s={[10, 1, .04]} c="#8fa39a" />
    {/* windows */}
    {[-2.6, 1.4, 3.4].map(x => <group key={x}><B p={[x, 2.1, -2.55]} s={[1.3, 1.0, .04]} c="#6e7f78" /><mesh position={[x, 2.1, -2.52]}><planeGeometry args={[1.18, .88]} /><meshBasicMaterial color="#cfe6f2" /></mesh></group>)}
    {/* notice board */}
    <B p={[-.4, 2.15, -2.53]} s={[1.5, .9, .04]} c="#9a7b55" />
    {[[-.85, 2.3], [-.45, 2.05], [-.05, 2.3], [.15, 2.0]].map(([x, y], i) => <B key={i} p={[x, y, -2.5]} s={[.32, .4, .01]} c={['#f4f1e6', '#f7e7a6', '#e6f0f7', '#f4f1e6'][i]} />)}
    <TextPanel p={[-.4, 2.68, -2.5]} w={1.4} h={.2} deps="office-sign" draw={(c, W, H) => {c.fillStyle = '#1f4d3c'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 110px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PERMITS OFFICE', W / 2, H / 2);}} />
    {/* back desks + chairs + filing cabinets */}
    {[-1.6, .2, 2.0].map(x => <group key={x} position={[x, 0, -1.9]}><B p={[0, .74, 0]} s={[1.2, .05, .6]} c="#a07c58" /><B p={[-.55, .37, 0]} s={[.05, .74, .55]} c="#7f6246" /><B p={[.55, .37, 0]} s={[.05, .74, .55]} c="#7f6246" /><B p={[.2, .86, -.1]} s={[.38, .26, .03]} c="#2d3438" /><B p={[0, .45, .45]} s={[.4, .05, .4]} c="#3e5f8a" /></group>)}
    {[3.6, 4.05].map(x => <group key={x} position={[x, 0, -2.25]}><B p={[0, .65, 0]} s={[.42, 1.3, .5]} c="#8b9497" />{[.3, .7, 1.1].map(y => <B key={y} p={[0, y, .26]} s={[.34, .3, .01]} c="#a5adb0" />)}</group>)}
    {/* door (entrance, left) */}
    <B p={[-3.4, 1.05, -2.53]} s={[1.0, 2.1, .05]} c="#6b5440" /><mesh position={[-3.0, 1.05, -2.49]}><sphereGeometry args={[.04, 8, 6]} /><meshStandardMaterial color="#d8c27a" /></mesh>
    {/* service counter */}
    <B p={[0, .39, .35]} s={[2.8, .78, .22]} c="#5f7d73" />
    <B p={[0, .8, .22]} s={[2.9, .05, .55]} c="#d9c9a8" />
    <B p={[0, .25, .47]} s={[2.8, .04, .01]} c="#4c655d" />
    {/* rubber stamp + ink pad on the counter (dressing) */}
    <Cylinder position={[.95, .87, .2]} radiusTop={.025} radiusBottom={.025} height={.1} color="#3a2a22" />
    <B p={[.95, .82, .2]} s={[.1, .03, .07]} c="#2a2a2a" />
    <B p={[1.12, .82, .2]} s={[.14, .015, .1]} c="#7a1f1f" />
    {/* ceiling lights */}
    {[-1.5, 1.5].map(x => <group key={x}><B p={[x, 3.2, -.6]} s={[1.1, .05, .2]} c="#f4f6f2" /><pointLight position={[x, 3.0, -.4]} color="#f2f6ff" intensity={1.8} distance={7} /></group>)}
  </group>;
}

/** Plain explainer stage. */
export function MindSpace() {
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[3, 48]} /><ToonMaterial color="#3a3f58" /></mesh>
    <mesh position={[0, 2, -3]}><planeGeometry args={[12, 6]} /><meshBasicMaterial color="#262a40" /></mesh>
  </group>;
}

export function AlarmClock({p, ringing, t}: {p: V; ringing: boolean; t: number}) {
  const shake = ringing ? Math.sin(t * 60) * .08 : 0;
  return <group position={p} rotation={[0, 0, shake]}>
    <mesh position={[0, .07, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.07, .07, .05, 24]} /><meshStandardMaterial color="#c0392b" /></mesh>
    <mesh position={[0, .07, .026]}><circleGeometry args={[.058, 24]} /><meshBasicMaterial color="#fbf7ea" /></mesh>
    <B p={[0, .08, .028]} s={[.006, .04, .002]} c="#222" /><B p={[.012, .07, .028]} s={[.03, .006, .002]} c="#222" />
    {[-1, 1].map(s => <mesh key={s} position={[s * .05, .14, 0]}><sphereGeometry args={[.025, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d4ac0d" metalness={.6} /></mesh>)}
  </group>;
}

export function StandingMirror({p}: {p: V}) {
  return <group position={p}>
    <B p={[0, .85, 0]} s={[.5, 1.6, .05]} c="#6b4f3a" />
    <mesh position={[0, .85, .03]}><planeGeometry args={[.42, 1.5]} /><meshStandardMaterial color="#b9cfdc" metalness={.15} roughness={.25} /></mesh>
    <B p={[-.18, .03, .1]} s={[.06, .06, .3]} c="#5a4130" /><B p={[.18, .03, .1]} s={[.06, .06, .3]} c="#5a4130" />
  </group>;
}

export function PaperSheet({p, stamped}: {p: V; stamped: number}) {
  return <group position={p}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.21, .29]} /><meshStandardMaterial color="#f7f5ee" side={2} /></mesh>
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[-.02, .001, -.09 + i * .04]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.14, .008]} /><meshBasicMaterial color="#9aa0a6" /></mesh>)}
    {stamped > 0 && <mesh position={[.05, .002, .08]} rotation={[-Math.PI / 2, 0, 0]} scale={.6 + .4 * stamped}><ringGeometry args={[.025, .035, 24]} /><meshBasicMaterial color="#b3261e" transparent opacity={stamped} /></mesh>}
  </group>;
}

/** Unknown prop: a labeled box (the stager also lists it in its report). */
export function Placeholder({p, label}: {p: V; label: string}) {
  return <group position={p}>
    <B p={[0, .06, 0]} s={[.14, .12, .1]} c="#ff00aa" />
    <TextPanel p={[0, .2, 0]} w={.5} h={.1} deps={'ph' + label} draw={(c, W, H) => {c.fillStyle = '#ff00aa'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 60px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label.toUpperCase(), W / 2, H / 2);}} />
  </group>;
}
