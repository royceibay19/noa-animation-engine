import React from 'react';
import {createWorldPlan,worldPosition,ConnectedNarrationWorld} from './ConnectedNarrationWorld';
import {AbsoluteFill,Audio,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Environment} from './Environment';
import {LightingSystem} from './LightingSystem';
import {NoaHybrid} from './characters/noa/NoaHybrid';
import {getCinematicCamera} from './CinematicCamera';
import {SubtitleEngine} from './SubtitleEngine';
import {WaterInteraction,waterPath} from './WaterInteraction';
import speech from './speech-v3968.json';
import plan from './automatic-direction.json';
export const automaticFrames=plan.durationInFrames;
const entries=createWorldPlan(plan.scenes);
const sceneKinds=new Map(plan.scenes.map((s,i)=>[s,entries[i].kind]));
function Camera({settings}:{settings:ReturnType<typeof getCinematicCamera>}){const {camera}=useThree();camera.position.set(settings.x,settings.y,settings.z);camera.lookAt(settings.lookX,settings.lookY,settings.lookZ);camera.updateMatrixWorld();return null;}
export function AutomaticDirectorPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const s=plan.scenes.find(s=>frame>=s.startFrame&&frame<s.endFrame)??plan.scenes[plan.scenes.length-1];const local=frame-s.startFrame;const kind=sceneKinds.get(s) ?? "";const flood=!kind&&s.environment==='flood';const position=worldPosition(entries,plan.scenes.indexOf(s),frame);const p=waterPath(local,fps);const camera=getCinematicCamera(local,fps,s.endFrame-s.startFrame,s.cameraAngle,s.emotion,'cut');return <AbsoluteFill><Audio src={staticFile('noa-permanent-preview/narration.wav')}/><Audio src={staticFile('rain.mp3')} loop volume={f=>plan.scenes.some(s=>f>=s.startFrame&&f<s.endFrame&&s.environment==='flood'&&!sceneKinds.get(s))?.15:0}/><ThreeCanvas width={width} height={height} shadows camera={{fov:43,near:.1,far:100}}><Camera settings={kind?{...camera,x:position.x+0.3,y:2.9,z:9.8,lookX:position.x-0.35,lookY:1,lookZ:-0.5}:camera}/><LightingSystem lighting={kind?'hopeful':s.lighting} emotion={s.emotion} environment={kind?'city':s.environment} frame={local} fps={fps} rainIntensity={flood?1:0}/>{kind?<ConnectedNarrationWorld entries={entries} frame={frame} x={position.x}/>:<Environment name={s.environment} frame={local} fps={fps} rain={flood} rainIntensity={flood?1:0}/>}{flood&&<WaterInteraction frame={local} fps={fps}/>}<group position={kind?[position.x-0.65,0,1.5]:flood?[p[0],0,p[2]]:[0,0,0]}><NoaHybrid frame={local} globalFrame={frame} fps={fps} emotion={s.emotion} motion={kind?(position.walking?'walk':'idle'):s.motion} syncWords={speech.words} speakingEnabled={true}/></group></ThreeCanvas><SubtitleEngine frame={frame} fps={fps} words={speech.words} ready={speech.ready}/></AbsoluteFill>;}
