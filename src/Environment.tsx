import {LandscapeDetails} from './environments/GlobalGraphics';
import {RiverbankSet} from './environments/sets/RiverbankSet';
import { FloodedStreetSet } from './environments/sets/FloodedStreetSet';
import { ClassroomSet } from './environments/sets/ClassroomSet';
import { LivingRoomSet } from './environments/sets/LivingRoomSet';
import { BedroomSet } from './environments/sets/BedroomSet';
import React from 'react';
import {Toon} from './Noa';
export function Block({p,s,c}:{p:[number,number,number];s:[number,number,number];c:string}){return <mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><Toon color={c}/></mesh>}
export function Environment({name,frame,fps,rain=false,rainIntensity=1}:{name:string;frame?:number;fps?:number;rain?:boolean;rainIntensity?:number}){
if(name==='riverbank') return <><RiverbankSet/><LandscapeDetails kind="riverbank" frame={frame} fps={fps} wind={rain ? rainIntensity : .25} wet={rain ? Math.max(0,Math.min(1,rainIntensity)) : 0}/></>;
if(name==='flood') return <><FloodedStreetSet frame={frame} fps={fps} rain={rain} rainIntensity={rainIntensity}/><LandscapeDetails kind="flood" frame={frame} fps={fps} wind={rain ? rainIntensity : .25} wet={rain ? Math.max(0,Math.min(1,rainIntensity)) : 0}/></>;
if(name==='classroom') return <ClassroomSet/>;
if(name==='bedroom') return <BedroomSet/>;

if(name==='home' || name==='livingroom')
  return <LivingRoomSet/>;const park=name==='park';return <>
 <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[40,40]}/><Toon color={park?'#6d8969':'#626c80'}/></mesh>
 {!park&&<Block p={[0,2,-3]} s={[12,4,.2]} c={name==='mind'?'#26324b':'#8793a4'}/>}
 {['gift','shop'].includes(name)&&[-1,1].map(i=><group key={i} position={[i*1.65,0,-1]}><Block p={[0,.65,0]} s={[1.1,1.3,.65]} c="#a17b60"/>{[0,1,2].map(j=><Block key={j} p={[(j-1)*.3,1.43,0]} s={[.23,.22,.36]} c={name==='gift'?'#d99b55':'#eeeeee'}/>)}</group>)}
 {name==='bedroom'&&<><Block p={[-1.4,.35,-1]} s={[1.5,.65,2]} c="#394d72"/><Block p={[-1.4,.75,-1.6]} s={[1.2,.2,.5]} c="#eeeeee"/></>}
 {['home','desk'].includes(name)&&<group position={[1.3,0,-.8]}><Block p={[0,.8,0]} s={[1.5,.15,.8]} c="#9c7858"/>{[-.6,.6].map(x=><Block key={x} p={[x,.4,0]} s={[.12,.8,.6]} c="#795b45"/>)}{[0,1,2].map(j=><Block key={j} p={[(j-1)*.4,1.05,0]} s={[.25,.35,.25]} c={['#d3b15d','#709a91','#b47878'][j]}/>)}</group>}
 {name==='mind'&&[-1,1].map(i=><mesh key={i} position={[i*1.1,1.8,-.4]} rotation={[0,0,i*.3]}><torusGeometry args={[.23,.045,12,32]}/><Toon color="#df7065"/></mesh>)}
 {park&&<LandscapeDetails frame={frame} fps={fps} wind={rain ? rainIntensity : .25} wet={rain ? Math.max(0,Math.min(1,rainIntensity)) : 0}/>}
 </>}
