'use strict';
// Derives v58-phase6/render/ScenePreview.tsx from the Phase 4C renderer (4C itself untouched) and adds:
//  - a daytime sky for outdoor environments (the V4 "cool" lighting preset paints a navy background; V4 is not edited, the override is local)
//  - the approved V5.6 narrator inset (Noa, word-aligned mouth) drawn over the picture, scaled from the 1080x1920 design space to the 540x960 preview
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dst = path.join(root, 'v58-phase6/render');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Unexpected source: ' + a.slice(0, 80)); return s.replace(a, b); };
let s = fs.readFileSync(path.join(root, 'v58-phase4c/render/ScenePreview.tsx'), 'utf8');
s = once(s, "import {Prop4B} from './props4c';", "import {Prop4B} from './props4f';");
s = once(s, "import {Fx4B} from './fx4c';", "import {Fx4B} from './fx4f';\nimport {NarratorInset5 as NarratorInset56} from './NarratorInset5';   // Phase 5 fork: blink schedule in pauses (approved drawing unchanged)");
s = once(s, "  const wet = ['rain', 'flood'].includes(shot.location.weather);",
  "  const wet = ['rain', 'flood'].includes(shot.location.weather);\n  const envRun = (story as any).env54?.runs?.[run.key], skyDay = !!envRun && !!FAMILY[envRun.key]?.outdoor && envRun.timeOfDay === 'day', SKY = '#a9c4d8';");
s = once(s, "environment={run.lightingEnv} frame={local} fps={fps} rainIntensity={wet ? 1 : 0} />",
  "environment={run.lightingEnv} frame={local} fps={fps} rainIntensity={wet ? 1 : 0} />\n        {skyDay && <><color attach=\"background\" args={[SKY]} /><fog attach=\"fog\" args={[SKY, 14, 40]} /></>}");
s = once(s, "    {overlays && ovLocal >= 0 &&",
  "    {(story as any).narrator56 && <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'scale(.5)', transformOrigin: '0 0', pointerEvents: 'none'}}><NarratorInset56 story={story as never} frame={frame} /></div>}\n    {overlays && ovLocal >= 0 &&");
s = s.replace(/cam4c/g, 'cam4f').replace(/camAt4c/g, 'camAt4f');
// 2. daytime sky: LightingSystem re-attaches its own background colour on every render; a layout effect that runs after it wins
s = once(s, "import {PerspectiveCamera} from 'three';", "import {PerspectiveCamera, Color, Fog} from 'three';");
s = once(s, '{skyDay && <><color attach="background" args={[SKY]} /><fog attach="fog" args={[SKY, 14, 40]} /></>}', '<SkyOverride on={skyDay} color={SKY} />');
s += `
function SkyOverride({on, color}: {on: boolean; color: string}) {
  const {scene} = useThree();
  React.useLayoutEffect(() => {if (on) {scene.background = new Color(color); scene.fog = new Fog(color, 14, 40);}});
  return null;
}
`;
// 4E: register the living environments in THIS bundle (EnvSet then draws exactly the layouts the QC used), extend the inset positions, add site dust
s = once(s, "import {Fx4B} from './fx4f';", "import {Fx4B} from './fx4f';\nimport {register4e, INSET_EXTRA} from '../env/envdefs4e.ts';\nimport {INSET} from '../../v56/narrator/narrator56.ts';\nregister4e(); Object.assign(INSET, INSET_EXTRA);");
s = once(s, '<SkyOverride on={skyDay} color={SKY} />', '<SkyOverride on={skyDay} color={SKY} />\n        {skyDay && envRun?.key?.startsWith("flood_control_site") && <DustMotes frame={frame} />}');
s += `
/** 4E site ambience: a few dust motes drifting low over the ground (deterministic per frame; decorative, never collide, smaller than 1 cm). */
function DustMotes({frame}: {frame: number}) {
  const t = frame / 30;
  return <>{Array.from({length: 36}, (_, i) => {const h = (n: number) => {const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x);};
    const x = (h(1) - .5) * 7 + Math.sin(t * (.2 + h(2) * .3) + i) * .25, y = .05 + ((h(3) * 1.2 + t * (.03 + h(4) * .05)) % 1.2), z = (h(5) - .5) * 4 - .3;
    return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[.008, 5, 4]} /><meshBasicMaterial color="#efe3c6" transparent opacity={.45 * (1 - y / 1.25)} depthWrite={false} /></mesh>;})}</>;
}
`;
// ---- 4F cinematic look (quality 'off' leaves the 4E path unchanged: V4 LightingSystem + sky override + 4E dust)
s = once(s, "import {Fx4B} from './fx4f';", "import {Fx4B} from './fx4f';\nimport {LightRig4F, ContactShadows, AOPatches, Decals, Effects3D, GradeOverlays, gradeFilter} from './look4f';");
s = once(s, "  const exposure = c.exposure ?? 1, contrast = c.contrast ?? 1;", "  const exposure = c.exposure ?? 1, contrast = c.contrast ?? 1;\n  const L4 =(story as any).look4f, sl = L4?.shots?.[shot.id], on = !!sl && L4.quality !== 'off', envLook = on ? L4.envs?.[envRun?.key] : null;\n  const feet = on ? ids.filter(id => !id.startsWith('narr')).map(id => {const r = poses[id].root, sit = !!run.scene.actors.find((a: any) => a.id === id)?.sitting; return {p: [r[0], (sit ? 0 : r[1]) + .006, r[2] + .02] as V, r: .3 * b.actors[id].scale, a: sit ? .3 : .42};}) : [];");
s = once(s, "    <AbsoluteFill style={exposure !== 1 || contrast !== 1 ? {filter: `brightness(${exposure}) contrast(${contrast})`} : undefined}>", "    <AbsoluteFill style={on ? {filter: gradeFilter(sl.grade)} : exposure !== 1 || contrast !== 1 ? {filter: `brightness(${exposure}) contrast(${contrast})`} : undefined}>");
s = once(s, "        <LightingSystem lighting={shot.lighting}", "        {on ? <LightRig4F rig={sl.rig} /> : <LightingSystem lighting={shot.lighting}");
s = once(s, "rainIntensity={wet ? 1 : 0} />\n        <SkyOverride on={skyDay} color={SKY} />\n        {skyDay && envRun?.key?.startsWith(\"flood_control_site\") && <DustMotes frame={frame} />}",
  "rainIntensity={wet ? 1 : 0} />}\n        {!on && <SkyOverride on={skyDay} color={SKY} />}\n        {!on && skyDay && envRun?.key?.startsWith(\"flood_control_site\") && <DustMotes frame={frame} />}\n" +
  "        {on && envLook && <><AOPatches ao={envLook.ao} />{L4.quality === 'high' && <Decals list={envLook.decals} />}</>}\n        {on && <Effects3D fx={sl.fx} frame={frame} />}\n        {on && <ContactShadows feet={feet} />}");
s = once(s, "    {(story as any).fx4b?.[shot.id] && <Fx4B", "    {on && <GradeOverlays g={sl.grade} />}\n    {(story as any).fx4b?.[shot.id] && <Fx4B");
fs.mkdirSync(dst, { recursive: true });
fs.writeFileSync(path.join(dst, 'ScenePreview.tsx'), s);
fs.copyFileSync(path.join(root, 'v58-phase4c/render/index.tsx'), path.join(dst, 'index.tsx'));
console.log('4F renderer derived from 4C (4C unchanged)');
