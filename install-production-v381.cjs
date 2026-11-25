const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve('src/Root.tsx'), target=path.resolve('src/FinalProductionPreview.tsx');
const original=fs.readFileSync(root,'utf8');
if(original.includes('id="FinalProductionPreview"')||fs.existsSync(target)) throw Error('Preview already exists; no changes made');
const anchor=/<Composition\s+id="DestructionPreview"/;
if(!anchor.test(original)) throw Error('Root composition anchor missing');
const backup=path.resolve('backups/production-v381-'+Date.now());fs.mkdirSync(backup,{recursive:true});fs.writeFileSync(path.join(backup,'Root.tsx'),original);
const source=`import React from 'react';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Environment} from './Environment';
import {LightingSystem} from './LightingSystem';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {BarrierHologram} from './RiverbankPreview';
import {BalancePreview} from './BalancePreview';
import {CrowdInfographic} from './CrowdPreview';
import {BreakableBarrier} from './DestructionEngine';
import {WaterInteraction,waterPath} from './WaterInteraction';
const smooth=(x:number)=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p);};
const starts=[0,150,270,420,570,750];
const lines=['Billions for flood control… so why are we still flooding?','Some projects were allegedly paid for, but never built.','Corruption survives when rewards are huge and consequences feel small.','Over time, broken promises can make people lose hope.','But giving up keeps the cycle alive. Share this with someone who’s tired of flooding.','Because next rainy season, we’ll ask again…'];
function Camera({scene,t,x}:{scene:number;t:number;x:number}){const {camera}=useThree();const shake=scene===4?Math.sin(t*70)*.045*Math.max(0,1-Math.abs(t-3)/.35):0;camera.position.set(x*.25+shake,scene===3?2.5:1.65,scene===3?10.5:scene===4?7.5:6.8);camera.lookAt(x*.2,1.15,scene===3?-1:0);camera.updateMatrixWorld();return null;}
export function FinalProductionPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const scene=starts.reduce((a,s,i)=>frame>=s?i:a,0);const local=frame-starts[scene],t=local/fps;const flood=scene===0||scene===5;const p=waterPath(local,fps);const x=flood?p[0]:scene===1?-.75:scene===4?-.85+.25*smooth(t/2):0;const rain=flood?1:scene===1?.3:0;return <AbsoluteFill style={{background:'#263449'}}>
<Audio src={staticFile('rain.mp3')} loop volume={f=>f<150||f>=750?.45:f<270?.13:0}/>
<Sequence from={60} durationInFrames={90}><Audio src={staticFile('thunder.mp3')} volume={.35}/></Sequence>
{scene===2?<Sequence from={270} durationInFrames={150}><BalancePreview/></Sequence>:<ThreeCanvas width={width} height={height} shadows camera={{fov:40,near:.1,far:100}}><Camera scene={scene} t={t} x={x}/><LightingSystem lighting={flood?'storm':scene===4&&t>=3?'hopeful':scene===3?'cool':'neutral'} environment={flood?'flood':scene===1?'riverbank':'park'} rainIntensity={rain} frame={local} fps={fps} flash={scene===0?Math.max(0,1-Math.abs(t-2)/.22)*.8:0}/><Environment name={flood?'flood':scene===1?'riverbank':'park'} frame={local} fps={fps} rain={rain>0} rainIntensity={rain}/>{scene===1&&<BarrierHologram t={t}/ >}{scene===3&&<CrowdInfographic frame={local} fps={fps} count={10} highlighted={0}/ >}{scene===4&&<group position={[.65,0,-.15]}><BreakableBarrier frame={local} fps={fps} breakFrame={90}/></group>}{flood&&<WaterInteraction frame={local} fps={fps}/>}<group position={[x,0,flood?p[2]:scene===3?1.2:0]}><CharacterViewContext.Provider value={scene===1||scene===4?.35:0}><NoaHybrid frame={scene===4&&t>=3?local-90:local} fps={fps} motion={flood?'wade':scene===1?'point':scene===3?'slump':t<3?'push':'standUp'} emotion={scene===4&&t>=3?'hopeful':scene===3?'sad':'worried'} speakingEnabled={false}/></CharacterViewContext.Provider></group></ThreeCanvas>}
<div style={{position:'absolute',top:65,left:40,right:40,textAlign:'center',color:'white',fontFamily:'Arial',fontSize:30,textShadow:'0 2px 5px black'}}>FICTIONAL VISUALIZATION • PRODUCTION PREVIEW</div><div style={{position:'absolute',bottom:65,left:55,right:55,textAlign:'center',fontFamily:'Arial',fontSize:48,fontWeight:800,color:'#ffe45b',background:'#172333',padding:20,borderRadius:16}}>{lines[scene]}</div></AbsoluteFill>;}
`;
try{fs.writeFileSync(target,source);fs.writeFileSync(root,"import {FinalProductionPreview} from './FinalProductionPreview';\n"+original.replace(anchor,'<Composition id="FinalProductionPreview" component={FinalProductionPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>\n      $&'));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V3.8.1 installed. Backup: '+backup);}catch(e){fs.writeFileSync(root,original);if(fs.existsSync(target))fs.unlinkSync(target);console.error('Installation rolled back:',e.message);process.exitCode=1;}
