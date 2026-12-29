// The food of Lola's New Year table: pancit, fried chicken, Filipino spaghetti, and a place set for one person.
import React, {useMemo} from 'react';
import {DoubleSide, CatmullRomCurve3, TubeGeometry, Vector3} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Cy, Orb, RB, Ring, Lines, paint} from '../props/base.tsx';
import {Turned, surface} from '../places/kit3d.tsx';
import {BananaLeaf} from './turon.tsx';
import {LeafPlate} from './food.tsx';
import {tiled, weave} from '../../lib/tex.ts';
import {dice, fbm} from '../../lib/noise.ts';

/** A mound of long noodles that curl round each other. `rx`, `rz` and `h` are the size of the mound. */
function Noodles({seed, n, rx, rz, h, thick, color}: {seed: number; n: number; rx: number; rz: number; h: number; thick: number; color: string}) {
  const g = useMemo(() => {
    const r = dice(seed);
    return mergeGeometries(Array.from({length: n}, () => {
      const cx = (r() - .5) * .9, cz = (r() - .5) * .9, big = .22 + r() * .5, start = r() * 7, way = r() < .5 ? -1 : 1, long = 2.4 + r() * 2.6, up = r() * .16;
      return new TubeGeometry(new CatmullRomCurve3(Array.from({length: 8}, (_, i) => {
        const a = start + way * i / 7 * long, wob = big * (1 + Math.sin(i * 2.1 + start) * .22); let x = cx * .6 + Math.cos(a) * wob, z = cz * .6 + Math.sin(a) * wob;
        const far = Math.hypot(x, z); if (far > .97) {x *= .97 / far; z *= .97 / far;}
        return new Vector3(x * rx, h * (Math.pow(1 - Math.min(.97, Math.hypot(x, z)) ** 2, .6) * .9 + up + Math.sin(i * 3 + start) * .04), z * rz);
      })), 36, thick, 6);
    }));
  }, []);
  return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.42} /></mesh>;
}
/** Where something lies on top of the mound: u from the middle (0) to the edge (1), at angle a. */
const on = (u: number, a: number, rx: number, rz: number, h: number, more = 0): [number, number, number] => [Math.cos(a) * u * rx, h * (Math.pow(1 - u * u, .6) * .9 + .16) + more, Math.sin(a) * u * rz];

/** Pancit on a woven tray and a banana leaf, with carrots, beans, shrimp, egg and calamansi. */
export function Pancit() {
  const R = .2, H = .1, put = (u: number, a: number, more = 0) => {const [x, y, z] = on(u, a, R, R, H, more); return [x, y + .03, z] as [number, number, number];};
  return <Lines.Provider value={false}>
    <Cy at={[0, .012, 0]} r={.25} top={.262} h={.022} color="#D8A860" map={tiled(weave(), 5, 5)} /><Ring at={[0, .026, 0]} r={.26} thick={.014} turn={[Math.PI / 2, 0, 0]} color="#B8823C" />
    <BananaLeaf at={[0, .03, 0]} turn={.35} width={.5} depth={.42} />
    <group position={[0, .03, 0]}><Orb at={[0, 0, 0]} r={1} scale={[R * .7, H * .8, R * .7]} color="#D8A348" /><Noodles seed={5} n={105} rx={R} rz={R} h={H} thick={.0042} color="#EDBE62" /></group>
    {Array.from({length: 16}, (_, i) => <RB key={i} at={put(.25 + (i * .37) % .6, i * 2.4, .004)} size={[.05, .007, .011]} r={.003} turn={[.2 * (i % 3 - 1), i * 1.3, .25 * (i % 2 ? 1 : -1)]} color={i % 2 ? '#F0772A' : '#4E9A3A'} rough={.4} />)}
    {Array.from({length: 7}, (_, i) => <mesh key={i} position={put(.4 + (i % 2) * .3, i * .9 + .4, .004)} rotation={[.3, i * 1.7, .2]} scale={[.036, .004, .024]} castShadow><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={i % 2 ? '#B8D47A' : '#E2EBC0'} roughness={.5} /></mesh>)}
    {[.3, 1.55, 2.8, 4.1, 5.3].map((a, i) => <group key={i} position={put(.5, a, .014)} rotation={[-Math.PI / 2 + .25, 0, a * 1.7]}>
      <Ring at={[0, 0, 0]} r={.021} thick={.0095} arc={4.1} color="#F58A5C" rough={.35} /><mesh position={[-.012, -.02, 0]} rotation={[0, 0, .7]}><coneGeometry args={[.012, .022, 8]} /><meshStandardMaterial color="#E0502E" roughness={.4} /></mesh></group>)}
    {[.9, 3.4, 5.9].map((a, i) => <group key={i} position={put(.68, a, .01)} rotation={[.5 * Math.sin(a), 0, -.5 * Math.cos(a)]}><Orb at={[0, 0, 0]} r={.034} scale={[1.2, .3, 1]} color="#FFFDF4" rough={.35} /><Orb at={[0, .007, 0]} r={.018} scale={[1, .35, 1]} color="#F7B52C" /></group>)}
    {[2.2, 4.7].map((a, i) => <group key={i} position={put(.86, a, .004)} rotation={[.7 * Math.sin(a), 0, -.7 * Math.cos(a)]}><Orb at={[0, 0, 0]} r={.026} scale={[1, .75, 1]} color="#4E9A2E" rough={.4} /><Cy at={[0, .012, 0]} r={.022} h={.006} color="#F6B93A" rough={.3} /></group>)}
    {Array.from({length: 18}, (_, i) => <Ring key={i} at={put((i * .29) % .8, i * 2.1 + 1, .006)} r={.006} thick={.002} turn={[Math.PI / 2 + .3 * (i % 3 - 1), 0, 0]} color="#5CB040" />)}
  </Lines.Provider>;
}
/** Golden breading: darker in the hollows, with crumbs. */
const crust = () => paint('crust', 512, 512, (x, w, h) => {
  const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = fbm(i / w, j / h, 7, 5), fine = fbm(i / w, j / h, 40, 2), k = Math.max(0, Math.min(1, (n - .32) * 2.4)) * .8 + fine * .2, at = (j * w + i) * 4;
    img.data[at] = 168 + 84 * k; img.data[at + 1] = 92 + 88 * k; img.data[at + 2] = 30 + 44 * k; img.data[at + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const r = dice(8);
  for (let i = 0; i < 700; i++) {x.fillStyle = i % 3 ? `rgba(255,206,112,${.25 + r() * .4})` : `rgba(96,38,10,${.2 + r() * .3})`; x.beginPath(); x.ellipse(r() * w, r() * h, 1.5 + r() * 4, 1 + r() * 3, r() * 3, 0, 7); x.fill();}
});
/** One piece of fried chicken lying along x. A drumstick has its bone at +x; a thigh is a thick, uneven piece without one. */
function Piece({at, turn, seed, thigh = false}: {at: [number, number, number]; turn: [number, number, number]; seed: number; thigh?: boolean}) {
  const g = useMemo(() => surface(64, 48, (u, v) => {
    const a = u * Math.PI * 2, along = v * 2 - 1, x = thigh ? along * .078 : -.075 + v * .165;
    // the drumstick is fat at one end and thin where the bone comes out
    const r = thigh ? .056 * Math.pow(Math.max(0, 1 - along ** 2), .42) : v < .36 ? .05 * Math.sqrt(Math.max(0, 1 - ((.36 - v) / .36) ** 2)) : .017 + .033 * Math.pow(Math.cos((v - .36) / .64 * Math.PI / 2), 1.25);
    const big = fbm(u, v + seed * .37, 5, 2) - .5, small = fbm(u, v + seed * .73, 16, 3) - .5, rough = Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) ** .4, bump = r + (big * .026 + small * .02) * rough;
    return [x, Math.cos(a) * bump * (thigh ? .78 : 1), Math.sin(a) * bump * (thigh ? 1.12 : 1)];
  }), []);
  return <group position={at} rotation={turn}>
    <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial map={crust()} roughness={.88} side={DoubleSide} /></mesh>
    {!thigh && <><Cy at={[.107, 0, 0]} r={.0105} h={.05} turn={[0, 0, Math.PI / 2]} color="#F3E3C4" rough={.5} />{[-1, 1].map(k => <Orb key={k} at={[.133, 0, k * .0085]} r={.0125} color="#F8EBD0" rough={.45} />)}</>}
  </group>;
}
/** Crispy fried chicken on a banana leaf: drumsticks with the bones outwards, and thighs in the middle. */
export function FriedChicken() {
  return <Lines.Provider value={false}>
    <LeafPlate at={[0, 0, 0]} r={.25} turn={.3} />
    {[.35, 1.55, 2.75, 3.95, 5.2].map((a, i) => <Piece key={i} seed={i + 1} at={[Math.cos(a) * .095, .082, Math.sin(a) * .095]} turn={[i * 1.3, -a, .1]} />)}
    <Piece thigh seed={7} at={[-.045, .15, .035]} turn={[.1, .7, .12]} /><Piece thigh seed={8} at={[.06, .148, -.035]} turn={[-.15, 2.3, -.1]} />
    <Piece seed={9} at={[.0, .208, .012]} turn={[.6, -.5, .16]} />
  </Lines.Provider>;
}
/** Filipino spaghetti on an oval platter: sweet red sauce, slices of hotdog and plenty of cheese. */
export function Spaghetti() {
  const X = .2, Z = .155, H = .085, put = (u: number, a: number, more = 0) => {const [x, y, z] = on(u, a, X, Z, H, more); return [x, y + .028, z] as [number, number, number];};
  const sauce = useMemo(() => surface(72, 14, (u, v) => {
    const a = u * Math.PI * 2, edge = .74 + .1 * Math.sin(a * 5 + 1) + .07 * Math.sin(a * 9 + 2) + .04 * Math.sin(a * 14), k = v * edge, [x, y, z] = on(k, a, X, Z, H);
    return [x, y + .008 * (1 - v ** 6) + .005 * Math.sin(x * 160) * Math.cos(z * 150) - .02 * v ** 8, z];
  }), []);
  return <Lines.Provider value={false}>
    <group scale={[1, 1, .78]}><Turned at={[0, 0, 0]} profile={[[.01, 0], [.17, 0], [.262, .034], [.256, .04], [.168, .012], [.01, .012]]} color="#F6F1E4" rough={.18} /><Ring at={[0, .037, 0]} r={.256} thick={.004} turn={[Math.PI / 2, 0, 0]} color="#3A6AB8" /></group>
    <group position={[0, .024, 0]}><Orb at={[0, 0, 0]} r={1} scale={[X * .68, H * .78, Z * .68]} color="#DE9A48" /><Noodles seed={9} n={105} rx={X} rz={Z} h={H} thick={.0052} color="#F0B45A" />
      {/* the sauce covers the top and runs down between the noodles */}
      <mesh geometry={sauce} castShadow receiveShadow><meshStandardMaterial color="#C22C14" roughness={.3} side={DoubleSide} /></mesh>
      {Array.from({length: 40}, (_, i) => {const [x, y, z] = on(Math.sqrt((i + .5) / 40) * .66, i * 2.4, X, Z, H); return <Orb key={i} at={[x, y + .004, z]} r={.0085 + (i % 3) * .002} scale={[1.2, .7, 1]} color={i % 2 ? '#8E3A1C' : '#A8441E'} rough={.55} />;})}</group>
    {Array.from({length: 11}, (_, i) => <group key={i} position={put(.12 + (i * .31) % .62, i * 2.15, .012)} rotation={[.35 * Math.sin(i * 3), i, .35 * Math.cos(i * 2)]}><Cy at={[0, 0, 0]} r={.0215} h={.013} color="#C8381E" rough={.35} /><Cy at={[0, .0068, 0]} r={.0185} h={.002} color="#F0805A" rough={.45} /></group>)}
    {Array.from({length: 90}, (_, i) => <RB key={i} at={put(Math.sqrt(((i * 37) % 90) / 90) * .62, i * 2.4, .018 + (i % 4) * .003)} size={[.026, .0036, .0044]} r={.001} turn={[(i % 5 - 2) * .18, i * 1.9, (i % 3 - 1) * .25]} color={i % 2 ? '#FFD65A' : '#FFC83A'} rough={.55} />)}
  </Lines.Provider>;
}
/** A place set for one person who sits at -z: a clean plate, a spoon and fork, and a glass. */
export function PlaceSetting() {
  return <Lines.Provider value={false}>
    <Turned at={[0, 0, 0]} profile={[[.01, 0], [.072, 0], [.122, .02], [.118, .025], [.07, .009], [.01, .009]]} color="#FAF6EA" rough={.16} />
    <Ring at={[0, .0235, 0]} r={.118} thick={.0032} turn={[Math.PI / 2, 0, 0]} color="#3A6AB8" /><Ring at={[0, .0105, 0]} r={.071} thick={.002} turn={[Math.PI / 2, 0, 0]} color="#3A6AB8" />
    <group position={[-.155, .006, 0]}><RB at={[0, 0, -.035]} size={[.009, .005, .13]} r={.002} color="#D4D8DC" metal={.8} rough={.25} /><Orb at={[0, .001, .05]} r={.02} scale={[.85, .22, 1.35]} color="#D4D8DC" metal={.8} rough={.25} /></group>
    <group position={[.155, .006, 0]}><RB at={[0, 0, -.035]} size={[.009, .005, .13]} r={.002} color="#D4D8DC" metal={.8} rough={.25} /><RB at={[0, 0, .037]} size={[.03, .005, .02]} r={.002} color="#D4D8DC" metal={.8} rough={.25} />{[-.012, -.004, .004, .012].map(x => <RB key={x} at={[x, 0, .06]} size={[.0035, .004, .036]} r={.001} color="#D4D8DC" metal={.8} rough={.25} />)}</group>
    <mesh position={[.125, .055, .13]} castShadow><cylinderGeometry args={[.034, .027, .11, 24, 1, true]} /><meshStandardMaterial color="#CFE6EC" transparent opacity={.45} roughness={.05} metalness={.1} side={2} /></mesh>
    <Cy at={[.125, .006, .13]} r={.027} h={.01} color="#BFD8E0" rough={.08} /><Ring at={[.125, .11, .13]} r={.034} thick={.0018} turn={[Math.PI / 2, 0, 0]} color="#F2FAFC" />
  </Lines.Provider>;
}

const TUB = {w: .27, d: .19, h: .085};
/** A plastic food container you can see through, with whatever is put in it. */
function Tub({children}: {children?: React.ReactNode}) {
  const {w, d, h} = TUB, side = (at: [number, number, number], size: [number, number, number]) => <mesh position={at}><boxGeometry args={size} /><meshStandardMaterial color="#E4F2F4" transparent opacity={.34} roughness={.12} depthWrite={false} /></mesh>;
  return <group>
    <RB at={[0, .004, 0]} size={[w - .02, .008, d - .02]} r={.003} color="#DCECEE" rough={.2} />{children}
    {[-1, 1].map(k => <group key={k}>{side([0, h / 2, k * (d / 2 - .004)], [w - .01, h, .004])}{side([k * (w / 2 - .004), h / 2, 0], [.004, h, d - .01])}
      <RB at={[0, h, k * d / 2]} size={[w + .012, .008, .011]} r={.003} color="#F2FAFA" rough={.2} /><RB at={[k * w / 2, h, 0]} size={[.011, .008, d + .012]} r={.003} color="#F2FAFA" rough={.2} /></group>)}
  </group>;
}
/** The lid of a container, lying flat; its underside is at 0. */
export function TubLid({color = '#D8483A'}: {color?: string}) {
  return <Lines.Provider value={false}><RB at={[0, .008, 0]} size={[TUB.w + .03, .016, TUB.d + .03]} r={.007} color={color} rough={.35} /><RB at={[0, .018, 0]} size={[TUB.w - .03, .006, TUB.d - .03]} r={.003} color={color} rough={.3} /></Lines.Provider>;
}
/** Noodles pressed against the wall of a container. */
const pressed = (id: string, dark: string, mid: string, light: string) => paint(`pressed${id}`, 512, 256, (x, w, h) => {
  const r = dice(id.length * 7 + 3); x.fillStyle = dark; x.fillRect(0, 0, w, h); x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {let px = r() * w, py = r() * h, a = r() * 7; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) {a += (r() - .5) * 1.5; px += Math.cos(a) * 20; py += Math.sin(a) * 12; x.lineTo(px, py);} const d = x.getTransform(); x.strokeStyle = 'rgba(90,40,10,.35)'; x.lineWidth = 12; x.stroke(); x.setTransform(d); x.strokeStyle = r() < .5 ? mid : light; x.lineWidth = 8.5; x.stroke();}
});
const FILL = {rx: TUB.w * .53, rz: TUB.d * .53};
const PancitIn = ({flat = false}: {/** Under a lid: nothing sticks out. */ flat?: boolean}) => <group position={[0, .022, 0]}><RB at={[0, .02, 0]} size={[TUB.w - .035, .06, TUB.d - .035]} r={.02} color="#FFFFFF" map={pressed('pancit', '#B8822E', '#E2B04E', '#F4CF7C')} />{!flat && <><Noodles seed={15} n={90} rx={FILL.rx * .84} rz={FILL.rz * .84} h={.062} thick={.0042} color="#EDBE62" />
  {Array.from({length: 12}, (_, i) => <RB key={i} at={[((i * .37) % 1 - .5) * .17, .066 + (i % 3) * .003, ((i * .61) % 1 - .5) * .1]} size={[.042, .007, .01]} r={.003} turn={[.15, i * 1.3, .2 * (i % 2 ? 1 : -1)]} color={i % 2 ? '#F0772A' : '#4E9A3A'} rough={.4} />)}
  {[[-.06, .02], [.05, -.025]].map(([x, z], i) => <Ring key={i} at={[x, .08, z]} r={.019} thick={.009} arc={4.1} turn={[-1.3, 0, i * 2]} color="#F58A5C" rough={.35} />)}</>}</group>;
const SpaghettiIn = ({flat = false}: {flat?: boolean}) => <group position={[0, .022, 0]}><RB at={[0, .02, 0]} size={[TUB.w - .035, .06, TUB.d - .035]} r={.02} color="#FFFFFF" map={pressed('ispageti', '#A8381A', '#E8A04C', '#D8542A')} />{!flat && <><Noodles seed={19} n={80} rx={FILL.rx * .84} rz={FILL.rz * .84} h={.056} thick={.005} color="#F0B45A" />
  <Orb at={[0, .046, 0]} r={1} scale={[.092, .026, .056]} color="#C22C14" rough={.3} />
  {Array.from({length: 7}, (_, i) => <Cy key={i} at={[Math.cos(i * 2.3) * .055, .069, Math.sin(i * 2.3) * .03]} r={.017} h={.011} turn={[.25, i, .2]} color="#D8442A" rough={.35} />)}
  {Array.from({length: 40}, (_, i) => <RB key={i} at={[Math.cos(i * 2.4) * .075 * Math.sqrt(i / 40), .079, Math.sin(i * 2.4) * .043 * Math.sqrt(i / 40)]} size={[.022, .0034, .004]} r={.001} turn={[.1, i * 1.9, .1]} color={i % 2 ? '#FFD65A' : '#FFC83A'} />)}</>}</group>;
// drumsticks side by side with their bones up, so it is chicken at first sight
const ChickenIn = () => <group position={[0, .012, 0]}>{[[-.082, -.036, .95, .2], [-.022, -.042, 1.15, -.3], [.042, -.036, .9, .25], [-.06, .03, 1.05, -.2], [.004, .034, .85, .15], [.068, .03, 1.1, -.25]].map(([x, z, up, a], i) => <group key={i} scale={.8} position={[x, .052 + (i % 2) * .006, z]}><Piece seed={i + 1} at={[0, 0, 0]} turn={[0, a, up]} /></group>)}</group>;
/** The food nobody touched, in open containers. */
export const TubPancit = () => <Lines.Provider value={false}><Tub><PancitIn /></Tub></Lines.Provider>;
export const TubSpaghetti = () => <Lines.Provider value={false}><Tub><SpaghettiIn /></Tub></Lines.Provider>;
export const TubChicken = () => <Lines.Provider value={false}><Tub><ChickenIn /></Tub></Lines.Provider>;
/** Two containers that are closed already, one on the other. */
export const TubsClosed = () => <Lines.Provider value={false}><Tub><SpaghettiIn flat /></Tub><group position={[0, TUB.h, 0]}><TubLid color="#3E86B8" /></group>
  <group position={[.008, TUB.h + .024, .004]} rotation={[0, .06, 0]}><Tub><PancitIn flat /></Tub><group position={[0, TUB.h, 0]}><TubLid color="#D8483A" /></group></group></Lines.Provider>;
