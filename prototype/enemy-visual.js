import * as THREE from "three";

// Visuals are centered on the simulation position and scaled to its collision radius.
export function createEnemyVisual(type) {
  if (!["crab", "gull", "floss", "boss"].includes(type)) throw new Error(`Unknown enemy: ${type}`);
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const geometries = [new THREE.SphereGeometry(1, 12, 8), new THREE.BoxGeometry(1, 1, 1), new THREE.ConeGeometry(1, 1, 8)];
  const materials = [];
  const mat = (color, emissive = 0) => {
    const m = new THREE.MeshToonMaterial({ color, emissive, emissiveIntensity: 0.5 });
    materials.push(m);
    return m;
  };
  const dark = mat(0x1f2630), white = mat(0xf7f1df), gold = mat(0xffd36b, 0xff8b24);
  const red = mat(0xd35d46), pink = mat(0xf295ba), blue = mat(0x6d92a6), cream = mat(0xe5cfaa);
  const add = (shape, material, x, y, z, sx, sy, sz, parent = body) => {
    const mesh = new THREE.Mesh(geometries[shape], material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  };
  const eyes = (y, z, distance = 0.3) => {
    for (const side of [-1, 1]) {
      add(0, white, side * distance, y, z, 0.16, 0.16, 0.12);
      add(0, dark, side * distance, y, z + 0.1, 0.07, 0.08, 0.05);
    }
  };
  const animated = [];
  let shell;
  if (type === "crab" || type === "boss") {
    add(0, red, 0, 0.52, 0, 0.85, 0.45, 0.68);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const leg = add(1, red, side * (0.76 + i * 0.03), 0.25, (i - 1) * 0.34, 0.75, 0.13, 0.13);
        leg.rotation.z = side * 0.25; animated.push(leg);
      }
      add(0, red, side * 0.95, 0.55, 0.42, 0.34, 0.25, 0.3);
    }
    eyes(0.86, 0.48);
    if (type === "boss") {
      // Big Tilly carries a teacup ride: a pale cup with a contrasting rim.
      shell = new THREE.Group(); body.add(shell);
      add(0, cream, 0, 1.02, -0.18, 0.76, 0.7, 0.65, shell);
      add(0, blue, 0, 1.55, -0.18, 0.8, 0.13, 0.69, shell);
      const handle = add(0, cream, 0.77, 1.12, -0.18, 0.34, 0.4, 0.14, shell);
      handle.rotation.z = -0.2;
    }
  } else if (type === "gull") {
    add(0, white, 0, 1.2, 0, 0.46, 0.38, 0.7);
    add(0, white, 0, 1.45, 0.55, 0.32, 0.32, 0.32);
    const beak = add(2, gold, 0, 1.4, 0.94, 0.13, 0.42, 0.13);
    beak.rotation.x = Math.PI / 2;
    eyes(1.54, 0.78, 0.18);
    for (const side of [-1, 1]) animated.push(add(0, blue, side * 0.7, 1.27, 0, 0.75, 0.1, 0.3));
  } else {
    add(0, pink, 0, 0.85, 0, 0.72, 0.82, 0.67);
    for (const [x, y, z] of [[-0.45, 1.2, 0], [0.42, 1.3, -0.12], [0, 1.56, 0.08]]) {
      add(0, pink, x, y, z, 0.42, 0.4, 0.4);
    }
    eyes(1.02, 0.59, 0.24);
  }
  const warning = new THREE.Group();
  add(1, gold, 0, 2.45, 0, 0.16, 0.53, 0.16, warning);
  add(0, gold, 0, 2.04, 0, 0.11, 0.11, 0.11, warning);
  group.add(warning);
  warning.visible = false;

  return {
    group,
    update(enemy, now, reducedMotion = false) {
      group.position.set(enemy.x, 0, enemy.y);
      group.scale.setScalar(enemy.r);
      if (shell) shell.visible = enemy.phase !== 2;
      if (Number.isFinite(enemy.lx) && Number.isFinite(enemy.ly) && (enemy.lx || enemy.ly)) {
        body.rotation.y = Math.atan2(enemy.lx, enemy.ly);
      }
      const winding = enemy.st === "wind" || enemy.st === "spray";
      warning.visible = winding;
      const beat = reducedMotion ? 0 : Math.sin(now / 100);
      body.scale.setScalar(winding ? 1.08 + 0.06 * beat : 1);
      if (type === "gull") {
        body.position.y = reducedMotion ? 0 : Math.sin(now / 240) * 0.12;
        animated.forEach((wing, i) => { wing.rotation.z = (i ? -1 : 1) * (0.2 + (reducedMotion ? 0 : 0.3 * Math.sin(now / 100))); });
      } else if (type === "floss") body.position.y = reducedMotion ? 0 : Math.sin(now / 300) * 0.1;
      else animated.forEach((leg, i) => { leg.rotation.x = reducedMotion ? 0 : Math.sin(now / 140 + i) * 0.18; });
    },
    dispose() {
      group.removeFromParent();
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
    },
  };
}
