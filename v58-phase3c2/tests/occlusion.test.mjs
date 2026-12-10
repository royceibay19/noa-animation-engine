// Phase 3C.2 regression tests: node --test --experimental-strip-types v58-phase3c2/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
const {segmentHitsBox, pointVisibility, OCCLUDERS} = await import('../rig/occlusion.ts');
const {cameraAt58} = await import('../rig/camera58.ts');
const table = OCCLUDERS.family_kitchen.find(b => b.name === 'table-top');
test('segment passing through the table top is a hit, one passing over it is not', () => {
  assert.ok(segmentHitsBox([0, .95, .87], [0, .54, -.98], table) !== null);   // MCU camera: ray crosses the slab
  assert.equal(segmentHitsBox([0, .95, 1.9], [0, .54, -.98], table), null);   // MS camera: ray passes UNDER the slab (table is a slab on legs)
  assert.equal(segmentHitsBox([0, 2.5, 2], [0, 1.2, -.98], table), null);
});
test('ROOT CAUSE regression: close eye-level (MCU) camera cannot see the hands of a standing actor behind the kitchen table', () => {
  const cam = {pos: [0, .95, .87], look: [0, .95, -.98], fov: 40};
  const v = pointVisibility(cam, [0, .54, -.98], 'family_kitchen');
  assert.ok(v.visible < .5 && v.blockedBy === 'table-top');
});
test('same hand is visible once the actor stands on the camera side of the table', () => {
  const cam = {pos: [0, .93, 2.7], look: [0, .93, .72], fov: 40};
  assert.equal(pointVisibility(cam, [0, .54, .72], 'family_kitchen').visible, 1);
});
test('unknown sets have no occluders (no false blocks)', () => {
  assert.equal(pointVisibility({pos: [0, 1, 3], look: [0, 1, 0], fov: 40}, [0, .5, 0], 'none').visible, 1);
});
test('static camera plan returns the same camera at every progress value', () => {
  const c = {pos: [1, 2, 3], look: [0, 1, 0], fov: 40};
  assert.deepEqual(cameraAt58({from: c, to: c}, .37), c);
});
