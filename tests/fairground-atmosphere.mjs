import assert from "node:assert/strict";
import * as THREE from "three";
import { createFairground } from "../prototype/fairground.js";

const first = createFairground();
const second = createFairground();
const patches = first.group.getObjectByName("weathered deck damp patches");
const other = second.group.getObjectByName("weathered deck damp patches");
assert.equal(patches.count, 8);
assert.equal(patches.material.type, "MeshStandardMaterial");
assert.equal(patches.material.depthWrite, false);
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3();
for (let index = 0; index < patches.count; index++) {
  patches.getMatrixAt(index, matrix);
  matrix.decompose(position, rotation, scale);
  assert.ok(position.x > 0 && position.x < 480 && position.z > 0 && position.z < 320);
  assert.ok(Math.abs(position.y - 0.36) < 0.0001);
  const comparison = new THREE.Matrix4(); other.getMatrixAt(index, comparison);
  assert.deepEqual(matrix.elements, comparison.elements, "decoration placement must be deterministic");
}
let disposedGeometry = false, disposedMaterial = false;
patches.geometry.addEventListener("dispose", () => { disposedGeometry = true; });
patches.material.addEventListener("dispose", () => { disposedMaterial = true; });
first.dispose(); second.dispose();
assert.ok(disposedGeometry && disposedMaterial, "decoration resources are released");
console.log("Fair damp patches, stable placement and disposal verified.");
