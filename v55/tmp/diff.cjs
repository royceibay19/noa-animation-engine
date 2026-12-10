const fs=require('fs');const [A,B]=process.argv.slice(2);
function walk(a,b,p,out){if(JSON.stringify(a)===JSON.stringify(b))return;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],p+'.'+k,out);}else out.push(p+': '+JSON.stringify(a)+' -> '+JSON.stringify(b));}
for (const [n,f] of [['plan',d=>require(d+'/plan.json')],['cast',d=>require(d+'/report.json').cast]]){const o=[];walk(f(A),f(B),n,o);console.log(o.slice(0,12).join('\n').slice(0,1500));}
