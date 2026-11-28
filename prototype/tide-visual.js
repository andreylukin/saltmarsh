import * as THREE from "three";

// Visual only: the simulation remains responsible for tide timing and effects.
export function createTideVisual() {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const water = new THREE.MeshToonMaterial({ color: 0x397f8c, transparent: true, opacity: 0.72, depthWrite: false });
  const foam = new THREE.MeshToonMaterial({ color: 0xb5ddd0, transparent: true, opacity: 0.7, depthWrite: false });
  const edges = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(geometry, water);
    group.add(mesh);
    return mesh;
  });
  const lines = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(geometry, foam);
    group.add(mesh);
    return mesh;
  });
  let stage = 0;
  function place(mesh, x, y, z, width, height, depth) {
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
  }
  return {
    group,
    get stage() { return stage; },
    update(tide, now, reducedMotion = false) {
      const level = Math.max(0, Math.min(1, Number.isFinite(tide) ? tide : 0));
      stage = level >= 0.9 ? 3 : level >= 0.75 ? 2 : level >= 0.5 ? 1 : 0;
      const wave = reducedMotion ? 0 : Math.sin(now / 700) * 1.5;
      const edge = Math.max(1, 6 + level * 40 + [0, 7, 15, 25][stage] + wave);
      const height = 1.4 + stage * 0.65;
      water.color.setHex([0x397f8c, 0x337b8d, 0x2c6c83, 0x245774][stage]);
      place(edges[0], 240, height / 2, edge / 2, 480, height, edge);
      place(edges[1], 240, height / 2, 320 - edge / 2, 480, height, edge);
      place(edges[2], edge / 2, height / 2, 160, edge, height, 320);
      place(edges[3], 480 - edge / 2, height / 2, 160, edge, height, 320);
      const surface = height + 0.1;
      place(lines[0], 240, surface, edge, 480 - 2 * edge, 0.2, 1.2);
      place(lines[1], 240, surface, 320 - edge, 480 - 2 * edge, 0.2, 1.2);
      place(lines[2], edge, surface, 160, 1.2, 0.2, 320 - 2 * edge);
      place(lines[3], 480 - edge, surface, 160, 1.2, 0.2, 320 - 2 * edge);
    },
    dispose() {
      group.removeFromParent();
      geometry.dispose();
      water.dispose();
      foam.dispose();
    },
  };
}
