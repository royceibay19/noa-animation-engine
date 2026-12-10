'use strict';
// Derives v58-phase4c/render/ScenePreview.tsx from the 4B renderer (4B untouched): frame-indexed camera (story.cam4c), the 4C props, fx and
// restrained lighting come from the story. Re-run after changing the 4B/3C.2 renderer.
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dst = path.join(root, 'v58-phase4c/render');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Unexpected source: ' + a.slice(0, 80)); return s.replace(a, b); };
let s = fs.readFileSync(path.join(root, 'v58-phase4b/render/ScenePreview.tsx'), 'utf8');
s = once(s, "import {Prop4B} from './props4b';", "import {Prop4B} from './props4c';");
s = once(s, "import {Fx4B} from './fx4b';", "import {Fx4B} from './fx4c';");
s = once(s, "const cam: Cam = plan58 ? cameraAt58(plan58, st.u) : st.cam;",
  "const t4c = (story as any).cam4c?.[shot.id];\n  const cam: Cam = t4c ? camAt4c(t4c, frame) : plan58 ? cameraAt58(plan58, st.u) : st.cam;");
s += `
/** Phase 4C: explicit per-frame camera (position, look-at, focal length) - the same array the QC verified. */
function camAt4c(t: {from: number; c: number[][]}, frame: number): Cam {
  const a = t.c[Math.max(0, Math.min(t.c.length - 1, frame - t.from))];
  return {pos: [a[0], a[1], a[2]], look: [a[3], a[4], a[5]], fov: a[6]} as Cam;
}
`;
fs.mkdirSync(dst, { recursive: true });
fs.writeFileSync(path.join(dst, 'ScenePreview.tsx'), s);
fs.copyFileSync(path.join(root, 'v58-phase4b/render/index.tsx'), path.join(dst, 'index.tsx'));
console.log('4C renderer derived from 4B');
