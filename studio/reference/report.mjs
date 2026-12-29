// Turns measurements + observations + blueprint into the Markdown the user reads.
export const SECTIONS = ['summary', 'storyline', 'characters', 'animation', 'camera', 'audio', 'effects', 'replacements', 'improvements', 'unverified'];

export function checkObservations(o) {
  const missing = ['summary', 'storyline', 'characters', 'scenes', 'animation', 'camera', 'audio', 'effects', 'capabilities', 'improvements', 'unverified']
    .filter(k => !o[k] || (Array.isArray(o[k]) && !o[k].length));
  if (missing.length) throw Error(`observations.json is not filled in: ${missing.join(', ')}`);
  return o;
}

export const template = measured => ({
  _howTo: 'Fill this from the sheets, spectrum.png and transcript. Only write what you saw or heard in the files; put guesses in "assumptions" or "unverified". Delete _howTo when done.',
  summary: '', storyline: '',
  characters: [{id: '', name: '', role: '', look: '', movement: '', face: ''}],
  scenes: [{id: 's1', time: `0.0-${measured.info.duration.toFixed(1)}`, action: '', dialogue: '', emotion: '', camera: '', environment: '', props: '', sound: '', transition: ''}],
  animation: {type: '', rigging: '', face: '', interaction: '', depth: '', lighting: '', physics: '', textures: '', colour: ''},
  camera: '', audio: {voice: '', music: '', effects: ''}, effects: '',
  hook: '', retention: '', rhythm: '', ending: '',
  capabilities: [{need: '', noa: 'can|partly|cannot', note: ''}],
  improvements: [], assumptions: [], unverified: [],
});

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`,
  ...rows.map(r => `| ${r.map(x => String(x ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`)].join('\n');
const list = v => Array.isArray(v) ? v.map(x => `- ${x}`).join('\n') : typeof v === 'object' && v ? Object.entries(v).map(([k, x]) => `- **${k}:** ${x}`).join('\n') : String(v ?? '');
export const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export function blueprintText(bp, version, approval) {
  return [`# Recreation blueprint v${version}${approval?.version === version ? ' (APPROVED)' : ' (not approved)'}`,
    list({title: bp.title, mode: bp.mode, duration: bp.duration, style: bp.style, 'opening hook': bp.hook, ending: bp.ending, voice: bp.voice, music: bp.music}),
    '## Characters', table(['id', 'name', 'role', 'NOA cast', 'look', 'personality', 'voice'],
      bp.characters.map(c => [c.id, c.name, c.role, c.cast, c.look, c.personality, c.voice])),
    '## Scenes', table(['id', 'time', 'what happens', 'lines', 'camera', 'place', 'light', 'sound'],
      bp.scenes.map(s => [s.id, s.time, s.action, s.dialogue, s.camera, s.environment, s.lighting, s.sound])),
  ].join('\n\n');
}

export function fullReport({measured: m, observations: o, transcript, blueprint, version, approval, source}) {
  const i = m.info, shots = m.shots;
  const average = shots.reduce((a, s) => a + s.seconds, 0) / shots.length;
  const lines = (transcript?.lines ?? []).map(l => `- ${clock(l.start)} ${l.text}`).join('\n') || '(no speech transcript)';
  const h = (n, t) => `## ${n}. ${t}`;
  return ['# Understanding verification report',
    `Source file: ${source.file}${source.url ? `\nURL: ${source.url}` : ''}${source.page ? `\nPage says: ${source.page}` : ''}`,
    `**Measured by the engine:** ${i.width}x${i.height}, ${i.fps} fps, ${i.duration.toFixed(1)} s, ${shots.length} shots (average ${average.toFixed(1)} s). ${m.pictures} still pictures were sampled.`,
    '**Seen by Claude in those stills** (not every frame) is in the sections below. The transcript is machine-made and can mishear words.',
    h(1, 'Original video summary'), o.summary,
    h(2, 'Complete storyline'), o.storyline, '### Speech (machine transcript)', lines,
    h(3, 'Timestamp breakdown'), table(['shot', 'from', 'to', 'camera (measured)', 'brightness', 'colour'],
      shots.map(s => [s.n, clock(s.from), clock(s.to), s.motion, s.brightness, s.warmth > 0.05 ? 'warm' : s.warmth < -0.05 ? 'cool' : 'neutral'])),
    h(4, 'Scene-by-scene storyboard'), table(['id', 'time', 'action', 'lines', 'emotion', 'camera', 'place', 'props', 'sound', 'transition'],
      o.scenes.map(s => [s.id, s.time, s.action, s.dialogue, s.emotion, s.camera, s.environment, s.props, s.sound, s.transition])),
    h(5, 'Characters'), table(['id', 'name', 'role', 'look', 'movement', 'face'], o.characters.map(c => [c.id, c.name, c.role, c.look, c.movement, c.face])),
    h(6, 'Animation style'), list(o.animation),
    h(7, 'Camera movement'), list(o.camera),
    ...['hook', 'retention', 'rhythm', 'ending'].filter(k => o[k]).map(k => `**${k}:** ${o[k]}`),
    h(8, 'Audio and sound'), list(o.audio),
    m.sound.present ? `Measured: ${m.sound.quietParts.length} quiet gaps, ${m.sound.suddenSounds.length} sudden loud moments. See spectrum.png.` : 'The file has no sound.',
    h(9, 'Visual effects'), list(o.effects),
    h(10, 'Proposed original character replacements'), blueprint ? table(['reference', 'replacement', 'NOA cast', 'look', 'voice'],
      blueprint.characters.map(c => [c.replaces ?? '-', c.name, c.cast, c.look, c.voice])) : '(no blueprint yet)',
    h(11, 'Recreation blueprint'), blueprint ? blueprintText(blueprint, version, approval).replace(/^#/gm, '##') : '(no blueprint yet)',
    h(12, 'NOA capability assessment'), table(['the video needs', 'NOA', 'note'], o.capabilities.map(c => [c.need, c.noa, c.note])),
    h(13, 'Recommended improvements'), list(o.improvements),
    h(14, 'Unverified or inaccessible'), list(o.unverified), ...(o.assumptions?.length ? ['**Assumptions:**', list(o.assumptions)] : []),
    '---', 'Nothing has been produced. Say what to change, or say **APPROVED — PROCEED TO PRODUCTION**.',
  ].join('\n\n') + '\n';
}
