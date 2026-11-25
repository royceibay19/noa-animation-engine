const fs=require('fs'), path=require('path');
const p='src/characters/noa/Noa2D.tsx', e='src/characters/noa/FacialExpression.ts';
let original=fs.readFileSync(p,'utf8'), s=original.replace(/\r\n/g,'\n');
if(s.includes('V3966_FACE')) {console.log('Already installed');process.exit(0)}
if(fs.existsSync(e)) throw Error('FacialExpression.ts already exists; stopping safely');
function replace(a,b){if(s.split(a).length!==2)throw Error('Source mismatch: '+a.slice(0,80));s=s.replace(a,b)}
replace("import design from './CharacterDesign.json';","import design from './CharacterDesign.json';\nimport { facialExpression } from './FacialExpression'; // V3966_FACE");
replace('  const t = frame / fps;','  const t = frame / fps;\n  const face = facialExpression(emotion, frame, fps);');
replace('Math.max(0, Math.cos(t * 1.7))','Math.max(0, Math.cos((t + 1.1) * 1.7))');
replace('pose.head + (sad ? -5 : Math.sin(t * 2) * 2)','pose.head + face.tilt + Math.sin(t * 2) * 1.2');
replace('d={\n              sad\n                ? "M150 99 Q165 82 180 89"\n                : "M150 89 Q165 82 180 89"\n            }','d={face.left}');
replace('d="M220 89 Q235 82 250 92"','d={face.right}');
replace('ry={surprised ? 21 : 16}','ry={face.eye}');
replace('d="M-23 -4 Q0 -8 23 -4"','d={`M-23 -4 Q0 ${face.lid} 23 -4`}');
replace('{speaking || surprised ? (','{speaking || surprised || emotion === \'fear\' || emotion === \'afraid\' ? (');
replace('rx="17"\n                ry={','rx={face.width}\n                ry={');
replace('d={\n                sad\n                  ? "M186 172 Q200 158 214 172"\n                  : happy\n                    ? "M183 165 Q200 185 217 165"\n                    : "M188 168 Q200 171 212 168"\n              }','d={face.mouth}');
// Remove now-unused original emotion flags, preserving surprise body poses.
s=s.replace(/  const sad = \[\n[\s\S]*?  \]\.includes\(emotion\);\n\n  const happy = \[\n[\s\S]*?  \]\.includes\(emotion\);\n\n/, '');
const engine=`// V3966_FACE: deterministic scene-driven facial acting.
export function facialExpression(emotion: string, frame: number, fps: number) {
  const key = emotion.toLowerCase();
  // left outer/inner brow, right inner/outer brow, eye, lid, mouth curve, tilt, width
  const presets: Record<string, number[]> = {
    neutral:[89,89,89,92,16,-8,171,0,17],
    curious:[80,91,87,96,18,-10,173,-4,16],
    sad:[99,82,82,99,12,-3,158,-5,15],
    angry:[80,101,101,80,10,3,160,3,15],
    fear:[94,77,77,94,23,-12,158,-3,13],
    shocked:[75,75,75,75,23,-13,168,0,17],
    hopeful:[86,82,82,86,17,-9,181,-2,18],
    happy:[85,85,85,85,13,-5,185,0,19],
    determined:[82,96,96,82,12,0,169,2,16],
  };
  const aliases: Record<string,string> = {curiosity:'curious', worried:'sad', guilty:'sad', sadness:'sad', concerned:'sad', anger:'angry', frustrated:'angry', afraid:'fear', fearful:'fear', surprised:'shocked', shock:'shocked', hope:'hopeful', excited:'happy', happiness:'happy', determination:'determined', serious:'determined', thinking:'curious'};
  const base=presets.neutral!; const target=presets[aliases[key] ?? key] ?? base;
  const x=Math.max(0,Math.min(1,frame/Math.max(1,fps*.22))); const blend=x*x*(3-2*x);
  const v=(i:number)=>base[i]!+(target[i]!-base[i]!)*blend;
  return {left: 'M150 '+v(0)+' Q165 '+(Math.min(v(0),v(1))-7)+' 180 '+v(1), right:'M220 '+v(2)+' Q235 '+(Math.min(v(2),v(3))-7)+' 250 '+v(3), eye:v(4),lid:v(5),mouth:'M184 168 Q200 '+v(6)+' 216 168',tilt:v(7),width:v(8)};
}
`;
const backup=p+'.v3966.bak'; if(fs.existsSync(backup))throw Error('Backup already exists; stopping');
fs.writeFileSync(backup,original,{flag:'wx'});
try{fs.writeFileSync(e,engine,{flag:'wx'});fs.writeFileSync(p,s); }catch(err){fs.writeFileSync(p,original);if(fs.existsSync(e))fs.unlinkSync(e);throw err}
console.log('V3.9.6.6 installed. Backup: '+backup+'\nRun npx tsc --noEmit');
