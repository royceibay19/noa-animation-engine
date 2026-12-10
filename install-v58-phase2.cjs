const fs=require('node:fs'),p=require('node:path');
function plan(s){
 const w=s.words;if(!Array.isArray(w)||!w.length||!Number.isFinite(s.duration)||s.duration<=0)throw Error('Invalid speech timeline');
 w.forEach((x,i)=>{if(typeof x.text!=='string'||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<0||x.end<x.start||x.end>s.duration+.001||(i&&x.start<w[i-1].start))throw Error('Invalid word '+i)});
 const rules=[
 ['future-contrast',/kinabukasan|future|paghahanda/, 'Contrast immediate needs with future goals','mind_space',['savings','daily necessities'],'reflect'],
 ['scarcity',/scarcity|kapos|makakaraos|surviv/, 'Focus attention on urgent necessities','mind_space',['bills','food'],'worry'],
 ['nonjudgment',/irresponsable|irresponsible/, 'Show responsible budgeting without blaming the debtor','family_kitchen',['bills','wallet'],'reflect'],
 ['income-shortfall',/hindi.*sapat|not enough|insufficient/, 'Compare available income with expenses','family_kitchen',['money','bills'],'worry'],
 ['empty-wallet',/naubos|wala.*tira|runs out|nothing.*left/, 'Inspect depleted wallet','family_kitchen',['wallet'],'inspect'],
 ['borrow',/u\s*-?utang|borrow/, 'Request credit from vendor','sari_sari_store',['ledger'],'request'],
 ['cycle',/pauulit|walang katapusan|endless|cycle/, 'Recall work, pay and borrowing in sequence','montage',[],'reflect'],
 ['payment',/binabayaran|magbayad|pay off|paying debts/, 'Transfer money toward outstanding bills','family_kitchen',['money','bills'],'give'],
 ['salary',/sumahod|sumasahod|salary|payday/, 'Receive salary envelope','gov_office',['envelope'],'receive'],
 ['work',/nagtatrabaho|kasipag|\bwork\b|working/, 'Perform desk work','gov_office',['desk'],'work'],
 ['comment',/ibahagi|comments|share your story/, 'Invite audience to share experience','mind_space',[],'address'],
 ['subscribe',/subscribe/, 'Invite audience to subscribe','mind_space',[],'address'],
 ['intro',/kwento ni|story of/, 'Introduce story character','family_kitchen',[],'introduce'],
 ['question',/naranasan|have you|ikaw/, 'Address viewer with questioning expression','mind_space',[],'address']];
 const groups=[];let a=0;for(let i=0;i<w.length;i++){let t=w[i].text;let next=w[i+1]?.text||'';if(i===w.length-1||(/[.!?]$/.test(t))||(/,$/.test(t)&&i-a>=3)|| (i-a>=8&&!next.startsWith('-'))){groups.push([a,i]);a=i+1;}}
 let prior=null;const events=groups.map(([a,b],i)=>{const phrase=w.slice(a,b+1).map(x=>x.text).join(' ').replace(/\s+-/g,'-');const normalized=phrase.toLowerCase();const hits=rules.filter(r=>r[1].test(normalized));const r=hits[0];const start=i===0?0:w[a].start;const end=i+1<groups.length?w[groups[i+1][0]].start:s.duration;const e={id:'B'+(i+1),start,end,wordStart:a,wordEnd:b,phrase,kind:r?r[0]:'continuation',visual:r?r[2]:(prior?'Continue previous visual; review phrase meaning':'Unresolved opening; review required'),location:r?r[3]:prior?.location||null,props:r?r[4]:prior?.props||[],action:r?r[5]:'hold',cues:hits.map(h=>({kind:h[0],action:h[5]})),reviewRequired:!r||hits.length>1};prior=e;return e;});
 return {version:'5.8-phase2',mode:'planning only',language:s.language,duration:s.duration,wordCount:w.length,assignedWords:events.reduce((n,e)=>n+e.wordEnd-e.wordStart+1,0),reviewRequired:events.filter(e=>e.reviewRequired).length,events};
}
function main(){const input=process.argv[2];if(!input)throw Error('Supply speech.json');const result=plan(JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'')));const out=p.join(p.dirname(input),'contextual-events-v58.json');fs.writeFileSync(out,JSON.stringify(result,null,2),{flag:'wx'});console.table(result.events.map(e=>({start:e.start,end:e.end,kind:e.kind,phrase:e.phrase,review:e.reviewRequired})));console.log(`Assigned ${result.assignedWords}/${result.wordCount} entries; ${result.reviewRequired} beats need review. Saved ${out}. No video rendered.`);}
if(require.main===module){try{if(process.argv[2]==='--install'){throw Error('Run installer without arguments')}else if(process.argv[2])main();else{const root=process.cwd();if(!fs.existsSync(p.join(root,'v57')))throw Error('Run from storyboard root containing v57');const dir=p.join(root,'v58-phase2');fs.mkdirSync(dir,{recursive:true});const target=p.join(dir,'context.cjs');const cmd=p.join(root,'preview-context-v58.cmd');if(fs.existsSync(target)||fs.existsSync(cmd))throw Error('Phase 2 files already exist; no overwrite');fs.copyFileSync(__filename,target,fs.constants.COPYFILE_EXCL);fs.writeFileSync(cmd,'@echo off\r\nnode "%~dp0v58-phase2\\context.cjs" %*\r\n',{flag:'wx'});console.log('Phase 2 planning preview installed. V5.7 unchanged.');}}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={plan};
