const fs=require('fs'),path=require('path'),cp=require('child_process');
const originals=new Map(), updates=new Map();let written=false;
function read(f){if(!originals.has(f)) originals.set(f,fs.readFileSync(f,'utf8'));return originals.get(f);}
function patch(s,re,v,label){if(!re.test(s))throw Error('Expected code missing: '+label);return s.replace(re,v);}
try{
const episode=read('src/Episode.tsx');
if(!episode.includes('rain={direction.rain}'))throw Error('Install weather controller first.');
const rows=[
[0,150,'worried','wide','slump','storm',1,'Another storm. Another flooded street.'],
[150,330,'worried','wide','gesture','storm',1,'But the sign says the flood-control project is complete.'],
[330,510,'sad','medium','slump','storm',.7,'When broken promises become normal, people can begin to believe that nothing will ever change.'],
[510,660,'thinking','medium','gesture','cool',.3,'Psychologists call a related pattern learned helplessness.'],
[660,840,'hopeful','medium','gesture','hopeful',0,"But accepting reality doesn't mean accepting injustice. Change begins when we stop treating broken promises as normal."]];
read('src/episode.json');updates.set('src/episode.json',JSON.stringify({fps:30,durationInFrames:840,scenes:rows.map(([startFrame,endFrame,emotion,cameraAngle,bodyMotion,lighting,rainIntensity,caption])=>({startFrame,endFrame,environment:'flood',emotion,cameraAngle,bodyMotion,lighting,rain:rainIntensity>0,rainIntensity,caption,cameraTransition:'cut'}))},null,2)+'\n');
const speech=JSON.parse(read('src/speech.json'));updates.set('src/speech.json',JSON.stringify({...speech,ready:false,words:[]},null,2)+'\n');
updates.set('src/Episode.tsx',patch(episode,/:\s*'';\s*\n\s*return\s*\(/,': direction.caption.toUpperCase();\n\n  return (','caption fallback'));
let story=read('src/StoryDirector.ts');if(!/rain:\s*scene\.rain/.test(story))throw Error('Weather StoryDirector missing.');
const has=f=>fs.existsSync(path.join('public',f));
const effects=[];if(has('rain.mp3'))effects.push({file:'rain.mp3',startFrame:0,durationInFrames:660,volume:.22,loop:true,fadeOutFrames:30});if(has('thunder.mp3'))effects.push({file:'thunder.mp3',startFrame:150,durationInFrames:60,volume:.35});
story=patch(story,/music:\s*'',/,`music: ${JSON.stringify(has('music.mp3')?'music.mp3':'')},`,'music');story=patch(story,/soundEffects:\s*\[\]\s+as\s+SoundEffect\[\]/,`soundEffects: ${JSON.stringify(effects)} as SoundEffect[]`,'sound effects');updates.set('src/StoryDirector.ts',story);
let audio=read('src/AudioEngine.tsx');if(!audio.includes('fadeOutFrames?: number;')){audio=patch(audio,/export type SoundEffect = \{/,m=>m+'\n  loop?: boolean;\n  fadeOutFrames?: number;','effect type');audio=patch(audio,/volume=\{clampVolume\(\s*effect\.volume \?\? 0\.4\s*\)\}/,`loop={effect.loop ?? false}\n            volume={f => clampVolume((effect.volume ?? 0.4) * (effect.fadeOutFrames && effect.durationInFrames ? Math.max(0, Math.min(1, (effect.durationInFrames - f) / effect.fadeOutFrames)) : 1))}`,'effect volume');}updates.set('src/AudioEngine.tsx',audio);
const backup=fs.mkdtempSync('backup-before-flood-episode-');for(const [f,s] of originals){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);}if(has('narration.mp3')){fs.mkdirSync(path.join(backup,'public'),{recursive:true});fs.copyFileSync('public/narration.mp3',path.join(backup,'public/narration.mp3'));}
written=true;for(const [f,s] of updates)fs.writeFileSync(f,s);cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'],{stdio:'inherit'});
console.log('Flood episode installed. TypeScript passed. Backup: '+backup);console.log('Old narration disabled until new narration and timings are installed.');for(const f of ['rain.mp3','thunder.mp3','music.mp3'])console.log(f+': '+(has(f)?'enabled':'missing; skipped'));
}catch(e){if(written)for(const [f,s] of originals)fs.writeFileSync(f,s);console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
