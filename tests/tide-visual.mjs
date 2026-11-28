import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTideVisual } from '../prototype/tide-visual.js';

const scene = new THREE.Scene();
const tide = createTideVisual();
scene.add(tide.group);
let previousWidth = 0;
for (const [level, stage] of [[0, 0], [0.499, 0], [0.5, 1], [0.75, 2], [0.9, 3], [1, 3]]) {
  tide.update(level, 0, true);
  assert.equal(tide.stage, stage);
  const width = tide.group.children[0].scale.z;
  assert.ok(width > previousWidth);
  previousWidth = width;
}
tide.update(0.6, 0, true);
const still = tide.group.children[0].scale.z;
tide.update(0.6, 1100, true);
assert.equal(tide.group.children[0].scale.z, still);
tide.update(0.6, 1100, false);
assert.notEqual(tide.group.children[0].scale.z, still);
tide.dispose();
assert.equal(scene.children.length, 0);
console.log('Tide thresholds, reduced motion and disposal verified.');
