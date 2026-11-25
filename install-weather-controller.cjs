const fs=require('fs'), cp=require('child_process'), path=require('path');
const files=['src/Episode.tsx','src/environments/EnvironmentPreview.tsx'];
const originals=new Map(); let written=false;
function replace(s,re,value,label){if(!re.test(s))throw Error('Missing expected code: '+label);return s.replace(re,value);}
try{
for(const f of files) originals.set(f,fs.readFileSync(f,'utf8'));
const story=fs.readFileSync('src/StoryDirector.ts','utf8');
if(!/rain:\s*scene\.rain/.test(story)||!/rainIntensity:\s*scene\.rainIntensity/.test(story))throw Error('Weather StoryDirector upgrade missing; no changes made.');
let episode=originals.get(files[0]);
if(!episode.includes('rain={direction.rain}')) episode=replace(episode,/<Environment\s+name=\{direction\.environment\}\s*\/>/,'<Environment\n          name={direction.environment}\n          frame={frame}\n          fps={fps}\n          rain={direction.rain}\n          rainIntensity={direction.rainIntensity}\n        />','Episode Environment');
episode=replace(episode,/<SceneDressing\s+environment=\{direction\.environment\}\s+seed=\{12345 \+ direction\.sceneIndex\}\s*\/>|\{direction\.environment !== 'flood' && \(<SceneDressing[^>]*\/>\)\}/,"{direction.environment !== 'flood' && (<SceneDressing environment={direction.environment} seed={12345 + direction.sceneIndex} />)}",'SceneDressing');
let preview=originals.get(files[1]);
if(!preview.includes('const floodRain')){
preview=replace(preview,/const environment = environments\[index\];/,"const environment = environments[index];\n  const floodRain = localFrame < sceneLength * 0.5;",'preview environment');
preview=replace(preview,/environment === 'bedroom'\s*\? 'cool'\s*:\s*'warm'/,"environment === 'flood' ? (floodRain ? 'storm' : 'hopeful') : environment === 'bedroom' ? 'cool' : 'warm'",'preview lighting');
preview=replace(preview,/<Environment name=\{environment\} \/>/,'<Environment name={environment} frame={frame} fps={fps} rain={floodRain} rainIntensity={floodRain ? 1 : 0} />','preview Environment');
}
const backup=fs.mkdtempSync('backup-weather-controller-');
for(const [f,s] of originals){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);}
written=true;fs.writeFileSync(files[0],episode);fs.writeFileSync(files[1],preview);
cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'});
console.log('Weather controller installed. TypeScript passed. Backup: '+backup);
}catch(e){if(written)for(const [f,s] of originals)fs.writeFileSync(f,s);console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
