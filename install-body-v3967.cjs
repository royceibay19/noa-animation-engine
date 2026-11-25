const fs=require('fs'), path=require('path');
const root=process.cwd(), target=path.join(root,'src/characters/noa/Noa2D.tsx'), modulePath=path.join(path.dirname(target),'BodyExpression.ts');
const body=`// V3967_BODY: deterministic scene-level acting
export function bodyExpression(emotion:string, frame:number, fps:number, speaking:boolean, mouthOpen:number, enabled:boolean) {
  const presets: Record<string, number[]> = {
    neutral:[99,365,301,365,0,0,0,0], curiosity:[80,335,325,280,2,0,4,0],
    sad:[115,375,285,375,-3,5,1,0], angry:[120,315,280,315,5,0,3,0],
    fear:[125,275,275,275,-4,3,2,1.5], shocked:[55,240,345,240,-6,0,1,0],
    hopeful:[65,310,335,310,1,0,4,0], happy:[75,310,325,295,1,0,6,0],
    determined:[105,330,295,300,3,0,3,0]
  };
  const aliases:Record<string,string>={curious:'curiosity',worried:'fear',afraid:'fear',scared:'fear',guilty:'sad',sadness:'sad',anger:'angry',surprised:'shocked',shock:'shocked',hope:'hopeful',happiness:'happy',excited:'happy',determination:'determined',confident:'determined',frustrated:'angry',concerned:'fear'};
  const key=emotion.toLowerCase().trim(); const p=presets[aliases[key]||key]||presets.neutral;
  const t=Math.max(0,frame)/Math.max(1,fps); const a=Math.min(1,t/.3); const k=enabled?a*a*(3-2*a):0;
  const pulse=speaking?(.35+.65*Math.max(0,Math.min(1,mouthOpen)))*Math.sin(t*3.4):0;
  const tremor=Math.sin(t*25)*p[7]*k;
  return {lx:99+(p[0]-99)*k,ly:365+(p[1]-365)*k,rx:301+(p[2]-301)*k,ry:365+(p[3]-365)*k,lean:p[4]*k+tremor*.3,drop:p[5]*k,gesture:(p[6]+(key==='neutral'?5:0))*pulse*k+tremor,breathe:Math.sin(t*1.8)*.8*k};
}
`;
function patch(s){
 if(s.includes('V3967_BODY')) throw Error('Already installed');
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error('Source mismatch: '+a.slice(0,80));s=s.replace(a,b);};
 replace("import { facialExpression } from './FacialExpression'; // V3966_FACE", "import { facialExpression } from './FacialExpression'; // V3966_FACE\nimport { bodyExpression } from './BodyExpression'; // V3967_BODY");
 replace('  const moving = walking || running;',"  const moving = walking || running;\n  const autoBody = motion === 'idle' && !handPose && prop === 'none';\n  const body = bodyExpression(emotion, frame, fps, speaking, mouthOpen, autoBody);");
 replace('    : Math.sin(t * 2) * 1.5;', '    : Math.sin(t * 2) * 1.5 + body.breathe;');
 replace('  const gesture = speaking\n    ? Math.sin(t * 4) * 8\n    : 0;', '  const gesture = autoBody ? body.gesture : (speaking ? Math.sin(t * 4) * 8 : 0);');
 replace('pose.leftX ?? (surprised ? 55 : 99)','pose.leftX ?? (autoBody ? body.lx : surprised ? 55 : 99)');
 replace('pose.leftY ?? (surprised ? 240 : 365)','pose.leftY ?? (autoBody ? body.ly : surprised ? 240 : 365)');
 replace('pose.rightX ?? (handPose','pose.rightX ?? (autoBody ? body.rx : handPose');
 replace('pose.rightY ?? (handPose','pose.rightY ?? (autoBody ? body.ry : handPose');
 replace('${-bob + pose.drop}) rotate(${pose.lean}', '${-bob + pose.drop + body.drop}) rotate(${pose.lean + body.lean}');
 return s;
}
if(require.main===module){try{
 const original=fs.readFileSync(target,'utf8');
 if(original.includes('V3967_BODY')) {if(!fs.existsSync(modulePath))throw Error('Module missing; restore backup first');console.log('Already installed.');process.exit(0);}
 if(fs.existsSync(modulePath))throw Error('BodyExpression.ts already exists; refusing overwrite');
 const updated=patch(original.replace(/\r\n/g,'\n'));const backup=target+'.v3967.bak';
 fs.copyFileSync(target,backup,fs.constants.COPYFILE_EXCL);
 try{fs.writeFileSync(modulePath,body,{flag:'wx'});fs.writeFileSync(target,updated);}catch(e){fs.copyFileSync(backup,target);if(fs.existsSync(modulePath))fs.unlinkSync(modulePath);throw e;}
 console.log('V3.9.6.7 installed. Backup: '+backup+'\nRun npx tsc --noEmit');
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={patch,body};
