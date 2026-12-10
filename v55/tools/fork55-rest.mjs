// Second part of fork55.mjs: the story chain (staging, scene state, camera, QC, renderer, production, launcher).
// Rules with count '*' replace every occurrence (at least one must exist).
import fs from 'node:fs';

export function run(_fork, H, _PERF, done) {
  const fork = (from, to, header, R) => {
    let out = fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n');
    for (const [a, b, n = 1] of R) {
      const c = out.split(a).length - 1;
      if (n === '*' ? c < 1 : c !== n) throw new Error(`${from}: expected ${n} match(es), got ${c}: ${a.slice(0, 110)}`);
      out = out.split(a).join(b);
    }
    const shebangFree = header + '\n' + out;
    fs.mkdirSync(to.split('/').slice(0, -1).join('/'), {recursive: true});
    fs.writeFileSync(to, shebangFree); done.push(to); console.log(`${to} written (${R.length} rules)`);
  };
  const PF = "'../../m4/rig/performer.ts'", PT = "'../rig/performer55.ts'";
  const perf = [PF, PT, '*'];

  // ------------------------------------------------------------ scene state (baked with the V5.5 performer)
  fork('m6/rig/sceneState.ts', 'v55/rig/sceneState6_55.ts', H('m6/rig/sceneState.ts', 'baked with the V5.5 performer.'), [
    [PF, "'./performer55.ts'", '*'], ["from './camera.ts';", "from '../../m6/rig/camera.ts';", '*'],
  ]);
  fork('v51/rig/sceneState51.ts', 'v55/rig/sceneState55.ts', H('v51/rig/sceneState51.ts', 'V5.5 performer + the camera subject "animal:<id>".'), [
    [PF, "'./performer55.ts'", '*'], ["'../../m6/rig/sceneState.ts'", "'./sceneState6_55.ts'", '*'], ["from './camera51.ts';", "from '../../v51/rig/camera51.ts';", '*'],
    ["    if (s.startsWith('prop:')) return propWorld(b, s.slice(5), frame, pose).pos as V3;\n    return [0, 1, 0];\n  };\n  return go(spec);",
      "    if (s.startsWith('prop:')) return propWorld(b, s.slice(5), frame, pose).pos as V3;\n    if (s.startsWith('animal:')) return animalPoint(run, s.slice(7), frame, pose);\n    if (s.startsWith('pair:')) {const [, who, an] = s.split(':'), A = go(`head:${who}` as Subject), B = animalPoint(run, an, frame, pose); return [(A[0] + B[0]) / 2, A[1] + (B[1] - A[1]) * .72, (A[2] + B[2]) / 2];}   // person + animal: centred sideways, aimed low\n    return [0, 1, 0];\n  };\n  return go(spec);"],
    ["export {bakeRun, present, runAt, shotAt};", "import {animalPoint} from '../animals/state.ts';\nexport {bakeRun, present, runAt, shotAt};"],
  ]);
  fork('v51/qc/continuity51.ts', 'v55/qc/continuity55.ts', H('v51/qc/continuity51.ts', 'V5.5 performer + scene state.'), [
    [PF, PT, '*'], ["'../rig/sceneState51.ts'", "'../rig/sceneState55.ts'", '*'],
  ]);
  fork('v51/rig/select51.ts', 'v55/rig/select55.ts', H('v51/rig/select51.ts', 'V5.5 scene state.'), [
    ["from './camera51.ts';", "from '../../v51/rig/camera51.ts';", '*'], ["'./sceneState51.ts'", "'./sceneState55.ts'", '*'],
  ]);
  fork('v53/rig/bodies.ts', 'v55/rig/bodies55.ts', H('v53/rig/bodies.ts', 'V5.5 performer.'), [
    [PF, "'./performer55.ts'", '*'], ["'./stage53.ts'", "'../../v53/rig/stage53.ts'", '*'],
  ]);
  fork('v54/rig/stage54.ts', 'v55/rig/stage55.ts', H('v54/rig/stage54.ts', 'V5.5 performer types; V5.4 environments.'), [
    [PF, "'./performer55.ts'", '*'], ["'../env/families.ts'", "'../../v54/env/families.ts'", '*'],
  ]);

  // ------------------------------------------------------------ QC
  fork('v54/qc/envqc.ts', 'v55/qc/envqc55.ts', H('v54/qc/envqc.ts', 'V5.5 performer.'), [
    perf, ["'../env/families.ts'", "'../../v54/env/families.ts'", '*'], ["'../world/world.ts'", "'../../v54/world/world.ts'", '*'],
  ]);
  fork('v54/qc/framing54.ts', 'v55/qc/framing55.ts', H('v54/qc/framing54.ts', 'V5.5 performer + scene state.'), [
    perf, ["'../../v51/rig/sceneState51.ts'", "'../rig/sceneState55.ts'", '*'], ["'../env/families.ts'", "'../../v54/env/families.ts'", '*'], ["'./envqc.ts'", "'./envqc55.ts'", '*'],
  ]);
  fork('v54/qc/plan54.ts', 'v55/qc/plan55.ts', H('v54/qc/plan54.ts', 'V5.5 performer, scene state, framing and continuity.'), [
    perf, ["'../../v51/rig/sceneState51.ts'", "'../rig/sceneState55.ts'", '*'], ["'../../v51/qc/continuity51.ts'", "'./continuity55.ts'", '*'], ["'./framing54.ts'", "'./framing55.ts'", '*'],
  ]);
  fork('v54/qc/plan54x.ts', 'v55/qc/plan55x.ts', H('v54/qc/plan54x.ts', 'wraps plan55.'), [
    ["'./plan54.ts'", "'./plan55.ts'", '*'],
  ]);

  // ------------------------------------------------------------ renderer: V5.5 drawing, animals, food bowl, animal sounds
  fork('v54/render/Scene54.tsx', 'v55/render/Scene55.tsx', H('v54/render/Scene54.tsx', 'V5.5 performer + drawing (turn artwork only for\n// actors flagged turn), story / background animals, food bowl, animal sound cues ducked under narration.'), [
    perf, ["import {RigBillboard53} from '../../v53/render/Character53';", "import {RigBillboard55} from './Character55';\nimport {Animals55} from './Animals55';\nimport {FoodBowl} from './props55';\nimport {animalAudio} from '../animals/state.ts';"],
    ["'../env/EnvSet'", "'../../v54/env/EnvSet'"], ["'../env/Vehicles'", "'../../v54/env/Vehicles'"], ["'../env/families.ts'", "'../../v54/env/families.ts'", '*'],
    ["'../world/world.ts'", "'../../v54/world/world.ts'", '*'], ["'../qc/envqc.ts'", "'../qc/envqc55.ts'", '*'], ["'../../v51/rig/sceneState51.ts'", "'../rig/sceneState55.ts'", '*'],
    ["    if (st.holder && !present(b, st.holder.actor, f)) return null;", "    if (st.holder && !present(b, st.holder.actor, f)) return null;\n    if (f < ((b.props[v.id] as {from?: number} | undefined)?.from ?? 0)) return null;   // V5.5: not taken out yet"],
    ["      default: return <Placeholder key={v.id} p={p} label={v.id} />;", "      case 'food_bowl': return <FoodBowl key={v.id} p={p} />;\n      default: return <Placeholder key={v.id} p={p} label={v.id} />;"],
    ["  return {cues, beds};\n}", "  const animals = animalAudio(story as never);\n  return {cues: [...cues, ...animals.cues], beds: [...beds, ...animals.beds]};\n}"],
    ["        {ids.map(id => <group key={id} position={poses[id].root as V} scale={b.actors[id].scale}><RigBillboard53 pose={poses[id] as never} entry={entryAt(story, id, b.actors[id].character, frame)} /></group>)}",
      "        <Animals55 run={run as never} frame={frame} poses={poses} />\n        {ids.map(id => <group key={id} position={poses[id].root as V} scale={b.actors[id].scale}><RigBillboard55 pose={poses[id] as never} entry={entryAt(story, id, b.actors[id].character, frame)} /></group>)}"],
  ]);
  fork('v54/render/Player54.tsx', 'v55/render/Player55.tsx', H('v54/render/Player54.tsx', 'Scene55; longer / ducked animal cues.'), [
    ["from './Scene54';", "from './Scene55';", 2], ["'../qc/plan54x.ts'", "'../qc/plan55x.ts'"], ['export function Player54(', 'export function Player55('],
    ['durationInFrames={36}><Audio src={staticFile(c.file)}', 'durationInFrames={(c as {dur?: number}).dur ?? 36}><Audio src={staticFile(c.file)}'],
  ]);
  fork('v54/render54.mjs', 'v55/render55.mjs', H('v54/render54.mjs', 'renders the V5.5 composition.'), [
    ["'./qc/plan54x.ts'", "'./qc/plan55x.ts'"], ["'./tools/perfmon.mjs'", "'../v54/tools/perfmon.mjs'"], ["'../m6/rig/sceneState.ts'", "'./rig/sceneState6_55.ts'"],
    ['V54-', 'V55-', '*'],
  ]);

  // ------------------------------------------------------------ production + launcher
  fork('v54/produce54.mjs', 'v55/produce55.mjs', H('v54/produce54.mjs', 'V5.5 locomotion + animal system.\n// New options: --animals=auto|off  --animal-design="puppy1=puppy-spotted"  --animal-remove=dog1  --wildlife (background\n// wildlife, outdoor families only)  --turn-art=draft (DRAFT turn artwork; default: approved front-only drawings)'), [
    ["from './rig/stage54.ts';", "from './rig/stage55.ts';"], ["from './qc/plan54x.ts';", "from './qc/plan55x.ts';"], ["from './render54.mjs';", "from './render55.mjs';"],
    ["from './planner/autoPlan54.ts';", "from '../v54/planner/autoPlan54.ts';"], ["from './world/attach54.ts';", "from '../v54/world/attach54.ts';"],
    ["from './env/builder.ts';", "from '../v54/env/builder.ts';"], ["from '../v53/rig/bodies.ts';", "from './rig/bodies55.ts';"], ["from '../v51/rig/select51.ts';", "from './rig/select55.ts';"],
    ["import {parity} from '../v52/lang/parity.ts';", "import {parity} from '../v52/lang/parity.ts';\nimport {detectAnimals} from './animals/detect.ts';\nimport {applyStoryAnimals, describeDetection, parseAnimalArgs} from './animals/story55.ts';\nimport {animalQC} from './qc/animalqc.ts';" + String.fromCharCode(10) + "import {applyGround} from './rig/ground55.ts';"],
    ["if (!['v54', 'legacy'].includes(ENV_MODE)) throw new UserError('--env must be v54 or legacy');",
      "if (!['v54', 'legacy'].includes(ENV_MODE)) throw new UserError('--env must be v54 or legacy');\n  {const e = parseAnimalArgs(opt('animals'), opt('animal-design'), opt('animal-remove'), opt('turn-art')).errors; if (e.length) throw new UserError(e.join('; '));}"],
    ["let tlState = null;", "let tlState = null;\nlet animalState = null;"],
    ["    const r = (ENV_MODE === 'legacy' ? autoPlan53 : autoPlan)(inp.id, analysis, timing);",
      "    // V5.5: animals first - their names are not people, and only literal mentions put an animal on screen\n    const animalArgs = parseAnimalArgs(opt('animals'), opt('animal-design'), opt('animal-remove'), opt('turn-art'));\n    const det = detectAnimals(analysis.sentences, analysis.names ?? []);\n    animalState = {args: animalArgs, det};\n    for (const line of describeDetection(det, animalArgs)) log(`  animals: ${line}`);\n    const petNames = new Set(det.names.map(n => n.toLowerCase()));\n    const r = (ENV_MODE === 'legacy' ? autoPlan53 : autoPlan)(inp.id, {...analysis, names: (analysis.names ?? []).filter(n => !petNames.has(n.toLowerCase().replace(/['’]s$/, '')))}, timing);"],
    ["    fs.writeFileSync(path.join(runDir, 'story.json'), JSON.stringify(st));",
      "    for (const line of applyGround(st)) log(`  ground: ${line}`);" + String.fromCharCode(10) + "    // V5.5: story animals + interactions (+ optional background wildlife, optional DRAFT turn artwork)\n    const am = applyStoryAnimals(st, animalState.det, {wordTimes: timing.wordTimes, sentences: analysis.sentences}, {...animalState.args, wildlife: flag('wildlife'), seed, log});\n    fs.writeFileSync(path.join(runDir, 'animal-manifest.json'), JSON.stringify(am, null, 1));\n    report.animals = {mode: animalState.args.mode, turnArt: animalState.args.turnArt ? 'DRAFT turn artwork (pending approval)' : 'approved front-only drawings', shown: am.shown, unsupported: am.unsupported, interactions: am.interactions, mentions: animalState.det.mentions};\n    for (const u of am.unsupported) log(`  WARNING animals: ${u}`);\n    fs.writeFileSync(path.join(runDir, 'story.json'), JSON.stringify(st));"],
    ["    const q = planQC(story, hook);\n", "    const q = planQC(story, hook);\n    q.findings.push(...animalQC({...story, corrections: q.corrections, camera51: q.camera51}));\n"],
    ['`v54-${inp.id}-', '`v55-${inp.id}-'], ['v54/.production-lock', 'v55/.production-lock'], ['another V5.4 production', 'another V5.5 production'], ['`V5.4 production [', '`V5.5 production ['],
  ]);
  fork('v54/make54.mjs', 'v55/make55.mjs', H('v54/make54.mjs', 'produces through v55/produce55.mjs; shows the animal plan before approval and\n// passes the V5.5 animal options.'), [
    ["from './planner/lexicon54.ts';", "from '../v54/planner/lexicon54.ts';\nimport {detectAnimals} from './animals/detect.ts';\nimport {describeDetection, parseAnimalArgs, splitSentences} from './animals/story55.ts';"],
    ["path.join(HERE, 'produce54.mjs')", "path.join(HERE, 'produce55.mjs')"], ['make-video-v54.cmd', 'make-video-v55.cmd', '*'],
    ["for (const k of ['camera', 'camera-intensity', 'hook-seconds', 'cast', 'wardrobe', 'env', 'quality', 'seed']) if (opt(k)) a.push(`--${k}=${opt(k)}`);",
      "for (const k of ['camera', 'camera-intensity', 'hook-seconds', 'cast', 'wardrobe', 'env', 'quality', 'seed', 'animals', 'animal-design', 'animal-remove', 'turn-art']) if (opt(k)) a.push(`--${k}=${opt(k)}`);"],
    ["for (const k of ['plan-only', 'no-history', 'no-auto-cast', 'allow-draft-characters']) if (flag(k)) a.push(`--${k}`);",
      "for (const k of ['plan-only', 'no-history', 'no-auto-cast', 'allow-draft-characters', 'wildlife']) if (flag(k)) a.push(`--${k}`);"],
    ["    for (const w of chk.warnings) console.log(`WARNING ${w}`);\n    if (chk.errors.length) throw new UserError('scripts cannot be used:\\n  - ' + chk.errors.join('\\n  - '));\n    if (!/^y",
      "    for (const w of chk.warnings) console.log(`WARNING ${w}`);\n    if (chk.errors.length) throw new UserError('scripts cannot be used:\\n  - ' + chk.errors.join('\\n  - '));\n    console.log('\\nAnimal preview (only these appear on screen; change with --animal-design / --animal-remove / --animals=off):');\n    for (const line of describeDetection(detectAnimals(splitSentences(fs.readFileSync(scripts.en, 'utf8'))), parseAnimalArgs(opt('animals'), opt('animal-design'), opt('animal-remove'), opt('turn-art')))) console.log(`   ${line}`);\n    if (!/^y"],
    ['Claude Code - TEST-ONLY script approval for V5.4 testing', 'Claude Code - TEST-ONLY script approval for V5.5 testing'],
  ]);
}
