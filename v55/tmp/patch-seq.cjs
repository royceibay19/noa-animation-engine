const fs = require('fs');
const R = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); if (s.split(a).length !== 2) throw Error(f + ' ' + a.slice(0, 70)); fs.writeFileSync(f, s.replace(a, b));};
let f = 'v55/rig/performer55.ts';
R(f, "heldBy?: {actor: string; hand: Hand}; carry?: 'chest' | 'side' | 'none'};", "heldBy?: {actor: string; hand: Hand}; carry?: 'chest' | 'side' | 'none';\n  /** V5.5: a prop that comes into being in heldBy's hand at this frame (a bowl taken out for feeding); hidden before. */\n  from?: number};");
R(f, "  let st: PropState = def.heldBy ? {holder: def.heldBy} : {at: def.rest};", "  let st: PropState = def.heldBy && f >= (def.from ?? -Infinity) ? {holder: def.heldBy} : {at: def.rest};");
R(f, "if (pr.heldBy && pr.heldBy.actor === actor && pr.heldBy.hand === hand) out = {prop: pr.id, since: -Infinity};", "if (pr.heldBy && pr.heldBy.actor === actor && pr.heldBy.hand === hand && f >= (pr.from ?? -Infinity)) out = {prop: pr.id, since: pr.from ?? -Infinity};");
let s = fs.readFileSync(f, 'utf8');
const a = "{let since = -1; const held = new Set<string>(Object.values(props).filter(p => p.heldBy?.actor === a.id && (p.carry ?? 'chest') !== 'none').map(p => p.id)); if (held.size) since = 0;";
if (!s.includes(a)) throw Error('hold');
s = s.replace(a, "{let since = -1; const start = Object.values(props).filter(p => p.heldBy?.actor === a.id && (p.carry ?? 'chest') !== 'none'); const held = new Set<string>(start.map(p => p.id)); if (held.size) since = Math.max(0, Math.min(...start.map(p => p.from ?? 0)));");
fs.writeFileSync(f, s);
R('v55/animals/interact.ts', "props.push({id: bowl, kind: 'bowl', rest: ground, heldBy: {actor: a.id, hand}, carry: 'side', holdOffset: [0, -.05, .03]});", "props.push({id: bowl, kind: 'bowl', rest: ground, heldBy: {actor: a.id, hand}, carry: 'side', holdOffset: [0, -.05, .03], from: it.start});");
R('v55/tools/fork55-rest.mjs', "    [\"      default: return <Placeholder", "    [\"    if (st.holder && !present(b, st.holder.actor, f)) return null;\", \"    if (st.holder && !present(b, st.holder.actor, f)) return null;\n    if (f < ((b.props[v.id] as {from?: number} | undefined)?.from ?? 0)) return null;   // V5.5: not taken out yet\"],\n    [\"      default: return <Placeholder");
R('v55/animals/story55.ts', "      const before = new Set(run.scene.props.map((p: any) => p.id));", `      sequence(list, run.to, man, run.key);
      const before = new Set(run.scene.props.map((p: any) => p.id));`);
R('v55/animals/story55.ts', "      // person arm actions from the plan", "      // person arm actions from the plan");
R('v55/animals/story55.ts', "/** Optional background wildlife:", `/** One person does one hands-on interaction at a time: an earlier one is shortened (never below 70 frames) and a later
 *  one starts after it (keeping at least 70 frames before the scene ends, otherwise it is reported and dropped). */
export function sequence(list: Interaction[], to: number, man: {unsupported: string[]; adjustments: string[]}, key: string) {
  const MIN = 72, busy: Record<string, Interaction> = {};
  for (const it of [...list].filter(l => l.kind !== 'follow').sort((a, b) => a.start - b.start)) {
    const prev = busy[it.human];
    if (prev && it.start < prev.end + 2) {
      const cut = Math.max(prev.start + MIN, it.start - 2);
      if (cut < prev.end) {man.adjustments.push(\`\${key}: \${prev.kind} \${prev.animal} shortened to f\${cut} so the \${it.kind} can follow\`); prev.end = cut;}
      if (it.start < prev.end + 2) {
        man.adjustments.push(\`\${key}: \${it.kind} \${it.animal} starts after the \${prev.kind} (f\${prev.end + 2})\`);
        it.start = prev.end + 2; it.end = Math.min(to - 1, Math.max(it.end, it.start + MIN + 24));
      }
    }
    if (it.end - it.start < MIN) {man.unsupported.push(\`\${key}: \${it.kind} \${it.animal}: no time left after the previous interaction - not performed\`); list.splice(list.indexOf(it), 1); continue;}
    busy[it.human] = it;
  }
  // following starts when the hands-on interactions with that person are over
  for (const f of list.filter(l => l.kind === 'follow')) {const b = busy[f.human]; if (b && b.end > f.start && b.end < f.end - 30) f.start = b.end;}
}

/** Optional background wildlife:`);
console.log('ok');
