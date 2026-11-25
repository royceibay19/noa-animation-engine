const fs=require('fs'), path=require('path'), cp=require('child_process');
const a='src/characters/noa/Noa2D.tsx', b='src/characters/noa/NoaHybrid.tsx';
const originals=new Map([a,b].map(p=>[p,fs.readFileSync(p,'utf8')]));
function replace(s,re,v){if(!re.test(s))throw Error('Expected code not found: '+re);return s.replace(re,v);}
let x=originals.get(a), y=originals.get(b);
x=replace(x,/<radialGradient id="noaFaceGloss"[\s\S]*?<\/radialGradient>/,`<radialGradient id="noaFaceGloss" cx="35%" cy="28%" r="78%"><stop offset="0" stopColor="#FFFFFF"/><stop offset=".55" stopColor="#FFFDFB"/><stop offset=".82" stopColor="#F1EDF3"/><stop offset="1" stopColor="#C9C2D2"/></radialGradient><linearGradient id="noaHairGloss" x1="0%" y1="0%" x2="70%" y2="100%"><stop offset="0" stopColor="#66616D"/><stop offset=".45" stopColor="#302D36"/><stop offset="1" stopColor="#17161B"/></linearGradient>`);
x=replace(x,/fill=\{design\.hair\.color\}/,'fill="url(#noaHairGloss)"');
// Definitions are moved before hair to avoid forward-reference issues in SVG rasterizers.
const defs=x.match(/<defs><radialGradient id="noaFaceGloss"[\s\S]*?<\/defs>/)[0];x=x.replace(defs,'');x=replace(x,/\{\/\* THREE SIGNATURE HAIR SPIKES \*\/\}/,defs+'\n          {/* THREE SIGNATURE HAIR SPIKES */}');
x=replace(x,/fill="#EAB5A5"\s+opacity="0\.25"/,'fill="#B8AFC7" opacity="0.16"');
x=replace(x,/\{\/\* ORIGINAL FACE SHADOW \*\/\}/,`<path d="M126 94 Q139 59 177 49" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity=".82"/>\n          {/* ORIGINAL FACE SHADOW */}`);
// Keep skin declaration used, preserving custom design data as fallback for other consumers.
x=replace(x,/const skin = design\.head\.color;\s*/,'');
y=replace(y,/<meshStandardMaterial\s+roughness=\{0\.8\}\s+metalness=\{0\}/,`<meshStandardMaterial\n          roughness={0.8}\n          metalness={0}\n          emissive="#ffffff"\n          emissiveMap={texture}\n          emissiveIntensity={0.48}`);
const backup=path.join('backups','porcelain-v343-'+Date.now());fs.mkdirSync(backup,{recursive:true});for(const [p,s] of originals)fs.writeFileSync(path.join(backup,path.basename(p)),s);
try{fs.writeFileSync(a,x);fs.writeFileSync(b,y);const r=cp.spawnSync('npx tsc --noEmit',{shell:true,stdio:'inherit'});if(r.status!==0)throw Error('TypeScript validation failed');console.log('V3.4.3 installed. Backup: '+backup);}catch(e){for(const [p,s] of originals)fs.writeFileSync(p,s);console.error('Rolled back: '+e.message);process.exitCode=1;}
