const fs = require('fs'); const f = 'v55/render/AnimalArt55.tsx'; let s = fs.readFileSync(f, 'utf8');
const R = (a, b) => {if (s.split(a).length !== 2) throw Error(a.slice(0, 60)); s = s.replace(a, b);};
R("const tail = sp.kind === 'bird' ? null",
`const tail = sp.kind === 'bird' ? (() => {
    const n = sp.id === 'rooster' ? 4 : sp.id === 'bird' ? 1 : 3, len = sp.id === 'rooster' ? L * .55 : sp.id === 'bird' ? L * .45 : L * .3;
    return <g>{Array.from({length: n}, (_, i) => {const a = (sp.id === 'bird' ? 2.9 : 2.0) + i * .22 - ta * .2, ex = tx + Math.cos(a) * len * (1 - i * .08), ey = ty - Math.sin(a) * len * (1 - i * .08), cx = tx + Math.cos(a + .5) * len * .6, cy = ty - Math.sin(a + .5) * len * .6;
      return <path key={i} d={\`M\${r1(tx)} \${r1(ty)} Q\${r1(cx)} \${r1(cy)} \${r1(ex)} \${r1(ey)}\`} fill="none" stroke={sp.id === 'rooster' ? (i % 2 ? acc : shade(acc, .7)) : shade(base, .8)} strokeWidth={L * (sp.id === 'rooster' ? .07 : .09)} strokeLinecap="round" />;})}</g>;})()`);
R("const ang = sp.id === 'cow' || sp.id === 'carabao' ? Math.PI * .55 + ta * .3 :", "const ang = sp.id === 'cow' || sp.id === 'carabao' ? -1.85 + (ta - .35) * .5 :");
R("{!headFirst && sp.kind !== 'bird' && neck}", "{!headFirst && neck}");
R("    head = <g transform={`rotate(${r1(hp * 57.3)},${r1(hx)},${r1(hy)})`}>\n      {horns}", "    const onTop = sp.id === 'carabao';\n    head = <g transform={`rotate(${r1(hp * 57.3)},${r1(hx)},${r1(hy)})`}>\n      {!onTop && horns}");
R("      {ear}\n      {eye}\n    </g>;\n  }", "      {ear}\n      {onTop && horns}\n      {eye}\n    </g>;\n  }");
const a = s.indexOf("const horns = sp.id === 'carabao' ?"), b = s.indexOf("      : sp.id === 'goat' ?", a);
s = s.slice(0, a) + "const horns = sp.id === 'carabao' ? <path d={`M${r1(hx + hr * .2)} ${r1(hy - hr * .7)} q${r1(-hr * 1.2)} ${r1(-hr * 1.5)} ${r1(-hr * 2.6)} ${r1(-hr * .5)} q${r1(-hr * .3)} ${r1(hr * .4)} ${r1(-hr * .2)} ${r1(hr * .7)} q${r1(hr * .9)} ${r1(-hr * .9)} ${r1(hr * 2.4)} ${r1(hr * .2)} Z`} fill=\"#4a423d\" stroke={INK} strokeWidth={sw} strokeLinejoin=\"round\" />\n" + s.slice(b);
fs.writeFileSync(f, s); console.log('ok');
