import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { createPlayerAnimation } from "./player-animation.js";
import { createShopScene } from "./shop-scene.js";

const world = (point) => ({ x: 240 + point.x * 30, z: 160 + point.z * 28 });
const moods = { delighted: 0xffd36b, happy: 0xa7d9b3, hesitant: 0xe7b95e, angry: 0xe47469 };

// The caller supplies a loaded character scene and shared humanoid clips.
// The simulation owns all customer and sale decisions.
export function createShopPresentation({ character, animations, items }) {
  const shop = createShopScene();
  const group = shop.group;
  const actors = new Map();
  const itemGeometry = new THREE.OctahedronGeometry(6, 0);
  const bubbleGeometry = new THREE.SphereGeometry(4, 8, 6);
  const displays = shop.pedestals.map(({ x, z }) => {
    const material = new THREE.MeshToonMaterial({ color: 0xffffff });
    const mesh = new THREE.Mesh(itemGeometry, material);
    mesh.position.set(x, 32, z); mesh.visible = false; group.add(mesh); return mesh;
  });
  let player;
  function actor() {
    const root = new THREE.Group();
    const model = clone(character); model.scale.setScalar(10); root.add(model);
    const bubbleMaterial = new THREE.MeshToonMaterial({ color: 0xffffff });
    const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
    bubble.position.set(0, 32, 0); bubble.visible = false; root.add(bubble);
    const heldMaterial = new THREE.MeshToonMaterial({ color: 0xffffff });
    const held = new THREE.Mesh(itemGeometry, heldMaterial);
    held.position.set(0, 43, 0); held.scale.setScalar(0.7); held.visible = false; root.add(held);
    group.add(root);
    return { root, bubble, held, animation: createPlayerAnimation(model, animations), previous: null };
  }
  function disposeActor(value) {
    value.animation.dispose(); value.root.removeFromParent();
    value.bubble.material.dispose(); value.held.material.dispose();
  }
  function move(value, position, delta) {
    const target = world(position);
    const dx = value.previous ? target.x - value.previous.x : 0;
    const dz = value.previous ? target.z - value.previous.z : 0;
    const moving = Math.hypot(dx, dz) > 0.05;
    value.root.position.set(target.x, 0, target.z);
    if (moving) value.root.rotation.y = Math.atan2(dx, dz);
    value.animation.update({ moving }, delta);
    value.previous = target;
  }
  function itemColor(ware) { return items[ware.key]?.color || "#e6c46d"; }
  return {
    group,
    update(state, delta = 0) {
      const wares = new Map(state.wares.map((ware) => [ware.id, ware]));
      const customers = new Map(state.customers.map((customer) => [customer.id, customer]));
      state.pedestals.forEach((pedestal, index) => {
        const display = displays[index];
        if (!display) return;
        const ware = wares.get(pedestal.wareId);
        const customer = customers.get(pedestal.reservedBy);
        const carried = customer && ["toCounter", "waiting"].includes(customer.status);
        display.visible = Boolean(ware && !ware.sold && !carried);
        if (display.visible) display.material.color.set(itemColor(ware));
      });
      for (let i = state.pedestals.length; i < displays.length; i++) displays[i].visible = false;
      const active = new Set();
      for (const customer of state.customers) {
        active.add(customer.id);
        let value = actors.get(customer.id);
        if (!value) { value = actor(); actors.set(customer.id, value); }
        move(value, customer, delta);
        value.bubble.visible = Boolean(moods[customer.mood]);
        if (value.bubble.visible) value.bubble.material.color.setHex(moods[customer.mood]);
        const ware = wares.get(customer.wareId);
        value.held.visible = Boolean(ware && !ware.sold && ["toCounter", "waiting"].includes(customer.status));
        if (value.held.visible) value.held.material.color.set(itemColor(ware));
      }
      for (const [id, value] of actors) if (!active.has(id)) { disposeActor(value); actors.delete(id); }
      if (state.player) {
        if (!player) player = actor();
        move(player, state.player, delta);
      } else if (player) { disposeActor(player); player = null; }
    },
    dispose() {
      actors.forEach(disposeActor); actors.clear();
      if (player) { disposeActor(player); player = null; }
      displays.forEach((display) => display.material.dispose());
      itemGeometry.dispose(); bubbleGeometry.dispose(); shop.dispose();
    },
  };
}
