import React from 'react';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export const ease=(v:number)=>{const p=clamp(v);return p*p*(3-2*p);};
const rand=(i:number)=>{const n=Math.sin(i*127.1+31.7)*43758.5453;return n-Math.floor(n);};
export function BreakableBarrier({frame,fps,breakFrame=150}:{frame:number;fps:number;breakFrame?:number}){
 const t=(frame-breakFrame)/fps;const crack=ease((t+1));
 return <group>{t<0?<><mesh position={[0,.9,0]} castShadow receiveShadow><boxGeometry args={[1.5,1.8,.3]}/><meshStandardMaterial color="#858b90" roughness={.92}/></mesh>{Array.from({length:12},(_,i)=>{const x=(rand(i)-.5)*1.2,y=.25+rand(i+40)*1.3;return <mesh key={i} position={[x,y,.154]} rotation={[0,0,(rand(i+80)-.5)*2.8]} scale={[1,Math.max(.001,crack),1]}><boxGeometry args={[.025,.3,.008]}/><meshBasicMaterial color="#30343a"/></mesh>;})}</>:Array.from({length:30},(_,i)=>{const x=(i%5-2)*.3,y=(Math.floor(i/5)+.5)*.3;const u=Math.min(t,2);const vx=(x*.8+(rand(i+80)-.5)*.8),vz=-.5-rand(i+50)*1.2;const yy=Math.max(.15,y+(1+rand(i+90)*1.5)*u-4.9*u*u);const land=(1+rand(i+90)*1.5+Math.sqrt((1+rand(i+90)*1.5)**2+19.6*(y-.15)))/9.8;const travel=Math.min(u,land);return <mesh key={i} position={[x+vx*travel,yy,vz*travel]} rotation={[travel*(rand(i+10)-.5)*5,travel*2,travel*(rand(i+20)-.5)*4]} castShadow receiveShadow><boxGeometry args={[.285,.285,.28]}/><meshStandardMaterial color={i%3?'#858b90':'#a3a5a4'} roughness={.95}/></mesh>;})}
 {t>=0&&t<2.5&&Array.from({length:48},(_,i)=>{const a=rand(i+200)*Math.PI*2,r=t*(.3+rand(i+300));return <mesh key={i} position={[Math.cos(a)*r,.15+rand(i+400)*.6+t*.25,Math.sin(a)*r]} scale={.12+t*.13}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#b6a99a" transparent opacity={.24*(1-t/2.5)} depthWrite={false}/></mesh>;})}
 {t>=0&&t<.8&&<mesh position={[0,.025,0]} rotation={[-Math.PI/2,0,0]} scale={.2+t*3}><ringGeometry args={[.91,1,48]}/><meshBasicMaterial color="#ffe2b1" transparent opacity={.65*(1-t/.8)} depthWrite={false}/></mesh>}
 </group>;
}
