import {getStoryDirection} from './StoryDirector';
export const outdoorWeather=(name:string)=>['park','riverbank','flood'].includes(name);
export function weatherAt(frame:number,fps:number){const d=getStoryDirection(Math.max(0,frame),fps);const wet=outdoorWeather(d.environment)&&d.rain?Math.max(0,Math.min(1,d.rainIntensity)):0;return {wet,storm:wet>.5&&d.lighting==='storm'};}
export function thunderFrames(fps:number,duration:number){const result:number[]=[];let run=0;for(let f=0;f<duration;f++){if(weatherAt(f,fps).storm){run++;if(run===Math.round(2*fps)+1)result.push(f);}else run=0;}return result;}
export function flashAt(frame:number,fps:number,events:number[]){return events.reduce((v,e)=>Math.max(v,.8*Math.max(0,1-Math.abs(frame-e)/(.22*fps))),0);}
