// V3967_BODY: deterministic scene-level acting
export function bodyExpression(emotion:string, frame:number, fps:number, speaking:boolean, mouthOpen:number, enabled:boolean) {
  const presets: Record<string, number[]> = {
    neutral:[99,365,301,365,0,0,0,0], curiosity:[80,335,325,280,2,0,4,0],
    sad:[115,375,285,375,-3,5,1,0], angry:[120,315,280,315,5,0,3,0],
    fear:[125,275,275,275,-4,3,2,1.5], shocked:[55,240,345,240,-6,0,1,0],
    hopeful:[65,310,335,310,1,0,4,0], happy:[75,310,325,295,1,0,6,0],
    determined:[105,330,295,300,3,0,3,0]
  };
  const aliases:Record<string,string>={curious:'curiosity',worried:'fear',afraid:'fear',scared:'fear',guilty:'sad',sadness:'sad',anger:'angry',surprised:'shocked',shock:'shocked',hope:'hopeful',happiness:'happy',excited:'happy',determination:'determined',confident:'determined',frustrated:'angry',concerned:'fear'};
  const key=emotion.toLowerCase().trim(); const p=presets[aliases[key]||key]||presets.neutral;
  const t=Math.max(0,frame)/Math.max(1,fps); const a=Math.min(1,t/.3); const k=enabled?a*a*(3-2*a):0;
  const pulse=speaking?(.35+.65*Math.max(0,Math.min(1,mouthOpen)))*Math.sin(t*3.4):0;
  const tremor=Math.sin(t*25)*p[7]*k;
  return {lx:99+(p[0]-99)*k,ly:365+(p[1]-365)*k,rx:301+(p[2]-301)*k,ry:365+(p[3]-365)*k,lean:p[4]*k+tremor*.3,drop:p[5]*k,gesture:(p[6]+(key==='neutral'?5:0))*pulse*k+tremor,breathe:Math.sin(t*1.8)*.8*k};
}
