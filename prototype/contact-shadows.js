import * as THREE from "three";

// Soft, inexpensive contact shadows ground actors without a second scene render.
export function createContactShadows() {
  const segments = 32, positions = [0, 0, 0], colors = [0.02, 0.025, 0.03, 0.32], indices = [];
  for (let i = 0; i < segments; i++) {
    const angle = i * Math.PI * 2 / segments;
    positions.push(Math.cos(angle), Math.sin(angle), 0);
    colors.push(0.02, 0.025, 0.03, 0);
    indices.push(0, i + 1, (i + 1) % segments + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const group = new THREE.Group(), shadows = new Map();
  group.name = "actor contact shadows";
  function update(player, enemies) {
    const actors = [player, ...enemies];
    const visible = new Set(actors);
    for (const [actor, shadow] of shadows) if (!visible.has(actor)) { group.remove(shadow); shadows.delete(actor); }
    for (const actor of actors) {
      let shadow = shadows.get(actor);
      if (!shadow) {
        shadow = new THREE.Mesh(geometry, material); shadow.rotation.x = -Math.PI / 2;
        group.add(shadow); shadows.set(actor, shadow);
      }
      const radius = Math.max(7, actor.r || 7);
      shadow.position.set(actor.x, 0.5, actor.y);
      shadow.scale.set(radius * 1.8, radius * 1.15, 1);
    }
  }
  function dispose() { group.removeFromParent(); group.clear(); shadows.clear(); geometry.dispose(); material.dispose(); }
  return { group, update, dispose };
}
