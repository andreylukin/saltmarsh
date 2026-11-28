import { createAdultPlayerAnimation } from "./adult-player-animation.js";

// Explicit opt-in only: prototype model is plain workwear, not an approved oilskin.
export async function loadExperimentalAdult(loader) {
  const [character, response] = await Promise.all([
    loader.loadAsync("/experimental/adult-benchmark.glb"),
    fetch("/models/anims/adult-dodge.json"),
  ]);
  if (!response.ok) throw new Error(`Adult dodge asset unavailable (${response.status})`);
  const animation = createAdultPlayerAnimation(character.scene, character.animations, await response.json());
  return { model: character.scene, animation };
}
