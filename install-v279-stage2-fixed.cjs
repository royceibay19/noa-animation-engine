const fs=require('fs'), cp=require('child_process'), path=require('path');
const files=['src/characters/noa/Noa2D.tsx','src/world/WorldPreview.tsx','src/world/cinematics/camera/CharacterOrientation.tsx'];
const originals=files.map(f=>fs.readFileSync(f,'utf8'));
function once(s,re,replacement){const m=s.match(re);if(!m)throw Error('Expected code missing: '+re);return s.replace(re,replacement);}
try{
let [rig,preview,orientation]=originals;
if(rig.includes('const bodyScale ='))throw Error('Stage 2 already installed');
rig=once(rig,/  const faceTransform =/, '  const bodyScale = handPose ? 1 : 1 - Math.abs(yaw) * .18;\n  const faceTransform =');
rig=once(rig,/\{\/\* THIN LEFT STICK LEG \*\/\}/,'<g transform={`translate(200,0) scale(${bodyScale},1) translate(-200,0)`}>\n        {/* THIN LEFT STICK LEG */}');
rig=once(rig,/\{\/\* ORIGINAL HEAD AND FACE \*\/\}/,'</g>\n        {/* ORIGINAL HEAD AND FACE */}');
orientation=once(orientation,/type OrientationProps = \{/, 'type OrientationProps = {\n  travelYaw?: number;');
orientation=once(orientation,/  strength = 1,/, '  travelYaw,\n  strength = 1,');
orientation=once(orientation,/const viewYaw = strength === 0 \? 0 :[^;]+;/,'const viewYaw = strength === 0 ? 0 : (travelYaw ?? Math.max(-1, Math.min(1, -initialAngle / (Math.PI / 3))));');
preview=once(preview,/const path\s*=\s*getCharacterPath\(\s*frame\s*,\s*durationInFrames\s*\)\s*;/,m=>m+`\n  const beforePath = getCharacterPath(Math.max(0, frame-3), durationInFrames);\n  const afterPath = getCharacterPath(Math.min(durationInFrames-1, frame+3), durationInFrames);\n  const travelX = afterPath.x-beforePath.x;\n  const travelZ = afterPath.z-beforePath.z;\n  const travelLength = Math.hypot(travelX,travelZ);\n  const cameraForTravel = getContinuousCamera(frame, durationInFrames);
  const cameraAngle = Math.atan2(cameraForTravel.x-path.x,cameraForTravel.z-path.z);
  const screenTravel = travelX*Math.cos(cameraAngle)-travelZ*Math.sin(cameraAngle);
  const travelYaw = path.motion === 'walk' || path.motion === 'run' ? (travelLength > .0001 ? Math.max(-1,Math.min(1,screenTravel/travelLength))*Math.min(1,travelLength/.08) : 0) : undefined;\n`);
// Only the main character orientation in WorldPreview is changed.
preview=once(preview,/<CharacterOrientation\b/,'<CharacterOrientation travelYaw={travelYaw}');
const backup=fs.mkdtempSync('backup-v279-stage2-');
files.forEach((f,i)=>{const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,originals[i]);});
try{[rig,preview,orientation].forEach((s,i)=>fs.writeFileSync(files[i],s));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});}catch(e){files.forEach((f,i)=>fs.writeFileSync(f,originals[i]));console.error('Original files restored.');throw e;}
console.log('V2.7.9 Stage 2 installed. TypeScript check passed. Backup: '+backup);
}catch(e){console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
