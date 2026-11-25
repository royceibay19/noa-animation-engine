const fs=require('fs'),path=require('path'),cp=require('child_process');
const originals=new Map(),updates=new Map();let written=false;
function read(f){const s=fs.readFileSync(f,'utf8');originals.set(f,s);return s;}
function replace(s,re,v){if(!re.test(s))throw Error('Expected source not found: '+re);return s.replace(re,v);}
try{
for(const f of ['rain.mp3','thunder.mp3'])if(!fs.existsSync('public/'+f))throw Error('Missing public/'+f);
const p='src/Episode.tsx',q='src/environments/EnvironmentPreview.tsx';
let e=read(p),v=read(q);
if(e.includes('FLOOD_ENV_AUDIO')||v.includes('FLOOD_ENV_AUDIO'))throw Error('Already installed or partial installation; inspect source first.');
const imp="import { Audio, Sequence, staticFile } from 'remotion';\n// FLOOD_ENV_AUDIO\n";
e=imp+e;v=imp+v;
e=replace(e,/<AudioEngine\s+\{\.\.\.storyAudio\}\s*\/>/,`<AudioEngine {...storyAudio} music={direction.environment === 'flood' ? '' : storyAudio.music} soundEffects={storyAudio.soundEffects.filter(effect => effect.file !== 'rain.mp3' && effect.file !== 'thunder.mp3')} />
      {direction.environment === 'flood' && <Audio src={staticFile('rain.mp3')} loop volume={f => {const d = getStoryDirection(f, fps); return d.environment === 'flood' && d.rain !== false ? 0.55 * (d.rainIntensity ?? 1) : 0;}} />}
      {direction.environment === 'flood' && direction.lighting === 'storm' && <Sequence from={150} durationInFrames={60}><Audio src={staticFile('thunder.mp3')} volume={0.4}/></Sequence>}`);
// Keep rain mounted across scene boundaries within the flood preview.
v=replace(v,/<AbsoluteFill>/,`<AbsoluteFill>
      {environment === 'flood' && <Sequence from={index * sceneLength} durationInFrames={sceneLength}><Audio src={staticFile('rain.mp3')} loop volume={f => f < sceneLength / 2 ? 0.55 : 0}/></Sequence>}
      {environment === 'flood' && <Sequence from={index * sceneLength + Math.round(fps * 0.5)} durationInFrames={Math.round(fps * 2)}><Audio src={staticFile('thunder.mp3')} volume={0.4}/></Sequence>}`);
updates.set(p,e);updates.set(q,v);
const backup=fs.mkdtempSync('backup-environment-audio-');for(const [f,s] of originals){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);}
written=true;for(const [f,s] of updates)fs.writeFileSync(f,s);cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'});console.log('Environment audio installed. TypeScript passed. Backup: '+backup);
}catch(e){if(written)for(const [f,s] of originals)fs.writeFileSync(f,s);console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
