import * as THREE from "three";

// Room props use a top-left rectangle; chests use a center point.
export function createFairPropVisual(prop) {
  const type = prop.name;
  if (!["stall", "barrel", "bench", "crate", "chest"].includes(type)) throw new Error(`Unknown fair prop: ${type}`);
  const group = new THREE.Group();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  const materials = [];
  const mat = (color) => { const m = new THREE.MeshToonMaterial({ color }); materials.push(m); return m; };
  const wood = mat(0x795439), dark = mat(0x473a34), light = mat(0xb48959);
  const pink = mat(0xd36c80), cream = mat(0xf2dcba), brass = mat(0xe1b85e);
  const add = (geometry, material, x, y, z, w, h, d, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
  };
  const w = type === "chest" ? 24 : prop.w;
  const d = type === "chest" ? 18 : prop.h;
  group.position.set(type === "chest" ? prop.x : prop.x + w / 2, 0, type === "chest" ? prop.y : prop.y + d / 2);
  let lid;
  if (type === "stall") {
    add(box, wood, 0, 7, 0, w, 14, d);
    add(box, light, 0, 15, 0, w, 2, d);
    for (const x of [-w / 2 + 2, w / 2 - 2]) for (const z of [-d / 2 + 2, d / 2 - 2]) {
      add(box, dark, x, 25, z, 2, 20, 2);
    }
    for (let i = 0; i < 6; i++) add(box, i % 2 ? cream : pink, -w / 2 + (i + 0.5) * w / 6, 36, 0, w / 6, 3, d);
  } else if (type === "barrel") {
    add(cylinder, wood, 0, 8, 0, w * 0.48, 16, d * 0.48);
    for (const y of [3, 13]) add(cylinder, dark, 0, y, 0, w * 0.5, 1.5, d * 0.5);
    add(cylinder, light, 0, 16.1, 0, w * 0.39, 0.3, d * 0.39);
  } else if (type === "bench") {
    add(box, wood, 0, 8, 0, w, 3, d);
    add(box, light, 0, 15, -d / 2 + 1, w, 10, 2);
    for (const x of [-w * 0.38, w * 0.38]) add(box, dark, x, 4, 0, 3, 8, d - 2);
  } else if (type === "crate") {
    add(box, light, 0, 10, 0, w, 20, d);
    for (const x of [-w / 2 + 2, w / 2 - 2]) add(box, wood, x, 10, d / 2 + 0.1, 3, 20, 0.5);
    for (const y of [3, 17]) add(box, wood, 0, y, d / 2 + 0.1, w, 2, 0.5);
  } else {
    add(box, wood, 0, 6, 0, w, 12, d);
    for (const x of [-w * 0.3, w * 0.3]) add(box, brass, x, 6, d / 2 + 0.1, 2, 12, 0.5);
    lid = new THREE.Group(); lid.position.set(0, 12, -d / 2); group.add(lid);
    add(box, pink, 0, 2, d / 2, w, 4, d, lid);
    add(box, brass, 0, 1, d + 0.2, 4, 4, 0.6, lid);
  }
  const update = (state) => { if (lid) lid.rotation.x = state.opened ? -1.2 : 0; };
  update(prop);
  return {
    group, update,
    dispose() { group.removeFromParent(); box.dispose(); cylinder.dispose(); materials.forEach((item) => item.dispose()); },
  };
}
