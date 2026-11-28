import * as THREE from "three";

// Provisional silhouette adjustment to the existing CC0 rig. This changes only
// a cloned head mesh, leaving bones, animation clips and source files intact.
export function refineSalvagerProportions(model) {
  let changed = 0;
  model.traverse((mesh) => {
    if (["1H_Crossbow", "2H_Crossbow", "Throwable"].includes(mesh.name)) mesh.visible = false;
    if (!mesh.isSkinnedMesh || !/^Rogue_Head(?:_|$)/.test(mesh.name) || !mesh.geometry?.attributes.position) return;
    const geometry = mesh.geometry.clone();
    const source = geometry.getAttribute("position");
    const values = new Float32Array(source.count * 3);
    let minY = Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < source.count; i++) {
      minX = Math.min(minX, source.getX(i)); maxX = Math.max(maxX, source.getX(i));
      minY = Math.min(minY, source.getY(i));
      minZ = Math.min(minZ, source.getZ(i)); maxZ = Math.max(maxZ, source.getZ(i));
    }
    const centerX = (minX + maxX) / 2, centerZ = (minZ + maxZ) / 2;
    for (let i = 0; i < source.count; i++) {
      values[i * 3] = centerX + (source.getX(i) - centerX) * 0.8;
      values[i * 3 + 1] = minY + (source.getY(i) - minY) * 0.87;
      values[i * 3 + 2] = centerZ + (source.getZ(i) - centerZ) * 0.8;
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(values, 3));
    geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    mesh.geometry = geometry; changed++;
  });
  return changed;
}
