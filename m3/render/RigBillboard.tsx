import React, {useEffect, useMemo} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CanvasTexture, SRGBColorSpace, LinearFilter, DoubleSide} from 'three';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {RigSvg} from './RigSvg';
import type {Pose} from '../rig/performer.ts';

/** Same billboard + material as V4 NoaHybrid (so lighting/look match the approved style), fed by the V5 rig. */
export function RigBillboard({pose, character}: {pose: Pose; character: string}) {
  const canvas = useMemo(() => {const c = document.createElement('canvas'); c.width = 800; c.height = 1200; return c;}, []);
  const texture = useMemo(() => {const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = false; return t;}, [canvas]);
  const svg = useMemo(() => renderToStaticMarkup(<RigSvg pose={pose} character={character} />), [pose, character]);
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
