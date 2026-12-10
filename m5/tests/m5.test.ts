// M5 attention-trap engine tests (story-agnostic: every story in m4/data/stories.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {selectHook, historyEntry, checkRepetition, candidates, musicVolume, ZONES, overlaps, tokens, OFFSET, BEAT, OUTRO, FPS} from '../rig/hook.ts';
import type {HookInput, HistoryEntry} from '../rig/hook.ts';
import {groupCaptions} from '../../m3/rig/captions.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const STORIES = JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8'));
const inputOf = (s: any): HookInput => ({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame});
const FIXED = new Set(tokens('fictional character source to be added before publishing'));

test('hook text is grounded: every word comes from the script, the plan or a fixed label', () => {
  for (const s of STORIES) {
    const allowed = new Set([...s.sentences.flatMap((x: any) => tokens(x.text)), ...s.planShots.flatMap((p: any) => p.overlay ? tokens(p.overlay.text) : []),
      ...s.shots.flatMap((sh: any) => sh.props.flatMap((p: any) => p.state ? tokens(p.state) : [])), ...FIXED]);
    for (const c of candidates(inputOf(s))) {
      const words = tokens([c.title.top, c.title.bottom, c.title.left, c.title.right, c.title.tag].filter(Boolean).join(' '));
      for (const w of words) assert.ok(allowed.has(w), `${s.id}/${c.template}: "${w}" is not from the script/plan`);
    }
  }
});

test('qualifiers and source notes survive into hooks that use the claim', () => {
  for (const s of STORIES) for (const c of candidates(inputOf(s))) {
    const text = [c.title.top, c.title.bottom, c.title.left, c.title.right].filter(Boolean).join(' ').toLowerCase();
    for (const sen of s.sentences) if (sen.mustQualify && text.includes('never built')) assert.ok(text.includes(sen.mustQualify.toLowerCase()), `${s.id}/${c.template} dropped "${sen.mustQualify}"`);
    if (s.planShots[0].meaning.sourceNeeded && c.template !== 'character_intro') assert.equal(c.title.note, 'source: to be added before publishing', `${s.id}/${c.template} lost the source note`);
  }
});

test('trap timing: narration starts on a downbeat within 5 s; comment CTA inside 5 s; subscribe in the last 1.8 s', () => {
  assert.equal(OFFSET % BEAT, 0);
  for (const s of STORIES) {
    const h = selectHook(inputOf(s), []);
    assert.ok(h.offset <= 5 * FPS);
    assert.ok(h.comment.from < 5 * FPS && h.comment.to <= 5 * FPS && h.comment.from >= h.offset, `${s.id} comment window ${h.comment.from}-${h.comment.to}`);
    assert.equal(h.total, h.offset + s.durationInFrames + OUTRO);
    assert.equal(h.subscribe.to, h.total); assert.equal(h.subscribe.from, h.total - OUTRO);
    assert.ok(h.subscribe.press > h.subscribe.from && h.subscribe.press < h.total);
    for (const x of h.sfx) assert.ok(x.f >= 0 && x.f < h.total, `${s.id} sfx ${x.id} at ${x.f}`);
    assert.ok(h.sfx.some(x => x.f === 0), `${s.id} no impact on frame 0`);
  }
});

test('layout: comment sticker, captions, titles and subscribe card never overlap where they coexist', () => {
  assert.ok(!overlaps(ZONES.comment, ZONES.captions));
  assert.ok(!overlaps(ZONES.title, ZONES.captions));
  assert.ok(!overlaps(ZONES.planLabel, ZONES.captions));
  for (const s of STORIES) {const h = selectHook(inputOf(s), []); assert.ok(h.teaser <= h.offset, 'titles (teaser) end before captions (story) begin');}
});

test('music ducks under every spoken word and is louder in the trap and outro', () => {
  for (const s of STORIES) {
    const h = selectHook(inputOf(s), []);
    for (const w of s.words) {const f = h.offset + Math.round((w.start + w.end) / 2 * FPS); assert.ok(musicVolume(f, s.words, h.offset, h.total, h.subscribe.from) < .2, `${s.id} music not ducked under "${w.text}"`);}
    assert.ok(musicVolume(h.subscribe.from + 5, s.words, h.offset, h.total, h.subscribe.from) > .5);
  }
});

test('karaoke: every word is highlighted inside its caption group while it is spoken', () => {
  for (const s of STORIES) {
    const gs = groupCaptions(s.words);
    for (const w of s.words) {
      const mid = (w.start + w.end) / 2, g = gs.find(x => mid >= x.start && mid < x.end);
      assert.ok(g && g.words.some(x => x.start === w.start && x.text === w.text), `${s.id}: "${w.text}" not shown while spoken`);
    }
  }
});

test('selection is deterministic', () => {
  for (const s of STORIES) {const a = selectHook(inputOf(s), []), b = selectHook(inputOf(s), []); assert.equal(a.signature, b.signature);}
});

test('a batch of different stories gets different hook templates and never the same music twice in a row', () => {
  const hist: HistoryEntry[] = [];
  const picks = STORIES.map((s: any) => {const h = selectHook(inputOf(s), hist); hist.push(historyEntry(s.id, h, inputOf(s), 't')); return h;});
  assert.equal(new Set(picks.map((p: any) => p.template)).size, picks.length, picks.map((p: any) => p.template).join(','));
  for (let i = 1; i < picks.length; i++) assert.notEqual(picks[i].music, picks[i - 1].music);
});

test('hook history changes the next selection for the same story', () => {
  for (const s of STORIES) {
    const first = selectHook(inputOf(s), []);
    const second = selectHook(inputOf(s), [historyEntry(s.id, first, inputOf(s), 't')]);
    assert.notEqual(second.template, first.template, `${s.id} repeated ${first.template}`);
  }
});

test('repetition detector: exact duplicates rejected; recent template and similar titles penalized', () => {
  const s = STORIES[0], inp = inputOf(s), h = selectHook(inp, []);
  const prev = historyEntry(s.id, h, inp, 't');
  const c = candidates(inp).find(x => x.template === h.template)!;
  const dup = checkRepetition(c, h.music, s.id, [prev], inp.clipShots[0].id);
  assert.ok(dup.reject && dup.reasons.some(r => /duplicate/.test(r)));
  const other = checkRepetition(c, h.music === 'music_tense' ? 'music_pulse' : 'music_tense', 'another-story', [prev], inp.clipShots[0].id);
  assert.ok(!other.reject && other.penalty >= .6 && other.reasons.some(r => /template used/.test(r)) && other.reasons.some(r => /similar/.test(r)));
});

test('narration in the renderer is the approved take, byte-identical', () => {
  for (const s of STORIES) {
    const src = path.join(ROOT, '..', 'noa-engine', s.narration.source.replace(/^noa-engine\//, ''));
    const sha = (f: string) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    assert.equal(sha(src), s.narration.sha256);
    assert.equal(sha(path.join(ROOT, 'm5', 'public', s.narration.file)), s.narration.sha256);
  }
});

test('no double-encoded text in M4/M5 sources', () => {
  const files = ['m4/rig', 'm4/render', 'm5/rig', 'm5/render', 'm5/audio'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).map(f => path.join(ROOT, d, f))).filter(f => /\.(ts|tsx|mjs)$/.test(f));
  assert.deepEqual(files.filter(f => /Ã.|â€|â‚|âœ/.test(fs.readFileSync(f, 'utf8'))), []);
});
