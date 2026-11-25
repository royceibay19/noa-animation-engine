export function getActionPose(motion:string,frame:number,fps:number){
 const t=frame/Math.max(1,fps); const a=Math.min(1,Math.max(0,t*3)); const p=a*a*(3-2*a);
 const pose:{leftX?:number;leftY?:number;rightX?:number;rightY?:number;drop:number;lean:number;head:number}={drop:0,lean:0,head:0};
 const arms=(lx:number,ly:number,rx:number,ry:number)=>{pose.leftX=99+(lx-99)*p;pose.leftY=365+(ly-365)*p;pose.rightX=301+(rx-301)*p;pose.rightY=365+(ry-365)*p;};
 switch(motion){case 'inspect':arms(105,350,260,195);pose.head=12*p;pose.lean=5*p;break;case 'point':arms(99,365,365,245);break;case 'push':arms(280,280,370,265);pose.lean=8*p;break;case 'shock':arms(55,240,345,240);pose.head=-8*p;break;case 'slump':pose.drop=22*p;pose.lean=-6*p;pose.head=16*p;break;case 'standUp':pose.drop=22*(1-p);pose.lean=-6*(1-p);break;case 'lookUp':pose.head=-16*p;break;case 'wade':arms(75,315,325,315);break;}
 return pose;
}
