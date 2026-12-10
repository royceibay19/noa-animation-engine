const fs = require('fs');
const R = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); if (s.split(a).length !== 2) throw Error(f + ' ' + a.slice(0, 70)); fs.writeFileSync(f, s.replace(a, b));};
const f = 'v55/animals/story55.ts';
R(f, "        const size = gap > 1.0 || on.length > 1 ? 'WS' : 'MS';", `        const size = gap > 1.0 || on.length > 1 ? 'WS' : 'MS';
        // small animals are framed from slightly above: at eye level kerbs and low set pieces in front hide them
        if (on.some(h => SPECIES[h.a.species].height < .45) && (sh.camera as {angle?: string}).angle !== 'high') {(sh.camera as {angle?: string}).angle = 'high'; man.adjustments.push(\`\${sh.id}: camera angle high (small animal in frame)\`);}`);
R(f, "const candidates: [number, number][] = [[side * off, .18], [-side * off, .18], [side * (off + .3), .35], [-side * (off + .3), .35], [side * off, .55], [-side * off, .55]];",
  "const candidates: [number, number][] = [[side * off, -.05], [-side * off, -.05], [side * (off + .3), -.25], [-side * (off + .3), -.25], [side * off, .3], [-side * off, .3]];");
R('v55/animals/interact.ts', "const spot: V3 = [hp[0] + side * (.32 + L * .5), 0, hp[2] + .12];", "const spot: V3 = [hp[0] + side * (.32 + L * .5), 0, hp[2] + .03];");
console.log('ok');
