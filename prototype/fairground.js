import * as THREE from "three";

// The dive simulation uses a 480 by 320 plane, with its vertical axis mapped to z.
// Decorations stay outside the play area; the floor sits just above the base plane.
export function createFairground() {
  const group = new THREE.Group();
  const geometries = [];
  const materials = [];
  const geometry = (value) => { geometries.push(value); return value; };
  const material = (options) => {
    const value = new THREE.MeshStandardMaterial({ roughness: 0.92, ...options });
    materials.push(value);
    return value;
  };
  const plankGeometry = geometry(new THREE.BoxGeometry(1, 1, 1));
  const plankColors = [0x584b40, 0x625347, 0x6b594a, 0x51483f];
  const plankMaterials = plankColors.map((color) => material({ color }));
  const planks = plankMaterials.map((mat) => {
    const mesh = new THREE.InstancedMesh(plankGeometry, mat, 60);
    group.add(mesh);
    return mesh;
  });
  const counts = [0, 0, 0, 0];
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  for (let row = 0; row < 20; row++) {
    // Alternating half-planks break up straight seams without affecting movement.
    for (let column = 0; column < 9; column++) {
      const left = Math.max(0, column * 60 - (row % 2) * 30);
      const right = Math.min(480, (column + 1) * 60 - (row % 2) * 30);
      if (right <= left) continue;
      const variant = (row * 7 + column * 3) % planks.length;
      position.set((left + right) / 2, 0.15, row * 16 + 8);
      scale.set(right - left - 0.7, 0.3, 15.2);
      matrix.compose(position, rotation, scale);
      planks[variant].setMatrixAt(counts[variant]++, matrix);
    }
  }
  planks.forEach((mesh, index) => { mesh.count = counts[index]; mesh.instanceMatrix.needsUpdate = true; });

  // Low-contrast wet patches catch the cold fill light without suggesting
  // collision, loot or a hazard. They sit above both the plank and lookdev floor.
  const puddleGeometry = geometry(new THREE.CircleGeometry(1, 20));
  const puddleMaterial = material({ color: 0x344651, roughness: 0.28, metalness: 0.08, transparent: true, opacity: 0.22, depthWrite: false });
  const puddles = new THREE.InstancedMesh(puddleGeometry, puddleMaterial, 8);
  puddles.name = "weathered deck damp patches";
  const puddleRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const patchLayout = [[40, 44, 22, 9], [128, 35, 15, 6], [353, 48, 27, 7], [435, 85, 19, 8], [49, 222, 16, 6], [120, 270, 24, 7], [359, 254, 20, 6], [438, 220, 17, 8]];
  patchLayout.forEach(([x, z, width, depth], index) => {
    position.set(x, 0.36, z); scale.set(width, depth, 1);
    matrix.compose(position, puddleRotation, scale); puddles.setMatrixAt(index, matrix);
  });
  puddles.instanceMatrix.needsUpdate = true;
  group.add(puddles);

  const timber = material({ color: 0x493a31 });
  const cable = material({ color: 0x272a30 });
  const post = (x, z) => {
    const mesh = new THREE.Mesh(plankGeometry, timber);
    mesh.position.set(x, 21, z);
    mesh.scale.set(4, 42, 4);
    group.add(mesh);
  };
  for (const x of [-8, 488]) for (const z of [-8, 328]) post(x, z);
  const rail = new THREE.Mesh(plankGeometry, cable);
  rail.position.set(240, 40, -8);
  rail.scale.set(496, 1, 1);
  group.add(rail);

  const bulbGeometry = geometry(new THREE.SphereGeometry(2.2, 8, 6));
  const bulbColors = [0xe0b67b, 0xc99c6e, 0xe2c799, 0xb1b8aa];
  bulbColors.forEach((color, index) => {
    const mesh = new THREE.InstancedMesh(bulbGeometry, material({ color, emissive: color, emissiveIntensity: 0.55 }), 8);
    for (let bulb = 0; bulb < 8; bulb++) {
      const x = 16 + (bulb * 4 + index) * 14.4;
      const y = 38 - 4 * Math.sin(Math.PI * x / 480);
      matrix.makeTranslation(x, y, -8);
      mesh.setMatrixAt(bulb, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  });

  return {
    group,
    dispose() {
      group.removeFromParent();
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
    },
  };
}
