// The audio director: reads the story and the timed narration, decides what each moment should sound like, and
// writes an editable cue sheet. It works from words and story structure (rules, not listening).
//   node --no-warnings --experimental-strip-types studio/audio/director.mjs <video> [--redirect]
// Writes videos/<video>/audio-cues.json (kept if it exists, unless --redirect) and audio-timeline.md.
// Per video, videos/<video>/audio-direction.json may steer it: places, moods, extra actions, words to leave quiet.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const plain = w => w.toLowerCase().replace(/[^a-z0-9ñ'-]/g, '');

// word stems that colour a sentence, Tagalog and English
export const MOODS = {
  mocked: {tawa: 2, makatingin: 3, nahiya: 3, pinagtawanan: 4, laughed: 3},
  sad: {iyak: 2, umiiyak: 1, wala: 1, walang: 2, sarado: 3, ubos: 2, namatay: 4, iniwan: 2, 'mag-isa': 3, lang: .3, dumating: 1, alone: 3, closed: 2, died: 4},
  warm: {kasama: 2, nagluluto: 2, sinusubuan: 3, hinihilot: 3, lugaw: 1, paborito: 2, karinderya: .5, niya: .3, mahal: 3, inalagaan: 3},
  comedy: {uy: 2, video: 1.5, take: 1.5, manghihiram: 2.5, nangungutang: 2.5, sinulid: 1, tumawag: .5},
  mystery: {kinuha: 2, sinungkit: 3, butones: 2, laman: 3, akala: 2, takip: 2, ano: 1, bakit: 2, secret: 3},
  tension: {takot: 3, dugo: 3, multo: 3, sigaw: 3, afraid: 3},
  anger: {galit: 4, traydor: 4, niloko: 4, ninakaw: 4, angry: 4, betrayed: 4},
  hope: {nagtulak: 3, kariton: 2, turon: 2, umaga: 1, hapon: 1, kinaya: 3, pangarap: 3, bumangon: 3},
  revelation: {napaupo: 4, nakita: 2, makita: 2, ilalim: 2, mana: 1, sulat: 1.5, binasa: 1.5, kapitan: 1},
};
// words that have a sound of their own: [asset, loudness in dB, seconds after the word starts]
export const WORD_SOUNDS = {
  mana: ['tin_tap', -12, .5], lata: ['tin_tap', -9, .05], biskwit: ['tin_lid', -14, .2], lalagyan: ['tin_tap', -12, 0],
  nagluluto: ['pot_stir', -12, 0], sinusubuan: ['spoon_clink', -10, .1], lugaw: ['spoon_clink', -14, .1], hinihilot: ['cloth_move', -14, 0],
  makatulog: ['sigh', -16, .1], video: ['camera_beep', -12, 0], take: ['camera_beep', -15, 0], umiiyak: ['tear_drop', -13, .2],
  tumawag: ['phone_ring', -13, -.1], sulat: ['paper', -10, 0], binasa: ['paper', -12, -.15], tawa: ['laugh_pair', -13, -.05],
  makatingin: ['tear_drop', -12, .15], sarado: ['shutter_down', -10, -.1], nagtulak: ['cart_roll', -11, 0], kariton: ['step_tsinelas', -12, 0],
  dyip: ['jeep_pass', -9, -1.0], kumalansing: ['coins_rattle', -6, .05], kutsara: ['spoon_clink', -9, 0], sinungkit: ['tin_tap', -12, .2],
  takip: ['tin_lid', -8, .05], butones: ['coins_rattle', -18, 0], napaupo: ['sit_creak', -10, .05], makita: ['gasp', -15, .1],
  iyak: ['tear_drop', -13, .2], sampal: ['impact_soft', -8, 0], pinto: ['sit_creak', -12, 0],
};
const PLACES = [[/karinderya|nagluluto|lugaw/, 'amb_karinderya'], [/kapitan|barangay|sulat/, 'amb_barangay'], [/kariton|turon|kalsada|dyip/, 'amb_street'], [/naghanda|ulam|gabi|kinuha|kuwarto/, 'amb_room_night']];
const STORY_MOOD = {worried: 'sad', hopeful: 'warm', happy: 'comedy'};
const STRONG = new Set(['mocked', 'revelation', 'anger', 'tension']);
export const round = v => Math.round(v * 100) / 100;

export function sentences(words) {
  const out = [];
  let group = [];
  for (const w of words) {
    group.push(w);
    if (/[.!?]["']?$/.test(w.text) && !/\.\.\.["']?$/.test(w.text)) {out.push(group); group = [];}
  }
  if (group.length) out.push(group);
  return out.map(g => ({from: g[0].start, to: g.at(-1).end, words: g, text: g.map(w => w.text).join(' ')}));
}

export function moodOf(sentence, fallback) {
  const score = {};
  for (const w of sentence.words) for (const [mood, list] of Object.entries(MOODS)) score[mood] = (score[mood] ?? 0) + (list[plain(w.text)] ?? 0);
  const [mood, value] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return value >= 1 ? mood : fallback;
}

/** The asset for a mood that this video has not used, preferring the ones used least in earlier videos. */
export function choose(catalog, mood, used, history, style) {
  const wanted = {mocked: ['mocked'], sad: ['sad', 'lonely'], warm: ['warm'], comedy: ['comedy'], mystery: ['mystery', 'suspense'], tension: ['tension'], anger: ['anger'], hope: ['resolve', 'hope'], revelation: ['revelation']}[mood] ?? [mood];
  const all = Object.keys(catalog).filter(n => catalog[n].kind === 'music' && catalog[n].moods.some(m => wanted.includes(m)));
  // a video may ask for one style of music; where that style has nothing for a mood, anything that fits will do
  const styled = all.filter(n => catalog[n].style === style), fit = styled.length ? styled : all;
  const cost = n => (used.filter(u => u === n).length) * 100 + (history[n] ?? 0);
  return fit.sort((a, b) => cost(a) - cost(b) || a.localeCompare(b))[0];
}

/** @returns the cue sheet for one video. `scenes` are [{id, from, to, mood}]; `words` are the timed narration. */
export function direct({words, scenes, seconds, catalog, direction = {}, history = {}}) {
  const sceneAt = t => scenes.find(s => t >= s.from && t < s.to) ?? scenes.at(-1);
  const said = sentences(words);
  const sfx = [], silences = [], notes = [];
  const fire = (asset, at, gain, why, pan = 0) => {
    if (!catalog[asset]) throw new Error(`no such sound in the library: ${asset}`);
    if (sfx.some(s => s.asset === asset && Math.abs(s.at - at) < 1.2)) return;
    sfx.push({asset, at: round(Math.max(0, at)), gain, pan, why});
  };

  // 1. a mood for every sentence; short passing moods join the one before unless they are strong
  let previous = STORY_MOOD[scenes[0].mood] ?? 'sad';
  const beats = said.map(s => {
    const scene = sceneAt(s.from);
    const forced = (direction.moods ?? []).find(m => s.text.includes(m.sentence));
    const mood = forced?.mood ?? moodOf(s, STORY_MOOD[scene.mood] ?? previous);
    previous = mood;
    return {from: s.from, to: s.to, mood, scene: scene.id, text: s.text, fixed: Boolean(forced)};
  });
  const music = [];
  for (const b of beats) {
    const last = music.at(-1);
    if (last && (last.mood === b.mood || (b.to - b.from < 3 && !STRONG.has(b.mood) && !b.fixed))) last.to = b.to;
    else music.push({from: b.from, to: b.to, mood: b.mood, why: b.text});
  }

  // 2. the dramatic pause: words trailing off ("...") hold the music back, then the next big word lands
  words.forEach((w, i) => {
    if (!/\.\.\.["']?$/.test(w.text) || !words[i + 1]) return;
    const next = words[i + 1], small = ['ang', 'at', 'ng', 'sa', 'na', 'si'];
    const land = small.includes(plain(next.text)) && words[i + 2] ? words[i + 2] : next;
    silences.push({from: round(w.end - .05), to: round(land.start), why: `held breath after "${w.text}"`});
    fire('riser_short', w.end - 1.25, -15, `rising into "${land.text}"`);
    fire('impact_soft', land.start, -8, `"${land.text}" lands`);
  });
  // a breath of quiet before the music turns to something strong or painful
  music.forEach((m, i) => {
    if (!i) return;
    const strong = STRONG.has(m.mood) || (m.mood === 'sad' && ['comedy', 'mocked', 'hope'].includes(music[i - 1].mood));
    if (strong && !silences.some(s => Math.abs(s.to - m.from) < 1)) silences.push({from: round(m.from - .35), to: round(m.from), why: `quiet before the ${m.mood} turn`});
    if (m.mood === 'mocked') fire('sting_low', m.from, -13, 'the laugh turns cruel');
    if (m.mood === 'revelation') fire('cymbal_swell', m.from - 2.2, -17, 'swell into the revelation');
    if (m.mood === 'comedy') fire('wah_fail', music[i].to - .3, -18, 'comic let-down');
  });

  // 3. sounds tied to words (things touched, things done, reactions)
  const skip = new Set((direction.quiet ?? []).map(plain));
  for (const w of words) {
    const s = WORD_SOUNDS[plain(w.text)];
    if (s && !skip.has(plain(w.text))) fire(s[0], w.start + s[2], s[1], `"${w.text}"`);
  }
  // actions seen on screen that no word names
  for (const a of direction.actions ?? []) {
    const hit = words.filter(w => plain(w.text) === plain(a.word))[(a.nth ?? 1) - 1];
    if (!hit) {notes.push(`action skipped, word not found: ${a.word}`); continue;}
    fire(a.sound, hit.start + (a.offset ?? 0), a.gain ?? -14, a.why ?? `on screen at "${hit.text}"`, a.pan ?? 0);
  }

  // 4. scene changes, the opening hit and the ending
  fire('impact_deep', 0, -14, 'cold open');
  for (const s of scenes.slice(1)) fire('whoosh', s.from - .45, -21, `into "${s.id}"`);
  const end = words.at(-1).end;
  fire('riser', end - 2.6, -16, 'cliffhanger');
  fire('impact_deep', end + .02, -7, 'end of part');

  // 5. ambience follows the place
  const ambience = [];
  for (const s of scenes) {
    const text = words.filter(w => w.start >= s.from && w.start < s.to).map(w => plain(w.text)).join(' ');
    const asset = direction.places?.[s.id] ?? PLACES.find(([re]) => re.test(text))?.[1] ?? 'amb_barangay';
    const last = ambience.at(-1);
    if (last?.asset === asset) last.to = round(s.to); else ambience.push({asset, from: round(s.from), to: round(s.to)});
  }

  // 6. music assets, never the same twice while another fits
  const used = [];
  const tracks = music.map((m, i) => {
    const asset = choose(catalog, m.mood, used, history, direction.style);
    used.push(asset);
    const from = i ? m.from : 0, to = i + 1 < music.length ? music[i + 1].from : seconds;
    const sharp = STRONG.has(m.mood);
    return {asset, mood: m.mood, from: round(from), to: round(to), fadeIn: i ? (sharp ? .15 : 1.2) : .4, fadeOut: i + 1 < music.length ? (STRONG.has(music[i + 1].mood) ? .25 : 1.2) : 1.0, gain: m.mood === 'revelation' ? 3 : m.mood === 'mocked' ? 2 : 0, why: m.why};
  });
  return {version: 2, seconds: round(seconds), levels: {voice: -18, music: -28, duck: -4.5, ambience: -37, master: -15},
    music: tracks, ambience, sfx: sfx.sort((a, b) => a.at - b.at), silences: silences.sort((a, b) => a.from - b.from), notes};
}

export function timelineText(name, cues, scenes, catalog) {
  const t = v => `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}`;
  const lines = [`# Audio timeline: ${name}`, '', `${cues.seconds} s. Edit \`audio-cues.json\` and mix again; this file is rewritten from it.`, ''];
  for (const s of scenes) {
    const here = v => v >= s.from && v < s.to;
    lines.push(`## ${s.id} (${t(s.from)} - ${t(s.to)})`, '');
    for (const m of cues.music.filter(m => m.from < s.to && m.to > s.from)) lines.push(`- Music: \`${m.asset}\` (${m.mood}, ${catalog[m.asset].category}) ${t(m.from)} - ${t(m.to)}`);
    for (const a of cues.ambience.filter(a => a.from < s.to && a.to > s.from)) lines.push(`- Ambience: \`${a.asset}\``);
    for (const q of cues.silences.filter(q => here(q.from))) lines.push(`- Silence ${t(q.from)} - ${t(q.to)}: ${q.why}`);
    for (const x of cues.sfx.filter(x => here(x.at))) lines.push(`- ${t(x.at)} \`${x.asset}\`: ${x.why}`);
    lines.push('');
  }
  return lines.join('\n');
}

export async function directVideo(name, {redirect = false, speech} = {}) {
  const {openVideo} = await import(pathToFileURL(path.join(HERE, '..', 'engine', 'videos.mjs')));
  const {buildTimeline} = await import(pathToFileURL(path.join(HERE, '..', 'engine', 'timeline.ts')));
  const video = await openVideo(name);
  const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const at = f => path.join(video.dir, f);
  speech ??= read(at('speech.json'));
  const tl = buildTimeline(video.story, speech);
  const scenes = tl.scenes.map(s => ({id: s.id, from: s.from, to: s.to, mood: video.story.scenes.find(d => d.id === s.id).mood}));
  const library = path.join(HERE, 'library'), catalog = read(path.join(library, 'catalog.json'));
  const usageFile = path.join(library, 'usage.json'), usage = fs.existsSync(usageFile) ? read(usageFile) : {};
  const sheet = at('audio-cues.json');
  let cues;
  if (fs.existsSync(sheet) && !redirect) cues = read(sheet);
  else {
    // earlier videos only: what this one used before does not count against it
    const history = {};
    for (const [video_, list] of Object.entries(usage)) if (video_ !== name) for (const a of list) history[a] = (history[a] ?? 0) + 1;
    const direction = fs.existsSync(at('audio-direction.json')) ? read(at('audio-direction.json')) : {};
    cues = direct({words: speech.words, scenes, seconds: tl.seconds, catalog, direction, history});
    fs.writeFileSync(sheet, JSON.stringify(cues, null, 1));
    usage[name] = cues.music.map(m => m.asset);
    fs.writeFileSync(usageFile, JSON.stringify(usage, null, 1));
  }
  fs.writeFileSync(at('audio-timeline.md'), timelineText(name, cues, scenes, catalog));
  return {cues, scenes, dir: video.dir, sheet};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const name = process.argv[2];
  if (!name) {console.error('use: director.mjs <video> [--redirect]'); process.exit(2);}
  const {cues, sheet} = await directVideo(name, {redirect: process.argv.includes('--redirect')});
  console.log(sheet);
  for (const m of cues.music) console.log(`${m.from.toFixed(1)}-${m.to.toFixed(1)} ${m.mood} ${m.asset}`);
  console.log(`${cues.sfx.length} effects, ${cues.silences.length} silences, ambience ${cues.ambience.map(a => a.asset).join(' > ')}`);
}
