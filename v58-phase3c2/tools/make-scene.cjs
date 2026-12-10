'use strict';
// Derives v58-phase3c2/render/ScenePreview.tsx from the Phase 3C.1 preview renderer (3C.1 itself is not touched):
//  - the hard-wired wallet camera / empty insert set is replaced by the per-shot camera plan (story.cam58) and an insert set
//    that is used ONLY for shots the planner could not clear (story.insert58).
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), src = path.join(root, 'v58-phase3c1/render'), dst = path.join(root, 'v58-phase3c2/render');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Unexpected source: ' + a.slice(0, 60)); return s.replace(a, b); };
let scene = fs.readFileSync(path.join(src, 'ScenePreview.tsx'), 'utf8');
scene = once(scene, "const walletShot = run.visuals.some(v => v.visual === 'wallet58');\n  const cam: Cam = walletShot ? {...st.cam,pos:[0,1.22,2.05],look:[0,.78,-.98],fov:35} : st.cam;",
  "const plan58 = (story as any).cam58?.[shot.id], walletShot = !!(story as any).insert58?.includes(shot.id);\n  const cam: Cam = plan58 ? cameraAt58(plan58, st.u) : st.cam;");
scene = once(scene, "import {FOV} from '../../m6/rig/camera.ts';", "import {FOV} from '../../m6/rig/camera.ts';\nimport {cameraAt58} from '../rig/camera58.ts';");
fs.mkdirSync(dst, {recursive: true});
fs.writeFileSync(path.join(dst, 'ScenePreview.tsx'), scene);
fs.copyFileSync(path.join(root, 'v58-phase3c1/render/index.tsx'), path.join(dst, 'index.tsx'));
console.log('3C.2 renderer derived from 3C.1 (3C.1 unchanged).');
