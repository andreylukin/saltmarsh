import * as THREE from "three";

// 480 × 320 ground plane, matching the dive view. The open south wall lets a
// three-quarter camera see inside; positions are provided for future gameplay.
export function createShopScene() {
  const group = new THREE.Group();
  const geometries = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(1, 1, 1, 12)];
  const materials = [];
  const mat = (color, emissive = 0) => {
    const value = new THREE.MeshToonMaterial({ color, emissive, emissiveIntensity: 0.35 });
    materials.push(value); return value;
  };
  const floor = mat(0xa47c56), wall = mat(0xe4d3af), trim = mat(0x536c69);
  const wood = mat(0x7b5139), paleWood = mat(0xc2935d), brass = mat(0xd9ad52);
  const glass = mat(0x80b9bc, 0x467c86), paper = mat(0xf1e4c6);
  const box = (material, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(geometries[0], material);
    mesh.position.set(x, y, z); mesh.scale.set(w, h, d); group.add(mesh); return mesh;
  };
  const round = (material, x, y, z, r, h) => {
    const mesh = new THREE.Mesh(geometries[1], material);
    mesh.position.set(x, y, z); mesh.scale.set(r, h, r); group.add(mesh); return mesh;
  };
  box(floor, 240, -2, 160, 480, 4, 320);
  for (let z = 8; z < 320; z += 16) box(wood, 240, 0.1, z, 480, 0.2, 0.5);
  box(wall, 240, 43, 4, 480, 86, 8);
  box(wall, 4, 43, 160, 8, 86, 320);
  box(wall, 476, 43, 160, 8, 86, 320);
  box(trim, 240, 5, 9, 464, 10, 3);
  box(trim, 9, 5, 160, 3, 10, 304);
  box(trim, 471, 5, 160, 3, 10, 304);
  // Sea-facing window and a door indicated in the far wall.
  box(trim, 105, 52, 9, 90, 44, 3);
  box(glass, 105, 52, 11, 82, 36, 2);
  box(trim, 105, 52, 13, 3, 36, 2);
  box(trim, 105, 52, 13, 82, 3, 2);
  box(wood, 400, 36, 9, 44, 72, 4);
  box(glass, 400, 49, 12, 34, 30, 1);
  round(brass, 413, 34, 13, 2, 3);
  // Three shelves at the back, with restrained props that leave the aisle open.
  for (const y of [19, 38, 57]) {
    box(wood, 250, y, 17, 140, 3, 17);
    for (const x of [195, 225, 255, 285, 315]) box(y === 38 ? paper : glass, x, y + 6, 17, 9, 10, 7);
  }
  // Counter and brass till, kept at the side of the open circulation area.
  box(wood, 240, 17, 48, 80, 34, 40);
  box(paleWood, 240, 35, 48, 84, 3, 44);
  box(brass, 240, 40, 48, 25, 8, 18);
  box(trim, 240, 45, 44, 17, 2, 7);
  const pedestals = [
    { x: 150, z: 132 }, { x: 330, z: 132 }, { x: 150, z: 216 }, { x: 330, z: 216 },
  ];
  for (const { x, z } of pedestals) {
    round(wood, x, 11, z, 13, 22);
    round(paleWood, x, 23, z, 17, 3);
  }
  group.add(new THREE.HemisphereLight(0xffe6be, 0x596369, 1.5));
  const sunlight = new THREE.DirectionalLight(0xffd89a, 1.4);
  sunlight.position.set(80, 220, 120); group.add(sunlight);
  const lamp = new THREE.PointLight(0xffbd67, 35, 300);
  lamp.position.set(250, 75, 140); group.add(lamp);
  return {
    group,
    pedestals,
    counter: { x: 240, z: 48 },
    entrance: { x: 240, z: 272 },
    dispose() {
      group.removeFromParent();
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
    },
  };
}
