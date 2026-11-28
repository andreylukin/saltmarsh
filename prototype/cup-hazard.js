import * as THREE from "three";

export function createCupHazard() {
  const group = new THREE.Group();
  const spinning = new THREE.Group(); group.add(spinning);
  const cupGeometry = new THREE.CylinderGeometry(22, 16, 24, 12, 1, false);
  const rimGeometry = new THREE.TorusGeometry(21, 2.5, 6, 16);
  const handleGeometry = new THREE.TorusGeometry(8, 2.5, 6, 12);
  const leverGeometry = new THREE.BoxGeometry(3, 14, 3);
  const cream = new THREE.MeshToonMaterial({ color: 0xe5cfaa });
  const blue = new THREE.MeshToonMaterial({ color: 0x6d92a6 });
  const leverMaterial = new THREE.MeshToonMaterial({ color: 0xe2b853 });
  const cup = new THREE.Mesh(cupGeometry, cream); cup.position.y = 13; spinning.add(cup);
  const rim = new THREE.Mesh(rimGeometry, blue); rim.rotation.x = Math.PI / 2; rim.position.y = 25; spinning.add(rim);
  const handle = new THREE.Mesh(handleGeometry, cream); handle.position.set(21, 14, 0); spinning.add(handle);
  const lever = new THREE.Mesh(leverGeometry, leverMaterial); lever.rotation.x = -0.55; group.add(lever);
  group.visible = false;
  return {
    group,
    update(state, reducedMotion = false) {
      group.visible = Boolean(state);
      if (!state) return;
      group.position.set(state.x, 0, state.y);
      lever.position.set((state.leverX ?? state.x + 36) - state.x, 7, (state.leverY ?? state.y) - state.y);
      spinning.rotation.y = reducedMotion ? 0 : state.angle;
      leverMaterial.color.setHex(state.stalled ? 0x77c6a0 : 0xe2b853);
      lever.rotation.x = state.stalled ? 0.55 : -0.55;
    },
    dispose() {
      group.removeFromParent();
      [cupGeometry, rimGeometry, handleGeometry, leverGeometry, cream, blue, leverMaterial].forEach((item) => item.dispose());
    },
  };
}
