import React from 'react';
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
import sync from './speech-v3968.json';
import {SubtitleEngine} from './SubtitleEngine';
const starts=[0,78,165,274,355,477];
export const synchronizedFrames=Math.ceil(sync.duration*30);
function Camera({scene,t,x}:{scene:number;t:number;x:number}){const {camera}=useThree();const shake=scene===4?Math.sin(t*70)*.045*Math.max(0,1-Math.abs(t-1.8)/.35):0;camera.position.set(x*.25+shake,scene===3?2.5:1.65,scene===3?10.5:scene===4?7.5:6.8);camera.lookAt(x*.2,1.15,scene===3?-1:0);camera.updateMatrixWorld();return null;}
export function SynchronizedProductionPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const scene=starts.reduce((a,s,i)=>frame>=s?i:a,0);const local=frame-starts[scene],t=local/fps;const flood=scene===0||scene===5;const p=waterPath(local,fps);const x=flood?p[0]:scene===1?-.75:scene===4?-.85+.25*smooth(t/2):0;const rain=flood?1:scene===1?.3:0;return <AbsoluteFill style={{background:'#263449'}}>
<Audio src={staticFile('noa-permanent-preview/narration.wav')}/><Audio src={staticFile('rain.mp3')} loop volume={f=>f<78||f>=477?.20:f<165?.08:0}/>
<Sequence from={30} durationInFrames={48}><Audio src={staticFile('thunder.mp3')} volume={.35}/></Sequence>
{scene===2?<Sequence from={165} durationInFrames={109}><BalancePreview/></Sequence>:<ThreeCanvas width={width} height={height} shadows camera={{fov:40,near:.1,far:100}}><Camera scene={scene} t={t} x={x}/><LightingSystem lighting={flood?'storm':scene===4&&t>=1.8?'hopeful':scene===3?'cool':'neutral'} environment={flood?'flood':scene===1?'riverbank':'park'} rainIntensity={rain} frame={local} fps={fps} flash={scene===0?Math.max(0,1-Math.abs(t-2)/.22)*.8:0}/><Environment name={flood?'flood':scene===1?'riverbank':'park'} frame={local} fps={fps} rain={rain>0} rainIntensity={rain}/>{scene===1&&<BarrierHologram t={t}/ >}{scene===3&&<CrowdInfographic frame={local} fps={fps} count={10} highlighted={0}/ >}{scene===4&&<group position={[.65,0,-.15]}><BreakableBarrier frame={local} fps={fps} breakFrame={54}/></group>}{flood&&<WaterInteraction frame={local} fps={fps}/>}<group position={[x,0,flood?p[2]:scene===3?1.2:0]}><CharacterViewContext.Provider value={scene===1||scene===4?.35:0}><NoaHybrid frame={scene===4&&t>=1.8?local-54:local} fps={fps} motion={flood?'wade':scene===1?'point':scene===3?'slump':t<1.8?'push':'standUp'} emotion={scene===4&&t>=1.8?'hopeful':scene===3?'sad':'worried'} globalFrame={frame} syncWords={sync.words} speakingEnabled={true}/></CharacterViewContext.Provider></group></ThreeCanvas>}
<div style={{position:'absolute',top:65,left:40,right:40,textAlign:'center',color:'white',fontFamily:'Arial',fontSize:30,textShadow:'0 2px 5px black'}}>FICTIONAL VISUALIZATION • PRODUCTION PREVIEW</div><div style={{position:'absolute',bottom:65,left:55,right:55,textAlign:'center',fontFamily:'Arial',fontSize:48,fontWeight:800,color:'#ffe45b',background:'#172333',padding:20,borderRadius:16}}>{null}</div><SubtitleEngine frame={frame} fps={fps} words={sync.words} ready={true}/></AbsoluteFill>;}
