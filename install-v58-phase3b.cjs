'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
async function preview(folder){
 const dir=path.resolve(folder),ctx=read(path.join(dir,'contextual-events-v58.json')),story=read(path.join(dir,'story.json'));
 const {bake,poseAt,propState}=await import('../v55/rig/performer55.ts');
 const files=fs.readdirSync(dir).filter(x=>/^physical-repair-v58-\d+\.json$/.test(x)).sort();if(!files.length)throw Error('Run Phase 3A repair first');
 const repair=read(path.join(dir,files.at(-1)));const base=repair.results.find(x=>x.status==='compiled'&&x.id==='B1');if(!base)throw Error('Missing passed B1');
 const results=[];
 for(const e of ctx.events){
 const old=repair.results.find(x=>x.id===e.id);if(old){results.push({...old,source:'phase3a'});continue;}
 const kind=e.kind;const supported=['intro','income-shortfall','nonjudgment','question','comment','scarcity','empty-wallet'];
 if(!supported.includes(kind)){results.push({id:e.id,kind,status:'pending',reason:'Requires distinct work, montage, metaphor or continuation implementation'});continue;}
 const start=Math.round(e.start*story.fps),end=Math.round(e.end*story.fps),n=end-start;
 if(n<30){results.push({id:e.id,kind,status:'pending',reason:'Short beat needs continuity'});continue;}
 const run=structuredClone(base.run),s=run.scene;run.from=start;run.to=end;s.frames=end;run.key='pilot-'+e.id;
 const a=s.actors.find(x=>x.id==='lito');s.actors=[a];delete a.sitting;delete a.yaw;a.path=[{f:start,x:-.35,z:-.98}];a.present=[start,end];a.emotions=[{f:start,e:'neutral'}];a.actions=[];s.props=[];run.visuals=[];run.visualEvents=[];run.subjects={};run.panFrom={};
 const add=(type,lo,hi,extra)=>a.actions.push({type,start:start+Math.round(n*lo),end:start+Math.round(n*hi),...extra});
 let reason='Illustrative gesture only; not full semantic visualization';
 if(kind==='income-shortfall'||kind==='nonjudgment'){
 const money=structuredClone(base.run.scene.props.find(p=>p.id==='money'));money.heldBy={actor:a.id,hand:'L'};s.props=[money];run.visuals=[{id:'money',visual:'money'}];add('count',.05,.65,{item:'bill',count:2,hand:'R'});add('react',.68,.98,{kind:'sad'});reason='Count held bills then sad reaction; no expense comparison yet';
 }else if(kind==='empty-wallet'){add('react',.08,.9,{kind:'shrug'});reason='Empty-handed reaction only; wallet asset and opening still pending';}
 else if(kind==='scarcity'){add('react',.1,.9,{kind:'sad'});reason='Emotional illustration only; scarcity metaphor pending';}
 else {add('react',.1,.85,{kind:'shrug'});reason='Lito gesture pilot only; narrator/CTA integration pending';}
 try{const b=bake(s),diag=new Set(b.diagnostics);let finite=true;for(let f=start;f<end;f++){const p=poseAt(b,a.id,f);for(const d of p.diagnostics)diag.add(d);for(const h of Object.values(p.handWorld))if(!h.every(Number.isFinite))finite=false;}
 const ownership=s.props.every(p=>propState(b,p.id,end-1).holder?.actor===a.id);results.push({id:e.id,kind,status:diag.size||!finite||!ownership?'review':'partial',reason,diagnostics:[...diag],finite,ownership,run});}catch(err){results.push({id:e.id,kind,status:'failed',reason:err.message});}
 }
 const out=path.join(dir,'physical-phase3b-'+Date.now()+'.json');fs.writeFileSync(out,JSON.stringify({mode:'isolated reusable gesture and counting pilot; not production',results},null,2),{flag:'wx'});console.table(results.map(x=>({id:x.id,kind:x.kind,status:x.status,reason:x.reason||''})));console.log('Saved '+out+'\nNo video rendered. V5.7 unchanged.');
}
function install(){const root=process.cwd(),dir=path.join(root,'v58-phase3b'),cmd=path.join(root,'preview-advanced-v58.cmd');if(!fs.existsSync(path.join(root,'v55/rig/performer55.ts')))throw Error('Run from storyboard root');if(fs.existsSync(dir)||fs.existsSync(cmd))throw Error('Already installed; no overwrite');fs.mkdirSync(dir);try{fs.copyFileSync(__filename,path.join(dir,'advanced.cjs'),fs.constants.COPYFILE_EXCL);fs.writeFileSync(cmd,'@echo off\r\nnode --experimental-strip-types "%~dp0v58-phase3b\\advanced.cjs" --preview %*\r\nexit /b %errorlevel%\r\n',{flag:'wx'});}catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e;}console.log('Phase 3B gesture and counting pilot installed. V5.7 unchanged.');}
(async()=>{if(process.argv[2]==='--preview')await preview(process.argv[3]);else if(!process.argv[2])install();else throw Error('Unknown option');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
