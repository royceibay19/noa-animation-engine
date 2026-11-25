const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=__dirname;process.chdir(root);
const script=process.argv[2];if(!script||!fs.existsSync(script)||!fs.readFileSync(script,'utf8').trim())throw Error('Usage: make-video.cmd narration.txt (nonempty existing file)');
const input=path.resolve(script), chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const audio='public/noa-permanent-preview/narration.wav',speech='src/speech-v3968.json',plan='src/automatic-direction.json';
const tracked=[audio,speech,plan];
for(const p of [...tracked,chrome,'public/rain.mp3','.venv-sync/Scripts/python.exe','.venv-chatterbox/Scripts/python.exe','node_modules/.bin/remotion.cmd','node_modules/.bin/tsc.cmd'])if(!fs.existsSync(p))throw Error('Missing '+p);
const name=path.basename(input,path.extname(input)).replace(/[^a-zA-Z0-9_-]/g,'_')||'story';
const out=path.join(root,'out',name+'-'+Date.now());fs.mkdirSync(out,{recursive:true});
const backup=path.join(out,'original-data');fs.mkdirSync(backup);
const lock=path.join(root,'.noa-production-lock');const fd=fs.openSync(lock,'wx');fs.closeSync(fd);
const started=Date.now();let backed=false;const report={status:'failed',input,started:new Date().toISOString()};
function run(exe,args){const r=cp.spawnSync(exe,args,{stdio:'inherit'});if(r.error||r.status!==0)throw Error('Command failed: '+exe+' '+(r.error||r.status));}
function cli(name,args){const pkg=JSON.parse(fs.readFileSync('node_modules/'+name+'/package.json','utf8'));const bin=typeof pkg.bin==='string'?pkg.bin:Object.values(pkg.bin)[0];run(process.execPath,[path.resolve('node_modules',name,bin),...args]);}
try{for(const p of tracked)fs.copyFileSync(p,path.join(backup,path.basename(p)));backed=true;fs.copyFileSync(input,path.join(out,'script.txt'));
console.log('01 Voice generation');run('.venv-chatterbox/Scripts/python.exe',['noa-permanent-voice.py',input]);
console.log('02 Speech recognition');run('.venv-sync/Scripts/python.exe',['noa-transcribe-v400.py',audio,speech]);
console.log('03 Scene planning');run(process.execPath,['noa-plan-scenes.cjs',speech]);
const data=JSON.parse(fs.readFileSync(speech)),p=JSON.parse(fs.readFileSync(plan));if(p.durationInFrames!==Math.ceil(data.duration*30)||p.scenes[0].startFrame!==0||p.scenes.some((s,i)=>s.endFrame<=s.startFrame||s.endFrame!==(p.scenes[i+1]?.startFrame??p.durationInFrames)))throw Error('Invalid timeline');
report.duration=data.duration;report.scenes=p.scenes.length;report.words=data.words.length;
for(const f of tracked)fs.copyFileSync(f,path.join(out,path.basename(f)));
console.log('04 TypeScript check');cli('typescript',['--noEmit']);
console.log('05 Rendering');const video=path.join(out,'video.mp4');cli('@remotion/cli',['render','src/index.ts','AutomaticDirectorPreview',video,'--codec=h264','--concurrency=2','--browser-executable='+chrome]);
if(!fs.existsSync(video)||!fs.statSync(video).size)throw Error('Missing output video');report.status='rendered';report.video=video;report.bytes=fs.statSync(video).size;console.log('Saved '+video);
}catch(e){report.error=String(e);console.error(e);process.exitCode=1;}finally{try{if(backed)for(const p of tracked)fs.copyFileSync(path.join(backup,path.basename(p)),p);report.originalRestored=backed;}catch(e){report.restoreError=String(e);process.exitCode=1;}report.elapsedSeconds=(Date.now()-started)/1000;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(!report.restoreError)fs.unlinkSync(lock);console.log('Report: '+path.join(out,'report.json'));}
