const fs=require('fs'),path=require('path'),cp=require('child_process');
const names=['src/environments/sets/FloodedStreetSet.tsx','src/Environment.tsx','src/LightingSystem.tsx','src/StoryDirector.ts','src/environments/EnvironmentPreview.tsx'];
function patch(s,re,replacement,label){if(!re.test(s))throw Error('Missing expected code: '+label);return s.replace(re,replacement);}
try{
const old=names.map(f=>fs.readFileSync(f,'utf8'));let [set,env,light,story,preview]=old;
set=patch(set,/function Rain\(\{t\}:\{t:number\}\)/,'function Rain({t,intensity}:{t:number;intensity:number})','Rain signature');
set=patch(set,/m\.instanceMatrix\.needsUpdate=true;\},\[drops,t\]\);/,'m.count=Math.round(drops.length*intensity);m.instanceMatrix.needsUpdate=true;},[drops,t,intensity]);','rain instances');
set=patch(set,/frame: suppliedFrame,fps: suppliedFps\}:\{frame\?:number;fps\?:number\}/,'frame: suppliedFrame,fps: suppliedFps,rain=true,rainIntensity=1}:{frame?:number;fps?:number;rain?:boolean;rainIntensity?:number}','set props');
set=patch(set,/<Rain t=\{t\}\/>/,'{rain && rainIntensity>0 && <Rain t={t} intensity={Math.max(0,Math.min(1,rainIntensity))}/>}','rain switch');
if(!env.includes('import { FloodedStreetSet }'))env="import { FloodedStreetSet } from './environments/sets/FloodedStreetSet';\n"+env;
env=patch(env,/function Environment\(\{name\}:\{name:string\}\)\s*\{/,'function Environment({name,frame,fps,rain=true,rainIntensity=1}:{name:string;frame?:number;fps?:number;rain?:boolean;rainIntensity?:number}){','Environment props');
if(/if\s*\(\s*name\s*===\s*['"]flood['"]\s*\)/.test(env))env=patch(env,/return\s*<FloodedStreetSet\s*[^>]*\/>/,'return <FloodedStreetSet frame={frame} fps={fps} rain={rain} rainIntensity={rainIntensity}/>','flood return');else env=patch(env,/function Environment\([^\n]*?\)\s*\{/ ,m=>m+"\nif(name==='flood') return <FloodedStreetSet frame={frame} fps={fps} rain={rain} rainIntensity={rainIntensity}/>;\n",'flood registration');
if(!/\bstorm\s*:/.test(light))light=patch(light,/const presets\s*=\s*\{/ ,m=>m+"\n  storm: {background:'#263449',ambient:0.32,key:'#8caee0',keyIntensity:1.25,fill:'#627da5',fillIntensity:0.25,rim:'#a5c4ef',rimIntensity:0.55},\n",'lighting presets');
story=patch(story,/type StoryScene\s*=\s*\{/ ,m=>m+'\n  rain?: boolean;\n  rainIntensity?: number;','scene type');
for(const [key,value] of [['propsByEnvironment','none'],['transitionsByEnvironment','cut']]){story=patch(story,new RegExp('(const\\s+'+key+'\\s*:[^=]+?=\\s*\\{)([\\s\\S]*?)(\\};)'),(m,a,b,c)=>a+(/\bflood\s*:/.test(b)?b:"\n  flood: '"+value+"',"+b)+c,key);}
story=patch(story,/environment:\s*scene\.environment,/ ,m=>m+"\n    rain: scene.rain ?? !(scene.environment === 'flood' && scene.lighting === 'hopeful'),\n    rainIntensity: scene.rainIntensity ?? 1,",'story output');
preview=patch(preview,/(\b(?:const|let)\s+environments\s*(?::[^=]+)?=\s*\[)([\s\S]*?)(\])/, (m,a,b,c)=>{if(!/^\s*['"]/.test(b))throw Error('Preview is not a string list');return a+(/['"]flood['"]/.test(b)?b:b.trimEnd().replace(/,?$/,',')+" 'flood'")+c;},'preview list');
const backup=fs.mkdtempSync('backup-flood-weather-');names.forEach((f,i)=>{const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,old[i]);});
try{[set,env,light,story,preview].forEach((s,i)=>fs.writeFileSync(names[i],s));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('Weather core installed. TypeScript passed. Backup: '+backup);}catch(e){names.forEach((f,i)=>fs.writeFileSync(f,old[i]));throw Error('Rolled back: '+e.message);}
}catch(e){console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
