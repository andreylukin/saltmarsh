import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFairPropVisual } from '../prototype/fair-props.js';

const scene = new THREE.Scene();
for (const name of ['stall', 'barrel', 'bench', 'crate']) {
  const visual = createFairPropVisual({ name, x: 10, y: 20, w: 48, h: 22 });
  scene.add(visual.group);
  assert.deepEqual(visual.group.position.toArray(), [34, 0, 31]);
  assert.ok(visual.group.children.length > 1);
  visual.dispose();
  assert.equal(scene.children.length, 0);
}
const chest = createFairPropVisual({ name: 'chest', x: 100, y: 120, opened: false });
scene.add(chest.group);
assert.deepEqual(chest.group.position.toArray(), [100, 0, 120]);
const lid = chest.group.children.at(-1);
assert.equal(lid.rotation.x, 0);
chest.update({ opened: true });
assert.equal(lid.rotation.x, -1.2);
chest.update({ opened: false });
assert.equal(lid.rotation.x, 0);
chest.dispose();
assert.equal(scene.children.length, 0);
assert.throws(() => createFairPropVisual({ name: 'unknown' }), /Unknown fair prop/);
console.log('Fair prop positioning, chest state and disposal verified.');
