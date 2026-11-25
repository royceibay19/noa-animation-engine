const fs = require('fs');
const cp = require('child_process');
const path = require('path');
const file = 'src/characters/noa/Noa2D.tsx';
let original, backup, written = false;
try {
  original = fs.readFileSync(file, 'utf8');
  if (original.includes('V279_STAGE3_CAST')) throw new Error('Stage 3 already installed.');
  let s = original;
  function replace(a,b) { if(s.split(a).length !== 2) throw new Error('Expected unique code missing: '+a); s=s.replace(a,()=>b); }
  replace('<CastCharacter character={character}', '<CastCharacter viewYaw={viewYaw} character={character}');
  replace('function CastCharacter({character:c,frame=0', 'function CastCharacter({viewYaw=0,character:c,frame=0');
  replace(" const t=frame/fps, ink='#1C1818';", " // V279_STAGE3_CAST\n const yaw = Math.max(-1, Math.min(1, viewYaw));\n const bodyScale = 1 - Math.abs(yaw)*.18;\n const faceTransform = `translate(${200+yaw*18},0) scale(${1-Math.abs(yaw)*.24},1) translate(-200,0)`;\n const t=frame/fps, ink='#1C1818';");
  const marker = 'function CastCharacter(';
  const index = s.indexOf(marker);
  let prefix=s.slice(0,index), cast=s.slice(index);
  function castReplace(a,b){if(cast.split(a).length!==2)throw new Error('Cast code missing: '+a);cast=cast.replace(a,()=>b);}
  castReplace('strokeLinejoin="round">\n', 'strokeLinejoin="round">\n <g transform={`translate(200,0) scale(${bodyScale},1) translate(-200,0)`}>\n');
  castReplace(" {c.hair==='long'&&<path d=\"M110", " </g>\n {c.hair==='long'&&<path d=\"M110");
  castReplace(' {[-1,1].map(s=><g key={s} transform={`translate(${200+s*32},120)`}', ' <g transform={faceTransform}>\n {[-1,1].map(s=><g key={s} transform={`translate(${200+s*32},120)`}');
  castReplace(' </g></svg>;', ' </g>\n </g></svg>;');
  s=prefix+cast;
  backup=path.join('backup-v279-stage3-'+Date.now(),file);
  fs.mkdirSync(path.dirname(backup),{recursive:true});fs.writeFileSync(backup,original);
  fs.writeFileSync(file,s);written=true;
  cp.execSync('npx tsc --noEmit',{stdio:'inherit'});
  console.log('V2.7.9 Stage 3 installed. TypeScript check passed. Backup: '+backup);
} catch(e){if(written){fs.writeFileSync(file,original);console.error('Original file restored.');}console.error('INSTALLATION STOPPED: '+e.message);process.exitCode=1;}
