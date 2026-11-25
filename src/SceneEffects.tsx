import React from 'react';
import {CrowdInfographic} from './CrowdPreview';
import {BreakableBarrier} from './DestructionEngine';
export type SceneEffect={type:'crowd'|'barrier';position?:[number,number,number];startFrame?:number;breakFrame?:number;count?:number;highlighted?:number};
export function SceneEffects({effects,frame,fps}:{effects:SceneEffect[];frame:number;fps:number}){return <>{effects.map((e,i)=>{const local=frame-(e.startFrame??0);if(local<0)return null;return <group key={i} position={e.position??[0,0,0]}>{e.type==='crowd'?<CrowdInfographic frame={local} fps={fps} count={e.count} highlighted={e.highlighted}/>:<BreakableBarrier frame={local} fps={fps} breakFrame={e.breakFrame??Math.round(fps*2)}/>}</group>;})}</>;}
