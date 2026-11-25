const fs=require('fs');const cp=require('child_process');
const file='src/world/story/SupportingCharacterDirector.ts';
const camera='src/world/cinematics/camera/NarrativeCameraDirector.ts';
try {
if(!fs.readFileSync(camera,'utf8').includes('getBaseNarrativeCamera')) throw Error('Install Stage 2 first.');
const old=fs.readFileSync(file,'utf8');
const anchor='export function getSupportingCharacters(';
if(!old.includes(anchor)||old.includes('getBaseSupportingCharacters'))throw Error('Unexpected director version or Stage 3 already installed.');
const next="import { getCharacterPath } from '../navigation/CharacterPath';\n"+old.replace(anchor,'function getBaseSupportingCharacters(')+`
// Deterministic social choreography; no mutable animation state.
export function getSupportingCharacters(frame:number,duration:number):SupportingCharacter[]{
 const f=frame/Math.max(1,duration)*840;
 const path=getCharacterPath(frame,duration);
 return getBaseSupportingCharacters(frame,duration).map(c=>{
  if(!c.visible)return c;
  const sam=c.characterId==='sam';
  const w=sam?smooth(f,345,375)*(1-smooth(f,435,465)):smooth(f,660,705);
  const offset=sam?1.35:1.15;
  const position={x:mix(c.position.x,path.x+offset,w),y:c.position.y,z:mix(c.position.z,path.z-.15,w)};
  const gesture=sam?(f>=375&&f<405):(f>=720&&f<755);
  const emotion=sam?(f>=405&&f<435?'sad':'worried'):(f>=690&&f<720?'worried':f>=720?'happy':c.emotion);
  return {...c,position,emotion,motion:gesture?'gesture':c.motion};
 });
}
`;
fs.mkdirSync('backup-v278-stage3',{recursive:true});
fs.copyFileSync(file,'backup-v278-stage3/SupportingCharacterDirector.ts',fs.constants.COPYFILE_EXCL);
try{fs.writeFileSync(file,next);cp.execSync('npx tsc --noEmit',{stdio:'inherit'});console.log('V2.7.8 Stage 3 installed. TypeScript check passed.');}catch(e){fs.writeFileSync(file,old);throw Error('Compilation or write failed; original director restored.');}
}catch(e){console.error(e.message);process.exitCode=1;}
