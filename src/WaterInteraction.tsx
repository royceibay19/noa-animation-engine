import React from 'react';
export type WaterPosition=[number,number,number];
export function waterPath(frame:number,fps:number):WaterPosition {const t=Math.max(0,Math.min(1,frame/(fps*7)));return [-.85+1.7*t,0,-.35+.7*t];}
export function WaterInteraction({frame,fps,waterY=.35}:{frame:number;fps:number;waterY?:number}){
 const t=frame/fps;const step=.65;
 return <group>{Array.from({length:4},(_,i)=>{const n=Math.floor(t/step)-i;const age=t-n*step;if(n<0||n*step>7||age>1.8)return null;const p=waterPath(n*step*fps,fps);const x=p[0]+(n%2===0?-.12:.12);const z=p[2];const r=.08+age*.48;return <group key={n}>
 <mesh position={[x,waterY+.025,z]} rotation={[-Math.PI/2,0,0]} renderOrder={4}><ringGeometry args={[r*.88,r,32]}/><meshBasicMaterial color="#e0c6a1" transparent opacity={Math.max(0,.65*(1-age/1.8))} depthWrite={false}/></mesh>
 {age<.7&&Array.from({length:14},(_,j)=>{const a=j*2.399+n;const v=.65+(j%4)*.17;const h=age*(1.8+(j%3)*.3)-3.8*age*age;if(h<0)return null;return <mesh key={j} position={[x+Math.cos(a)*v*age,waterY+h,z+Math.sin(a)*v*age]} scale={[.035,.055,.035]}><sphereGeometry args={[1,6,5]}/><meshStandardMaterial color="#b69b76" roughness={.35}/></mesh>;})}</group>;})}</group>;
}
