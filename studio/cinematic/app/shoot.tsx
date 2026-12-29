// The page previews.mjs photographs: one asset at a time, drawn by the same code as in a scene, and measured.
import React, {useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {useFrame, useThree} from '@react-three/fiber';
import {Box3, Group, InstancedMesh, Mesh, Vector3} from 'three';
import type {Material, PerspectiveCamera, Texture} from 'three';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../../parts/stage.tsx';
import {Light} from '../../parts/set.tsx';
import {Mat} from '../../parts/props/base.tsx';
import {ToonMaterial} from '@v4/environments/core/ToonMaterial';
import type {ToonStyle} from '@v4/environments/core/ToonMaterial';
import {Cinema} from '../cinema.tsx';
import type {Doc, Scene} from '../format.ts';
import {Cast, Thing} from '../world.tsx';
import {V4Cast} from '../v4.tsx';
import {TEXTURE} from '../props.tsx';
import type {TextureName} from '../names.ts';
import type {Kind} from '../library.ts';

type Ask = {name: string; kind: Exclude<Kind, 'picture'>};
type Found = {lo: number[]; hi: number[]} | null;
const seen: {box: Found} = {box: null};

/** Measures what is inside and stands the camera so that it fills the picture. Light glows are not part of a thing's size. */
function Fit({flat, person, children}: {flat: boolean; person: boolean; children: React.ReactNode}) {
  const ref = useRef<Group>(null), camera = useThree(s => s.camera) as PerspectiveCamera;
  useFrame(() => {
    const all = new Box3(), one = new Box3();
    ref.current!.updateWorldMatrix(true, true);
    ref.current!.traverse(o => {
      const m = o as Mesh, skin = m.material as Material;
      if (!m.isMesh || !m.visible || Array.isArray(skin) || (skin.transparent && !skin.depthWrite)) return;
      // leaves and grass are one shape drawn many times: the box around all of them
      const own = m as InstancedMesh;
      if (own.isInstancedMesh) own.computeBoundingBox(); else if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      all.union(one.copy(own.isInstancedMesh ? own.boundingBox! : m.geometry.boundingBox!).applyMatrix4(m.matrixWorld));
    });
    if (all.isEmpty()) return;
    seen.box = {lo: all.min.toArray(), hi: all.max.toArray()};
    // a person: the upper half, so the face can be recognised
    if (person) all.min.y = all.max.y - (all.max.y - all.min.y) * .62;
    const mid = all.getCenter(new Vector3()), way = (flat ? new Vector3(0, .04, 1) : new Vector3(.42, .34, 1)).normalize();
    camera.fov = 26; camera.near = .01; camera.far = 200;
    camera.position.copy(mid).add(way); camera.lookAt(mid); camera.updateMatrixWorld();
    // the furthest any corner sticks out decides the distance
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1), k = Math.tan(13 * Math.PI / 180);
    let d = .01;
    for (const x of [all.min.x, all.max.x]) for (const y of [all.min.y, all.max.y]) for (const z of [all.min.z, all.max.z]) {
      const p = new Vector3(x, y, z).sub(mid); d = Math.max(d, p.dot(way) + Math.max(Math.abs(p.dot(right)), Math.abs(p.dot(up))) / k);
    }
    camera.position.copy(mid).addScaledVector(way, d * 1.06); camera.updateProjectionMatrix();
  });
  return <group ref={ref}>{children}</group>;
}
const stand = (place: string): Doc => ({format: 'noa-cinematic', version: 1, title: 'preview', fps: 30, durationInFrames: 90, frame: '9:16', captions: 'none', scenes: [{
  id: 'a', startFrame: 0, endFrame: 90, place, light: {preset: place.startsWith('v4:') ? 'v4:neutral' : /itchen|Room/.test(place) ? 'indoor' : 'day'}, camera: {type: 'shots', fov: 42, shots: [{frame: 0, pos: [.5, 2.1, 6.4], look: [0, 1.15, -.4]}]}, actors: [], props: []} as Scene]});

function Sample({name, kind}: Ask) {
  const frame = useCurrentFrame();
  if (kind === 'texture') return <Swatch map={TEXTURE[name as TextureName]()} />;
  const old = name.startsWith('v4:'), person = kind === 'character', a = {id: 'a', who: name, at: [0, 0, 0] as [number, number, number], keys: [{frame: 0, face: 'happy' as const, arms: 'rest' as const}], emotion: 'neutral', motion: 'idle'};
  return <Stage time="sunny" width={240} height={240}>
    <Light back="#4B5056" fill={['#FFFFFF', '#8A7A6A', 1.1]} sun={['#FFE6C0', 2.3, [-3, 5, 5]]} rim={['#BFD8FF', 1.2]} haze={[500, 900]} />
    <Fit flat={person} person={person}>
      {person ? (old ? <V4Cast a={a} frame={frame} local={frame} fps={30} /> : <Cast a={a} frame={frame} fps={30} />)
        : kind === 'material' ? <mesh><sphereGeometry args={[.5, 48, 32]} />{old ? <ToonMaterial color="#D8784A" style={name.slice(8) as ToonStyle} /> : <Mat color="#D8784A" />}</mesh>
        : <Thing p={{id: 'a', asset: name, at: [0, 0, 0]}} t={frame / 30} />}
    </Fit>
  </Stage>;
}
/** The painted picture itself. */
function Swatch({map}: {map: Texture}) {
  const draw = (c: HTMLCanvasElement | null) => {
    if (!c) return;
    const from = map.image as HTMLCanvasElement, side = Math.min(from.width, from.height);
    c.getContext('2d')!.drawImage(from, (from.width - side) / 2, 0, side, side, 0, 0, 240, 240);
  };
  return <canvas ref={draw} width={240} height={240} style={{display: 'block', background: '#4B5056'}} />;
}

let show: (a: Ask & {n: number}) => void, count = 0;
function Page() {
  const [ask, set] = useState<(Ask & {n: number}) | null>(null);
  show = set;
  if (!ask) return null;
  const place = ask.kind === 'place', common = {durationInFrames: 90, fps: 30, initialFrame: 20, acknowledgeRemotionLicense: true as const};
  return <div id="shot" style={{position: 'absolute', left: 0, top: 0, width: 240, height: place ? 427 : 240, overflow: 'hidden'}}>
    {place ? <Player key={ask.n} component={Cinema} inputProps={{doc: stand(ask.name), words: []}} compositionWidth={540} compositionHeight={960} style={{width: 240, height: 427}} {...common} />
      : <Player key={ask.n} component={Sample} inputProps={{name: ask.name, kind: ask.kind}} compositionWidth={240} compositionHeight={240} style={{width: 240, height: 240}} {...common} />}
  </div>;
}
Object.assign(window, {shoot: (name: string, kind: Ask['kind']) => {seen.box = null; show({name, kind, n: ++count});}, measured: () => seen.box});
document.body.style.margin = '0';
createRoot(document.getElementById('root')!).render(<Page />);
