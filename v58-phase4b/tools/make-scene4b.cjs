'use strict';
// Derives v58-phase4b/render/ScenePreview.tsx from the Phase 3C.2 renderer (3C.2 itself untouched): adds the 4A/4B props, the 2D effect
// layer and keeps the per-shot camera plan + insert-set fallback.
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dst = path.join(root, 'v58-phase4b/render');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Unexpected source: ' + a.slice(0, 70)); return s.replace(a, b); };
let s = fs.readFileSync(path.join(root, 'v58-phase3c2/render/ScenePreview.tsx'), 'utf8');
// paths: 3C.2 files sit at v58-phase3c2/render, ours at v58-phase4b/render (same depth) -> relative imports stay valid
s = once(s, "      default: return <Placeholder key={v.id} p={p} label={v.id} />;",
  "      default: {const x = Prop4B({v: v as never, p, f, ve: (k: string, d: number) => valueAt(run.visualEvents, v.id, k, f, d)}); return x ? <React.Fragment key={v.id}>{x}</React.Fragment> : <Placeholder key={v.id} p={p} label={v.id} />;}");
s = once(s, "import {FOV} from '../../m6/rig/camera.ts';", "import {FOV} from '../../m6/rig/camera.ts';\nimport {Prop4B} from './props4b';\nimport {Fx4B} from './fx4b';");
s = once(s, "    {overlays && ovLocal >= 0 &&", "    {(story as any).fx4b?.[shot.id] && <Fx4B items={(story as any).fx4b[shot.id]} local={local} len={shot.endFrame - shot.startFrame} />}\n    {overlays && ovLocal >= 0 &&");
s = s.replace('../rig/camera58.ts', '../../v58-phase3c2/rig/camera58.ts');   // shared with 3C.2 (kept, not copied)
s = once(s, "case 'mind_space': return <MindSpace />;", "case 'mind_space': return <><MindSpace /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.02, 0]}><circleGeometry args={[60, 40]} /><meshBasicMaterial color=\"#1c2034\" /></mesh></>;");
fs.mkdirSync(dst, { recursive: true });
fs.writeFileSync(path.join(dst, 'ScenePreview.tsx'), s);
fs.copyFileSync(path.join(root, 'v58-phase3c2/render/index.tsx'), path.join(dst, 'index.tsx'));
console.log('4B renderer derived from 3C.2');
