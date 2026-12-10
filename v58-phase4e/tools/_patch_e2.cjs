const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b, all] of list) { const n = s.split(a).length - 1; if (n < 1 || (!all && n !== 1)) throw Error(f + ' miss(' + n + '): ' + a.slice(0, 90)); s = all ? s.split(a).join(b) : s.replace(a, b); } fs.writeFileSync(f, s); }
// shared constant: two extra inset positions (lower corners) - used by the planner (narr4e) AND the renderer
patch('v58-phase4e/env/envdefs4e.ts', [["/** Vehicles for a shot:", "/** Two extra narrator-inset positions (lower corners, above the call-to-action / name-tag band) so Noa can stay on screen in more compositions. */\nexport const INSET_EXTRA: Record<string, {x: number; y: number}> = {'bottom-right': {x: .835, y: .72}, 'bottom-left': {x: .165, y: .72}};\n\n/** Vehicles for a shot:"]]);
patch('v58-phase4e/tools/narr4e.mjs', [
  ["import {INSET, INSET_R, performance} from '../../v56/narrator/narrator56.ts';", "import {INSET, INSET_R, performance} from '../../v56/narrator/narrator56.ts';\nimport {INSET_EXTRA} from '../env/envdefs4e.ts';\nObject.assign(INSET, INSET_EXTRA);   // same extension is applied in the renderer bundle"],
  ["const ORDER = ['top-right', 'top-left', 'mid-right', 'mid-left'];", "const ORDER = ['top-right', 'top-left', 'mid-right', 'mid-left', 'bottom-right', 'bottom-left'];"],
]);
patch('v58-phase4e/tools/make-scene4e.cjs', [
  ["fs.mkdirSync(dst, { recursive: true });", `// 4E: register the living environments in THIS bundle (EnvSet then draws exactly the layouts the QC used), extend the inset positions, add site dust
s = once(s, "import {Fx4B} from './fx4e';", "import {Fx4B} from './fx4e';\\nimport {register4e, INSET_EXTRA} from '../env/envdefs4e.ts';\\nimport {INSET} from '../../v56/narrator/narrator56.ts';\\nregister4e(); Object.assign(INSET, INSET_EXTRA);");
s = once(s, '<SkyOverride on={skyDay} color={SKY} />', '<SkyOverride on={skyDay} color={SKY} />\\n        {skyDay && envRun?.key?.startsWith("flood_control_site") && <DustMotes frame={frame} />}');
s += \`
/** 4E site ambience: a few dust motes drifting low over the ground (deterministic per frame; decorative, never collide, smaller than 1 cm). */
function DustMotes({frame}: {frame: number}) {
  const t = frame / 30;
  return <>{Array.from({length: 36}, (_, i) => {const h = (n: number) => {const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x);};
    const x = (h(1) - .5) * 7 + Math.sin(t * (.2 + h(2) * .3) + i) * .25, y = .05 + ((h(3) * 1.2 + t * (.03 + h(4) * .05)) % 1.2), z = (h(5) - .5) * 4 - .3;
    return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[.008, 5, 4]} /><meshBasicMaterial color="#efe3c6" transparent opacity={.45 * (1 - y / 1.25)} depthWrite={false} /></mesh>;})}</>;
}
\`;
fs.mkdirSync(dst, { recursive: true });`],
  ["console.log('4D renderer derived from 4C (4C unchanged)');", "console.log('4E renderer derived from 4C (4C unchanged)');"],
]);
console.log('patched e2');
