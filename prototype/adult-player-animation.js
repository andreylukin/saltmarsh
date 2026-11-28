import * as THREE from "three";
import { createPlayerAnimation } from "./player-animation.js";

// Use the adult model's native clips; only the roll is retargeted to its rig.
export function createAdultPlayerAnimation(model, nativeClips, dodgeData) {
  const mapping = { idle: "Idle", run: "Run", swing_1: "Sword slash" };
  const clips = Object.entries(mapping).map(([target, source]) => {
    const clip = THREE.AnimationClip.findByName(nativeClips, source);
    if (!clip) throw new Error(`Adult character is missing ${source}`);
    const copy = clip.clone(); copy.name = target; return copy;
  });
  const dodge = THREE.AnimationClip.parse(dodgeData);
  if (dodge.name !== "dash" || Math.abs(dodge.duration - 0.3) > 0.001 || dodge.tracks.length < 20) throw new Error("Invalid adult dodge clip");
  return createPlayerAnimation(model, [...clips, dodge]);
}
