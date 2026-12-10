'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),src=path.join(root,'v58-phase3c'),dest=path.join(root,'v58-phase3c1'),cmd=path.join(root,'preview-camera-v58.cmd');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Unexpected source: '+a);return s.replace(a,b);}
try{
if(fs.existsSync(dest)||fs.existsSync(cmd))throw Error('Repair already exists; no overwrite.');
let runner=fs.readFileSync(path.join(src,'preview.cjs'),'utf8'),scene=fs.readFileSync(path.join(src,'render/ScenePreview.tsx'),'utf8');
runner=once(runner,"path.join(root,'v58-phase3c/render')","path.join(root,'v58-phase3c1/render')");
runner=once(runner,"id:'v58-preview-'+Date.now()","id:'v58-camera-preview-'+Date.now()");
runner=once(runner,"if(kind==='empty-wallet'){run.scene.props=", "if(kind==='empty-wallet'){a.emotions=[{f:start,e:'sad'}];run.scene.props=");
scene=once(scene,'const cam: Cam = st.cam;',`const walletShot = run.visuals.some(v => v.visual === 'wallet58');
  const cam: Cam = walletShot ? {...st.cam,pos:[0,1.22,2.05],look:[0,.78,-.98],fov:35} : st.cam;`);
scene=once(scene,"if (!e || story.env54!.mode !== 'v54' || !FAMILY[e.key]) return <SetFor run={run} f={frame} b={b} />;",`if (walletShot) return <><mesh position={[0,-.035,-1]} receiveShadow><boxGeometry args={[8,.07,8]}/><meshStandardMaterial color="#c9bba5"/></mesh><mesh position={[0,2,-2.7]}><boxGeometry args={[8,4,.12]}/><meshStandardMaterial color="#e4d8c1"/></mesh></>;
          if (!e || story.env54!.mode !== 'v54' || !FAMILY[e.key]) return <SetFor run={run} f={frame} b={b} />;`);
const entry=fs.readFileSync(path.join(src,'render/index.tsx'),'utf8');
fs.mkdirSync(path.join(dest,'render'),{recursive:true});
try{fs.writeFileSync(path.join(dest,'preview.cjs'),runner);fs.writeFileSync(path.join(dest,'render/ScenePreview.tsx'),scene);fs.writeFileSync(path.join(dest,'render/index.tsx'),entry);fs.writeFileSync(cmd,'@echo off\r\nnode --experimental-strip-types "%~dp0v58-phase3c1\\preview.cjs" --render %*\r\nexit /b %errorlevel%\r\n',{flag:'wx'});}catch(e){fs.rmSync(dest,{recursive:true,force:true});throw e;}
console.log('Camera repair installed separately. Wallet shots use a clear insert set and wider camera. V5.7 and Phase 3C unchanged.');
}catch(e){console.error(e.message);process.exitCode=1;}
