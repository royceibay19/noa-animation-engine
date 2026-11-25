const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve('src/Root.tsx');
const files={'src/DestructionEngine.tsx':`import React from 'react';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export const ease=(v:number)=>{const p=clamp(v);return p*p*(3-2*p);};
const rand=(i:number)=>{const n=Math.sin(i*127.1+31.7)*43758.5453;return n-Math.floor(n);};
export function BreakableBarrier({frame,fps,breakFrame=150}:{frame:number;fps:number;breakFrame?:number}){
 const t=(frame-breakFrame)/fps;const crack=ease((t+1));
 return <group>{t<0?<><mesh position={[0,.9,0]} castShadow receiveShadow><boxGeometry args={[1.5,1.8,.3]}/><meshStandardMaterial color="#858b90" roughness={.92}/></mesh>{Array.from({length:12},(_,i)=>{const x=(rand(i)-.5)*1.2,y=.25+rand(i+40)*1.3;return <mesh key={i} position={[x,y,.154]} rotation={[0,0,(rand(i+80)-.5)*2.8]} scale={[1,Math.max(.001,crack),1]}><boxGeometry args={[.025,.3,.008]}/><meshBasicMaterial color="#30343a"/></mesh>;})}</>:Array.from({length:30},(_,i)=>{const x=(i%5-2)*.3,y=(Math.floor(i/5)+.5)*.3;const u=Math.min(t,2);const vx=(x*.8+(rand(i+80)-.5)*.8),vz=-.5-rand(i+50)*1.2;const yy=Math.max(.15,y+(1+rand(i+90)*1.5)*u-4.9*u*u);const land=(1+rand(i+90)*1.5+Math.sqrt((1+rand(i+90)*1.5)**2+19.6*(y-.15)))/9.8;const travel=Math.min(u,land);return <mesh key={i} position={[x+vx*travel,yy,vz*travel]} rotation={[travel*(rand(i+10)-.5)*5,travel*2,travel*(rand(i+20)-.5)*4]} castShadow receiveShadow><boxGeometry args={[.285,.285,.28]}/><meshStandardMaterial color={i%3?'#858b90':'#a3a5a4'} roughness={.95}/></mesh>;})}
 {t>=0&&t<2.5&&Array.from({length:48},(_,i)=>{const a=rand(i+200)*Math.PI*2,r=t*(.3+rand(i+300));return <mesh key={i} position={[Math.cos(a)*r,.15+rand(i+400)*.6+t*.25,Math.sin(a)*r]} scale={.12+t*.13}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#b6a99a" transparent opacity={.24*(1-t/2.5)} depthWrite={false}/></mesh>;})}
 {t>=0&&t<.8&&<mesh position={[0,.025,0]} rotation={[-Math.PI/2,0,0]} scale={.2+t*3}><ringGeometry args={[.91,1,48]}/><meshBasicMaterial color="#ffe2b1" transparent opacity={.65*(1-t/.8)} depthWrite={false}/></mesh>}
 </group>;
}
`, 'src/DestructionPreview.tsx':`import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Color} from 'three';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {BreakableBarrier,ease} from './DestructionEngine';
function Camera({t}:{t:number}){const {camera}=useThree();const shake=t>=5?Math.max(0,1-(t-5)/.55)*.09:0;camera.position.set(Math.sin(t*83)*shake,1.65+Math.cos(t*71)*shake,7.5-.5*ease((t-7)/3));camera.lookAt(0,1.1,0);camera.updateMatrixWorld();return null;}
export function DestructionPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const t=frame/fps;const warm=ease((t-7)/2);const x=-1.65+.85*ease(t/2);const motion=t<2?'walk':t<5?'push':t<5.5?'shock':'idle';return <AbsoluteFill><ThreeCanvas width={width} height={height} shadows camera={{fov:40,near:.1,far:100}}><Camera t={t}/><color attach="background" args={[new Color('#536477').lerp(new Color('#d8b58b'),warm)]}/><ambientLight intensity={.65+warm*.35}/><directionalLight position={[-3,5,4]} color={new Color('#c5d9ff').lerp(new Color('#ffe1b1'),warm)} intensity={1.8+warm} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}/><directionalLight position={[3,3,4]} intensity={.65}/><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[40,40]}/><meshStandardMaterial color="#8b8070" roughness={.9}/></mesh><group position={[.65,0,-.15]}><BreakableBarrier frame={frame} fps={fps} breakFrame={5*fps}/></group><group position={[x,0,.25]}><CharacterViewContext.Provider value={.35}><NoaHybrid frame={Math.max(0,frame-Math.floor((t<2?0:t<5?2:t<5.5?5:5.5)*fps))} fps={fps} motion={motion} emotion={t<5?'worried':t<5.5?'shocked':'hopeful'} speakingEnabled={false}/></CharacterViewContext.Provider></group></ThreeCanvas><div style={{position:'absolute',top:100,left:0,right:0,textAlign:'center',fontFamily:'Arial',fontSize:42,color:'white'}}>DESTRUCTION LAB</div><div style={{position:'absolute',bottom:130,left:60,right:60,textAlign:'center',fontFamily:'Arial',fontSize:46,color:'#ffe45b',background:'#172333',padding:24,borderRadius:20}}>{t<2?'APPROACH':t<4?'PUSH':t<5?'CRACK':t<7?'IMPACT':'RECOVERY'}</div></AbsoluteFill>;}
`};
if(!fs.existsSync(root))throw Error('Run from noa-engine folder');
const old=fs.readFileSync(root,'utf8');if(old.includes('DestructionPreview'))throw Error('DestructionPreview already registered');
if(!old.includes('<Composition id="WeatherDetailPreview"'))throw Error('Unexpected Root.tsx layout');
for(const f of Object.keys(files))if(fs.existsSync(f))throw Error('Existing file: '+f);
const backup=path.join('backups','v36-'+Date.now());fs.mkdirSync(backup,{recursive:true});fs.copyFileSync(root,path.join(backup,'Root.tsx'));
const created=[];try{for(const [f,s] of Object.entries(files)){fs.writeFileSync(f,s);created.push(f);}fs.writeFileSync(root,"import {DestructionPreview} from './DestructionPreview';\n"+old.replace('<Composition id="WeatherDetailPreview"','<Composition id="DestructionPreview" component={DestructionPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>\n      <Composition id="WeatherDetailPreview"'));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V3.6 installed. Backup: '+backup);}catch(e){fs.writeFileSync(root,old);for(const f of created)fs.unlinkSync(f);console.error('Installation rolled back:',e.message);process.exitCode=1;}
