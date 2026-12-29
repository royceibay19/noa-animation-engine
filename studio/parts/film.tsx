// What a film camera adds: blurry distance, smear when the camera moves fast, and a glow round bright things.
// A scene opts in with <Film />. The scene is drawn as usual, then this filters the finished picture.
import React, {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {WebGLRenderTarget, DepthTexture, FramebufferTexture, ShaderMaterial, Scene, Mesh, PlaneGeometry, OrthographicCamera, PerspectiveCamera, Matrix4, Vector2, LinearFilter} from 'three';

const VERT = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}';
const BRIGHT = `uniform sampler2D map; uniform float threshold; varying vec2 vUv;
void main(){vec3 c=texture2D(map,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(threshold,1.,l),1.);}`;
const BLUR = `uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
void main(){vec3 s=texture2D(map,vUv).rgb*.227;
for(int i=1;i<5;i++){float w=i==1?.1945:i==2?.1216:i==3?.054:.0162; s+=(texture2D(map,vUv+step*float(i)).rgb+texture2D(map,vUv-step*float(i)).rgb)*w;}
gl_FragColor=vec4(s,1.);}`;
const FINAL = `uniform sampler2D map; uniform sampler2D depth; uniform sampler2D glow;
uniform float near, far, focus, dof, bloom, motion, aspect, vignette, foreground, softFrom, softTo; uniform mat4 unproject, previous; varying vec2 vUv;
float dist(float d){return near*far/(far-d*(far-near));}
float coc(float z){return max(smoothstep(focus*softFrom,focus*softTo,z), foreground*(1.-smoothstep(focus*.3,focus*.72,z)));}
void main(){
  float d=texture2D(depth,vUv).x, z=dist(d), c=coc(z);
  vec3 col=texture2D(map,vUv).rgb;
  vec4 world=unproject*vec4(vUv*2.-1., d*2.-1., 1.); world/=world.w;
  vec4 was=previous*world; vec2 vel=(vUv-(was.xy/was.w*.5+.5))*motion;
  float speed=length(vel); if(speed>.045) vel*=.045/speed;
  if(dof>0.){
    float radius=c*dof*.011; vec3 s=col; float n=1.;
    for(int i=1;i<32;i++){
      float a=float(i)*2.39996, r=sqrt(float(i)/32.)*radius; vec2 at=vUv+vec2(cos(a)*r, sin(a)*r*aspect);
      float sz=dist(texture2D(depth,at).x); float w=sz>=z-.4?1.:coc(sz);
      s+=texture2D(map,at).rgb*w; n+=w;
    }
    col=s/n;
  }
  float smear=smoothstep(.003,.014,speed);
  if(smear>0.){vec3 s=vec3(0.); for(int i=0;i<12;i++) s+=texture2D(map, vUv+vel*(float(i)/11.-.5)).rgb; col=mix(col,s/12.,smear);}
  col+=texture2D(glow,vUv).rgb*bloom;
  col*=1.-vignette*smoothstep(.3,.85,length((vUv-.5)*vec2(1.15,1.)));
  gl_FragColor=vec4(col,1.);
}`;

export function Film({bloom = .45, threshold = .84, dof = 1, motion = .7, vignette = 0, foreground = 1, soft = [1.3, 3.4]}: {bloom?: number; threshold?: number; dof?: number; motion?: number; vignette?: number; foreground?: number; soft?: [number, number]}) {
  const {gl, size} = useThree();
  const ratio = gl.getPixelRatio(), w = Math.round(size.width * ratio), h = Math.round(size.height * ratio);
  const k = useMemo(() => {
    const depth = new WebGLRenderTarget(w, h, {depthTexture: new DepthTexture(w, h)});
    const frame = new FramebufferTexture(w, h); frame.minFilter = LinearFilter; frame.magFilter = LinearFilter;
    const small = () => new WebGLRenderTarget(w >> 2, h >> 2);
    const shader = (fragmentShader: string, uniforms: Record<string, {value: unknown}>) => new ShaderMaterial({vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false});
    const scene = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
    return {depth, frame, a: small(), b: small(), scene, quad, flat: new OrthographicCamera(-1, 1, 1, -1, 0, 1),
      bright: shader(BRIGHT, {map: {value: frame}, threshold: {value: .84}}),
      blur: shader(BLUR, {map: {value: null}, step: {value: new Vector2()}}),
      final: shader(FINAL, {map: {value: frame}, depth: {value: depth.depthTexture}, glow: {value: null}, near: {value: .1}, far: {value: 80}, focus: {value: 5},
        dof: {value: 1}, bloom: {value: .4}, motion: {value: .7}, vignette: {value: 0}, foreground: {value: 1}, softFrom: {value: 1.3}, softTo: {value: 3.4}, aspect: {value: w / h}, unproject: {value: new Matrix4()}, previous: {value: new Matrix4()}})};
  }, [w, h]);
  useEffect(() => () => {k.depth.dispose(); k.a.dispose(); k.b.dispose(); k.frame.dispose();}, [k]);
  useFrame(state => {
    const {gl, scene} = state, camera = state.camera as PerspectiveCamera;
    const draw = (material: ShaderMaterial, to: WebGLRenderTarget | null) => {k.quad.material = material; gl.setRenderTarget(to); gl.render(k.scene, k.flat);};
    gl.setRenderTarget(k.depth); gl.render(scene, camera);
    gl.setRenderTarget(null); gl.render(scene, camera);
    gl.copyFramebufferToTexture(k.frame);
    k.bright.uniforms.threshold.value = threshold;
    draw(k.bright, k.a);
    for (const spread of [1, 2.4]) {
      k.blur.uniforms.map.value = k.a.texture; k.blur.uniforms.step.value.set(spread / (w >> 2), 0); draw(k.blur, k.b);
      k.blur.uniforms.map.value = k.b.texture; k.blur.uniforms.step.value.set(0, spread / (h >> 2)); draw(k.blur, k.a);
    }
    const u = k.final.uniforms, {focus, before} = camera.userData as {focus?: number; before?: {pos: [number, number, number]; look: [number, number, number]}};
    u.glow.value = k.a.texture; u.near.value = camera.near; u.far.value = camera.far; u.focus.value = focus ?? 5;
    u.vignette.value = vignette; u.foreground.value = foreground; u.softFrom.value = soft[0]; u.softTo.value = soft[1]; u.dof.value = dof; u.bloom.value = bloom; u.motion.value = before ? motion : 0;
    u.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    const past = camera.clone();
    if (before) {past.position.set(...before.pos); past.lookAt(...before.look); past.updateMatrixWorld();}
    u.previous.value.multiplyMatrices(past.projectionMatrix, past.matrixWorldInverse);
    draw(k.final, null);
  }, 1);
  return null;
}
