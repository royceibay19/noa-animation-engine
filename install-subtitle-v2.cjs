const fs=require('fs');
const cp=require('child_process');
const path=require('path');
const episode='src/Episode.tsx', engine='src/SubtitleEngine.tsx';
const original=fs.readFileSync(episode,'utf8');
const oldEngine=fs.existsSync(engine)?fs.readFileSync(engine):null;
const source=`import React from 'react';
export type SpeechWord={text:string;start:number;end:number};
export function buildCaptions(words:SpeechWord[]){
 const groups:{start:number;end:number;text:string}[]=[];
 const valid=words.filter(w=>Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.text.trim());
 let i=0;
 while(i<valid.length){
  let j=i+1;
  while(j<valid.length&&j-i<7){
   const previous=valid[j-1], next=valid[j];
   const elapsed=next.start-valid[i].start;
   const length=valid.slice(i,j+1).map(w=>w.text).join(' ').length;
   if(next.start-previous.end>.65||/[.!?]$/.test(previous.text)||length>48||elapsed>2.7) break;
   j++;
  }
  const chunk=valid.slice(i,j);
  groups.push({start:chunk[0].start,end:Math.max(chunk[0].start+1.5,chunk[chunk.length-1].end+.45),text:chunk.map(w=>w.text).join(' ')});
  i=j;
 }
 return groups.map((g,i)=>({...g,end:i+1<groups.length?Math.min(groups[i+1].start,Math.max(g.end,Math.min(groups[i+1].start,g.end+.65))):g.end+.65}));
}
export function SubtitleEngine({frame,fps,words,ready,fallback=''}:{frame:number;fps:number;words:SpeechWord[];ready:boolean;fallback?:string}){
 const groups=React.useMemo(()=>buildCaptions(words),[words]);
 const time=frame/fps;
 const caption=ready&&groups.length?groups.find(g=>time>=g.start&&time<g.end)?.text??'':fallback;
 return <div style={{position:'absolute',top:'65%',left:85,right:85,textAlign:'center',fontFamily:'Arial, sans-serif',fontWeight:900,fontSize:72,lineHeight:1.15,color:'#ffe45b',WebkitTextStroke:'4px #111',paintOrder:'stroke fill',textShadow:'0 4px 8px #000',zIndex:20,pointerEvents:'none',overflowWrap:'break-word'}}>{caption.toUpperCase()}</div>;
}
`;
let updated=original;
function replace(re,value){if(!re.test(updated))throw Error('Expected Episode code not found: '+re);updated=updated.replace(re,value);}
try{
 if(original.includes('import { SubtitleEngine }'))throw Error('SubtitleEngine already connected; no changes made.');
 replace(/import speech from ['"]\.\/speech\.json['"];?/,"import speech from './speech.json';\nimport { SubtitleEngine } from './SubtitleEngine';");
 replace(/  const time = frame \/ fps;[\s\S]*?(?=\n  return \()/,'');
 replace(/\{\/\* SYNCHRONIZED SUBTITLES \*\/\}[\s\S]*?(?=\{\/\* CINEMATIC SCENE TRANSITIONS \*\/\})/,`{/* SYNCHRONIZED SUBTITLES */}\n      <SubtitleEngine frame={frame} fps={fps} words={speech.words} ready={speech.ready} fallback={direction.caption} />\n\n      `);
}catch(e){console.error(e.message);process.exit(1);}
const backup=fs.mkdtempSync('backup-subtitle-v2-');
fs.copyFileSync(episode,path.join(backup,'Episode.tsx'));
if(oldEngine)fs.copyFileSync(engine,path.join(backup,'SubtitleEngine.tsx'));
try{fs.writeFileSync(engine,source);fs.writeFileSync(episode,updated);cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('Subtitle V2 installed. TypeScript passed. Backup: '+backup);}catch(e){fs.writeFileSync(episode,original);if(oldEngine)fs.writeFileSync(engine,oldEngine);else if(fs.existsSync(engine))fs.unlinkSync(engine);console.error('Installation failed; original files restored.');process.exitCode=1;}
