const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 70)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
// necessities orbit the SIDES of the head (never across the face), vertical ellipse alternating sides
patch('v58-phase4b/render/props4b.tsx', [["position={[Math.cos(a) * R, Math.sin(t * 1.3 + i) * .06 + (i % 2 ? .22 : -.18), -Math.abs(Math.sin(a)) * R * .6 - .25]} scale={sc}>",
  "position={[(Math.cos(a) >= 0 ? 1 : -1) * (.5 + .45 * Math.abs(Math.cos(a))) * R, Math.sin(a) * .5 * R + .05, .12]} scale={sc}>"]]);
patch('v58-phase4b/tools/compile4b.mjs', [
  // B12-style scarcity: brighter lighting and a looser vignette so the orbiting needs read
  ["env, camera: {size: 'MS', move: {kind: 'push-in', amt: .1}}, lighting: 'dramatic', noRestage: true,\n      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad'], [.6, 'fear']]", "env, camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'cool', noRestage: true,\n      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']]"],
  ["fx: [{type: 'vignette', from: .8, to: .38}]", "fx: [{type: 'vignette', from: .95, to: .6}]"],
  // seated budgeting: chair at the table END (production 'left' mark), slab not between camera and Lito
  ["const env = 'home', [bx, bz] = mark(ENVKEY.home, 'background');\n    return {   // calm", "const env = 'home', bx = -1.05, bz = -.3;\n    return {   // calm"],
  ["mk('look', .05, .35, {target: [bx - .2, .8, -.4]}), mk('tap', .4, .9, {target: [bx + .38, .83, -.62], hand: 'R', count: 4})", "mk('look', .05, .35, {target: [-.3, .8, -.35]}), mk('tap', .4, .9, {target: [-.62, .85, -.3], hand: 'R', count: 4})"],
  ["props: [{id: 'book', kind: 'paper', rest: [bx + .38, .8, -.62]}, {id: 'piles', kind: 'paper', rest: [bx - .3, .78, -.45]}],", "props: [{id: 'book', kind: 'paper', rest: [-.62, .8, -.3]}, {id: 'piles', kind: 'paper', rest: [-.2, .78, -.4]}],"],
  ["const env = 'home', [bx, bz] = mark(ENVKEY.home, 'background');\n    return {\n      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true,\n      actors: [{id: 'lito', x: bx - .35, z: bz,", "const env = 'home', bx = -1.05, bz = -.3;\n    return {\n      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true,\n      actors: [{id: 'lito', x: bx, z: bz,"],
  ["mk('look', .05, .9, {target: [bx + .3, .95, -.45]})", "mk('look', .05, .9, {target: [-.3, .95, -.35]})"],
  ["props: [{id: 'scale', kind: 'paper', rest: [bx + .35, .78, -.45]}]", "props: [{id: 'scale', kind: 'paper', rest: [-.3, .78, -.35]}]"]]);
console.log('patched2');
