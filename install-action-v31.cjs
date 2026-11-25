const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=process.cwd(); const files=['src/characters/noa/NoaHybrid.tsx','src/characters/noa/Noa2D.tsx','src/Root.tsx','src/ActionPreview.tsx','src/ActionEngine.ts'];
const originals=new Map(files.map(f=>[f,fs.existsSync(f)?fs.readFileSync(f,'utf8'):null]));
function replace(s,a,b){if(!s.includes(a))throw Error('Expected code not found: '+a);return s.replace(a,b);}
try{
let h=originals.get(files[0]), n=originals.get(files[1]), r=originals.get(files[2]);
if(!h||!n||!r)throw Error('Run inside noa-engine');
if(r.includes('id="ActionPreview"'))throw Error('ActionPreview already installed');
h=replace(h,"character={speakingEnabled ? undefined : getCharacter(characterId)}","character={characterId ? getCharacter(characterId) : undefined}");
h=replace(h,"characterId = 'mia',","characterId,");
n= "import { getActionPose } from '../../ActionEngine';\n"+n;
n=replace(n,"const walking = motion === 'walk';","const pose = getActionPose(motion, frame, fps);\n  const walking = motion === 'walk' || motion === 'wade';");
n=replace(n,'(running ? 2.4 : 1.35)','(running ? 2.4 : motion === \'wade\' ? 0.85 : 1.35)');
n=replace(n,'(running ? 28 : 18)','(running ? 28 : motion === \'wade\' ? 24 : 18)');
n=replace(n,'const leftHandX = surprised ? 55 : 99;','const leftHandX = pose.leftX ?? (surprised ? 55 : 99);');
n=replace(n,'const leftHandY = surprised ? 240 : 365;','const leftHandY = pose.leftY ?? (surprised ? 240 : 365);');
n=replace(n,'const rightHandX = handPose','const rightHandX = pose.rightX ?? (handPose');
n=replace(n,': 301;\n',': 301);\n');
n=replace(n,'const rightHandY = handPose','const rightHandY = pose.rightY ?? (handPose');
n=replace(n,': 365;\n',': 365);\n');
n=replace(n,'translate(0,${-bob})','translate(0,${-bob + pose.drop}) rotate(${pose.lean},200,550)');
n=replace(n,'${sad ? -5 : Math.sin(t * 2) * 2}','${pose.head + (sad ? -5 : Math.sin(t * 2) * 2)}');
r="import { ActionPreview } from './ActionPreview';\n"+r;
r=replace(r,'{/* MAIN EPISODE */}','<Composition id="ActionPreview" component={ActionPreview} durationInFrames={840} fps={30} width={1080} height={1920} />\n      {/* MAIN EPISODE */}');
const engine=`export function getActionPose(motion:string,frame:number,fps:number){
 const t=frame/Math.max(1,fps); const a=Math.min(1,Math.max(0,t*3)); const p=a*a*(3-2*a);
 const pose:{leftX?:number;leftY?:number;rightX?:number;rightY?:number;drop:number;lean:number;head:number}={drop:0,lean:0,head:0};
 const arms=(lx:number,ly:number,rx:number,ry:number)=>{pose.leftX=99+(lx-99)*p;pose.leftY=365+(ly-365)*p;pose.rightX=301+(rx-301)*p;pose.rightY=365+(ry-365)*p;};
 switch(motion){case 'inspect':arms(105,350,260,195);pose.head=12*p;pose.lean=5*p;break;case 'point':arms(99,365,365,245);break;case 'push':arms(280,280,370,265);pose.lean=8*p;break;case 'shock':arms(55,240,345,240);pose.head=-8*p;break;case 'slump':pose.drop=22*p;pose.lean=-6*p;pose.head=16*p;break;case 'standUp':pose.drop=22*(1-p);pose.lean=-6*(1-p);break;case 'lookUp':pose.head=-16*p;break;case 'wade':arms(75,315,325,315);break;}
 return pose;
}
`;
const preview=`import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {NoaHybrid,CharacterViewContext} from './characters/noa/NoaHybrid';
import {getMovement} from './MovementSystem';
const actions=['idle','walk','run','wade','inspect','point','shock','slump','push','standUp','lookUp','turn'];
export function ActionPreview(){const frame=useCurrentFrame();const {fps,width,height}=useVideoConfig();const index=Math.min(actions.length-1,Math.floor(frame/70));const local=frame%70;const motion=actions[index];const moving=['walk','run','wade'].includes(motion);const movement=getMovement(local,fps,70,{type:moving?(motion==='run'?'run':'walk'):'idle',from:moving?[-.65,0,0]:[0,0,0],to:[.65,0,0]});return <AbsoluteFill style={{backgroundColor:'#202332'}}><ThreeCanvas width={width} height={height} camera={{position:[0,1.1,5],fov:40}}><ambientLight intensity={1}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,0]}><planeGeometry args={[20,20]}/><meshStandardMaterial color="#526477"/></mesh><group position={movement.position}><CharacterViewContext.Provider value={motion==='turn'?Math.sin(local/69*Math.PI)*.9:motion==='inspect'?.4:0}><NoaHybrid frame={local} fps={fps} motion={motion} emotion={motion==='shock'?'shocked':motion==='slump'?'sad':'neutral'} speakingEnabled={false}/></CharacterViewContext.Provider></group></ThreeCanvas><div style={{position:'absolute',top:120,left:0,right:0,textAlign:'center',fontSize:70,fontWeight:900,color:'#ffe45b'}}>{motion.toUpperCase()}</div></AbsoluteFill>}
`;
const backup=fs.mkdtempSync(path.join(root,'backup-action-v31-'));for(const [f,s] of originals)if(s!==null)fs.writeFileSync(path.join(backup,path.basename(f)),s);
try{[h,n,r,preview,engine].forEach((s,i)=>fs.writeFileSync(files[i],s));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('Installed ActionPreview. Backup: '+backup);}catch(e){for(const [f,s] of originals){if(s===null){if(fs.existsSync(f))fs.unlinkSync(f);}else fs.writeFileSync(f,s);}throw e;}
}catch(e){console.error(e.message);process.exitCode=1;}
