const fs=require('fs'),cp=require('child_process'),path=require('path');
if(fs.existsSync('.noa-production-lock'))throw Error('Stop production first');
const edits={
'src/AutomaticDirectorPreview.tsx':[
['export const automaticFrames=plan.durationInFrames;','export const automaticFrames=plan.durationInFrames;\nconst sceneKinds = new Map(plan.scenes.map(s => [s, worldKind(s.caption)]));'],
['const kind=worldKind(s.caption);','const kind=sceneKinds.get(s) ?? "";'],
['!worldKind(s.caption)','!sceneKinds.get(s)']],
'src/characters/noa/NoaHybrid.tsx':[['circleGeometry args={[0.38, 48]}','circleGeometry args={[0.38, 32]}']],
'noa-produce-v400.cjs':[
["const started=Date.now();", "const concurrency=process.env.NOA_CONCURRENCY || '2';\nif(!/^[1-4]$/.test(concurrency)){fs.unlinkSync(lock);throw Error('NOA_CONCURRENCY must be 1-4');}\nconst timings={};let stageStart=Date.now();function mark(stage){timings[stage]=(Date.now()-stageStart)/1000;stageStart=Date.now();}\nconst started=Date.now();"],
["console.log('02 Speech recognition');","mark('voice');console.log('02 Speech recognition');"],
["console.log('03 Scene planning');","mark('transcription');console.log('03 Scene planning');"],
["console.log('04 TypeScript check');","mark('planning');console.log('04 TypeScript check');"],
["console.log('05 Rendering');","mark('validation');console.log('05 Rendering');"],
["'--concurrency=2'","'--concurrency='+concurrency"],
["if(!fs.existsSync(video)","mark('render');if(!fs.existsSync(video)"],
["report.elapsedSeconds=","report.stageSeconds=timings;report.concurrency=Number(concurrency);report.elapsedSeconds="]]
};
const originals={},updated={};
for(const [p,changes] of Object.entries(edits)){let s=fs.readFileSync(p,'utf8');originals[p]=s;for(const [a,b] of changes){if(s.split(a).length!==2)throw Error('Unexpected source or already installed: '+p+' / '+a);s=s.replace(a,b);}updated[p]=s;}
const backup='backup-v419-'+Date.now();fs.mkdirSync(backup);for(const [p,s] of Object.entries(originals)){const dest=path.join(backup,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);}
try{for(const [p,s] of Object.entries(updated))fs.writeFileSync(p,s);cp.execFileSync(process.execPath,['--check','noa-produce-v400.cjs'],{stdio:'inherit'});cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'});console.log('V4.1.9 installed. Backup: '+backup);}catch(e){for(const [p,s] of Object.entries(originals))fs.writeFileSync(p,s);console.error('Rolled back:',e.message);process.exitCode=1;}
