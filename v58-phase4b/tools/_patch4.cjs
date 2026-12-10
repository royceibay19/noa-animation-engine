const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 70)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
patch('v58-phase4b/render/props4b.tsx', [["position={[(Math.cos(a) >= 0 ? 1 : -1) * (.5 + .45 * Math.abs(Math.cos(a))) * R, Math.sin(a) * .5 * R + .05, .12]} scale={sc}>",
  "position={[(Math.cos(a) >= 0 ? 1 : -1) * (.4 + .17 * Math.abs(Math.cos(a))), Math.sin(a) * .42 * R + .05, .12]} scale={sc}>"]]);
patch('v58-phase4b/tools/compile4b.mjs', [["env, camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'cool', noRestage: true,\n      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']]", "env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', noRestage: true,\n      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']]"],
  ["fx: [{type: 'vignette', from: .95, to: .6}]", "fx: [{type: 'vignette', from: 1.0, to: .78}]"],
  ["ve: [{prop: 'orbit', key: 'close', u: 0, to: 0, ramp: .01}, {prop: 'orbit', key: 'close', u: .1, to: 1, ramp: .8}]", "ve: [{prop: 'orbit', key: 'close', u: 0, to: .3, ramp: .01}, {prop: 'orbit', key: 'close', u: .1, to: 1, ramp: .8}]"]]);
console.log('patched4');
