import React, {useMemo, useLayoutEffect, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {CanvasTexture, SRGBColorSpace, InstancedMesh, Object3D, Vector3, CatmullRomCurve3} from 'three';
import {Box, Cylinder, Floor} from '../core/Geometry';
import {ToonMaterial} from '../core/ToonMaterial';
import {SeededRandom} from '../procedural/SeededRandom';
type V = [number,number,number];
const waterY=.35;
const B=({p,s,c,rotation}: {p:V;s:V;c:string;rotation?:V})=><Box position={p} size={s} color={c} rotation={rotation}/>;
function Wire({a,b,sag=.35,color='#302e30'}:{a:V;b:V;sag?:number;color?:string}){
 const curve=useMemo(()=>new CatmullRomCurve3([new Vector3(...a),new Vector3((a[0]+b[0])/2,(a[1]+b[1])/2-sag,(a[2]+b[2])/2),new Vector3(...b)]),[a,b,sag]);
 return <mesh><tubeGeometry args={[curve,16,.018,5,false]}/><ToonMaterial color={color}/></mesh>;
}
function Sign({p,w,h,lines,bg='#e7dfbc',ink='#263b36'}:{p:V;w:number;h:number;lines:string[];bg?:string;ink?:string}){
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,1024,512);ctx.strokeStyle=ink;ctx.lineWidth=18;ctx.strokeRect(15,15,994,482);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 78px Arial';lines.forEach((line,i)=>ctx.fillText(line,512,512*(i+1)/(lines.length+1),940));const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;return tex;},[lines.join('|'),bg,ink]);
 React.useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={p}><planeGeometry args={[w,h]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>;
}
function House({x,z,index,side}:{x:number;z:number;index:number;side:number}){
 const colors=['#8caaa1','#b99b77','#8793a0','#b7a29a','#99968a'];const c=colors[index%colors.length];const lit=index===0||index===1||index===4;
 return <group position={[x,0,z]} rotation={[0,-side*.18,0]}>
 <B p={[0,1.35,0]} s={[2.65,2.7,2.65]} c={c}/>
 {Array.from({length:7},(_,i)=><B key={i} p={[0,.18+i*.34,1.331]} s={[2.65,.025,.018]} c="#6f7774"/>)}
 {Array.from({length:7},(_,i)=>Array.from({length:5},(_,j)=><B key={`${i}-${j}`} p={[-1.1+j*.5+(i%2)*.15,.18+i*.34,1.34]} s={[.022,.32,.018]} c="#6f7774"/>))}
 <B p={[-.85,1.7,1.35]} s={[.42,.55,.025]} c="#b3b0a0"/><B p={[.95,.8,1.35]} s={[.38,.6,.025]} c="#7b817b"/>
 {[-1,1].map(s=><group key={s} position={[s*.76,2.83,0]} rotation={[0,0,-s*.24]}><B p={[0,0,0]} s={[1.65,.09,3.1]} c="#76504a"/>{Array.from({length:10},(_,i)=><B key={i} p={[-.75+i*.16,.065,0]} s={[.045,.055,3.12]} c={i%3?'#94695a':'#684b47'}/>)}</group>)}
 <B p={[-.65,.99,1.36]} s={[.72,1.75,.08]} c="#594d43"/>{Array.from({length:5},(_,i)=><B key={i} p={[-.94+i*.14,.99,1.41]} s={[.018,1.68,.02]} c="#8a7460"/>)}
 <B p={[.55,1.66,1.37]} s={[1.05,.83,.09]} c="#4b4640"/>
 <mesh position={[.55,1.66,1.43]}><planeGeometry args={[.87,.65]}/><meshBasicMaterial color={lit?'#ffc77b':'#39494d'}/></mesh>
 {[-.28,0,.28].map(d=><B key={d} p={[.55+d,1.66,1.46]} s={[.045,.72,.04]} c="#4c4843"/>)}
 <B p={[.55,1.66,1.47]} s={[.94,.045,.04]} c="#4c4843"/>
 <B p={[.02,1.66,1.46]} s={[.18,.78,.09]} c="#78604d"/><B p={[1.08,1.66,1.46]} s={[.18,.78,.09]} c="#78604d"/>
 {lit&&<pointLight position={[.55,1.65,1.7]} color="#ffbd76" intensity={1.4} distance={3}/>}
 </group>;
}
function Rain({t,intensity}:{t:number;intensity:number}){
 const ref=useRef<InstancedMesh>(null);const drops=useMemo(()=>{const r=new SeededRandom(812);return Array.from({length:950},()=>({x:r.range(-7,7),z:r.range(-17,5),y:r.range(0,7),speed:r.range(5,9),len:r.range(.13,.31)}));},[]);
 useLayoutEffect(()=>{const m=ref.current;if(!m)return;const o=new Object3D();drops.forEach((d,i)=>{const y=7-((d.y+t*d.speed)%7);o.position.set(d.x+(7-y)*.13,y+waterY,d.z);o.rotation.set(0,0,.13);o.scale.set(1,d.len,1);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.count=Math.round(drops.length*intensity);m.instanceMatrix.needsUpdate=true;},[drops,t,intensity]);
 return <instancedMesh ref={ref} args={[undefined,undefined,drops.length]} frustumCulled={false} renderOrder={5}><boxGeometry args={[.012,1,.012]}/><meshBasicMaterial color="#c5d7e2" transparent opacity={.42} depthWrite={false}/></instancedMesh>;
}
function Ripples({t}:{t:number}){
 const ref=useRef<InstancedMesh>(null);const spots=useMemo(()=>{const r=new SeededRandom(91);return Array.from({length:100},()=>({x:r.range(-2.4,2.4),z:r.range(-15,4),phase:r.range(0,1)}));},[]);
 useLayoutEffect(()=>{const m=ref.current;if(!m)return;const o=new Object3D();spots.forEach((s,i)=>{const p=(t*.85+s.phase)%1;const k=.03+p*.32;o.position.set(s.x,waterY+.014,s.z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(k,k,k);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.instanceMatrix.needsUpdate=true;},[spots,t]);
 return <instancedMesh ref={ref} args={[undefined,undefined,spots.length]} frustumCulled={false} renderOrder={3}><ringGeometry args={[.88,1,20]}/><meshBasicMaterial color="#b5a58a" transparent opacity={.28} depthWrite={false}/></instancedMesh>;
}
function Chair({p}:{p:V}){return <group position={p}><B p={[0,.46,0]} s={[.43,.07,.43]} c="#9e4f45"/><B p={[0,.72,-.19]} s={[.43,.48,.07]} c="#9e4f45"/>{[-1,1].flatMap(x=>[-1,1].map(z=><B key={`${x}-${z}`} p={[x*.17,.23,z*.17]} s={[.055,.46,.055]} c="#9e4f45"/>))}</group>;}
function Plant({p}:{p:V}){return <group position={p}><Cylinder position={[0,.16,0]} radiusTop={.17} radiusBottom={.15} height={.32} color="#c0a078"/><B p={[0,.19,.16]} s={[.19,.12,.02]} c="#577b83"/>{[-1,0,1].map(i=><mesh key={i} position={[i*.1,.43+Math.abs(i)*.04,0]} rotation={[0,0,-i*.6]}><sphereGeometry args={[.14,7,5]}/><ToonMaterial color="#52734e"/></mesh>)}</group>;}
function Tricycle(){return <group position={[1.95,0,-3.1]} rotation={[0,-.3,0]}>{[[-.42,.32,.62],[-.42,.32,-.62],[.65,.32,-.35]].map((p,i)=><mesh key={i} position={p as V} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.27,.085,8,20]}/><ToonMaterial color="#292d30"/></mesh>)}<B p={[-.42,.58,0]} s={[.27,.22,1.15]} c="#416b76"/><B p={[-.42,.76,-.28]} s={[.34,.13,.55]} c="#282e31"/><B p={[-.42,.83,.45]} s={[.3,.42,.36]} c="#7c8d8e"/><B p={[.34,.63,-.22]} s={[.83,.55,1.05]} c="#567e80"/><B p={[.34,1.42,-.22]} s={[.96,.1,1.18]} c="#444a50"/>{[-.05,.73].flatMap(x=>[-.72,.28].map(z=><B key={`${x}-${z}`} p={[x,1.04,z]} s={[.055,.75,.055]} c="#535b60"/>))}<B p={[.34,1.09,.3]} s={[.74,.42,.035]} c="#7d9ca0"/><B p={[-.42,1.02,.54]} s={[.52,.05,.05]} c="#373d40"/></group>;}
export function FloodedStreetSet({frame: suppliedFrame,fps: suppliedFps,rain=true,rainIntensity=1,actorPosition}:{frame?:number;fps?:number;rain?:boolean;rainIntensity?:number;actorPosition?:V}){
 const currentFrame=useCurrentFrame();const config=useVideoConfig();const t=(suppliedFrame??currentFrame)/(suppliedFps??config.fps);
 const debris=useMemo(()=>{const r=new SeededRandom(2026);return Array.from({length:24},(_,i)=>({x:(i%2?1:-1)*r.range(1.25,2.25),z:r.range(-13,3),a:r.range(0,6.28),type:i%4}));},[]);
 return <group>
 <Floor color="#655e54" size={40}/>
 <B p={[0,-.025,-5]} s={[5,.05,23]} c="#6c6256"/>
 {[-1,1].map(side=><group key={side}>{Array.from({length:5},(_,i)=><House key={i} x={side*(3.45+(i%2)*.2)} z={-1.8-i*3.1} index={i+(side===1?1:0)} side={side}/>)}<B p={[side*2.65,.13,-5]} s={[.42,.26,21]} c="#8d8779"/></group>)}
 <group position={[-2.65,0,-1.1]}><B p={[0,1.25,0]} s={[1.35,1.8,.75]} c="#9c9374"/><B p={[0,1.42,.39]} s={[1.1,.65,.06]} c="#353e3c"/>{Array.from({length:8},(_,i)=><B key={i} p={[-.48+i*.14,1.42,.44]} s={[.035,.68,.04]} c="#77766d"/>)}<B p={[0,1.06,.55]} s={[1.3,.1,.42]} c="#785d48"/><B p={[0,2.2,.1]} s={[1.55,.08,1.1]} c="#8e5b50"/><Sign p={[0,1.99,.57]} w={1.35} h={.36} lines={['SARI-SARI STORE']} bg="#c7a65f"/></group>
 {[-1,1].map(s=><group key={s}>{[-.6,-6.7,-12.8].map((z,i)=><group key={z}><Cylinder position={[s*2.5,1.95,z]} radiusTop={.075} radiusBottom={.12} height={3.9} color="#645447"/><B p={[s*2.5,3.65,z]} s={[.75,.09,.1]} c="#67584a"/>{[0,1,2].map(j=><Wire key={j} a={[s*2.5+(j-1)*.22,3.72,z]} b={[-s*2.5+(j-1)*.22,3.65,z-1.1]} sag={.35+j*.12}/>)}{i<2&&<Wire a={[s*2.5,3.8,z]} b={[s*2.5,3.8,z-6.1]} sag={.5}/>}</group>)}</group>)}
 <Wire a={[-2.6,2.25,-4]} b={[2.6,2.25,-4]} sag={.23}/>{[-1.7,-1.1,-.5,.2,1.1,1.7].map((x,i)=><B key={x} p={[x,1.89,-4]} s={[.42,.55,.035]} c={['#b4b6b1','#8d6b71','#658b9c'][i%3]} rotation={[0,Math.sin(t*2+i)*.13,Math.sin(t*1.5+i)*.07]}/>)}
 <Chair p={[-1.9,0,-2.1]}/><Chair p={[2.25,0,-5.1]}/><Plant p={[-2.15,.24,-.2]}/><Plant p={[2.3,.24,-1.4]}/><Plant p={[-2.3,.24,-5.8]}/>
 <Tricycle/>
 <group position={[1.75,0,-.85]} rotation={[0,-.12,0]}><B p={[-.48,.86,0]} s={[.075,1.72,.08]} c="#655749"/><B p={[.48,.86,0]} s={[.075,1.72,.08]} c="#655749"/><B p={[0,1.54,0]} s={[1.35,.9,.08]} c="#d1c8a6"/><Sign p={[0,1.54,.046]} w={1.31} h={.86} lines={['FLOOD CONTROL','PROJECT —','COMPLETED ✔']}/></group>
 <group position={[-2.5,3.55,-.6]}><B p={[.36,0,0]} s={[.72,.07,.08]} c="#53585a"/><B p={[.73,-.06,0]} s={[.35,.13,.25]} c="#44494a"/><mesh position={[.73,-.135,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.28,.19]}/><meshBasicMaterial color="#ffd59a"/></mesh><pointLight position={[.73,-.2,0]} color="#ffcb85" intensity={2.5*(.8+.2*Math.sin(t*11))*(Math.sin(t*3.7)>.96?.25:1)} distance={7}/></group>
 <mesh position={[0,waterY,-5]} rotation={[-Math.PI/2,0,0]} renderOrder={2}><planeGeometry args={[12,24]}/><meshStandardMaterial color="#786044" roughness={.38} metalness={.05} transparent opacity={.78} depthWrite={false}/></mesh>
 {debris.map((d,i)=>{const dx=d.x-(actorPosition?.[0]??0),dz=d.z-(actorPosition?.[2]??0);const dist=Math.hypot(dx,dz);const push=actorPosition?Math.max(0,1-dist/1.8)*.4:0;return <group key={i} position={[d.x+Math.sin(t*.7+d.a)*.08+dx/Math.max(.1,dist)*push,waterY+.035+Math.sin(t*2+d.a)*.018,d.z+Math.cos(t*.4+d.a)*.12+dz/Math.max(.1,dist)*push]} rotation={[0,d.a+t*.04,Math.sin(t+d.a)*.07]}>{d.type===0?<group rotation={[0,0,Math.PI/2]}><Cylinder position={[0,0,0]} radiusTop={.045} radiusBottom={.055} height={.24} color="#a5b8b3"/><Cylinder position={[0,.14,0]} radiusTop={.025} radiusBottom={.025} height={.04} color="#4e8093"/></group>:d.type===1?<><B p={[0,0,0]} s={[.11,.045,.25]} c="#486c87"/><B p={[0,.04,.02]} s={[.12,.045,.065]} c="#273b49"/></>:d.type===2?<mesh rotation={[-Math.PI/2,0,0]}><sphereGeometry args={[.13,6,4]}/><meshStandardMaterial color="#bcb6a7" transparent opacity={.75}/></mesh>:<B p={[0,0,0]} s={[.23,.08,.17]} c="#d5d2c4"/>}</group>;})}
 <Ripples t={t}/>{rain && rainIntensity>0 && <Rain t={t} intensity={Math.max(0,Math.min(1,rainIntensity))}/>}
 </group>;
}
