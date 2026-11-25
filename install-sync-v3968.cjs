const fs=require('fs'),cp=require('child_process'),path=require('path');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function replace(s,a,b){if(!s.includes(a))throw Error('Missing expected source: '+a);return s.replace(a,b);}
try{
const data=JSON.parse(read('noa-sync-preview.json')); if(!data.ready||!data.words.length||Math.abs(data.duration-18.69483333333333)>.01)throw Error('Unexpected narration metadata');
if(!fs.existsSync('public/noa-permanent-preview/narration.wav'))throw Error('Narration missing');
for(const w of data.words)if(w.end<=w.start)w.start=Math.max(0,w.end-.08);
const files={};const root='src/Root.tsx',hy='src/characters/noa/NoaHybrid.tsx',face='src/characters/noa/Noa2D.tsx',preview='src/SynchronizedProductionPreview.tsx',json='src/speech-v3968.json';
if(fs.existsSync(preview)||fs.existsSync(json))throw Error('Upgrade already exists; no changes made');
let s=read('src/FinalProductionPreview.tsx');
s=replace(s,'const starts=[0,150,270,420,570,750];',"import sync from './speech-v3968.json';\nimport {SubtitleEngine} from './SubtitleEngine';\nconst starts=[0,78,165,274,355,477];\nexport const synchronizedFrames=Math.ceil(sync.duration*30);");
s=replace(s,'function FinalProductionPreview()','function SynchronizedProductionPreview()');
s=replace(s,'<Audio src={staticFile(\'rain.mp3\')} loop volume={f=>f<150||f>=750?.45:f<270?.13:0}/>','<Audio src={staticFile(\'noa-permanent-preview/narration.wav\')}/><Audio src={staticFile(\'rain.mp3\')} loop volume={f=>f<78||f>=477?.20:f<165?.08:0}/>');
s=replace(s,'from={60} durationInFrames={90}','from={30} durationInFrames={48}');s=replace(s,'from={270} durationInFrames={150}','from={165} durationInFrames={109}');
s=s.replace(/t>=3/g,'t>=1.8').replace(/t<3/g,'t<1.8').replace('local-90','local-54').replace('breakFrame={90}','breakFrame={54}').replace('Math.abs(t-3)','Math.abs(t-1.8)');
s=replace(s,'speakingEnabled={false}','globalFrame={frame} syncWords={sync.words} speakingEnabled={true}');
s=replace(s,'{lines[scene]}</div>','{null}</div><SubtitleEngine frame={frame} fps={fps} words={sync.words} ready={true}/>');
s=s.replace(/^const lines=.*\n/m,'');files[preview]=s;files[json]=JSON.stringify(data,null,2);
s=read(hy);s=replace(s,'globalFrame?: number;','globalFrame?: number;\n  syncWords?: typeof speech.words;');s=replace(s,'globalFrame = frame,','globalFrame = frame,\n  syncWords,');s=replace(s,'speech.ready ? speech.words : []','syncWords ?? (speech.ready ? speech.words : [])');s=replace(s,'mouthOpen={lip.height}','mouthOpen={lip.height}\n  mouthWidth={syncWords ? lip.width : undefined}');s=replace(s,'    lip.height,','    lip.height,\n    lip.width, syncWords,');files[hy]=s;
s=read(face);s=replace(s,'mouthOpen?: number;','mouthOpen?: number;\n  mouthWidth?: number;');s=replace(s,'mouthOpen = 0.5,','mouthOpen = 0.5,\n   mouthWidth,');s=replace(s,'rx={face.width}','rx={speaking && mouthWidth !== undefined ? Math.max(5,Math.min(28,face.width*mouthWidth)) : face.width}');files[face]=s;
s=read(root);const anchor=/<Composition id="FinalProductionPreview"[^>]*\/>/;if(!anchor.test(s))throw Error('Original composition not found');files[root]="import {SynchronizedProductionPreview,synchronizedFrames} from './SynchronizedProductionPreview';\n"+s.replace(anchor,m=>m+'\n      <Composition id="SynchronizedProductionPreview" component={SynchronizedProductionPreview} durationInFrames={synchronizedFrames} fps={30} width={1080} height={1920}/>');
const backup='backup-v3968-'+Date.now();fs.mkdirSync(backup);const originals={};for(const p of Object.keys(files)){originals[p]=fs.existsSync(p)?fs.readFileSync(p):null;if(originals[p]){const b=path.join(backup,p);fs.mkdirSync(path.dirname(b),{recursive:true});fs.writeFileSync(b,originals[p]);}}
try{for(const [p,v] of Object.entries(files))fs.writeFileSync(p,v);cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V3.9.6.8 installed. Backup: '+backup);}catch(e){for(const [p,v] of Object.entries(originals)){if(v)fs.writeFileSync(p,v);else if(fs.existsSync(p))fs.unlinkSync(p);}throw Error('Rolled back: '+e.message);}
}catch(e){console.error(e.message);process.exitCode=1;}
