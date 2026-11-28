import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { createAdultPlayerAnimation } from "../prototype/adult-player-animation.js";

const dodge = JSON.parse(await readFile("public/models/anims/adult-dodge.json", "utf8"));
const parsed = THREE.AnimationClip.parse(dodge);
assert.equal(parsed.name, "dash");
assert.ok(Math.abs(parsed.duration - 18 / 60) < 0.001);
assert.equal(parsed.tracks.length, 23);
for (const track of parsed.tracks) assert.ok(Array.from(track.values).every(Number.isFinite), `${track.name} has finite samples`);
const root = new THREE.Group();
for (const name of new Set(parsed.tracks.map((track) => track.name.split(".")[0]))) { const bone = new THREE.Bone(); bone.name = name; root.add(bone); }
const native = ["Idle", "Run", "Sword slash"].map((name) => new THREE.AnimationClip(name, 1, [new THREE.QuaternionKeyframeTrack("Hips.quaternion", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1])]));
const animation = createAdultPlayerAnimation(root, native, dodge);
assert.equal(animation.current, "idle");
animation.update({ moving: true }, 0.02); assert.equal(animation.current, "run");
animation.update({ swing: true }, 0.02); assert.equal(animation.current, "swing_1");
animation.update({ dash: true }, 0.02); assert.equal(animation.current, "dash");
animation.update({ dash: true }, 0.31); assert.equal(animation.current, "idle");
animation.dispose();
assert.throws(() => createAdultPlayerAnimation(root, native.slice(0, 2), dodge), /missing Sword slash/);
console.log("Adult animation adapter validates native clips and the 18-frame dodge.");
