import React from 'react';
import {Station} from './NarrationStations';
import {Build,Delivery} from './NarrationActivities';
export function worldKind(text:string){
 if (/never built|not built|unfinished|still flooding|rainy season|flooding/i.test(text)) return '';
 if (/hospital|medical|healthcare|clinic/i.test(text)) return 'hospital';
 if (/classroom|school|education|books|students/i.test(text)) return 'school';
 if (/flood control|flood protection|river barrier|infrastructure|construction/i.test(text) && /built|build|complete|repair|protect|construct/i.test(text)) return 'river';
 if (/families receive|public assistance|receive the help|distribute aid/i.test(text)) return 'aid';
 return '';
}
export function NarrationWorld({kind,t}:{kind:string;t:number}){return <><mesh position={[0,-.15,0]}><boxGeometry args={[20,.3,16]}/><meshStandardMaterial color="#91ac79"/></mesh>{kind==='hospital'?<Delivery x={0} t={t}/>:kind==='school'?<Delivery x={0} t={t} school/>:kind==='river'?<Build x={0} t={t} river/>:<Station x={0} k={2} t={t}/>}</>}
