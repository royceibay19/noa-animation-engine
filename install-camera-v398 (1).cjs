const fs=require('fs'), path=require('path'), cp=require('child_process');
const root=process.cwd(), preview=path.join(root,'src','AutomaticDirectorPreview.tsx'), target=path.join(root,'src','IntelligentCamera.ts');
const old=fs.readFileSync(preview,'utf8');
const before="const camera=getCinematicCamera(local,fps,s.endFrame-s.startFrame,s.cameraAngle,s.emotion,'cut');";
const after="const camera=getIntelligentCamera(local,fps,s.endFrame-s.startFrame,s.cameraAngle,s.emotion,s.motion,s.startFrame===0,s.endFrame===plan.durationInFrames,flood?p[0]:0,flood?p[2]:0);";
if(!old.includes(before)||fs.existsSync(target)) throw Error('Unexpected source or already installed; no changes made.');
const source=`const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const p=clamp(n);return p*p*(3-2*p);};
export function getIntelligentCamera(frame:number,fps:number,duration:number,angle:string,emotion:string,motion:string,opening:boolean,ending:boolean,actorX:number,actorZ:number){
 const p=clamp(frame/Math.max(1,duration-1)), q=ease(p), t=frame/Math.max(1,fps);
 const moving=['walk','run','wade'].includes(motion), emotional=['sad','worried','thinking','guilty'].includes(emotion), shock=['shock','shocked','surprised','afraid'].includes(emotion)||motion==='shock';
 let distance=angle==='wide'?6.5:angle==='close'?3.8:4.8;
 if(moving) distance=Math.max(distance,5.8);
 else if(emotional&&angle!=='wide') distance=Math.min(distance,4.2);
 let offset=-.22*q;
 if(opening) offset=.65*(1-ease(t/.7));
 else if(ending) offset=.8*q;
 else if(shock) offset=-.65*ease(t/.35);
 const drift=Math.sin(p*Math.PI)*.18;
 return {x:actorX+drift,y:1.65+Math.sin(p*Math.PI)*.04,z:actorZ+distance+offset,lookX:actorX,lookY:1.15,lookZ:actorZ};
}
`;
const backup=preview+'.v398.bak';
if(fs.existsSync(backup)) throw Error('Backup already exists; no changes made.');
fs.copyFileSync(preview,backup);
try {
 fs.writeFileSync(target,source,{flag:'wx'});
 fs.writeFileSync(preview,old.replace("import {getCinematicCamera} from './CinematicCamera';","import {getIntelligentCamera} from './IntelligentCamera';").replace('ReturnType<typeof getCinematicCamera>','ReturnType<typeof getIntelligentCamera>').replace(before,after));
 const tsc=path.join(root,'node_modules','typescript','bin','tsc');
 if(!fs.existsSync(tsc)) throw Error('Local TypeScript compiler not found');
 cp.execFileSync(process.execPath,[tsc,'--noEmit'],{cwd:root,stdio:'inherit'});
 console.log('V3.9.8 installed. Open AutomaticDirectorPreview. Backup: '+backup);
} catch(e){fs.copyFileSync(backup,preview);if(fs.existsSync(target))fs.unlinkSync(target);fs.unlinkSync(backup);console.error('Rolled back:',e.message);process.exitCode=1;}
