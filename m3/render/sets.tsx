import React, {useMemo} from 'react';
import {Box, Cylinder, SeededRandom, ToonMaterial} from './v4';
import {TextPanel, V} from './props';

const B = ({p, s, c}: {p: V; s: V; c: string}) => <Box position={p} size={s} color={c} />;

/** Procedural barangay street at night. Seeded: same seed = same street. The voter's door is at x=0. */
export function BarangayStreet({seed = 707, t}: {seed?: number; t: number}) {
  const houses = useMemo(() => {
    const r = new SeededRandom(seed);
    const palette = ['#8b9f94', '#b39a78', '#8a8fa3', '#a68f86', '#9aa37f', '#c0a57d'];
    let x = -6.2;
    const out: {x: number; w: number; h: number; c: string; lit: boolean; roof: string}[] = [];
    while (x < 6.5) {
      const w = r.range(2.2, 3.0);
      out.push({x: x + w / 2, w, h: r.range(2.6, 3.3), c: r.pick(palette), lit: r.chance(.55), roof: r.pick(['#6d4c45', '#5a5f63', '#7a5a3c'])});
      x += w + r.range(.05, .2);
    }
    // Make sure the voter's house (around x=0) has a warm lit doorway.
    const home = out.reduce((a, b) => Math.abs(b.x) < Math.abs(a.x) ? b : a);
    home.lit = true;
    return out.map(h => ({...h, home: h === home}));
  }, [seed]);
  const flicker = .85 + .15 * Math.sin(t * 13) * (Math.sin(t * 2.3) > .9 ? 1 : .2);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3]} receiveShadow><planeGeometry args={[30, 14]} /><ToonMaterial color="#3a3c42" /></mesh>
    <B p={[0, .06, .9]} s={[30, .12, 1.3]} c="#6e6a62" />
    {houses.map((h, i) => {
      const doorX = h.home ? 0 - h.x : 0;
      return <group key={i} position={[h.x, 0, -1]}>
        <B p={[0, h.h / 2, -.6]} s={[h.w, h.h, 1.2]} c={h.c} />
        <group position={[0, h.h + .05, -.6]} rotation={[.22, 0, 0]}><B p={[0, 0, 0]} s={[h.w + .2, .07, 1.5]} c={h.roof} /></group>
        {/* door */}
        <B p={[doorX, .95, .005]} s={[.85, 1.9, .03]} c={h.home ? '#2a1d14' : '#5b4636'} />
        {h.home && <><mesh position={[doorX, .95, .025]}><planeGeometry args={[.8, 1.85]} /><meshBasicMaterial color="#ffb469" /></mesh>
          <group position={[doorX - .42, .95, .2]} rotation={[0, -1.2, 0]}><B p={[.42, 0, 0]} s={[.84, 1.88, .05]} c="#6b4a33" /></group>
          <pointLight position={[doorX, 1.2, .6]} color="#ffaa5e" intensity={2.6} distance={4.5} castShadow={false} />
          <mesh position={[doorX, 2.05, .2]}><sphereGeometry args={[.06, 10, 8]} /><meshBasicMaterial color="#ffe3a8" /></mesh></>}
        {/* window */}
        {[-1, 1].map(s => {
          const wx = doorX + s * (h.w * .3);
          if (Math.abs(wx) > h.w / 2 - .25) return null;
          return <group key={s}><B p={[wx, 1.55, .01]} s={[.6, .5, .03]} c="#3f3a35" /><mesh position={[wx, 1.55, .03]}><planeGeometry args={[.5, .4]} /><meshBasicMaterial color={h.lit ? '#f8c27a' : '#2c3a48'} /></mesh></group>;
        })}
      </group>;
    })}
    {/* sari-sari store across: hanging bulb + sign */}
    <group position={[3.4, 0, 2.6]}>
      <B p={[0, 1.1, 0]} s={[1.6, 2.2, .6]} c="#8e7b5a" />
      <mesh position={[0, 1.3, .31]}><planeGeometry args={[1.3, .8]} /><meshBasicMaterial color="#ffd38a" /></mesh>
      <TextPanel p={[0, 2.05, .32]} w={1.4} h={.3} deps="sari" draw={(c, W, H) => {c.fillStyle = '#c74b3a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 150px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SARI-SARI', W / 2, H / 2);}} />
      <pointLight position={[0, 1.6, .9]} color="#ffc77a" intensity={1.6} distance={3.5} />
    </group>
    {/* streetlight with flicker */}
    <group position={[-2.6, 0, 1.5]}>
      <Cylinder position={[0, 1.9, 0]} radiusTop={.05} radiusBottom={.08} height={3.8} color="#545a5e" />
      <B p={[.35, 3.75, 0]} s={[.7, .06, .08]} c="#545a5e" />
      <mesh position={[.68, 3.68, 0]}><sphereGeometry args={[.08, 10, 8]} /><meshBasicMaterial color="#d9ecff" /></mesh>
      <pointLight position={[.68, 3.5, 0]} color="#bcd7ff" intensity={3.2 * flicker} distance={9} />
    </group>
    {/* campaign tarpaulins on a wire across the street */}
    <B p={[0, 2.85, .4]} s={[12, .012, .012]} c="#222" />
    {[-3.5, -1.2, 1.4, 3.7].map((x, i) => <group key={x} rotation={[0, 0, Math.sin(t * 1.4 + i) * .04]} position={[x, 2.55, .4]}>
      <TextPanel p={[0, 0, 0]} w={1.1} h={.55} deps={'tarp' + (i % 2)} basic={false} draw={(c, W, H) => {
        c.fillStyle = i % 2 ? '#f2f2f2' : '#1f4fa0'; c.fillRect(0, 0, W, H);
        c.fillStyle = i % 2 ? '#c4202b' : '#ffd23f'; c.font = 'bold 150px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('VOTE #7', W / 2, H * .42); c.font = 'bold 70px Arial'; c.fillText('KANDIDATO X', W / 2, H * .8);
      }} /></group>)}
    {/* laundry line */}
    <B p={[-1.4, 2.2, -.35]} s={[2.4, .01, .01]} c="#ddd" />
    {[-2.2, -1.7, -1.1, -.7].map((x, i) => <B key={x} p={[x, 1.98, -.35]} s={[.3, .42, .01]} c={['#d86d6d', '#e8e2c8', '#6d9bd8', '#e8c86d'][i]} />)}
    {/* potted plants by the door */}
    {[-.75, .75].map(x => <group key={x} position={[x, 0, .35]}><Cylinder position={[0, .15, 0]} radiusTop={.15} radiusBottom={.12} height={.3} color="#a0654a" /><mesh position={[0, .42, 0]}><sphereGeometry args={[.2, 8, 6]} /><ToonMaterial color="#3f6b45" /></mesh></group>)}
  </group>;
}

/** Small kitchen-dining corner. Table top centre is at (0, .78, -.3). */
export function FamilyKitchen({night = true}: {night?: boolean}) {
  return <group>
    {/* checker tile floor */}
    {Array.from({length: 8}, (_, i) => Array.from({length: 8}, (_, j) => <mesh key={`${i}-${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[-3.5 + i, 0, -3.5 + j]} receiveShadow><planeGeometry args={[1, 1]} /><ToonMaterial color={(i + j) % 2 ? '#d9cfbd' : '#b7aa94'} /></mesh>))}
    <B p={[0, 1.6, -2.2]} s={[8, 3.2, .1]} c="#d9c39a" />
    <B p={[-3, 1.6, 0]} s={[.1, 3.2, 5]} c="#cfb68e" />
    {/* window with night sky */}
    <B p={[-1.6, 1.7, -2.14]} s={[1.0, .8, .04]} c="#6b5a45" />
    <mesh position={[-1.6, 1.7, -2.11]}><planeGeometry args={[.88, .68]} /><meshBasicMaterial color={night ? '#1b2a44' : '#bfe0f5'} /></mesh>
    {/* shelf with cans */}
    <B p={[1.7, 1.55, -2.0]} s={[1.3, .05, .3]} c="#7a5a3c" />
    {[1.25, 1.5, 1.75, 2.05].map((x, i) => <Cylinder key={x} position={[x, 1.66, -2.0]} radiusTop={.06} radiusBottom={.06} height={.17} color={['#c94f3d', '#e3c14b', '#4f8fc9', '#7aa65a'][i]} />)}
    {/* plastic table + chairs */}
    <B p={[0, .76, -.3]} s={[1.5, .04, .9]} c="#e4e1d6" />
    {[-1, 1].flatMap(x => [-1, 1].map(z => <Cylinder key={`${x}${z}`} position={[x * .68, .38, -.3 + z * .38]} radiusTop={.025} radiusBottom={.03} height={.76} color="#d8d4c8" />))}
    {[[-1.05, -.3], [1.05, -.3], [0, -1.0]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><B p={[0, .45, 0]} s={[.42, .04, .42]} c="#2f7bbf" /><B p={[0, .7, -.21]} s={[.42, .45, .04]} c="#2f7bbf" /></group>)}{/* every chair back sits BEHIND its seat so a seated, camera-facing character is in front of it */}
    {/* pendant bulb */}
    <B p={[0, 2.6, -.3]} s={[.01, .9, .01]} c="#222" />
    <mesh position={[0, 2.12, -.3]}><sphereGeometry args={[.07, 12, 8]} /><meshBasicMaterial color="#ffe0a0" /></mesh>
    <pointLight position={[0, 2.05, -.3]} color="#ffc98a" intensity={night ? 3.2 : 1.2} distance={6} castShadow={false} />
  </group>;
}
