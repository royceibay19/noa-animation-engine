const fs=require('fs');
function plan(data){
 if(!data.ready||!Array.isArray(data.words)||!data.words.length||!Number.isFinite(data.duration)||data.duration<=0)throw Error('Invalid speech metadata');
 const fps=30, durationInFrames=Math.ceil(data.duration*fps), groups=[];let g=[];
 for(const w of data.words){if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||typeof w.text!=='string')throw Error('Invalid word');g.push(w);if((/[.!?]$/.test(w.text)&&w.end-g[0].start>=1.3)||w.end-g[0].start>=5){groups.push(g);g=[];}}
 if(g.length){if(groups.length&&g.at(-1).end-g[0].start<1.3)groups.at(-1).push(...g);else groups.push(g);}
 const rules=[[/giving up keeps|change begins|can change|hopeful|try again|keep going|you can|never too late/i,'park','hopeful','standUp','hopeful'],[/flood|rainy|storm/i,'flood','worried','wade','storm'],[/projects|never built/i,'riverbank','worried','point','cool'],[/money|rewards|debt|bills|wallet|corruption/i,'desk','thinking','inspect','cool'],[/lose hope|broken promises|sad|lonely|alone|heartbreak/i,'bedroom','sad','slump','cool'],[/overthink|thoughts|brain|worry|anxiety|mistake/i,'mind','thinking','idle','cool'],[/fear|afraid|scared|panic/i,'mind','afraid','shock','dramatic'],[/happy|joy|friend|relief/i,'park','happy','idle','warm']];
 const scenes=groups.map((words,i)=>{const caption=words.map(w=>w.text).join(' ');const r=rules.find(r=>r[0].test(caption))||[null,'home','neutral','idle','neutral'];return {startFrame:i?Math.round(words[0].start*fps):0,endFrame:i+1<groups.length?Math.round(groups[i+1][0].start*fps):durationInFrames,caption,environment:r[1],emotion:r[2],motion:r[3],lighting:r[4],cameraAngle:i===0?'wide':r[2]==='sad'?'close':'medium'};});
 if(scenes.some(s=>s.endFrame<=s.startFrame))throw Error('Invalid scene boundaries');return {fps,durationInFrames,scenes};
}
if(require.main===module){const data=JSON.parse(fs.readFileSync(process.argv[2]||'src/speech-v3968.json','utf8'));const p=plan(data);fs.writeFileSync('src/automatic-direction.json',JSON.stringify(p,null,2));console.table(p.scenes);}
module.exports={plan};