import * as THREE from "three";
import { retargetClip } from "three/addons/utils/SkeletonUtils.js";

// Target MakeHuman rig name -> source Quaternius/KinemIQ rig name.
const DODGE_BONES = {
  Hips: "pelvis", Spine: "spine_01", Spine1: "spine_02", Spine2: "spine_03", Neck: "neck_01", Head: "Head",
  LeftShoulder: "clavicle_l", LeftArm: "upperarm_l", LeftForeArm: "lowerarm_l", LeftHand: "hand_l",
  RightShoulder: "clavicle_r", RightArm: "upperarm_r", RightForeArm: "lowerarm_r", RightHand: "hand_r",
  LeftUpLeg: "thigh_l", LeftLeg: "calf_l", LeftFoot: "foot_l", LeftToeBase: "ball_l",
  RightUpLeg: "thigh_r", RightLeg: "calf_r", RightFoot: "foot_r", RightToeBase: "ball_r",
};

function firstSkinnedMesh(root) {
  let mesh = null;
  root.traverse((object) => { if (!mesh && object.isSkinnedMesh && object.skeleton) mesh = object; });
  if (!mesh) throw new Error("Character has no skinned mesh");
  return mesh;
}

// Returns a separate clip; never mutates source files. Callers must supply fresh
// model instances because retargeting poses both skeletons while it samples.
export function retargetAdultDodge(adult, mannequin, sourceClip) {
  if (!sourceClip || sourceClip.name !== "Dodge_roll") throw new Error("Missing verified Dodge_roll clip");
  const target = firstSkinnedMesh(adult), source = firstSkinnedMesh(mannequin);
  target.updateMatrixWorld(true); source.updateMatrixWorld(true);
  for (const [targetName, sourceName] of Object.entries(DODGE_BONES)) {
    if (!target.skeleton.getBoneByName(targetName) || !source.skeleton.getBoneByName(sourceName)) throw new Error(`Missing retarget bone: ${targetName}/${sourceName}`);
  }
  const hipRest = target.skeleton.getBoneByName("Hips").position.clone();
  const clip = retargetClip(target, source, sourceClip, { names: DODGE_BONES, hip: "pelvis", fps: 60 });
  const hipTrack = clip.tracks.find((track) => track.name === ".bones[Hips].position");
  if (!hipTrack) throw new Error("Retargeted dodge is missing hip motion");
  const sourceStartHeight = hipTrack.values[1];
  for (let i = 0; i < hipTrack.values.length; i += 3) {
    hipTrack.values[i] = hipRest.x;
    hipTrack.values[i + 1] = hipRest.y + hipTrack.values[i + 1] - sourceStartHeight;
    hipTrack.values[i + 2] = hipRest.z;
  }
  clip.name = "dash";
  clip.tracks = clip.tracks.map((track) => {
    track.name = track.name.replace(/^\.bones\[([^\]]+)\]/, "$1");
    return track;
  });
  target.skeleton.pose(); adult.updateMatrixWorld(true);
  const mixer = new THREE.AnimationMixer(adult), action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; action.play();
  const bounds = new THREE.Box3();
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < hipTrack.times.length; i++) {
    mixer.setTime(hipTrack.times[i]); adult.updateMatrixWorld(true);
    bounds.setFromObject(adult, true);
    if (!Number.isFinite(bounds.min.y)) throw new Error("Invalid dodge bounds");
    hipTrack.values[i * 3 + 1] -= bounds.min.y;
  }
  mixer.stopAllAction(); mixer.uncacheRoot(adult);
  target.skeleton.pose(); adult.updateMatrixWorld(true);
  if (clip.tracks.length < Object.keys(DODGE_BONES).length) throw new Error("Incomplete dodge retarget");
  const duration = 18 / 60;
  clip.tracks.forEach((track) => track.scale(duration / clip.duration));
  clip.resetDuration();
  return clip;
}
