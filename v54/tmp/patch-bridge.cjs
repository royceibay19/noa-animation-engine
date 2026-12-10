const fs = require('fs'); let s = fs.readFileSync('v54/env/families.ts', 'utf8');
const rep = (a, b) => {if (!s.includes(a)) throw Error('missing ' + a.slice(0, 70)); s = s.replace(a, b);};
// shared site builder with / without the unfinished wall in the foreground
rep(`  build(L, R, c) {
    L.box([0, -.02, 2], [40, .04, 12], '#7e705a', {shadow: false});
    L.box([0, .01, -5.2], [40, .04, 5], '#4a6e76', {shadow: false}); L.module('river');
    concreteWall(L, R, -.6, -1.9, 6.4, 1.3, .45);
    concreteWall(L, R, 5.6, -2.0, 4, 1.3, .2);`, `  build(L, R, c) {siteBase(L, R, c, true);}};
function siteBase(L: Layout, R: Rand, c: EnvCtx, wall: boolean) {
    L.box([0, -.02, 2], [40, .04, 12], '#7e705a', {shadow: false});
    L.box([0, .01, -5.2], [40, .04, 5], '#4a6e76', {shadow: false}); L.module('river');
    if (wall) {concreteWall(L, R, -.6, -1.9, 6.4, 1.3, .45); concreteWall(L, R, 5.6, -2.0, 4, 1.3, .2);}
    else {L.box([0, .12, -2.4], [40, .28, .9], '#6d6450', {r: [.25, 0, 0]}); for (let i = 0; i < 16; i++) L.sph([(i - 8) * .7 + R.range(-.1, .1), .12, -2.5 + R.range(-.2, .2)], R.range(.1, .2), R.pick(['#8a8579', '#77736a']), {shadow: false});}`);
rep(`    L.lanes.push({name: 'embankment-road', pts: [[-10, 0, -10.6], [10, 0, -10.6]], width: 1.6}); road(L, -11, 11, -11.4, -9.8);
    L.paths.push({name: 'site-path', pts: [[-2.5, 0, -.9], [3.0, 0, -.9]], width: .5});
  }};`, `    L.lanes.push({name: 'embankment-road', pts: [[-10, 0, -10.6], [10, 0, -10.6]], width: 1.6}); road(L, -11, 11, -11.4, -9.8);
    L.paths.push({name: 'site-path', pts: [[-2.5, 0, -.9], [3.0, 0, -.9]], width: .5});
}
const floodControl: Family = {...floodControlBase};`);
rep(`const floodControl: Family = {key: 'flood_control_site/default',`, `const floodControlBase: Family = {key: 'flood_control_site/default',`);
// bridge variant: open riverbank (no wall in front), piers + unfinished deck in clear view across the river
rep(`  build(L, R, c) {
    floodControl.build(L, R, c);
    for (let i = 0; i < 4; i++) {const x = -3 + i * 2.2;`, `  build(L, R, c) {
    siteBase(L, R, c, false);
    for (let i = 0; i < 4; i++) {const x = -3 + i * 2.2;`);
fs.writeFileSync('v54/env/families.ts', s); console.log('ok');
