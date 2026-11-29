import * as THREE from "three";

// Visuals for the opt-in coastal slice. Simulation remains authoritative.
export function createCoastVisual(scene) {
  const group = new THREE.Group(); scene.add(group); group.visible = false;
  const geometries = [], materials = [];
  const box = new THREE.BoxGeometry(1, 1, 1); geometries.push(box);
  const wood = new THREE.MeshStandardMaterial({ color: 0x51473c, roughness: 0.95 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x555b55, roughness: 0.74, metalness: 0.55 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9cc5b9, emissive: 0x28625b, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.2 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xd4b485, emissive: 0x9b612f, emissiveIntensity: 0.8, roughness: 0.7 });
  const water = new THREE.MeshStandardMaterial({ color: 0x203a3c, roughness: 0.34, metalness: 0.15 });
  const rope = new THREE.MeshStandardMaterial({ color: 0x82745e, roughness: 1 });
  materials.push(wood, iron, glass, lamp, water, rope);
  const add = (geometry, material, x, y, z, w, h, d, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
  };

  // The existing lookdev deck is a test texture, not a finished environment asset.
  let disposed = false, deckTexture;
  const deckGeometry = new THREE.PlaneGeometry(480, 320); geometries.push(deckGeometry);
  const deckMaterial = new THREE.MeshStandardMaterial({ color: 0xc7c3b7, roughness: 0.85 }); materials.push(deckMaterial);
  const deck = new THREE.Mesh(deckGeometry, deckMaterial); deck.rotation.x = -Math.PI / 2; deck.position.set(240, 0.32, 160); group.add(deck);
  new THREE.TextureLoader().load("/lookdev/deck-v1.jpg", (texture) => {
    if (disposed) { texture.dispose(); return; }
    deckTexture = texture; texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2, 1);
    deckMaterial.map = texture; deckMaterial.needsUpdate = true;
  });

  // Surrounding water and low dock edging sit outside the traversable floor.
  const waterGeometry = new THREE.PlaneGeometry(820, 640); geometries.push(waterGeometry);
  const waterSurface = new THREE.Mesh(waterGeometry, water);
  waterSurface.rotation.x = -Math.PI / 2; waterSurface.position.set(240, -6, 160); group.add(waterSurface);
  for (const x of [-7, 487]) add(box, wood, x, 2, 160, 7, 4, 320);
  for (const [x, width] of [[106, 196], [374, 196]]) {
    add(box, wood, x, 2, -7, width, 4, 7);
    add(box, wood, x, 2, 327, width, 4, 7);
  }
  // Coiled rope and bollards mark the harbor edge without changing collision.
  const bollardGeometry = new THREE.CylinderGeometry(2.4, 3.4, 9, 12); geometries.push(bollardGeometry);
  const coilGeometry = new THREE.TorusGeometry(5, 0.8, 6, 24); geometries.push(coilGeometry);
  for (const [x, z] of [[24, 28], [455, 29], [24, 289], [456, 290]]) {
    add(bollardGeometry, iron, x, 4.8, z, 1, 1, 1);
    const coil = add(coilGeometry, rope, x + (x < 240 ? 9 : -9), 0.7, z, 1, 1, 0.75);
    coil.rotation.x = -Math.PI / 2;
  }

  // Weathered quay pilings stay outside the simulation's walkable area.
  for (const z of [-18, 65, 145, 225, 337]) for (const x of [-13, 493]) {
    add(box, wood, x, 11, z, 5, 22, 5);
    add(box, iron, x, 17, z, 5.5, 2, 5.5);
  }
  // Small dock lamps define the shoreline without blocking the doorway.
  for (const x of [46, 434]) {
    add(box, wood, x, 23, 14, 3, 46, 3);
    add(box, iron, x, 43, 19, 10, 2, 2);
    add(box, lamp, x, 39, 23, 4, 6, 4);
    const light = new THREE.PointLight(0xffc27a, 320, 120, 2); light.position.set(x, 35, 25); group.add(light);
  }

  // A low translucent gas layer preserves the character, floor and exits.
  // Its edge is visible even without colour perception through the GAS label.
  const gasCanvas = document.createElement("canvas"); gasCanvas.width = gasCanvas.height = 256;
  const ctx = gasCanvas.getContext("2d");
  const haze = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
  haze.addColorStop(0, "rgba(107,229,203,0.75)"); haze.addColorStop(0.55, "rgba(52,169,157,0.42)"); haze.addColorStop(1, "rgba(52,169,157,0)");
  ctx.fillStyle = haze; ctx.fillRect(0, 0, 256, 256);
  const gasTexture = new THREE.CanvasTexture(gasCanvas); gasTexture.colorSpace = THREE.SRGBColorSpace;
  const gasMaterial = new THREE.MeshBasicMaterial({ map: gasTexture, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }); materials.push(gasMaterial);
  const gasPlane = new THREE.PlaneGeometry(1, 1); geometries.push(gasPlane);
  const gasGroup = new THREE.Group(); group.add(gasGroup);
  for (const [x, z, w, d] of [[95, 65, 210, 135], [240, 70, 220, 130], [390, 75, 210, 150], [115, 235, 230, 160], [270, 190, 240, 180], [400, 245, 190, 145]]) {
    const puff = add(gasPlane, gasMaterial, x, 1.1, z, w, d, 1, gasGroup); puff.rotation.x = -Math.PI / 2;
  }
  const artifact = new THREE.Group(); group.add(artifact);
  const artifactGeo = new THREE.OctahedronGeometry(1, 0); geometries.push(artifactGeo);
  add(artifactGeo, iron, 0, 8, 0, 8, 9, 6, artifact);
  const core = add(artifactGeo, glass, 0, 8, 0, 4, 11, 3, artifact); core.rotation.y = Math.PI / 4;
  const ringGeo = new THREE.TorusGeometry(7, 0.8, 6, 16); geometries.push(ringGeo);
  const ring = add(ringGeo, iron, 0, 8, 0, 1, 1, 1, artifact); ring.rotation.x = Math.PI / 2;

  return {
    group,
    update(state) {
      const coast = Boolean(state?.coast); group.visible = coast;
      if (!coast) return;
      gasGroup.visible = Boolean(state.room?.gas);
      const pickup = state.room?.artifactPickup;
      artifact.visible = Boolean(pickup && !pickup.claimed);
      if (artifact.visible) artifact.position.set(pickup.x, 0, pickup.y);
    },
    dispose() { disposed = true; group.removeFromParent(); geometries.forEach((item) => item.dispose()); materials.forEach((item) => item.dispose()); gasTexture.dispose(); deckTexture?.dispose(); },
  };
}
