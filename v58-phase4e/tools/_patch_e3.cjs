const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { const n = s.split(a).length - 1; if (n !== 1) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4e/tools/compile4e.mjs', [
  ["      const t0 = f(w.lo), avail = Math.min(f(w.hi), endF - 2) - t0 - 14;", "      const LEAD = Math.min(24, f(w.lo) - startF - 1), TAIL = 22;   // 4E: longer, eased reach in / out (the vendor's pen travels further from her side than Lito's from the table)\n      const t0 = f(w.lo), avail = Math.min(f(w.hi), endF - 2) - t0 - TAIL;"],
  ["      const LEAD = 14, TAIL = 14;   // slow reach", "      // LEAD / TAIL above: slow reach"],
]);
patch('v58-phase4e/tools/qc4e.mjs', [
  ["  add('[4E] unsupported actions are explicitly flagged (held-ledger writing is a tap approximation)', borrow.every(b => b.flags?.length), flagged.map(b => b.shot + ': ' + b.flags.join('; ')).join(' | ') || 'none flagged');",
   "  const penBy = new Set(perf.flatMap(p => p.contacts.filter(c => c.kind === 'pen').map(c => c.shot ?? p.shot)));\n  add('[4E] store credit writing: every held-ledger beat has real pen-to-page contacts (4D tap approximation replaced) or is explicitly flagged', borrow.length > 0 && borrow.every(b => b.flags?.length || comp.runs.find(r => r.key === b.shot)?.strokes?.book?.length), borrow.map(b => b.shot + ': ' + (b.flags?.length ? 'FLAGGED ' + b.flags.join('; ') : (comp.runs.find(r => r.key === b.shot)?.strokes?.book?.length ?? 0) + ' pen contacts on the held page')).join(' | '));"],
]);
console.log('patched e3');
