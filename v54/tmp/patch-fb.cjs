const fs = require('fs'); let s = fs.readFileSync('v54/qc/plan54x.ts', 'utf8');
const rep = (a, b) => {if (!s.includes(a)) throw Error('missing ' + a.slice(0, 60)); s = s.replace(a, b);};
rep(`const SIZES = ['CU', 'MCU', 'MS', 'WS'];`, `const SIZES = ['INSERT', 'CU', 'MCU', 'MS', 'WS'];
/** Story-readability problems that a wider framing can solve: the actor is off screen, a face or the active prop is hidden. */
const READ = new Set(['cast-offscreen', 'face-hidden', 'prop-hidden']);
const READ_SHARE = .2;`);
rep(`  const errs = (qq: PlanQC, id: string) => (qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => GEOM.has(v.kind));`,
`  const frames = (id: string) => {const sh = story.shots.find((x: {id: string}) => x.id === id); return Math.max(1, sh.endFrame - sh.startFrame);};
  const read = (qq: PlanQC, id: string) => (qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => READ.has(v.kind));
  // geometry errors always count; readability problems count when they cover >= 20% of the shot's frames
  const errs = (qq: PlanQC, id: string) => {const r = read(qq, id); return [...(qq.shots.find(s => s.shot === id)?.remaining ?? []).filter((v: {kind: string}) => GEOM.has(v.kind)), ...(r.length >= READ_SHARE * frames(id) ? r : [])];};`);
rep(`    const bad = q.shots.filter(s => s.remaining.some((v: {kind: string}) => GEOM.has(v.kind)));`, `    const bad = q.shots.filter(s => errs(q, s.shot).length > 0);`);
rep(`      t.after = errs(q2, t.shot).length; t.kept = t.after < t.before;`, `      t.after = errs(q2, t.shot).length + read(q2, t.shot).length * 0; t.kept = errs(q2, t.shot).length + read(q2, t.shot).length < t.before + (t.before - read(q, t.shot).length >= 0 ? 0 : 0) && (errs(q2, t.shot).length + read(q2, t.shot).length) < (t.before || Infinity);`);
rep(`  for (const f of fallbacks) q.findings.push({level: 'info', check: f.kept ? 'camera fallback (wider shot)' : 'camera fallback (tried, not better)', at: f.shot, detail: \`\${f.from} -> \${f.to}: \${f.before} -> \${f.after} geometry error frame(s); \${f.reason}\`});`,
    `  for (const f of fallbacks) q.findings.push({level: 'info', check: f.kept ? 'camera fallback (wider shot)' : 'camera fallback (tried, not better)', at: f.shot, detail: \`\${f.from} -> \${f.to}: \${f.before} -> \${f.after} problem frame(s) (geometry errors / unreadable action); \${f.reason}\`});`);
rep(`// a hold (with the reason). If a shot STILL has camera-geometry errors after that (camera inside / against set
// geometry, near plane, subject off screen), the shot is retried one size wider`, `// a hold (with the reason). If a shot STILL has camera-geometry errors after that (camera inside / against set
// geometry, near plane, subject off screen) - or its action is unreadable in >= 20% of its frames (acting character off
// screen, face or active prop hidden) - the shot is retried one size wider`);
fs.writeFileSync('v54/qc/plan54x.ts', s); console.log('ok');
