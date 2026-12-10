// Phase 6 patch A: general templates + semantic slots + cut leads in the compiler; planner trigger in the sync meaning word
const fs = require('fs');
const edit = (f, pairs) => {let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) {if (s.split(a).length !== 2) throw Error(f + ': not unique / missing: ' + a.slice(0, 80)); s = s.replace(a, b);} fs.writeFileSync(f, s);};
edit('compile4f.mjs', [
  ["import {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';", "import {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';\nimport {T6} from './templates6.mjs';"],
  ["T.continuation = null;   // handled by merging / reprise", "T.continuation = null;   // handled by merging / reprise\nfor (const [k, fn] of Object.entries(T6)) if (!T[k]) T[k] = fn;   // Phase 6: general templates (the approved finance / intro / question / comment / work templates keep priority)\nexport {T};"],
  ["      if (dur < FILLER_MAX) {prev.events.push(e); prev.end = e.end; continue;}\n      groups.push({kind: prev.kind, events: [e], start: e.start, end: e.end, reprise: true}); continue;",
   "      if (dur < FILLER_MAX) {prev.events.push(e); prev.end = e.end; continue;}\n      groups.push({kind: prev.kind, events: [e], start: e.start, end: e.end, reprise: true, slots: prev.slots, sub: prev.sub}); continue;"],
  ["    groups.push({kind: e.kind, events: [e], start: e.start, end: e.end});", "    groups.push({kind: e.kind, events: [e], start: e.start, end: e.end, slots: e.slots, sub: e.sub});"],
  ["    const tpl = T[g.kind] ?? T.scarcity;   // unknown kinds fall back to a neutral reflective beat (reported)", "    const tpl = T[g.kind] ?? T.establish;   // Phase 6: unknown kinds fall back to a neutral setting beat (reported), not to a finance metaphor"],
  ["    const startF = i === 0 ? 0 : Math.round(g.start * fps), endF = i === groups.length - 1 ? total : Math.round(g.end * fps), n = endF - startF,",
   "    const LD = opts.lead ?? {}, startF = i === 0 ? 0 : Math.round(g.start * fps) - (LD[i] ?? 0), endF = i === groups.length - 1 ? total : Math.round(g.end * fps) - (LD[i + 1] ?? 0), n = endF - startF,   // Phase 6: optional cut lead (picture before its phrase; repair only, recorded)"],
  ["    const spec = tpl({work, S, occ, dur: n / fps, name, lang});", "    const roleChar = r => story.cast.find(x => x.role === r)?.character ?? EXTRAS[hashStr(r) % EXTRAS.length];\n    const spec = tpl({work, S, occ, dur: n / fps, name, lang, ev: {...g.events[0], sub: g.sub, phrase: g.events.map(e => e.phrase).join(' ')}, slots: g.slots, lead: litoRole.role, roleChar});"],
  ["    const timeless = spec.env === 'mind', tod = !timeless && spec.env === 'home' && seenWork ? 'night' : 'day';",
   "    const sT = g.slots?.tod, sFrom = g.slots?.todFrom, timeless = spec.env === 'mind', tod = !timeless && spec.env === 'home' && (sT === 'night' || (seenWork && !(sFrom === 'narration' && sT === 'day'))) ? 'night' : 'day';   // Phase 6: the narration's own time words win over the 4E 'after work = evening' rule"],
  ["      words: [g.events[0].wordStart, g.events.at(-1).wordEnd], anchor: spec.anchor ?? null, warp: wp ?? null});",
   "      words: [g.events[0].wordStart, g.events.at(-1).wordEnd], anchor: spec.anchor ?? null, warp: wp ?? null, lead: LD[i] ?? 0, sub: g.sub ?? null,\n      trigger: g.reprise ? null : g.events[0].trigger ?? null, semantic: g.events[0].category ? {category: g.events[0].category, confidence: g.events[0].confidence, slots: g.slots, uncertain: g.events.flatMap(e => e.uncertain ?? []), unsupported: g.events.flatMap(e => e.unsupported ?? [])} : null});"],
  ["const FILLER_MAX = 1.5;", "const EXTRAS = ['james', 'emma', 'mia', 'sam'];   // Phase 6: a role named by the narration but missing from the cast gets a built-in V4 design (casting, recorded in castExtra)\nconst FILLER_MAX = 1.5;"],
]);
edit('sync5.mjs', [
  ["    const mw = meaningWord(bd.kind, words, bd.words, story.names ?? []);", "    const mw = !LEXICON[bd.kind] && bd.trigger != null && bd.trigger >= bd.words[0] && bd.trigger <= bd.words[1] ? {index: bd.trigger, text: words[bd.trigger].text, how: 'semantic planner rule (semantic6)'} : meaningWord(bd.kind, words, bd.words, story.names ?? []);   // Phase 6: general kinds use the planner's meaning word"],
]);
edit('semantic6.mjs', [["prop, env, envExact, place: placeNote, destination, tod,", "prop, env, envExact, place: placeNote, destination, tod, todFrom: timeM ? 'narration' : 'continuity',"]]);
console.log('patch p6a applied');
