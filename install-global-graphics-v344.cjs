const fs=require('fs'), path=require('path'), cp=require('child_process');
const root=process.cwd();
const files=['src/Environment.tsx','src/LightingSystem.tsx','src/Episode.tsx'];
const originals=new Map(files.map(f=>[f,fs.readFileSync(f,'utf8')]));
const newFile='src/environments/GlobalGraphics.tsx';
if(fs.existsSync(newFile)) throw Error('GlobalGraphics already exists; refusing overwrite');
function replace(s,a,b){if(!s.includes(a))throw Error('Expected source not found: '+a);return s.replace(a,b);}
const graphics=`import React,{useMemo,useEffect} from 'react';
import {CanvasTexture,SRGBColorSpace,RepeatWrapping} from 'three';
export function LandscapeDetails({frame=0,fps=30,kind='park',wind=.3}:{frame?:number;fps?:number;kind?:string;wind?:number}){
 const t=frame/fps;
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;g.fillStyle=kind==='park'?'#71845b':'#95816a';g.fillRect(0,0,256,256);for(let i=0;i<1800;i++){const x=((i*73.137)%256),y=((i*119.71)%256);g.fillStyle=i%2?'rgba(255,255,255,.08)':'rgba(20,15,10,.12)';g.fillRect(x,y,1+i%4,1+i%3);}const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;tex.wrapS=tex.wrapT=RepeatWrapping;tex.repeat.set(5,5);return tex;},[kind]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <group>{kind==='park'&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,.012,0]} receiveShadow><planeGeometry args={[20,20]}/><meshStandardMaterial map={texture} roughness={.92}/></mesh>}{[-1,1].flatMap(side=>[0,1,2].map(i=><group key={side+':'+i} position={[side*(kind==='flood'?5.7:2.7+i*.4),0,-4-i*3]}><mesh position={[0,1.15,0]} castShadow><cylinderGeometry args={[.10,.22,2.3,16]}/><meshStandardMaterial color="#76543b" roughness={.94}/></mesh><group position={[0,1.65,0]} rotation={[0,0,Math.sin(t*1.8+i+side)*wind*.09]}>{[-1,1].map(s=><mesh key={s} position={[s*.28,.15,0]} rotation={[0,0,-s*.55]} castShadow><cylinderGeometry args={[.055,.09,.85,10]}/><meshStandardMaterial color="#76543b"/></mesh>)}{Array.from({length:7},(_,j)=><mesh key={j} position={[Math.cos(j*2.4)*.52,.45+j*.12,Math.sin(j*2.4)*.48]} castShadow receiveShadow><sphereGeometry args={[.58,24,16]}/><meshStandardMaterial color={['#426e39','#628b42','#779e50'][j%3]} roughness={.88}/></mesh>)}</group></group>))}</group>;
}
`;
let env=originals.get(files[0]);env="import {LandscapeDetails} from './environments/GlobalGraphics';\n"+env;
env=replace(env,"if(name==='riverbank') return <RiverbankSet/>;","if(name==='riverbank') return <><RiverbankSet/><LandscapeDetails kind=\"riverbank\" frame={frame} fps={fps} wind={rain ? rainIntensity : .25}/></>;");
env=replace(env,"if(name==='flood') return <FloodedStreetSet frame={frame} fps={fps} rain={rain} rainIntensity={rainIntensity}/>;","if(name==='flood') return <><FloodedStreetSet frame={frame} fps={fps} rain={rain} rainIntensity={rainIntensity}/><LandscapeDetails kind=\"flood\" frame={frame} fps={fps} wind={rain ? rainIntensity : .25}/></>;");
env=replace(env,"{park&&[-2,2,4].map(x=><group key={x} position={[x,0,-2]}><Block p={[0,.8,0]} s={[.22,1.6,.22]} c=\"#795b45\"/><mesh position={[0,2,0]} castShadow><icosahedronGeometry args={[.8,1]}/><Toon color=\"#65865c\"/></mesh></group>)}","{park&&<LandscapeDetails frame={frame} fps={fps}/>}");
let light=originals.get(files[1]);light="import {Color} from 'three';\n"+light;
light=replace(light,'  fps = 30,','  fps = 30,\n  environment = \'\',\n  rainIntensity = 0,');light=replace(light,'  fps?: number;','  fps?: number;\n  environment?: string;\n  rainIntensity?: number;');light=replace(light,'  const t = frame / fps;',`  const outdoor = ['park','riverbank','flood'].includes(environment);
  const wet = outdoor ? Math.max(0,Math.min(1,rainIntensity)) : 0;
  const sky = new Color(preset.background).lerp(new Color('#40546d'),wet*.35);
  const t = frame / fps;`);light=replace(light,'args={[preset.background]}','args={[sky]}');light=replace(light,'args={[preset.background, 9, 25]}','args={[sky, 9-wet*2, 25-wet*6]}');light=replace(light,'preset.keyIntensity * variation','preset.keyIntensity * variation * (1-wet*.15)');
let episode=replace(originals.get(files[2]),'lighting={direction.lighting}','lighting={direction.lighting}\n          environment={direction.environment}\n          rainIntensity={direction.rain ? (direction.rainIntensity ?? 1) : 0}');
const backup=path.join(root,'backup-v344-'+Date.now());fs.mkdirSync(backup);for(const [f,s] of originals)fs.writeFileSync(path.join(backup,path.basename(f)),s);
try{fs.writeFileSync(newFile,graphics);[env,light,episode].forEach((s,i)=>fs.writeFileSync(files[i],s));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V3.4.4 installed. Backup: '+backup);}catch(e){for(const [f,s] of originals)fs.writeFileSync(f,s);if(fs.existsSync(newFile))fs.unlinkSync(newFile);console.error('Rolled back:',e.message);process.exitCode=1;}
