const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
function analyzer(){
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
 const rules=[
 ['work',/^(nagtatrabaho|trabaho|works?|working|workplace)$/,'Perform work appropriate to the established setting'],
 ['salary',/^(sumahod|sumasahod|salary|paycheck|wages)$/,'Show salary envelope or payment'],
 ['debt',/^(utang|debts?|bills?)$/,'Show outstanding debt or bills'],
 ['pay',/^(binabayaran|magbayad|paying|pays|paid)$/,'Transfer money to settle a bill'],
 ['depleted',/^(naubos|runs out|empty wallet)$/,'Reveal depleted money or empty wallet'],
 ['borrow',/^(uutang|u utang|umutang|borrows?|borrowing)$/,'Show borrowing transaction'],
 ['cycle',/^(pauulit ulit|repeats endlessly|debt cycle)$/,'Illustrate recurring debt cycle'],
 ['scarcity',/^(scarcity mindset)$/,'Visualize attention narrowing toward immediate needs'],
 ['future',/^(kinabukasan|future)$/,'Contrast immediate needs with future plans'],
 ['income',/^(kinikita|income|earnings)$/,'Show available income relative to expenses']];
 const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 function plan(data){
 if(!Array.isArray(data.words)||!data.words.length)throw Error('Expected speech.json with words array');
 const w=data.words; for(let i=0;i<w.length;i++){const x=w[i];if(typeof x.text!=='string'||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<0||x.end<x.start||(i&&x.start<w[i-1].start))throw Error('Invalid timestamp at word '+i);}
 const events=[],coverage=[];for(let i=0;i<w.length;){let match=null;for(let n=Math.min(3,w.length-i);n>=1&&!match;n--){const phrase=norm(w.slice(i,i+n).map(x=>x.text).join(' '));const rule=rules.find(r=>r[1].test(phrase));if(rule)match={n,rule};}if(match){const {n,rule}=match;events.push({id:'E'+(events.length+1),cue:w.slice(i,i+n).map(x=>x.text).join(' '),start:w[i].start,spokenEnd:w[i+n-1].end,concept:rule[0],visualIntent:rule[2],status:'candidate_requires_context_and_asset_validation'});for(let j=0;j<n;j++)coverage.push({word:i+j,event:events.at(-1).id});i+=n;}else{coverage.push({word:i,event:null});i++;}}
 return {version:'5.8-phase1',mode:'rule-based preview only',language:data.language??'unknown',events,coverage,limitations:['No semantic model or negation resolution yet','No renderer integration','Unmatched words require contextual review; no claim of complete visual coverage']};}
 if(process.argv[2]==='--test'){const p=plan({words:[{text:'scarcity',start:0,end:.3},{text:'mindset',start:.3,end:.6},{text:'u',start:1,end:1.1},{text:'-utang',start:1.1,end:1.4}]});assert.deepEqual(p.events.map(e=>e.concept),['scarcity','borrow']);assert.equal(p.coverage.length,4);assert.throws(()=>plan({words:[]}));console.log('Phase 1 smoke tests passed');return;}
 try{const input=process.argv[2];if(!input)throw Error('Usage: preview-events-v58.cmd "path to speech.json"');const out=plan(JSON.parse(fs.readFileSync(input,'utf8')));const dest=path.join(path.dirname(path.resolve(input)),'visual-events-v58.json');fs.writeFileSync(dest,JSON.stringify(out,null,2),{flag:'wx'});console.table(out.events.map(e=>({time:e.start,cue:e.cue,concept:e.concept})));console.log('Preview saved: '+dest+'; '+out.events.length+' candidate events. No video rendered.');}catch(e){console.error(e.message);process.exitCode=1;}
}
const root=process.cwd(),dst=path.join(root,'v58-preview'),cmd=path.join(root,'preview-events-v58.cmd');let made=false,cmdMade=false;
try{if(!fs.existsSync(path.join(root,'make-video-v57.cmd')))throw Error('Run in the V5.7 storyboard folder');if(fs.existsSync(dst)||fs.existsSync(cmd))throw Error('Preview already exists; no overwrite');fs.mkdirSync(dst);made=true;const file=path.join(dst,'events.cjs');fs.writeFileSync(file,'('+analyzer.toString()+')();\n');for(const args of [['--check',file],[file,'--test']])if(cp.spawnSync(process.execPath,args,{stdio:'inherit'}).status!==0)throw Error('Test failed');fs.writeFileSync(cmd,'@echo off\r\nnode "%~dp0v58-preview\\events.cjs" %*\r\nexit /b %errorlevel%\r\n',{flag:'wx'});cmdMade=true;console.log('V5.8 Phase 1 preview installed. V5.7 untouched.');}catch(e){if(cmdMade)fs.unlinkSync(cmd);if(made)fs.rmSync(dst,{recursive:true,force:true});console.error(e.message);process.exitCode=1;}
