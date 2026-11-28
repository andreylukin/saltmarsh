import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Reuse the existing animated rig while testing the salvage-diver costume.
export function dressSalvager(model) {
  const chest = model.getObjectByName("chest"), hand = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName("handslot.r"));
  if (!chest || !hand) return false;
  model.traverse((object) => {
    if (object.name === "Knife" || object.name === "Knife_Offhand") object.visible = false;
    if (object.isMesh && object.material) {
      const tint = (material) => { const copy = material.clone(); copy.color.multiply(new THREE.Color(0xa58c73)); return copy; };
      object.material = Array.isArray(object.material) ? object.material.map(tint) : tint(object.material);
    }
  });
  const canvas = new THREE.MeshStandardMaterial({ color: 0x65563b, roughness: 0.95 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x362a20, roughness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({ color: 0x8c7246, roughness: 0.6, metalness: 0.7 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.11), canvas);
  pack.position.set(0.14, -0.17, -0.18); chest.add(pack);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.55, 0.025), leather);
  strap.rotation.z = -0.5; strap.position.set(0, -0.07, -0.245); chest.add(strap);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), leather);
  shaft.position.set(0, 0.38, 0); hand.add(shaft);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 16, Math.PI * 1.35), brass);
  hook.position.set(0.07, 0.86, 0); hook.rotation.z = -0.6; hand.add(hook);
  return true;
}

// Opt-in art benchmark only: assets are static and do not alter the simulation.
export function createLookdev(scene) {
  const group = new THREE.Group(); scene.add(group);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const textures = new THREE.TextureLoader();
  const wood = new THREE.MeshStandardMaterial({ color: 0x463329, roughness: 0.9 });
  const paint = new THREE.MeshStandardMaterial({ color: 0x46534c, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x524639, roughness: 0.75, metalness: 0.55 });
  const bulbMaterial = new THREE.MeshStandardMaterial({ color: 0xe9c184, emissive: 0xffa847, emissiveIntensity: 2 });
  const bulbGeometry = new THREE.SphereGeometry(1.6, 8, 6);
  const lettering = document.createElement("canvas"); lettering.width = 1024; lettering.height = 128;
  const ink = lettering.getContext("2d");
  ink.fillStyle = "#c5b397"; ink.textAlign = "center"; ink.textBaseline = "middle";
  ink.font = "bold 72px Georgia, serif"; ink.fillText("NEPTUNE'S  WONDERLAND", 512, 68, 980);
  const signTexture = new THREE.CanvasTexture(lettering); signTexture.colorSpace = THREE.SRGBColorSpace;
  const signGeometry = new THREE.PlaneGeometry(2.2, 0.4);
  const signMaterial = new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, depthWrite: false, opacity: 0.8 });
  let crab = null, disposed = false;
  const ready = Promise.all([
    loader.loadAsync("/lookdev/stall-v1.glb"),
    loader.loadAsync("/lookdev/crab-v1.glb"),
    textures.loadAsync("/lookdev/deck-v1.jpg"),
  ]).then(([stall, animal, deck]) => {
    if (disposed) return;
    deck.colorSpace = THREE.SRGBColorSpace;
    deck.wrapS = deck.wrapT = THREE.RepeatWrapping; deck.repeat.set(2, 1);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(480, 320), new THREE.MeshStandardMaterial({ map: deck, roughness: 0.74, color: 0xc7c3b7 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(240, 0.32, 160); group.add(floor);
    stall.scene.traverse((part) => {
      if (!part.isMesh) return;
      part.material = /Panel/.test(part.name) ? metal : /Back|Front|Fascia/.test(part.name) ? paint : wood;
    });
    const sign = new THREE.Mesh(signGeometry, signMaterial);
    sign.name = "weathered fair lettering"; sign.position.set(0, 2.1, 0.695); stall.scene.add(sign);
    for (const x of [75, 405]) {
      const copy = stall.scene.clone(); copy.scale.setScalar(30); copy.position.set(x, 0, 16);
      group.add(copy);
      const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial); bulb.position.set(x, 59, 26); group.add(bulb);
      const glow = new THREE.PointLight(0xffbf74, 1200, 150, 2); glow.position.copy(bulb.position); group.add(glow);
    }
    crab = animal.scene;
    const box = new THREE.Box3().setFromObject(crab), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const scale = 1.7 / Math.max(size.x, size.z);
    const normalized = new THREE.Group();
    crab.position.set(-center.x, -box.min.y, -center.z);
    normalized.add(crab); normalized.scale.setScalar(scale); crab = normalized;
  });
  return {
    ready,
    attachCrab(visual) {
      if (!crab || visual.userData.lookdevCrab) return;
      const copy = crab.clone(true); visual.children[0].visible = false; visual.add(copy);
      visual.userData.lookdevCrab = true;
    },
    dispose() { disposed = true; group.removeFromParent(); bulbGeometry.dispose(); bulbMaterial.dispose(); wood.dispose(); paint.dispose(); metal.dispose(); signGeometry.dispose(); signMaterial.dispose(); signTexture.dispose(); },
  };
}
