// PREVIEW ONLY (no Tagalog voice exists): Tagalog captions / hook / CTA / outro text over an English run's pictures.
// Tagalog word times are ESTIMATED by spreading each Tagalog sentence over the English sentence's measured span.
//   node v52/tools/regress/tl-text-preview.mjs <v52 English run folder> <tagalog script>
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {sentencesOf, wordsOf} from '../../lang/tl.ts';
import {selectHook7} from '../../../m7/rig/hook7.ts';
import {commentLines, tagalogCommentKind} from '../../lang/strings.ts';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..', '..', '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = path.resolve(process.argv[2]), out = path.join(run, 'tl-text-preview'); fs.mkdirSync(out, {recursive: true});
const item = JSON.parse(fs.readFileSync(path.join(ROOT, 'v52', 'data', 'render.json'), 'utf8'))[0];
const S = sentencesOf(fs.readFileSync(process.argv[3], 'utf8')), story = item.story;
const words = [];
S.forEach((s, k) => {const en = story.words.filter(w => w.s === k), a = en[0].start, z = en.at(-1).end, ws = wordsOf(s); ws.forEach((w, i) => words.push({text: w, start: a + (z - a) * i / ws.length, end: a + (z - a) * (i + .9) / ws.length, s: k, i}));});
const st = {...story, lang: 'tl', words, sentences: story.sentences.map((x, k) => ({...x, text: S[k], words: wordsOf(S[k])}))};
let hook = selectHook7({story: st.id, sentences: st.sentences, words, names: st.names, planShots: st.planShots, clipShots: st.shots, clipFrames: st.durationInFrames, narrationEnd: st.narration.endFrame}, [], {extraPenalty: {contrast_split: {p: 5, why: 'not localised'}}});
const k = tagalogCommentKind(S.at(-1)); hook = {...hook, musicStart: item.hook.musicStart, musicFrames: item.hook.musicFrames, comment: {...hook.comment, kind: k.kind, ...commentLines('tl', k.kind, k.why ? 'WHY' : 'WHAT')}};
const props = {story: st, hook, qc: item.qc};
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(HERE, 'index.tsx'), publicDir: path.join(ROOT, 'v52', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = {...(await selectComposition({serveUrl, id: 'P52', inputProps: props, browserExecutable: CHROME})), durationInFrames: hook.total};
const frames = [8, hook.offset + 25, ...[2, 4, 6, 8].map(i => hook.offset + Math.round(words.find(w => w.s === i).start * 30) + 12), hook.comment.from + 15, hook.outroPlan.from + 25, hook.outroPlan.press + 10];
const files = [];
for (const f of frames) {const o = path.join(out, `tl-f${f}.png`); await renderStill({composition: comp, serveUrl, frame: f, output: o, inputProps: props, browserExecutable: CHROME, scale: .4}); files.push(o);}
spawnSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', `hstack=inputs=${files.length}`, path.join(out, 'tl-text-preview-sheet.png')]);
fs.writeFileSync(path.join(out, 'preview.json'), JSON.stringify({note: 'PREVIEW ONLY: estimated timing, no Tagalog voice, draft Tagalog UI texts', hook: {template: hook.template, title: hook.title, comment: hook.comment}, frames}, null, 1));
console.log(path.join(out, 'tl-text-preview-sheet.png'), hook.template, JSON.stringify(hook.title));
