'use strict';
// Derives v58-phase4d/render/ScenePreview.tsx from the Phase 4C renderer (4C itself untouched) and adds:
//  - a daytime sky for outdoor environments (the V4 "cool" lighting preset paints a navy background; V4 is not edited, the override is local)
//  - the approved V5.6 narrator inset (Noa, word-aligned mouth) drawn over the picture, scaled from the 1080x1920 design space to the 540x960 preview
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dst = path.join(root, 'v58-phase4d/render');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Unexpected source: ' + a.slice(0, 80)); return s.replace(a, b); };
let s = fs.readFileSync(path.join(root, 'v58-phase4c/render/ScenePreview.tsx'), 'utf8');
s = once(s, "import {Prop4B} from './props4c';", "import {Prop4B} from './props4d';");
s = once(s, "import {Fx4B} from './fx4c';", "import {Fx4B} from './fx4d';\nimport {NarratorInset56} from '../../v56/render/NarratorInset56';");
s = once(s, "  const wet = ['rain', 'flood'].includes(shot.location.weather);",
  "  const wet = ['rain', 'flood'].includes(shot.location.weather);\n  const envRun = (story as any).env54?.runs?.[run.key], skyDay = !!envRun && !!FAMILY[envRun.key]?.outdoor && envRun.timeOfDay === 'day', SKY = '#a9c4d8';");
s = once(s, "environment={run.lightingEnv} frame={local} fps={fps} rainIntensity={wet ? 1 : 0} />",
  "environment={run.lightingEnv} frame={local} fps={fps} rainIntensity={wet ? 1 : 0} />\n        {skyDay && <><color attach=\"background\" args={[SKY]} /><fog attach=\"fog\" args={[SKY, 14, 40]} /></>}");
s = once(s, "    {overlays && ovLocal >= 0 &&",
  "    {(story as any).narrator56 && <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'scale(.5)', transformOrigin: '0 0', pointerEvents: 'none'}}><NarratorInset56 story={story as never} frame={frame} /></div>}\n    {overlays && ovLocal >= 0 &&");
s = s.replace(/cam4c/g, 'cam4d').replace(/camAt4c/g, 'camAt4d');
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
fs.mkdirSync(dst, { recursive: true });
fs.writeFileSync(path.join(dst, 'ScenePreview.tsx'), s);
fs.copyFileSync(path.join(root, 'v58-phase4c/render/index.tsx'), path.join(dst, 'index.tsx'));
console.log('4D renderer derived from 4C (4C unchanged)');
