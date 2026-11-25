const fs=require('fs');const cp=require('child_process');const p='src/ActionPreview.tsx';
if(!fs.existsSync(p)) throw Error('Run inside noa-engine');
const old=fs.readFileSync(p,'utf8');if(!old.includes('export function ActionPreview')) throw Error('Unexpected preview file');
const backup=p+'.v311-'+Date.now()+'.bak';fs.writeFileSync(backup,old);
const source=`import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {getMovement} from './MovementSystem';
const actions=['idle','walk','run','wade','inspect','point','shock','slump','push','standUp','lookUp','turn'];
function Camera({x}:{x:number}){const {camera}=useThree();camera.position.set(x*.35,1.35,6.5);camera.lookAt(x*.35,1.12,0);camera.updateMatrixWorld();return null;}
export function ActionPreview(){
 const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();
 const index=Math.min(actions.length-1,Math.floor(frame/70));const local=frame%70;const motion=actions[index];
 const moving=['walk','run','wade'].includes(motion);
 const movement=getMovement(local,fps,70,{type:moving?(motion==='run'?'run':'walk'):'idle',from:moving?[-.65,0,0]:[0,0,0],to:[.65,0,0]});
 return <AbsoluteFill style={{backgroundColor:'#202332'}}>
 <ThreeCanvas width={width} height={height} camera={{position:[0,1.35,6.5],fov:40,near:.1,far:100}}>
 <Camera x={movement.position[0]}/><ambientLight intensity={1.2}/><directionalLight position={[3,5,4]} intensity={2}/>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.025,0]}><planeGeometry args={[20,20]}/><meshStandardMaterial color="#526477"/></mesh>
 <gridHelper args={[20,40,'#879bad','#64798c']} position={[0,-.01,0]}/>
 {(motion==='inspect'||motion==='point')&&<group position={[.95,0,-.1]}><mesh position={[0,.5,0]}><boxGeometry args={[.07,1,.07]}/><meshStandardMaterial color="#aab7c4"/></mesh><mesh position={[0,1.15,0]}><boxGeometry args={[.65,.45,.09]}/><meshStandardMaterial color="#e5bb54"/></mesh></group>}
 {motion==='push'&&<mesh position={[.95,.85,-.08]}><boxGeometry args={[.12,1.7,.8]}/><meshStandardMaterial color="#71cbe7" transparent opacity={.45}/></mesh>}
 {motion==='wade'&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,.13,0]}><planeGeometry args={[3.5,2.5]}/><meshStandardMaterial color="#3699bc" transparent opacity={.48} depthWrite={false}/></mesh>}
 <group position={movement.position}><CharacterViewContext.Provider value={motion==='turn'?Math.sin(local/69*Math.PI)*.9:motion==='inspect'?.4:0}><NoaHybrid frame={local} fps={fps} motion={motion} emotion={motion==='shock'?'shocked':motion==='slump'?'sad':'neutral'} speakingEnabled={false}/></CharacterViewContext.Provider></group>
 </ThreeCanvas>
 <div style={{position:'absolute',top:100,left:0,right:0,textAlign:'center',fontFamily:'Arial',fontSize:36,color:'#b8c9db',letterSpacing:5}}>NOA / ACTION LAB</div>
 <div style={{position:'absolute',bottom:140,left:80,right:80,textAlign:'center',fontFamily:'Arial',padding:30,backgroundColor:'#151b29',borderRadius:24,color:'#ffe45b',fontSize:66,fontWeight:900}}>{motion.toUpperCase()}<div style={{fontSize:30,color:'#c3cfdf',marginTop:12}}>{index+1} / {actions.length}</div></div>
 </AbsoluteFill>;
}
`;
fs.writeFileSync(p,source);try{cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('Preview updated. Backup: '+backup);}catch(e){fs.writeFileSync(p,old);console.error('Validation failed. Original preview restored.');process.exitCode=1;}
