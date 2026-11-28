import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createEnemyVisual } from '../prototype/enemy-visual.js';

const scene = new THREE.Scene();
const silhouettes = [];
for (const type of ['crab', 'gull', 'floss', 'boss']) {
  const visual = createEnemyVisual(type);
  scene.add(visual.group);
  visual.update({ x: 100, y: 200, r: 10, st: 'wind', lx: 1, ly: 0 }, 100);
  assert.deepEqual(visual.group.position.toArray(), [100, 0, 200]);
  assert.equal(visual.group.scale.x, 10);
  assert.equal(visual.group.children[1].visible, true);
  assert.equal(visual.group.children[0].rotation.y, Math.PI / 2);
  silhouettes.push(visual.group.children[0].children.length);
  visual.update({ x: 10, y: 20, r: 12, st: 'walk' }, 200);
  assert.equal(visual.group.children[1].visible, false);
  visual.dispose();
  assert.equal(scene.children.length, 0);
}
assert.equal(new Set(silhouettes).size, 4);
assert.throws(() => createEnemyVisual('unknown'), /Unknown enemy/);
console.log('Enemy silhouettes, warnings, positioning and disposal verified.');
