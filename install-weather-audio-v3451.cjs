const fs=require('fs'), cp=require('child_process');
const file='src/WeatherDetailPreview.tsx';
for(const p of [file,'public/rain.mp3','public/thunder.mp3']) if(!fs.existsSync(p)) throw Error('Missing '+p+'; no changes made');
const old=fs.readFileSync(file,'utf8');
if(old.includes('WEATHER_AUDIO_V3451')) {console.log('Already installed');process.exit(0);}
const marker='return <AbsoluteFill><ThreeCanvas';
if(!old.includes(marker)) throw Error('Unexpected preview source; no changes made');
const next="import {Audio as WeatherAudio, Sequence as WeatherSequence, staticFile as weatherFile} from 'remotion';\n// WEATHER_AUDIO_V3451\n"+old.replace(marker,`return <AbsoluteFill><WeatherAudio src={weatherFile('rain.mp3')} loop volume={f=>{const s=f/fps;return .65*smooth((s-7)/2)*(1-smooth((s-16)/2));}}/><WeatherSequence from={Math.round(13.4*fps)} durationInFrames={Math.round(4*fps)}><WeatherAudio src={weatherFile('thunder.mp3')} volume={f=>.65*(1-smooth((f/fps-2.5)/1.5))}/></WeatherSequence><ThreeCanvas`);
const backup=file+'.v3451.bak';if(fs.existsSync(backup))throw Error('Backup already exists; no changes made');fs.writeFileSync(backup,old);
try{fs.writeFileSync(file,next);const r=cp.spawnSync('npx tsc --noEmit',{shell:true,stdio:'inherit'});if(r.status!==0)throw Error('TypeScript check failed');console.log('Weather audio installed.');}catch(e){fs.writeFileSync(file,old);throw e;}
