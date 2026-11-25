import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {FloodedStreetSet} from './environments/sets/FloodedStreetSet';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {WaterInteraction,waterPath} from './WaterInteraction';
function Camera({x}:{x:number}){const {camera}=useThree();camera.position.set(x*.55,1.65,6.8);camera.lookAt(x*.55,1.12,-.15);camera.updateMatrixWorld();return null;}
export function WaterPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const p=waterPath(frame,fps);return <AbsoluteFill style={{backgroundColor:'#303d4d'}}><ThreeCanvas width={width} height={height} camera={{fov:40,near:.1,far:100}}><Camera x={p[0]}/><ambientLight intensity={1.4}/><directionalLight position={[3,5,4]} intensity={2}/><FloodedStreetSet frame={frame} fps={fps} rainIntensity={.65} actorPosition={p}/><group position={p}><CharacterViewContext.Provider value={.25}><NoaHybrid frame={Math.floor(frame*.7)} fps={fps} motion={frame<fps*7?'wade':'idle'} emotion="worried" speakingEnabled={false}/></CharacterViewContext.Provider></group><WaterInteraction frame={frame} fps={fps}/></ThreeCanvas><div style={{position:'absolute',bottom:130,left:60,right:60,textAlign:'center',background:'#151b29',color:'#ffe45b',fontFamily:'Arial',fontSize:48,padding:24,borderRadius:20}}>WATER INTERACTION LAB</div></AbsoluteFill>;}
