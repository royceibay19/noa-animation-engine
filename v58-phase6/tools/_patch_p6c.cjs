// Phase 6 patch C: story-independent QC. The 4E-5 checks hard-coded the debt story (its narration hash, 23 events / 131 words,
// pen / bills / store credit / cycle / evening shots MUST exist). Now: expected narration hash = the one recorded for THIS story
// (prepare6 writes story.narration.sha256; the approved debt story keeps b5bd946b0155); story-specific checks run when the story has
// such beats and otherwise PASS as "not applicable" (stated in the detail, counted separately by qa6).
const fs = require('fs');
const edit = (f, pairs) => {let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) {if (s.split(a).length !== 2) throw Error(f + ': not unique / missing: ' + a.slice(0, 80)); s = s.replace(a, b);} fs.writeFileSync(f, s);};
const NA = "'n/a: '";
edit('qc_reg.mjs', [
  ["const wavA = path.join(dir, 'narration.wav'), wavB = path.resolve(dir, '../../v57/public', story.narration.file);",
   "const wavA = path.join(dir, 'narration.wav'), wavB = [new URL('../public/' + story.narration.file, import.meta.url), path.resolve(dir, '../../v57/public', story.narration.file)].map(u => typeof u === 'string' ? u : decodeURIComponent(u.pathname.replace(/^\/(\w:)/, '$1'))).find(f => fs.existsSync(f)) ?? 'missing';   // Phase 6: the renderer's own public folder (v58-phase6/public), else the V5.7 one"],
  ["const props4 = fs.readFileSync(path.resolve(dir, '../../v58-phase5/render/props4f.tsx'), 'utf8')", "const props4 = fs.readFileSync(new URL('../render/props4f.tsx', import.meta.url), 'utf8')"],
  ["const weak = comp.boards.filter(b => !(b.actions.some(a => !a.endsWith(':look')) || b.visuals.length || new Set(b.emotions).size > 1 || b.fx.length));",
   "const weak = comp.boards.filter(b => !(b.actions.some(a => !a.endsWith(':look')) || b.visuals.length || new Set(b.emotions).size > 1 || b.fx.length || b.walks));   // Phase 6: walking is a visible driver"],
]);
edit('qc4f.mjs', [
  ["add('[4E] all 23 events and 131 timed words remain covered by the director output', ctx.events.every(e => evSeen.has(e.id)) && Math.min(...wr.map(x => x[0])) === 0 && Math.max(...wr.map(x => x[1])) === 130,",
   "add('[4E] all events and timed words remain covered by the director output', ctx.events.every(e => evSeen.has(e.id)) && Math.min(...wr.map(x => x[0])) === 0 && Math.max(...wr.map(x => x[1])) === r.speech.length - 1,"],
  ["pen.length > 0 && pen.every(c => c.dist <= .035), pen.length ? pen.length + ' stroke contacts, worst ' + Math.max(...pen.map(c => c.dist)).toFixed(4) + ' m' : 'NO writing contacts found');",
   "(pen.length > 0 || !wantPen) && pen.every(c => c.dist <= .035), pen.length ? pen.length + ' stroke contacts, worst ' + Math.max(...pen.map(c => c.dist)).toFixed(4) + ' m' : wantPen ? 'NO writing contacts found' : 'n/a: no writing beat in this story');"],
  ["bills.length > 0 && bills.every(c => c.dist <= .08), bills.length ? bills.length + ' contacts, worst ' + Math.max(...bills.map(c => c.dist)).toFixed(4) + ' m' : 'NO counting contacts found');",
   "(bills.length > 0 || !wantCount) && bills.every(c => c.dist <= .08), bills.length ? bills.length + ' contacts, worst ' + Math.max(...bills.map(c => c.dist)).toFixed(4) + ' m' : wantCount ? 'NO counting contacts found' : 'n/a: no counting / pick-up beat in this story');"],
  ["pers.length > 0 && pers.every(c => c.dist <= .015), pers.length ? pers.map(c => c.prop + ' ' + c.dist).join(', ') : 'no counted bills');",
   "(pers.length > 0 || !wantCount) && pers.every(c => c.dist <= .015), pers.length ? pers.map(c => c.prop + ' ' + c.dist).join(', ') : wantCount ? 'no counted bills' : 'n/a: no counting beat in this story');"],
  ["const pen = perf.flatMap(p => p.contacts.filter(c => c.kind === 'pen')),", "const wantPen = comp.runs.some(rn => rn.visuals.some(v => v.strokes)), wantCount = comp.runs.some(rn => rn.scene.actors.some(a => a.actions.some(x => x.type === 'count'))), pen = perf.flatMap(p => p.contacts.filter(c => c.kind === 'pen')),"],
  ["borrow.length > 0 && borrow.every(b => b.flags?.length", "(borrow.length > 0 || !ctx.events.some(e => e.kind === 'borrow')) && borrow.every(b => b.flags?.length"],
]);
edit('look4f-plan.mjs', [
  ["cyc.length > 0 && cyc.every(v => v >= .3), 'cycle ' +", "(cyc.length > 0 || !r.comp.boards.some(b => b.kind === 'cycle')) && cyc.every(v => v >= .3), (cyc.length ? '' : 'n/a: no cycle beat in this story; ') + 'cycle ' +"],
  ["add('[4F] approved narration file unchanged (sha256 b5bd946b0155...)', h.startsWith('b5bd946b0155'), h.slice(0, 16));",
   "const want = r.story.narration?.sha256 ?? 'b5bd946b0155'; add('[4F] narration file unchanged (sha256 recorded for this story; approved debt story b5bd946b0155...)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));"],
]);
edit('syncqc5.mjs', [
  ["add('[5] approved narration source unchanged (sha256 b5bd946b0155...) and only read (decoded read-only for energy)', h.startsWith('b5bd946b0155'), h.slice(0, 16));",
   "const want = r.story.narration?.sha256 ?? 'b5bd946b0155'; add('[5] narration source unchanged (sha256 recorded for this story) and only read (decoded read-only for energy)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));"],
]);
edit('audio5.mjs', [
  ["export function verifyAudio(dir, narrationPath, frames, mixed) {", "export function verifyAudio(dir, narrationPath, frames, mixed, want = 'b5bd946b0155') {"],
  ["add('[5 audio] approved narration source unchanged after rendering (sha256 b5bd946b0155...)', h.startsWith('b5bd946b0155'), h.slice(0, 16));",
   "add('[5 audio] narration source unchanged after rendering (sha256 recorded for this story)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));"],
]);
console.log('patch p6c applied');
