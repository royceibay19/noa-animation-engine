const fs = require('fs'); const f = 'v55/rig/performer55.ts'; let s = fs.readFileSync(f, 'utf8');
const lines = s.split('\n');
const a = lines.findIndex(l => l.startsWith("  const arms = {L: solveArm('L', hands.L), R: solveArm('R', hands.R)};"));
const b = lines.findIndex(l => l.startsWith('const solveSign = (s: Hand) =>'));
if (a < 0 || b < 0) throw Error('anchors');
const NEW = fs.readFileSync('v55/tmp/pose-b.txt', 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
lines.splice(a, b - a, ...NEW.split('\n'));
s = lines.join('\n');
const R = (x, y) => {const c = s.split(x).length - 1; if (c !== 1) throw Error('count ' + c + ': ' + x.slice(0, 60)); s = s.split(x).join(y);};
R("export type LegDraw = {root: P; joint: P; end: P; ctrl: P; foreshortened: boolean};",
 "export type LegDraw = {root: P; joint: P; end: P; ctrl: P; foreshortened: boolean};\nexport type ViewKind = 'front' | 'three-quarter' | 'profile' | 'back';\n/** V5.5 view data: drawn heading theta, travel heading, artwork kind, which hands are on the camera side, gait weights. */\nexport type View55 = {theta: number; heading: number; turn: boolean; kind: ViewKind; near: Record<Hand, boolean>; run: number; tired: boolean};");
R("  handFront: Record<Hand, boolean>; handWorld: Record<Hand, V3>; root: V3; diagnostics: string[];\n};",
 "  handFront: Record<Hand, boolean>; handWorld: Record<Hand, V3>; root: V3; diagnostics: string[];\n  view: View55; feet: Record<Hand, {planted: boolean; lift: number; world: [number, number]}>;\n};");
fs.writeFileSync(f, s); console.log('ok');
