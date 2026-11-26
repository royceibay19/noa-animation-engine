const fs=require('fs'),cp=require('child_process'),path=require('path');
if(fs.existsSync('.noa-production-lock'))throw Error('Stop production first');
const p='src/AutomaticDirectorPreview.tsx', target='src/ConnectedNarrationWorld.tsx';
const old=fs.readFileSync(p,'utf8');if(fs.existsSync(target))throw Error('Already installed or target exists');
const source=`import React from 'react';
import {Delivery,Build} from './NarrationActivities';
import {Station} from './NarrationStations';
import {worldKind} from './NarrationWorld';
import {Vehicle} from './TrafficWorldPreview';
import {Color} from 'three';
type Scene={startFrame:number;endFrame:number;caption:string};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const u=clamp(v);return u*u*(3-2*u)};
const kinds=['hospital','school','river','aid','community','employment'];
export function connectedKind(text:string){const k=worldKind(text);if(k)return k;if(/never built|not built|unfinished|flooding|rainy season/i.test(text))return '';if(/abilities|employment|job opportunity|workplace/i.test(text))return 'employment';if(/future we could have had|fairer chance|world without corruption|better community/i.test(text))return 'community';return '';}
export function createWorldPlan(scenes:Scene[]){return scenes.map((s,i)=>({...s,kind:connectedKind(s.caption),index:i}));}
type Entry=ReturnType<typeof createWorldPlan>[number];
export function worldPosition(entries:Entry[],index:number,frame:number){const s=entries[index],prev=entries[index-1];const x=kinds.indexOf(s.kind)*8;const from=prev?.kind?kinds.indexOf(prev.kind)*8:x;const u=ease((frame-s.startFrame)/Math.max(1,Math.min(45,(s.endFrame-s.startFrame)*.4)));return {x:from+(x-from)*u,walking:from!==x&&u<1};}
function B({p,s,c}:{p:[number,number,number];s:[number,number,number];c:string|Color}){return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={c}/></mesh>}
export function ConnectedNarrationWorld({entries,frame,x}:{entries:Entry[];frame:number;x:number}){const progress=clamp(frame/Math.max(1,entries[entries.length-1].endFrame-1));return <><B p={[20,-.2,0]} s={[58,.4,18]} c={new Color('#928b70').lerp(new Color('#91ac79'),progress)}/><B p={[20,.04,1.5]} s={[56,.08,1.2]} c="#d5c8b6"/><B p={[20,.02,4.8]} s={[56,.08,2]} c="#52616d"/>{kinds.map((kind,i)=>{const pos=i*8;if(Math.abs(pos-x)>13)return null;const visits=entries.filter(e=>e.kind===kind);const startedVisits=visits.filter(e=>e.startFrame<=frame);const active=startedVisits[startedVisits.length-1];const t=active?7*clamp((frame-active.startFrame)/Math.max(1,active.endFrame-active.startFrame-1)):0;return <group key={kind}>{kind==='hospital'?<Delivery x={pos} t={t}/>:kind==='school'?<Delivery x={pos} t={t} school/>:kind==='river'?<Build x={pos} t={t} river/>:kind==='aid'?<Station x={pos} k={2} t={t}/>:kind==='employment'?<Station x={pos} k={2} t={t}/>:<group position={[pos,0,-2]}><B p={[0,.06,0]} s={[7,.12,3]} c={new Color('#776b60').lerp(new Color('#52616d'),t/7)}/>{[-2,0,2].map(a=><group key={a}><B p={[a,.5,-1.9]} s={[.12,.8,.12]} c="#826348"/><mesh position={[a,1,-1.9]} scale={.3+.7*t/7}><sphereGeometry args={[.55,10,8]}/><meshStandardMaterial color="#548b59"/></mesh></group>)}<Vehicle x={-3+6*t/7} z={0} d={6*t/7} kind="jeepney" t={t}/></group>}</group>})}</>}
`;
let updated=old;function replace(a,b){if(updated.split(a).length!==2)throw Error('Unexpected source: '+a);updated=updated.replace(a,b);}
replace("import {worldKind,NarrationWorld} from './NarrationWorld';","import {createWorldPlan,worldPosition,ConnectedNarrationWorld} from './ConnectedNarrationWorld';");
replace('const sceneKinds = new Map(plan.scenes.map(s => [s, worldKind(s.caption)]));','const entries=createWorldPlan(plan.scenes);\nconst sceneKinds=new Map(plan.scenes.map((s,i)=>[s,entries[i].kind]));');
replace('const activityTime=7*local/Math.max(1,s.endFrame-s.startFrame-1);','const position=worldPosition(entries,plan.scenes.indexOf(s),frame);');
replace('x:0.8,y:3.4,z:9,lookX:0','x:position.x+0.8,y:3.4,z:9,lookX:position.x');
replace('<NarrationWorld kind={kind} t={activityTime}/>','<ConnectedNarrationWorld entries={entries} frame={frame} x={position.x}/>');
replace('kind?[-1.7,0,1.5]','kind?[position.x-1.7,0,1.5]');
replace("motion={kind?'idle':s.motion}","motion={kind?(position.walking?'walk':'idle'):s.motion}");
const backup='backup-v420-'+Date.now();fs.mkdirSync(path.join(backup,'src'),{recursive:true});fs.writeFileSync(path.join(backup,p),old);
try{fs.writeFileSync(target,source);fs.writeFileSync(p,updated);cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'});console.log('V4.2 installed. Backup: '+backup);}catch(e){fs.writeFileSync(p,old);if(fs.existsSync(target))fs.unlinkSync(target);console.error('Rolled back:',e.message);process.exitCode=1;}
