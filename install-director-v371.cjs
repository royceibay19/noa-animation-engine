const fs=require('fs'), path=require('path'), cp=require('child_process');
const root=process.cwd(); const files=['src/StoryDirector.ts','src/Episode.tsx','src/CharacterSystem.tsx','src/Root.tsx','src/DirectorPreview.tsx','src/SceneEffects.tsx'];
const backup=path.join(root,'backups','v371-'+Date.now()); const old=new Map();
function replace(s,a,b){s=s.replace(/\r\n/g,'\n');if(!s.includes(a))throw Error('Expected source not found: '+a);return s.replace(a,b);}
function write(f,s){fs.writeFileSync(path.join(root,f),s);}
try{
for(const f of files){const p=path.join(root,f);old.set(f,fs.existsSync(p)?fs.readFileSync(p):null);if(old.get(f)){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,old.get(f));}}
for(const f of files.slice(0,4))if(!old.get(f))throw Error('Missing '+f);
if(old.get(files[4])||old.get(files[5]))throw Error('Director files already exist; refusing overwrite');
let s=old.get(files[0]).toString();s=replace(s,'type StoryScene = {',`import type {SceneEffect} from './SceneEffects';
type StoryScene = {
  effects?: SceneEffect[];
  actorFrom?: [number,number,number];
  actorTo?: [number,number,number];
  cameraOverride?: {x:number;y:number;z:number;lookX:number;lookY:number;lookZ:number};`);s=replace(s,'    camera,','    camera: scene.cameraOverride ?? camera,\n    effects: scene.effects ?? [],');write(files[0],s);
s=old.get(files[1]).toString();s="import {SceneEffects} from './SceneEffects';\n"+s;s=replace(s,'        {/* ORIGINAL 2D CHARACTER SYSTEM */}',`        <SceneEffects effects={direction.effects} frame={direction.localFrame} fps={fps}/>
        {/* ORIGINAL 2D CHARACTER SYSTEM */}`);s=replace(s,'          globalFrame={frame}','          globalFrame={frame}\n          actorFrom={direction.scene.actorFrom}\n          actorTo={direction.scene.actorTo}\n          sceneDuration={direction.duration}');write(files[1],s);
s=old.get(files[2]).toString();s=replace(s,'type CharacterProps = {','type CharacterProps = {\n  actorFrom?: [number,number,number];\n  actorTo?: [number,number,number];\n  sceneDuration?: number;');s=replace(s,'  supportingCharacters,\n}: CharacterProps','  supportingCharacters, actorFrom, actorTo, sceneDuration,\n}: CharacterProps');s=replace(s,'const walking = motion === \'walk\';',"const walking = motion === 'walk' || motion === 'wade';");s=replace(s,'Math.round(fps * 6),','actorFrom || actorTo ? (sceneDuration ?? Math.round(fps * 6)) : Math.round(fps * 6),');s=replace(s,'from: moving\n        ? [-0.45, 0, 0]\n        : [0, 0, 0],','from: actorFrom ?? (moving ? [-0.45, 0, 0] : [0, 0, 0]),');s=replace(s,'to: moving\n        ? [0.45, 0, 0.65]\n        : [0, 0, 0],','to: actorTo ?? (moving ? [0.45, 0, 0.65] : [0, 0, 0]),');write(files[2],s);
write(files[5],`import React from 'react';
import {CrowdInfographic} from './CrowdPreview';
import {BreakableBarrier} from './DestructionEngine';
export type SceneEffect={type:'crowd'|'barrier';position?:[number,number,number];startFrame?:number;breakFrame?:number;count?:number;highlighted?:number};
export function SceneEffects({effects,frame,fps}:{effects:SceneEffect[];frame:number;fps:number}){return <>{effects.map((e,i)=>{const local=frame-(e.startFrame??0);if(local<0)return null;return <group key={i} position={e.position??[0,0,0]}>{e.type==='crowd'?<CrowdInfographic frame={local} fps={fps} count={e.count} highlighted={e.highlighted}/>:<BreakableBarrier frame={local} fps={fps} breakFrame={e.breakFrame??Math.round(fps*2)}/>}</group>;})}</>;}
`);
write(files[4],`import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {SceneEffects,SceneEffect} from './SceneEffects';
import {CharacterSystem} from './CharacterSystem';
import {LightingSystem} from './LightingSystem';
function Camera({t}:{t:number}){const {camera}=useThree();camera.position.set(0,2.3,8.5-.4*t);camera.lookAt(0,1.1,0);camera.updateMatrixWorld();return null;}
export function DirectorPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const second=frame>=150;const local=frame%150;const effects:SceneEffect[]=second?[{type:'barrier',position:[1,0,-.4],breakFrame:75}]:[{type:'crowd',position:[0,0,-.8],count:10,highlighted:4}];return <AbsoluteFill><ThreeCanvas width={width} height={height} shadows camera={{fov:40,near:.1,far:100}}><Camera t={local/150}/><LightingSystem lighting={second?'hopeful':'neutral'} frame={local} fps={fps}/><mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[40,40]}/><meshStandardMaterial color="#687784"/></mesh><SceneEffects effects={effects} frame={local} fps={fps}/><CharacterSystem frame={local} globalFrame={frame} fps={fps} emotion={second?'hopeful':'sad'} motion={second?(local<75?'push':'idle'):'slump'} actorFrom={second?[-.7,0,0]:[0,0,1.1]} actorTo={second?[-.7,0,0]:[0,0,1.1]} sceneDuration={150}/></ThreeCanvas><div style={{position:'absolute',bottom:130,left:60,right:60,textAlign:'center',fontSize:44,fontFamily:'Arial',color:'white',background:'#172333',padding:24}}>{second?'DIRECTOR / BARRIER':'DIRECTOR / CROWD DEMO'}</div></AbsoluteFill>;}
`);
s=old.get(files[3]).toString();s="import {DirectorPreview} from './DirectorPreview';\n"+s;s=replace(s,'<Composition id="DestructionPreview"','<Composition id="DirectorPreview" component={DirectorPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>\n      <Composition id="DestructionPreview"');write(files[3],s);
cp.execSync('npx tsc --noEmit',{stdio:'inherit',cwd:root});console.log('V3.7.1 installed. Backup: '+backup);
}catch(e){for(const [f,b] of old){if(b)fs.writeFileSync(path.join(root,f),b);else if(fs.existsSync(path.join(root,f)))fs.unlinkSync(path.join(root,f));}console.error('Installation rolled back:',e.message);process.exitCode=1;}
