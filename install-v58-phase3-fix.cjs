'use strict';
const fs=require('node:fs'),path=require('node:path');
async function test(file){
 const p=JSON.parse(fs.readFileSync(file,'utf8'));const {bake,poseAt,propState}=await import('../v55/rig/performer55.ts');
 const results=[];
 for(const b of p.beats.filter(x=>x.run&&x.giver&&x.receiver)){
 const run=structuredClone(b.run),s=run.scene;const giver=s.actors.find(a=>a.id===b.giver),receiver=s.actors.find(a=>a.id===b.receiver);
 const give=giver.actions.find(a=>a.type==='give'),receive=receiver.actions.find(a=>a.type==='receive');
 if(!give||!receive)throw Error('Missing transfer '+b.id);
 // Isolated pilot: actors begin within reach, already standing. No rushed approach.
 const center=Math.max(run.from+11,Math.min(run.to-11,b.anchorFrame));
 for(const [a,x] of [[giver,b.giver==='lito'?-.35:.35],[receiver,b.receiver==='lito'?-.35:.35]]){
 delete a.sitting;delete a.yaw;a.path=[{f:run.from,x,z:-.98}];a.actions=a.actions.filter(q=>q.type!=='stand');
 }
 for(const a of [give,receive]){a.start=center-11;a.end=center+11;}
 const baked=bake(s),ev=baked.events.find(e=>e.kind==='transfer'&&e.prop==='money');if(!ev)throw Error('Missing transfer event');
 const diagnostics=new Set(baked.diagnostics);for(let f=run.from;f<run.to;f++)for(const a of [giver,receiver])for(const d of poseAt(baked,a.id,f).diagnostics)diagnostics.add(d);
 const ownership=propState(baked,'money',ev.f-1).holder?.actor===b.giver&&propState(baked,'money',ev.f).holder?.actor===b.receiver;
 const errorMs=Math.round(Math.abs(ev.f-b.anchorFrame)*1000/p.fps);
 results.push({id:b.id,kind:b.kind,status:ownership&&!diagnostics.size&&errorMs<=100?'compiled':'review',errorMs,ownership,diagnostics:[...diagnostics],run});
 }
 const out=path.join(path.dirname(path.resolve(file)),'physical-repair-v58-'+Date.now()+'.json');fs.writeFileSync(out,JSON.stringify({mode:'isolated standing transfer test',results},null,2),{flag:'wx'});console.table(results.map(({id,status,errorMs,ownership,diagnostics})=>({id,status,errorMs,ownership,diagnostics:diagnostics.length})));console.log('Saved '+out+'\nNo video rendered. Production unchanged.');
}
function install(){const root=process.cwd(),dir=path.join(root,'v58-phase3-fix'),cmd=path.join(root,'preview-repair-v58.cmd');if(!fs.existsSync(path.join(root,'v55/rig/performer55.ts')))throw Error('Run from storyboard root');if(fs.existsSync(dir)||fs.existsSync(cmd))throw Error('Already installed; no overwrite');fs.mkdirSync(dir);fs.copyFileSync(__filename,path.join(dir,'repair.cjs'),fs.constants.COPYFILE_EXCL);fs.writeFileSync(cmd,'@echo off\r\nnode --experimental-strip-types "%~dp0v58-phase3-fix\\repair.cjs" --test %*\r\nexit /b %errorlevel%\r\n',{flag:'wx'});console.log('Isolated transfer repair installed. V5.7 unchanged.');}
(async()=>{if(process.argv[2]==='--test')await test(process.argv[3]);else if(!process.argv[2])install();else throw Error('Unknown option');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
