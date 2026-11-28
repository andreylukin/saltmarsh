import * as THREE from "three";

// Uses the simulation's active swing and enemy flash timers; it does not
// produce hits, alter materials on actors, or change game state.
export function createCombatEffects() {
  const group = new THREE.Group();
  const arcGeometry = new THREE.RingGeometry(22, 31, 24, 1, -Math.PI * 0.8, Math.PI * 0.6);
  arcGeometry.rotateX(-Math.PI / 2);
  const ringGeometry = new THREE.RingGeometry(0.9, 1.12, 24);
  ringGeometry.rotateX(-Math.PI / 2);
  const light = new THREE.MeshBasicMaterial({ color: 0xffe4a1, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const heavy = new THREE.MeshBasicMaterial({ color: 0xffa65e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  const arc = new THREE.Mesh(arcGeometry, light);
  arc.visible = false;
  group.add(arc);
  const contacts = new Map();
  return {
    group,
    update(state, now, reducedMotion = false) {
      const player = state.p;
      arc.visible = player.swing > 0;
      if (arc.visible) {
        const isHeavy = Boolean(player.attack?.heavy);
        arc.material = isHeavy ? heavy : light;
        arc.position.set(player.x, 2.5, player.y);
        arc.rotation.y = Math.atan2(player.fx, player.fy);
        arc.scale.setScalar(isHeavy ? 1.2 : 1);
      }
      const visible = new Set();
      for (const enemy of state.enemies) {
        if (!(enemy.flash > 0)) continue;
        visible.add(enemy);
        let ring = contacts.get(enemy);
        if (!ring) {
          ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
          contacts.set(enemy, ring); group.add(ring);
        }
        ring.position.set(enemy.x, 3, enemy.y);
        const scale = enemy.r * (reducedMotion ? 1 : 1 + (0.12 - Math.min(0.12, enemy.flash)) * 2);
        ring.scale.setScalar(scale);
        ring.material.color.setHex(reducedMotion ? 0xffd36b : enemy.flash > 0.085 ? 0xffffff : 0xff695f);
      }
      for (const [enemy, ring] of contacts) {
        if (!visible.has(enemy)) { group.remove(ring); ring.material.dispose(); contacts.delete(enemy); }
      }
    },
    dispose() {
      group.removeFromParent();
      contacts.forEach((ring) => ring.material.dispose());
      contacts.clear();
      arcGeometry.dispose(); ringGeometry.dispose(); light.dispose(); heavy.dispose();
    },
  };
}
