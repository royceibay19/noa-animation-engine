const fs=require('fs'),path=require('path'),cp=require('child_process');
const root='src/Root.tsx', set='src/environments/sets/FloodedStreetSet.tsx';
const files={};
files['src/WaterInteraction.tsx']=`import React from 'react';
export type WaterPosition=[number,number,number];
export function waterPath(frame:number,fps:number):WaterPosition {const t=Math.max(0,Math.min(1,frame/(fps*7)));return [-.85+1.7*t,0,-.35+.7*t];}
export function WaterInteraction({frame,fps,waterY=.35}:{frame:number;fps:number;waterY?:number}){
 const t=frame/fps;const step=.65;
 return <group>{Array.from({length:4},(_,i)=>{const n=Math.floor(t/step)-i;const age=t-n*step;if(n<0||n*step>7||age>1.8)return null;const p=waterPath(n*step*fps,fps);const x=p[0]+(n%2===0?-.12:.12);const z=p[2];const r=.08+age*.48;return <group key={n}>
 <mesh position={[x,waterY+.025,z]} rotation={[-Math.PI/2,0,0]} renderOrder={4}><ringGeometry args={[r*.88,r,32]}/><meshBasicMaterial color="#e0c6a1" transparent opacity={Math.max(0,.65*(1-age/1.8))} depthWrite={false}/></mesh>
 {age<.7&&Array.from({length:14},(_,j)=>{const a=j*2.399+n;const v=.65+(j%4)*.17;const h=age*(1.8+(j%3)*.3)-3.8*age*age;if(h<0)return null;return <mesh key={j} position={[x+Math.cos(a)*v*age,waterY+h,z+Math.sin(a)*v*age]} scale={[.035,.055,.035]}><sphereGeometry args={[1,6,5]}/><meshStandardMaterial color="#b69b76" roughness={.35}/></mesh>;})}</group>;})}</group>;
}
`;
files['src/WaterPreview.tsx']=`import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {FloodedStreetSet} from './environments/sets/FloodedStreetSet';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {WaterInteraction,waterPath} from './WaterInteraction';
function Camera({x}:{x:number}){const {camera}=useThree();camera.position.set(x*.55,1.65,6.8);camera.lookAt(x*.55,1.12,-.15);camera.updateMatrixWorld();return null;}
export function WaterPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const p=waterPath(frame,fps);return <AbsoluteFill style={{backgroundColor:'#303d4d'}}><ThreeCanvas width={width} height={height} camera={{fov:40,near:.1,far:100}}><Camera x={p[0]}/><ambientLight intensity={1.4}/><directionalLight position={[3,5,4]} intensity={2}/><FloodedStreetSet frame={frame} fps={fps} rainIntensity={.65} actorPosition={p}/><group position={p}><CharacterViewContext.Provider value={.25}><NoaHybrid frame={Math.floor(frame*.7)} fps={fps} motion={frame<fps*7?'wade':'idle'} emotion="worried" speakingEnabled={false}/></CharacterViewContext.Provider></group><WaterInteraction frame={frame} fps={fps}/></ThreeCanvas><div style={{position:'absolute',bottom:130,left:60,right:60,textAlign:'center',background:'#151b29',color:'#ffe45b',fontFamily:'Arial',fontSize:48,padding:24,borderRadius:20}}>WATER INTERACTION LAB</div></AbsoluteFill>;}
`;
try{
if(!fs.existsSync(root)||!fs.existsSync(set))throw Error('Run inside noa-engine');
let r=fs.readFileSync(root,'utf8'),s=fs.readFileSync(set,'utf8');
if(r.includes('id="WaterPreview"'))throw Error('WaterPreview already installed');
function replace(s,a,b){if(!s.includes(a))throw Error('Expected source not found: '+a);return s.replace(a,b);}
s=replace(s,'rainIntensity=1}:{frame?:number;fps?:number;rain?:boolean;rainIntensity?:number}', 'rainIntensity=1,actorPosition}:{frame?:number;fps?:number;rain?:boolean;rainIntensity?:number;actorPosition?:V}');
s=replace(s,'{debris.map((d,i)=><group','{debris.map((d,i)=>{const dx=d.x-(actorPosition?.[0]??0),dz=d.z-(actorPosition?.[2]??0);const dist=Math.hypot(dx,dz);const push=actorPosition?Math.max(0,1-dist/1.8)*.4:0;return <group');
s=replace(s,'d.x+Math.sin(t*.7+d.a)*.08','d.x+Math.sin(t*.7+d.a)*.08+dx/Math.max(.1,dist)*push');
s=replace(s,'d.z+Math.cos(t*.4+d.a)*.12','d.z+Math.cos(t*.4+d.a)*.12+dz/Math.max(.1,dist)*push');
s=replace(s,'</group>)}\n <Ripples','</group>;})}\n <Ripples');
r=replace(r,'<Composition\n        id="NoaEpisode"','<Composition id="WaterPreview" component={WaterPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>\n      <Composition\n        id="NoaEpisode"');
files[root]="import {WaterPreview} from './WaterPreview';\n"+r;files[set]=s;
const originals=new Map(Object.keys(files).map(f=>[f,fs.existsSync(f)?fs.readFileSync(f):null]));
const backup='backup-water-v32-'+Date.now();
for(const [f,b] of originals){if(b){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);}}
try{for(const [f,v] of Object.entries(files))fs.writeFileSync(f,v);cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V3.2 installed. Backup: '+backup);}catch(e){for(const [f,b] of originals){if(b)fs.writeFileSync(f,b);else if(fs.existsSync(f))fs.unlinkSync(f);}throw Error('Validation failed; original files restored. '+e.message);}
}catch(e){console.error(e.message);process.exitCode=1;}
