'use strict';
// node src/cli.cjs analyze|request|check <storyId>      node src/cli.cjs report
const fs = require('fs');
const path = require('path');
const {analyzeScript} = require('./analyzer.cjs');
const {alignToNarration, estimateTiming} = require('./timing.cjs');
const {validatePlan} = require('./validate.cjs');
const {buildPlannerRequest, loadPlan} = require('./planner-interface.cjs');
const {v4Baseline} = require('./v4-baseline.cjs');
const {SCHEMA} = require('./schema-check.cjs');

const ROOT = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const CAPS = JSON.parse(read('capabilities/v4-capabilities.json'));
const STORIES = JSON.parse(read('stories/stories.json')).stories;

function load(id) {
  const st = STORIES.find(s => s.id === id);
  if (!st) throw Error(`Unknown story ${id}. Known: ${STORIES.map(s => s.id).join(', ')}`);
  const script = read(st.script);
  const analysis = analyzeScript(script);
  const speech = st.timing ? JSON.parse(read(st.timing)) : null;
  const timing = speech ? alignToNarration(analysis.sentences, speech) : estimateTiming(analysis.sentences);
  return {st, script, analysis, speech, timing};
}

function runStory(id) {
  const ctx = load(id);
  let plan = null, result = null, planError = null;
  try { plan = loadPlan(id); } catch (e) { planError = e.message; }
  if (plan) result = validatePlan(plan, ctx.analysis, ctx.timing, CAPS);
  const v4 = ctx.speech ? v4Baseline(ctx.speech, ctx.analysis, ctx.timing) : null;
  return {...ctx, plan, planError, result, v4};
}

// ---------- Markdown ----------
const t = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const esc = s => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');

function storyMarkdown(r) {
  const L = [];
  L.push(`# ${r.st.id}`, '');
  L.push(`Narration timing: **${r.timing.source}** (${r.timing.duration.toFixed(2)} s, ${r.timing.durationInFrames} frames @30)` +
    (r.timing.alignment ? ` · script/transcript match ${(r.timing.alignment.matchRate * 100).toFixed(1)}%` : ''), '');
  if (r.timing.alignment) {
    const a = r.timing.alignment;
    if (a.substitutions.length) L.push(`Transcript differs from script (script -> heard): ${a.substitutions.map(s => '`' + s + '`').join(', ')}`, '');
    for (const ins of a.insertions) L.push(`**Unscripted speech in narration** ${ins.start.toFixed(2)}–${ins.end.toFixed(2)} s: "${ins.text}"`, '');
  }
  L.push('## Script analysis', '', '| # | Sentence | Claim hint | Qualifier | Negations |', '|---|---|---|---|---|');
  for (const s of r.analysis.sentences) L.push(`| ${s.id} | ${esc(s.text)} | ${s.claimHint} | ${s.mustQualify || ''} | ${esc(s.negations.map(n => `${n.kind}: ${n.cue} [${n.scope}]`).join('; '))} |`);
  L.push('');
  if (!r.result) { L.push(`**No plan:** ${r.planError}`); return L.join('\n'); }
  const R = r.result;
  L.push(`## V5 shot plan — ${r.plan.logline}`, '');
  L.push(`Cast: ${r.plan.cast.map(c => `${c.role}=${c.character}${c.standIn ? ' (stand-in)' : ''}`).join(', ')}`, '');
  L.push('| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |', '|---|---|---|---|---|---|---|---|');
  for (const c of R.shots) {
    const s = c.shot;
    const act = s.actions.map(a => `${a.actor} ${a.verb}${a.target ? ' ' + a.target : ''}${a.to ? ' → ' + a.to : ''}`).join('; ');
    const meaning = `${s.meaning.claim}/${s.meaning.polarity}${s.meaning.qualifier ? ` "${s.meaning.qualifier}"` : ''}`;
    L.push(`| ${s.id}${s.hook ? ' 🎣' : ''} | ${t(c.start)}–${t(c.end)} (${c.seconds.toFixed(1)}s) | ${s.purpose} | ${s.location.id}/${s.location.layout} · ${s.location.timeOfDay} · ${s.location.weather} | ${s.camera.size} ${s.camera.angle} ${s.camera.move} → ${s.camera.subject} | ${esc(act)} | ${meaning} | ${s.sound.map(x => x.id).join(', ')} |`);
  }
  L.push('');
  if (r.plan.shots[0].hook) L.push(`Hook: ${r.plan.shots[0].hook.event} — ${r.plan.shots[0].hook.why}`, '');
  L.push(`## Validation: ${R.ok ? 'PASS' : 'FAIL'} · ${R.errors.length} error(s), ${R.warnings.length} warning(s) · renderable with V4 assets today: ${R.renderableWithV4 ? 'yes' : 'NO'}`, '');
  for (const e of R.errors) L.push(`- ❌ [${e.code}] ${e.shot ? e.shot + ': ' : ''}${e.msg}`);
  for (const w of R.warnings) L.push(`- ⚠️ [${w.code}] ${w.shot ? w.shot + ': ' : ''}${w.msg}`);
  for (const n of R.notes) L.push(`- ℹ️ ${n}`);
  L.push('', '## Unsupported by V4 (must be built or approved)', '');
  if (!R.unsupported.length) L.push('None.');
  for (const u of R.unsupported) L.push(`- **${u.kind}**: \`${u.id}\` — shots ${u.shots.join(', ') || '(cast)'}${u.note ? ' — ' + esc(u.note) : ''}`);
  L.push('', '## Repetition metrics: V5 plan vs V4 output', '');
  L.push(...metricsTable(R.metrics, r.v4 && r.v4.metrics, r.v4));
  if (r.v4) {
    L.push('', '### What V4 actually produced for this narration', '', '| Scene | Time | V4 location | Camera | Motion | Caption (transcript) |', '|---|---|---|---|---|---|');
    for (const s of r.v4.shots) L.push(`| ${s.id} | ${t(s.start)}–${t(s.end)} | ${s.visual.loc}/${s.visual.layout} | ${s.visual.size} ${s.visual.move} | ${s.visual.pose} | ${esc(s.caption)} |`);
    L.push('', 'V4 problems detected:', '');
    for (const i of r.v4.issues) L.push(`- ${i}`);
  }
  return L.join('\n');
}

function metricsTable(m5, m4, v4) {
  const rows = [
    ['Shots', 'shots'], ['Avg shot length (s)', 'avgShotSeconds'], ['Longest shot (s)', 'maxShotSeconds'],
    ['Distinct locations', 'distinctLocations'], ['Max share of one location', 'maxLocationShare'], ['Longest same-location run', 'longestSameLocationRun'],
    ['Distinct shot sizes', 'distinctSizes'], ['Distinct angles', 'distinctAngles'], ['Distinct camera moves', 'distinctMoves'], ['Distinct poses/actions', 'distinctPoses'],
    ['Static-camera share', 'staticCameraShare'], ['Idle-only share', 'idleOnlyShare'], ['Mean consecutive visual similarity', 'meanConsecutiveVisualSimilarity'],
    ['Near-duplicate pairs (≥0.85, window 4)', 'nearDuplicatePairs'], ['Same image, different meaning', 'sameImageDifferentMeaning'], ['Intentional callbacks', 'intentionalCallbacks'],
  ];
  const out = ['| Metric | V5 plan | V4 |', '|---|---|---|'];
  for (const [label, k] of rows) out.push(`| ${label} | ${m5 ? m5[k] : '–'} | ${m4 ? m4[k] : 'n/a (no narration)'} |`);
  if (v4) out.push(`| Opening hook check | — | ${v4.hookPass ? 'pass' : 'fail'} |`);
  return out;
}

function summaryMarkdown(results) {
  const L = ['# Noa V5 M1 — storyboard planning test summary', '',
    'Generated by `node src/cli.cjs report`. JSON plans only: **nothing was rendered, so no claim is made about visual quality.**', '',
    '| Story | Timing | Plan | Errors | Warnings | Renderable with V4 today | V5 shots | V5 locations | V5 near-dups | V4 scenes | V4 locations | V4 near-dups | V4 same-image/different-meaning | V4 living-room defaults |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  const missingAll = new Map();
  for (const r of results) {
    const R = r.result, m = R && R.metrics, v = r.v4 && r.v4.metrics;
    const fallback = r.v4 ? r.v4.shots.filter(s => s.environment === 'home' && !s.kind).length : '–';
    L.push(`| ${r.st.id} | ${r.timing.source} | ${R ? (R.ok ? 'PASS' : 'FAIL') : 'missing'} | ${R ? R.errors.length : '–'} | ${R ? R.warnings.length : '–'} | ${R ? (R.renderableWithV4 ? 'yes' : 'no') : '–'} | ${m ? m.shots : '–'} | ${m ? m.distinctLocations : '–'} | ${m ? m.nearDuplicatePairs : '–'} | ${v ? v.shots : 'n/a'} | ${v ? v.distinctLocations : 'n/a'} | ${v ? v.nearDuplicatePairs : 'n/a'} | ${v ? v.sameImageDifferentMeaning : 'n/a'} | ${fallback} |`);
    for (const u of (R ? R.unsupported : [])) {
      const key = `${u.kind}: ${u.id}`;
      if (!missingAll.has(key)) missingAll.set(key, new Set());
      missingAll.get(key).add(r.st.id);
    }
  }
  L.push('', '## Missing assets / capabilities across all plans', '', '| Needed | Used by |', '|---|---|');
  for (const [k, v] of [...missingAll.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))) L.push(`| ${k} | ${[...v].join(', ')} |`);
  return L.join('\n');
}

function main() {
  const [cmd, id] = process.argv.slice(2);
  if (cmd === 'analyze') { console.log(JSON.stringify(load(id).analysis, null, 2)); return; }
  if (cmd === 'request') {
    const c = load(id);
    const req = buildPlannerRequest(id, c.script, c.analysis, c.timing, CAPS, SCHEMA);
    const out = path.join(ROOT, 'reports', 'requests', `${id}.request.json`);
    fs.mkdirSync(path.dirname(out), {recursive: true});
    fs.writeFileSync(out, JSON.stringify(req, null, 2));
    console.log('Planner request written: ' + out);
    return;
  }
  if (cmd === 'check') {
    const r = runStory(id);
    console.log(storyMarkdown(r));
    process.exitCode = r.result && r.result.ok ? 0 : 1;
    return;
  }
  if (cmd === 'report') {
    const results = STORIES.map(s => runStory(s.id));
    const dir = path.join(ROOT, 'reports');
    for (const r of results) fs.writeFileSync(path.join(dir, `${r.st.id}.md`), storyMarkdown(r));
    fs.writeFileSync(path.join(dir, 'SUMMARY.md'), summaryMarkdown(results));
    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(results.map(r => ({
      id: r.st.id, timing: r.timing.source, alignment: r.timing.alignment, ok: r.result && r.result.ok,
      errors: r.result && r.result.errors, warnings: r.result && r.result.warnings, unsupported: r.result && r.result.unsupported,
      metricsV5: r.result && r.result.metrics, metricsV4: r.v4 && r.v4.metrics, v4Issues: r.v4 && r.v4.issues,
    })), null, 2));
    console.log(summaryMarkdown(results));
    return;
  }
  console.log('Usage: node src/cli.cjs analyze|request|check <storyId>  |  node src/cli.cjs report');
}

if (require.main === module) main();
module.exports = {runStory, load, storyMarkdown, CAPS, STORIES};
