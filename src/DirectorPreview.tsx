import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {SceneEffects,SceneEffect} from './SceneEffects';
import {CharacterSystem} from './CharacterSystem';
import {LightingSystem} from './LightingSystem';
function Camera({t}:{t:number}){const {camera}=useThree();camera.position.set(0,2.3,8.5-.4*t);camera.lookAt(0,1.1,0);camera.updateMatrixWorld();return null;}
export function DirectorPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const second=frame>=150;const local=frame%150;const effects:SceneEffect[]=second?[{type:'barrier',position:[1,0,-.4],breakFrame:75}]:[{type:'crowd',position:[0,0,-.8],count:10,highlighted:4}];return <AbsoluteFill><ThreeCanvas width={width} height={height} shadows camera={{fov:40,near:.1,far:100}}><Camera t={local/150}/><LightingSystem lighting={second?'hopeful':'neutral'} frame={local} fps={fps}/><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[40,40]}/><meshStandardMaterial color="#687784"/></mesh><SceneEffects effects={effects} frame={local} fps={fps}/><CharacterSystem frame={local} globalFrame={frame} fps={fps} emotion={second?'hopeful':'sad'} motion={second?(local<75?'push':'idle'):'slump'} actorFrom={second?[-.7,0,0]:[0,0,1.1]} actorTo={second?[-.7,0,0]:[0,0,1.1]} sceneDuration={150}/></ThreeCanvas><div style={{position:'absolute',bottom:130,left:60,right:60,textAlign:'center',fontSize:44,fontFamily:'Arial',color:'white',background:'#172333',padding:24}}>{second?'DIRECTOR / BARRIER':'DIRECTOR / CROWD DEMO'}</div></AbsoluteFill>;}
