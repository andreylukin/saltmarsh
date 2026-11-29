import * as THREE from "three";

const atlasPath = "/experimental/coastal-sprites/adult";

export async function loadCoastalPlayerSprite() {
  const response = await fetch(atlasPath + ".json");
  if (!response.ok) throw new Error("Coastal sprite manifest unavailable");
  const { directions, rows, span, anchor, states } = await response.json();
  const texture = await new THREE.TextureLoader().loadAsync(atlasPath + ".webp");
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.repeat.set(1 / (2 * directions), 1 / rows);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: false, alphaTest: .22, toneMapped: false });
  const model = new THREE.Sprite(material);
  model.scale.setScalar(span * 16);
  model.center.set(.5, anchor);
  let current = "idle", elapsed = 0;
  let previousDash = false, previousSwing = false;
  let direction = 0, frame = 0, masked = false;

  function select(name) {
    current = name;
    elapsed = 0;
  }

  const animation = {
    get current() { return current; },
    get frame() { return frame; },
    get direction() { return direction; },
    get masked() { return masked; },
    update(state, delta) {
      const oneShot = current === "dash" || current === "swing_1";
      if (state.dash && !previousDash) select("dash");
      else if (state.swing && !previousSwing && current !== "dash") select("swing_1");
      else if ((!oneShot || elapsed >= states[current].duration) && current !== (state.moving ? "run" : "idle")) {
        select(state.moving ? "run" : "idle");
      }
      previousDash = state.dash;
      previousSwing = state.swing;
      const clip = states[current];
      const position = elapsed / clip.duration;
      const phase = current === "dash" || current === "swing_1" ? Math.min(position, 1) : position % 1;
      frame = Math.min(clip.frames - 1, Math.floor(phase * clip.frames));
      direction = THREE.MathUtils.euclideanModulo(Math.round((state.heading - state.cameraYaw) * directions / (2 * Math.PI)), directions);
      masked = Boolean(state.masked);
      texture.offset.set((direction + (masked ? directions : 0)) / (directions * 2), 1 - (clip.row + frame + 1) / rows);
      elapsed += Math.max(0, delta);
    },
    dispose() {
      material.dispose();
      texture.dispose();
    },
  };
  animation.update({heading: 0, cameraYaw: 0}, 0);
  return { model, animation };
}
