const fs=require('fs');
const cp=require('child_process');
const path=require('path');
const files=['src/characters/noa/Noa2D.tsx','src/characters/noa/NoaHybrid.tsx','src/world/cinematics/camera/CharacterOrientation.tsx'];
const originals=new Map();
function replace(s,a,b){if(!s.includes(a))throw Error('Expected code not found: '+a);return s.replace(a,b);}
try{
for(const f of files) originals.set(f,fs.readFileSync(f,'utf8'));
let [rig,hybrid,orientation]=files.map(f=>originals.get(f));
if(rig.includes('viewYaw?:'))throw Error('Already installed');
rig=replace(rig,'type Noa2DProps = {','type Noa2DProps = {\n  viewYaw?: number;');
rig=replace(rig,'  handPose,','  viewYaw = 0,\n  handPose,');
rig=replace(rig,'  const t = frame / fps;','  const yaw = handPose ? 0 : Math.max(-1, Math.min(1, viewYaw));\n  const faceTransform = `translate(${200 + yaw * 24},0) scale(${1-Math.abs(yaw)*.24},1) translate(-200,0)`;\n  const t = frame / fps;');
rig=replace(rig,'{/* ORIGINAL EYEBROWS */}','<g transform={faceTransform}>\n          {/* ORIGINAL EYEBROWS */}');
rig=replace(rig,'        </g>\n\n      </g>\n\n    </svg>','        </g>\n        </g>\n\n      </g>\n\n    </svg>');
// Keep supporting character artwork intact for this stage.
hybrid=replace(hybrid,'type NoaHybridProps = {','export const CharacterViewContext = React.createContext(0);\n\ntype NoaHybridProps = {');
hybrid=replace(hybrid,'  // REAL NARRATION LIP-SYNC','  const viewYaw = React.useContext(CharacterViewContext);\n\n  // REAL NARRATION LIP-SYNC');
hybrid=replace(hybrid,'<Noa2D handPose={handPose}','<Noa2D viewYaw={viewYaw} handPose={handPose}');
hybrid=replace(hybrid,'characterId, prop, handPose]','characterId, prop, handPose, viewYaw]');
orientation="import { CharacterViewContext } from '../../../characters/noa/NoaHybrid';\n"+orientation;
orientation=replace(orientation,'  return (','  const viewYaw = strength === 0 ? 0 : Math.max(-1, Math.min(1, -initialAngle / (Math.PI / 3)));\n\n  return (');
orientation=replace(orientation,'{children}','<CharacterViewContext.Provider value={viewYaw}>{children}</CharacterViewContext.Provider>');
const backup=fs.mkdtempSync('backup-v279-stage1-');
for(const [f,s] of originals){const dest=path.join(backup,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);}
try{[rig,hybrid,orientation].forEach((s,i)=>fs.writeFileSync(files[i],s));cp.execSync('npx tsc --noEmit',{stdio:'inherit'});}catch(e){for(const [f,s] of originals)fs.writeFileSync(f,s);console.error('Original files restored.');throw e;}
console.log('V2.7.9 Stage 1 installed. TypeScript check passed. Backup: '+backup);
}catch(e){console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
