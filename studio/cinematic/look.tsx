// Draws the cinematic look: the scene is drawn as usual, then this filters the finished picture. It knows how far away everything is,
// so ink, haze, mist and depth follow the scene and not the screen. Captions are not part of the picture and stay as they are.
import React, {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {Color, DataTexture, DataUtils, DepthTexture, FramebufferTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RedFormat, RepeatWrapping, Scene as World, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget} from 'three';
import type {DirectionalLight, Material, Object3D, PerspectiveCamera} from 'three';
import {FLOORS, GRADES, curveAt} from './look.ts';
import {INK} from '../parts/props/base.tsx';
import {TEXTURE} from './props.tsx';
import type {PatternName} from './names.ts';
import type {FloorName, Look, Quality, Render} from './look.ts';

const VERT = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}';
const FRAG = `uniform sampler2D map, depth, lut; uniform float near, far, focus, exposure, contrast, saturation, warmth, grading, fade, gradeSat, ink, hazeFrom, haze, mist, air, angle;
uniform vec3 eye;
uniform vec3 dark, light, inkColor, airColor; uniform vec2 dot1, cell; uniform mat4 unproject; varying vec2 vUv;
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float inv(vec2 at){return 1./near-texture2D(depth,at).x*(1./near-1./far);}
// one over the distance is a straight line across any flat surface, so whatever bends it is the edge of a shape
float edge(vec2 at){
  // whole cells of the distance picture on both sides, or a flat floor seen at a slant would count as bent
  at=(floor(at/cell)+.5)*cell; vec2 n=max(vec2(1.),floor(dot1*ink*.5/cell+.5)), o=n*cell, q=max(vec2(1.),floor(n*.7+.5))*cell; float w=inv(at);
  float l=inv(at-vec2(o.x,0.)), r=inv(at+vec2(o.x,0.)), d=inv(at-vec2(0.,o.y)), u=inv(at+vec2(0.,o.y));
  float most=max(max(abs(l+r-2.*w),abs(d+u-2.*w)),max(abs(inv(at+q)+inv(at-q)-2.*w),abs(inv(at+vec2(q.x,-q.y))+inv(at-vec2(q.x,-q.y))-2.*w)))/w;
  // round things are made of small flat pieces, which show where they curve away: there only a real gap counts
  float step1=angle*o.y/dot1.y, slant=max(abs(r-l),abs(u-d))*.5/w/step1;
  return max(smoothstep(.9,1.8,most/step1)*(1.-smoothstep(1.6,3.2,slant)),smoothstep(.007,.015,most));
}
void main(){
  vec3 c=texture2D(map,vUv).rgb;
  float z=focus, y=0.;
  if(ink+haze+mist+air>0.){z=1./inv(vUv); vec4 p=unproject*vec4(vUv*2.-1.,texture2D(depth,vUv).x*2.-1.,1.);
    // mist is looked at 12 metres away at most, so it thins out towards the horizon and has no edge against the sky
    y=mix(eye.y,p.y/p.w,min(1.,12./max(z,.01)));}
  if(ink>0.){
    float e=0.; for(int i=0;i<4;i++) e+=edge(vUv+dot1*vec2(i<2?-.25:.25,i==0||i==2?-.25:.25));
    c=mix(c,inkColor,e*.25*(1.-.8*smoothstep(10.,30.,z)));
  }
  c=lin(c);
  float t=air*(1.-exp(-max(0.,z-focus)/6.)); c=mix(c,mix(vec3(luma(c)),airColor,.7),t);
  t=haze*(1.-exp(-max(0.,z-hazeFrom)/5.)); c=mix(c,airColor,t);
  t=mist*exp(-max(y,0.)/.42)*(1.-exp(-z/2.5)); c=mix(c,airColor,t);
  c*=exp2(exposure);
  c*=vec3(1.+.3*warmth,1.+.02*warmth,1.-.34*warmth);
  c=srgb(clamp(c,0.,1.));
  float l=luma(c); vec3 g=c*mix(dark,light,smoothstep(.1,.9,l)); g=mix(vec3(luma(g)),g,gradeSat); g=fade+g*(1.-fade); c=mix(c,g,grading);
  c=clamp((c-.5)*contrast+.5,0.,1.);
  c=(c*255.+.5)/256.; c=vec3(texture2D(lut,vec2(c.r,.5)).r,texture2D(lut,vec2(c.g,.5)).r,texture2D(lut,vec2(c.b,.5)).r);
  c=mix(vec3(luma(c)),c,saturation);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

/** Leaves out of the distance picture what is not solid (rain, smoke, glass) and the faces drawn on 3D heads, so they get no ink line of their own. Gives back how to undo it. */
function solidOnly(scene: Object3D) {
  const changed: Material[] = [];
  scene.traverse(o => {
    const m = o as Mesh;
    if (!m.material) return;
    for (const material of Array.isArray(m.material) ? m.material : [m.material])
      if (material.transparent && material.depthWrite && !(material.alphaTest > 0 && m.geometry.type === 'PlaneGeometry')) {material.depthWrite = false; changed.push(material);}
  });
  return () => {for (const m of changed) m.depthWrite = true;};
}
/** The colour of the air: the background of the scene, lit by its main lamp. Mixed as the eye sees it, so dark scenes keep dark air. */
function airOf(scene: World) {
  let sun: DirectionalLight | undefined;
  scene.traverse(o => {const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow) sun ??= l;});
  return new Color(scene.background instanceof Color ? scene.background : '#9FB4C4').convertLinearToSRGB().lerp(new Color(sun?.color ?? '#FFFFFF').convertLinearToSRGB(), .3).convertSRGBToLinear();
}

export function Filter({look = {}, render = {}}: {look?: Look; render?: Render}) {
  const gl = useThree(s => s.gl), size = useThree(s => s.size), ratio = useThree(s => s.viewport.dpr), w = Math.round(size.width * ratio), h = Math.round(size.height * ratio);
  const far = !!(render.ink || render.fog || render.depth || look.haze?.intensity);
  const k = useMemo(() => {
    // the distance picture is twice as fine, for smooth ink lines, up to what a graphics card can hold
    const fine = Math.max(1, Math.min(2, 4096 / h));
    const frame = new FramebufferTexture(w, h); frame.minFilter = frame.magFilter = LinearFilter;
    const depth = far ? new WebGLRenderTarget(Math.round(w * fine), Math.round(h * fine), {depthTexture: new DepthTexture(Math.round(w * fine), Math.round(h * fine)), minFilter: NearestFilter, magFilter: NearestFilter}) : null;
    const scene = new World(), quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false, uniforms: {
      map: {value: frame}, depth: {value: depth?.depthTexture ?? null}, lut: {value: null}, unproject: {value: new Matrix4()}, dot1: {value: new Vector2()}, cell: {value: new Vector2()}, eye: {value: new Vector3()}, dark: {value: new Vector3()}, light: {value: new Vector3()},
      inkColor: {value: new Color(INK).convertLinearToSRGB()}, airColor: {value: new Color()},
      ...Object.fromEntries(['near', 'far', 'focus', 'exposure', 'contrast', 'saturation', 'warmth', 'grading', 'fade', 'gradeSat', 'ink', 'hazeFrom', 'haze', 'mist', 'air', 'angle'].map(n => [n, {value: 0}]))}}));
    quad.frustumCulled = false; scene.add(quad);
    return {frame, depth, scene, quad, flat: new OrthographicCamera(-1, 1, 1, -1, 0, 1)};
  }, [w, h, far]);
  useEffect(() => () => {k.frame.dispose(); k.depth?.depthTexture?.dispose(); k.depth?.dispose(); k.quad.geometry.dispose(); k.quad.material.dispose();}, [k]);
  const curve = look.curve ?? [0, 0, 0], lut = useMemo(() => {
    const t = new DataTexture(Uint16Array.from({length: 256}, (_, i) => DataUtils.toHalfFloat(curveAt(curve, i / 255))), 256, 1, RedFormat, HalfFloatType);
    t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true;
    return t;
  }, [curve.join()]);
  useEffect(() => () => lut.dispose(), [lut]);
  useFrame(state => {
    const camera = state.camera as PerspectiveCamera, scene = state.scene as World, u = k.quad.material.uniforms, set = (o: Record<string, number>) => {for (const [n, v] of Object.entries(o)) u[n].value = v;};
    gl.setRenderTarget(null); gl.render(scene, camera);
    gl.copyFramebufferToTexture(k.frame);
    if (k.depth) {
      // the shadows were just made and are the same
      const undo = solidOnly(scene), shadows = gl.shadowMap.autoUpdate;
      gl.shadowMap.autoUpdate = false; gl.setRenderTarget(k.depth); gl.render(scene, camera);
      gl.setRenderTarget(null); gl.shadowMap.autoUpdate = shadows; undo();
    }
    const g = look.grade && GRADES[look.grade];
    set({near: camera.near, far: camera.far, focus: (camera.userData as {focus?: number}).focus ?? 5, exposure: look.exposure ?? 0, contrast: look.contrast ?? 1, saturation: look.saturation ?? 1, warmth: look.warmth ?? 0,
      grading: g ? look.gradeStrength ?? 1 : 0, fade: g ? g.fade : 0, gradeSat: g ? g.saturation : 1, ink: render.ink ?? 0, hazeFrom: look.haze?.distance ?? 0, haze: look.haze?.intensity ?? 0, mist: render.fog ?? 0, air: render.depth ?? 0,
      angle: 2 * Math.tan(camera.fov * Math.PI / 360) / size.height});
    if (g) {u.dark.value.set(...g.dark); u.light.value.set(...g.light);}
    u.lut.value = lut; if (k.depth) u.airColor.value.copy(airOf(scene)); u.dot1.value.set(1 / size.width, 1 / size.height); u.eye.value.copy(camera.position); if (k.depth) u.cell.value.set(1 / k.depth.width, 1 / k.depth.height);
    u.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    gl.render(k.scene, k.flat);
  }, 1);
  return null;
}

/** How wide one repeat of a pattern is, in metres. */
const REPEAT = 1.8, WIDE = 34;
/** A smooth floor laid over the floor of the place, which is at height 0 everywhere. */
export function StudioFloor({name, pattern}: {name: FloorName; pattern?: PatternName}) {
  // a copy, because the same picture is on other things with another number of repeats
  const map = useMemo(() => {if (!pattern) return null; const t = TEXTURE[pattern]().clone(); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(WIDE * 2 / REPEAT); t.needsUpdate = true; return t;}, [pattern]);
  useEffect(() => () => map?.dispose(), [map]);
  return <mesh position={[0, .008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <circleGeometry args={[WIDE, 96]} /><meshStandardMaterial key={pattern ?? 'smooth'} color={FLOORS[name].color} map={map} roughness={map ? .8 : .55} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-4} /></mesh>;
}

/** Picture dots for each dot of the screen, and how fine the shadows are. Without a quality, everything is as designed. */
export const dotsFor = (q?: Quality) => q && Math.min(4, (typeof window === 'undefined' ? 1 : window.devicePixelRatio) * (q === 'high' ? 2 : .5));
export function ShadowQuality({q}: {q: Quality}) {
  const scene = useThree(s => s.scene), was = useRef(new Map<DirectionalLight, number>());
  const set = (l: DirectionalLight, to: number) => {l.shadow.mapSize.set(to, to); l.shadow.map?.dispose(); l.shadow.map = null;};
  // a change of light can bring new lamps, so this looks again each time, but only touches a lamp that is not right yet
  useLayoutEffect(() => {
    const size = q === 'high' ? 4096 : 1024;
    scene.traverse(o => {const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow && l.shadow.mapSize.x !== size) {if (!was.current.has(l)) was.current.set(l, l.shadow.mapSize.x); set(l, size);}});
  });
  useLayoutEffect(() => () => {for (const [l, size] of was.current) set(l, size); was.current.clear();}, []);
  return null;
}
