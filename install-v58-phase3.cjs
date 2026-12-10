'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const write=(f,x)=>fs.writeFileSync(f,JSON.stringify(x,null,2),{flag:'wx'});
// First physical-action pilot: compile supported transfers, explicitly flag all other beats.
function direct(context,speech,story){
 const fps=story.fps; if(fps!==30||!Array.isArray(context.events)||context.wordCount!==speech.words.length)throw Error('Incompatible timeline');
 const rules={salary:/sumahod|sumasahod|salary|payday/i,payment:/binabayaran|magbayad|paying|pay off/i,borrow:/utang|borrow/i};
 const main=story.cast.find(c=>c.role==='lito')?.role;if(!main)throw Error('This pilot is for the Lito episode only');
 const cast=[...story.cast,{role:'counterparty58',character:'james'}];let next=0;
 const beats=context.events.map(e=>{
 if(e.wordStart!==next||e.wordEnd<next||e.wordEnd>=speech.words.length)throw Error('Invalid beat coverage '+e.id);next=e.wordEnd+1;
 const result={id:e.id,kind:e.kind,phrase:e.phrase,wordStart:e.wordStart,wordEnd:e.wordEnd,status:'unsupported',reason:'Requires additional visual action or asset development'};
 if(!rules[e.kind])return result;
 const words=speech.words.slice(e.wordStart,e.wordEnd+1), hit=words.find(w=>rules[e.kind].test(w.text));if(!hit)return {...result,reason:'No unambiguous action anchor'};
 const startFrame=Math.round(e.start*fps),endFrame=Math.round(e.end*fps),anchor=Math.round((hit.start+hit.end)*fps/2),n=endFrame-startFrame;
 if(n<22)return {...result,reason:'Not enough frames for safe handover'};
 const center=Math.max(startFrame+11,Math.min(endFrame-11,anchor));
 const giver=e.kind==='payment'?main:'counterparty58',receiver=giver===main?'counterparty58':main;
 const location=story.shots.find(s=>s.location.id==='family_kitchen')?.location;if(!location)throw Error('Missing verified kitchen location');
 const shot={id:'V58-'+e.id,startFrame,endFrame,purpose:'story',beat:{emotion:'neutral',intensity:.5},location:{...location},cast:[{role:main,position:'left'},{role:'counterparty58',position:'right'}],props:[{id:'money',holder:giver}],actions:[{actor:giver,verb:'give',target:'money',to:receiver,start:(center-11-startFrame)/n,end:(center+11-startFrame)/n,effect:{prop:'money',holder:receiver}}],camera:{size:'MS',angle:'eye',move:'hold',subject:'money',screenPos:'center'}};
 return {...result,status:'candidate',anchorFrame:anchor,giver,receiver,shot,reason:'Illustrative cash transfer; location and supporting character are pilot defaults'};
 });if(next!==speech.words.length)throw Error('Incomplete transcript coverage');return {fps,cast,beats};
}
async function preview(input){
 const dir=path.resolve(input), context=read(path.join(dir,'contextual-events-v58.json')), speech=read(path.join(dir,'speech.json')),story=read(path.join(dir,'story.json'));
 const plan=direct(context,speech,story), {stage}=await import('../v55/rig/stage55.ts'), {bake,propState,poseAt}=await import('../v55/rig/performer55.ts'), {bodyOf}=await import('../v53/characters/schema.ts');
 const bodies=Object.fromEntries(Object.entries(story.castProfiles).filter(([,x])=>x.profile.kind==='custom').map(([id,x])=>[id,bodyOf(x.profile)]));
 for(const b of plan.beats){if(b.status!=='candidate')continue;try{
 const staged=stage({story:story.id,cast:plan.cast,shots:[b.shot],bodies});b.stagingReport=staged.report;
 if(staged.report.unsupported.length||staged.report.unmappedVerbs.length||staged.report.placeholders.length||staged.runs.length!==1)throw Error('Staging rejected candidate');
 const run=staged.runs[0], baked=bake(run.scene), event=baked.events.find(x=>x.kind==='transfer'&&x.prop==='money'&&x.actor===b.receiver);if(!event)throw Error('No physical money transfer');
 const before=propState(baked,'money',event.f-1),after=propState(baked,'money',event.f);if(before.holder?.actor!==b.giver||after.holder?.actor!==b.receiver)throw Error('Incorrect ownership');
 const poses=[b.giver,b.receiver].map(id=>poseAt(baked,id,event.f));b.contactFrame=event.f;b.syncErrorMs=Math.round(Math.abs(event.f-b.anchorFrame)*1000/plan.fps);b.diagnostics=[...baked.diagnostics,...poses.flatMap(p=>p.diagnostics),...staged.report.adjustments.filter(x=>/out of reach|overlap/i.test(x))];
 b.run=run;b.status=b.syncErrorMs<=200&&event.f>=b.shot.startFrame&&event.f<b.shot.endFrame&&!b.diagnostics.length?'compiled':'review';
 }catch(e){b.status='failed';b.error=e.message;}}
 const out=path.join(dir,'physical-actions-v58-'+Date.now()+'.json');write(out,plan);console.table(plan.beats.map(b=>({id:b.id,kind:b.kind,status:b.status,errorMs:b.syncErrorMs,reason:b.error||b.reason})));console.log('Saved '+out+'\nPhysical staging pilot only; no video rendered or production files modified.');
}
function install(){const root=process.cwd();for(const f of ['v57/produce56.mjs','v55/rig/stage55.ts','v55/rig/performer55.ts','v53/characters/schema.ts'])if(!fs.existsSync(path.join(root,f)))throw Error('Missing '+f+'; run from storyboard root');const dir=path.join(root,'v58-phase3'),cmd=path.join(root,'preview-physical-v58.cmd');if(fs.existsSync(dir)||fs.existsSync(cmd))throw Error('Phase 3 already exists; no overwrite');fs.mkdirSync(dir);try{fs.copyFileSync(__filename,path.join(dir,'physical.cjs'),fs.constants.COPYFILE_EXCL);fs.writeFileSync(cmd,'@echo off\r\nnode --experimental-strip-types "%~dp0v58-phase3\\physical.cjs" --preview %*\r\nexit /b %errorlevel%\r\n',{flag:'wx'});}catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e;}console.log('Phase 3 physical-action pilot installed. V5.7 unchanged.');}
if(require.main===module)(async()=>{if(process.argv[2]==='--preview'){if(!process.argv[3])throw Error('Supply existing run folder');await preview(process.argv[3]);}else if(!process.argv[2])install();else throw Error('Unknown option');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={direct};
