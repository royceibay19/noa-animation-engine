// V5.2 front end: topic first, then language (English / Tagalog / both), then approved scripts, then production.
//   make-video-v52.cmd                                  interactive menu
//   make-video-v52.cmd --topic="..." --lang=en|tl|both --draft
//        -> v52/drafts/<topic>/draft-request.md : a drafting brief for Claude (no local planner is installed;
//           keyword rules cannot write reliable stories). Save the drafted scripts yourself after reading them.
//   make-video-v52.cmd --topic="..." --lang=both --script-en=a.txt --script-tl=b.txt --approve [--approve-tl-strings]
//        -> records v52/approvals/<topic>-<time>.json (sha256 of each script = your approval), then produces
//           one MP4 per language in separate folders out/v52-<story>-en-* and out/v52-<story>-tl-*.
//   make-video-v52.cmd ... --approved=v52/approvals/<file>.json      re-use an earlier approval (bytes must match)
// Pass-through: --camera= --camera-intensity= --hook-seconds= --plan-only --no-history
//               --voice-from-en=<run> --voice-from-tl=<run> --voice-wav-tl=<recording.wav> (Tagalog narration by a person)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parity} from './lang/parity.ts';
import {STRINGS, STRINGS_STATUS} from './lang/strings.ts';
import {LOCATION_CUES, UNSUPPORTED_PLACES, DESIGNS} from '../m7/planner/lexicon.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const ENGINES = JSON.parse(fs.readFileSync(path.join(HERE, 'voice', 'engines.json'), 'utf8'));
const args = process.argv.slice(2), opt = k => (args.find(a => a.startsWith(`--${k}=`)) ?? '').slice(k.length + 3), flag = k => args.includes(`--${k}`);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const slug = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'story';
class UserError extends Error {}
const LANGS = {en: ['en'], tl: ['tl'], both: ['en', 'tl']};

export function draftRequest(topic, lang) {
  const places = LOCATION_CUES.map(l => `- ${l.describe} (words: ${Object.keys(l.cues).slice(0, 6).join(', ')})`).join('\n');
  return `# Script drafting request — Noa V5.2
Topic: **${topic}**
Language(s): ${lang === 'both' ? 'English AND Tagalog (sentence-for-sentence parallel)' : lang === 'tl' ? 'Tagalog (plus an English planning version, sentence-for-sentence parallel)' : 'English'}

Please draft a short narration (about 25-40 s, 80-120 English words, 8-11 sentences) for an animated vertical short.
Rules the engine can actually render (anything else stops the run with an error):
- Places it can draw (name one per scene):
${places}
- It CANNOT draw: ${UNSUPPORTED_PLACES.source.replace(/^\^\(|\)\$$/g, '').split('|').slice(0, 20).join(', ')}, ...
- Characters: one named fictional character (approved designs: ${DESIGNS.filter(d => d !== 'noa').join(', ')}), optional "the clerk", "a neighbor"; Noa narrates.
- First sentence = a question or surprising fact (the hook). Last sentence = a question to the viewer.
- Say the character is fictional in one sentence. Mark claims of fact; no invented statistics.
- Each sentence <= 25 words. Plain sentences ending in . ? or !
${lang !== 'en' ? `Tagalog version:
- Natural spoken Filipino as Noa would say it (Taglish is fine where Filipinos naturally use English words, e.g. "permits office").
- EXACTLY one Tagalog sentence per English sentence, same order, same meaning: same names, same numbers (write peso amounts as ₱1,500),
  same negation (hindi / wala / huwag where English says not / no / never / nobody), same questions.
- Do not add or drop facts. Contractions ('di, 'yan, ako'y) are fine.
` : ''}
Save the result as UTF-8 text files and READ them before approving:
  v52/drafts/${slug(topic)}/${slug(topic)}.en.txt${lang !== 'en' ? `\n  v52/drafts/${slug(topic)}/${slug(topic)}.tl.txt` : ''}
Then run:
  make-video-v52.cmd --topic="${topic}" --lang=${lang} --script-en=v52/drafts/${slug(topic)}/${slug(topic)}.en.txt${lang !== 'en' ? ` --script-tl=v52/drafts/${slug(topic)}/${slug(topic)}.tl.txt` : ''} --approve${lang !== 'en' ? ' --approve-tl-strings' : ''}
`;
}

function checkScripts(lang, scripts) {
  const out = {errors: [], warnings: [], parity: null};
  for (const l of [...new Set(['en', ...LANGS[lang].filter(x => x !== 'en')])]) {
    const f = scripts[l];
    if (!f) {out.errors.push(l === 'en' && lang === 'tl' ? 'Tagalog needs the approved English version too (--script-en): the storyboard is planned from it' : `missing --script-${l}`); continue;}
    if (!fs.existsSync(f)) out.errors.push(`script not found: ${f}`);
  }
  if (!out.errors.length && scripts.tl) {
    out.parity = parity(fs.readFileSync(scripts.en, 'utf8'), fs.readFileSync(scripts.tl, 'utf8'));
    for (const i of out.parity.issues) (i.level === 'error' ? out.errors : out.warnings).push(`sentence ${i.sentence + 1} ${i.check}: ${i.detail}`);
  }
  return out;
}

function produce(lang, scripts, approvalFile, extra) {
  const a = [path.join(HERE, 'produce52.mjs'), scripts[lang], `--lang=${lang}`, `--approved=${approvalFile}`];
  if (lang === 'tl') a.push(`--plan-script=${scripts.en}`);
  for (const k of ['camera', 'camera-intensity', 'hook-seconds']) if (opt(k)) a.push(`--${k}=${opt(k)}`);
  for (const k of ['plan-only', 'no-history']) if (flag(k)) a.push(`--${k}`);
  if (opt(`voice-from-${lang}`)) a.push(`--voice-from=${opt(`voice-from-${lang}`)}`);
  if (lang === 'tl' && opt('voice-wav-tl')) a.push(`--voice-wav=${opt('voice-wav-tl')}`, '--voice-speech=auto');
  a.push(...extra);
  console.log(`\n=== ${lang === 'en' ? 'ENGLISH' : 'TAGALOG'} production ===`);
  const r = spawnSync(process.execPath, a, {stdio: 'inherit'});
  return r.status;
}

async function interactive() {
  const rl = readline.createInterface({input: process.stdin, output: process.stdout});
  try {
    console.log('Noa V5.2 — bilingual production\n');
    const topic = (await rl.question('1) Topic of the story: ')).trim();
    if (!topic) throw new UserError('a topic is required');
    const l = (await rl.question('2) Language — [1] English  [2] Tagalog  [3] Both: ')).trim();
    const lang = {'1': 'en', '2': 'tl', '3': 'both'}[l];
    if (!lang) throw new UserError('choose 1, 2 or 3');
    if (lang !== 'en' && ENGINES.tl.status !== 'approved') console.log('   note: no approved Tagalog voice engine yet - a Tagalog video needs a Tagalog narration recorded by a person (.wav).');
    const s = (await rl.question('3) Scripts — [1] I have approved script files  [2] Prepare a Claude drafting request for this topic: ')).trim();
    if (s === '2') return writeDraft(topic, lang);
    const scripts = {};
    for (const k of [...new Set(['en', ...LANGS[lang]])]) scripts[k] = path.resolve((await rl.question(`   path to the ${k === 'en' ? 'English' : 'Tagalog'} script (.txt)${lang === 'tl' && k === 'en' ? ' [planning reference, not voiced]' : ''}: `)).trim().replace(/^"|"$/g, ''));
    if (LANGS[lang].includes('tl') && !opt('voice-wav-tl')) {
      const w = (await rl.question('   Tagalog narration recording (.wav, recorded by a person) or Enter to skip Tagalog: ')).trim().replace(/^"|"$/g, '');
      if (w) args.push(`--voice-wav-tl=${path.resolve(w)}`);
    }
    const chk = checkScripts(lang, scripts);
    for (const [k, f] of Object.entries(scripts)) console.log(`\n--- ${k} (${f}) ---\n${fs.readFileSync(f, 'utf8').trim()}`);
    for (const w of chk.warnings) console.log(`WARNING ${w}`);
    if (chk.errors.length) throw new UserError('scripts cannot be used:\n  - ' + chk.errors.join('\n  - '));
    if (!/^y(es)?$/i.test((await rl.question('\n4) Approve these scripts for production? (yes/no): ')).trim())) throw new UserError('not approved - nothing produced');
    let tlStrings = false;
    if (LANGS[lang].includes('tl')) {
      console.log('\nTagalog on-screen texts (DRAFT translations):'); for (const [k, v] of Object.entries(STRINGS.tl)) console.log(`   ${k}: ${v}   (English: ${STRINGS.en[k]})`);
      tlStrings = /^y(es)?$/i.test((await rl.question('   Approve these Tagalog on-screen texts? (yes/no): ')).trim());
    }
    rl.close();
    return run(topic, lang, scripts, tlStrings);
  } finally {rl.close();}
}

function writeDraft(topic, lang) {
  const dir = path.join(HERE, 'drafts', slug(topic)); fs.mkdirSync(dir, {recursive: true});
  const f = path.join(dir, 'draft-request.md'); fs.writeFileSync(f, draftRequest(topic, lang));
  console.log(`Drafting request written: ${f}\nNo local planner/LLM is installed, so scripts are drafted with Claude (outside this tool) and approved by you. Nothing was produced.`);
  return 0;
}

function run(topic, lang, scripts, tlStrings, approvedFile = null) {
  let approval = approvedFile;
  if (!approval) {
    const chk = checkScripts(lang, scripts);
    if (chk.errors.length) throw new UserError('scripts cannot be used:\n  - ' + chk.errors.join('\n  - '));
    for (const w of chk.warnings) console.log(`WARNING ${w}`);
    fs.mkdirSync(path.join(HERE, 'approvals'), {recursive: true});
    approval = path.join(HERE, 'approvals', `${slug(topic)}-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-')}.json`);
    fs.writeFileSync(approval, JSON.stringify({topic, lang, approvedAt: new Date().toISOString(), scripts: Object.fromEntries(Object.entries(scripts).map(([k, f]) => [k, {file: f, sha256: sha(f)}])),
      tlStrings: tlStrings ? {status: 'approved', strings: STRINGS.tl} : {status: STRINGS_STATUS.tl}, parityWarnings: chk.warnings}, null, 2));
    console.log(`approval recorded: ${approval}`);
  }
  const codes = {};
  for (const l of LANGS[lang]) codes[l] = produce(l, scripts, approval, []);
  console.log(`\n=== summary ===\n${Object.entries(codes).map(([l, c]) => `${l}: ${c === 0 ? 'OK' : c === 3 ? 'rendered, QC FAILED (see report)' : `stopped (exit ${c})`}`).join('\n')}`);
  return Object.values(codes).every(c => c === 0) ? 0 : Math.max(...Object.values(codes));
}

async function main() {
  if (!args.length) return interactive();
  const topic = opt('topic'), lang = opt('lang');
  if (!topic) throw new UserError('--topic="..." is required (topic first), or run without arguments for the menu');
  if (!LANGS[lang]) throw new UserError('--lang must be en, tl or both');
  if (flag('draft')) return writeDraft(topic, lang);
  const scripts = {}; for (const k of ['en', 'tl']) if (opt(`script-${k}`)) scripts[k] = path.resolve(opt(`script-${k}`));
  if (opt('approved')) {
    const ap = JSON.parse(fs.readFileSync(path.resolve(opt('approved')), 'utf8'));
    for (const [k, f] of Object.entries(scripts)) if (ap.scripts?.[k]?.sha256 !== sha(f)) throw new UserError(`${k} script differs from the approved bytes in ${opt('approved')}`);
    return run(topic, lang, scripts, ap.tlStrings?.status === 'approved', path.resolve(opt('approved')));
  }
  if (!flag('approve')) throw new UserError('scripts must be approved: read them, then add --approve (or use the menu)');
  return run(topic, lang, scripts, flag('approve-tl-strings'));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(c => {process.exitCode = c ?? 0;}).catch(e => {console.error(`ERROR: ${e instanceof UserError ? e.message : e.stack}`); process.exitCode = e instanceof UserError ? 2 : 1;});
}
