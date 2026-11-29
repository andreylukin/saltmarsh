// Bake leg clearance for the sewn coat against the posed outfit in run and dodge.
import { readFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const source = "public/experimental/panel-drape-study.glb";
const output = process.argv[2] ?? "public/experimental/panel-mesh-clearance.glb";
const dodge = JSON.parse(await readFile("public/models/anims/adult-dodge.json", "utf8"));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const result = await io.read(source);
const geometry = await io.read(source);
// The solver needs geometry and skinning only. Keep the original textures in the export.
for (const texture of geometry.getRoot().listTextures()) texture.dispose();
const { scene, animations } = await new GLTFLoader().parseAsync((await io.writeBinary(geometry)).buffer, "");
const root = result.getRoot();
const outputNode = root.listNodes().find(node => node.getName() === "Panel-draped oilskin");
const primitive = outputNode.getMesh().listPrimitives()[0];
const coat = scene.getObjectByName("Panel-draped_oilskin");
if (!coat?.isSkinnedMesh) throw new Error("Cannot find the skinned panel coat");
const buffer = root.listBuffers()[0];
const accessor = (type, values) => result.createAccessor().setType(type)
  .setArray(Float32Array.from(values)).setBuffer(buffer);

const mixer = new THREE.AnimationMixer(scene);
const positions = coat.geometry.getAttribute("position");
const joints = coat.geometry.getAttribute("skinIndex");
const weights = coat.geometry.getAttribute("skinWeight");
const neighbors = Array.from({ length: positions.count }, () => new Set());
const indices = coat.geometry.index;
for (let i = 0; i < indices.count; i += 3) {
  const triangle = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)];
  for (const a of triangle) for (const b of triangle) if (a !== b) neighbors[a].add(b);
}

const outfit = [];
scene.traverse(node => {
  if (node.isSkinnedMesh && node.material?.name === "Outfit") outfit.push(node);
});
if (!outfit.length) throw new Error("Cannot find the posed trousers");

function outfitSurface() {
  const cellSize = .1;
  const cells = new Map();
  const cell = x => Math.floor(x / cellSize);

  for (const mesh of outfit) {
    const points = Array.from({length: mesh.geometry.attributes.position.count}, (_, index) =>
      mesh.getVertexPosition(index, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld));
    const index = mesh.geometry.index;
    for (let i = 0; i < index.count; i += 3) {
      const triangle = new THREE.Triangle(points[index.getX(i)], points[index.getX(i + 1)], points[index.getX(i + 2)]);
      const { a, b, c } = triangle;
      const normal = triangle.getNormal(new THREE.Vector3());
      if (!normal.lengthSq()) continue;
      const item = {triangle, normal};
      for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++) {
        for (let y = cell(Math.min(a.y, b.y, c.y)); y <= cell(Math.max(a.y, b.y, c.y)); y++) {
          for (let z = cell(Math.min(a.z, b.z, c.z)); z <= cell(Math.max(a.z, b.z, c.z)); z++) {
            const key = [x, y, z].join(":");
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(item);
          }
        }
      }
    }
  }
  const nearest = new THREE.Vector3();
  const candidate = new THREE.Vector3();
  return point => {
    let minDistance = cellSize * cellSize;
    let facing;
    for (let x = cell(point.x) - 1; x <= cell(point.x) + 1; x++) {
      for (let y = cell(point.y) - 1; y <= cell(point.y) + 1; y++) {
        for (let z = cell(point.z) - 1; z <= cell(point.z) + 1; z++) {
          for (const {triangle, normal} of cells.get([x, y, z].join(":")) ?? []) {
            triangle.closestPointToPoint(point, candidate);
            const distance = candidate.distanceToSquared(point);
            if (distance >= minDistance) continue;
            minDistance = distance;
            nearest.copy(candidate);
            facing = normal;
          }
        }
      }
    }
    if (!facing) return new THREE.Vector3();
    const signedDistance = candidate.copy(point).sub(nearest).dot(facing);
    // Limit the push at open seams or ambiguous self-overlapping areas of the outfit.
    const push = THREE.MathUtils.clamp(.012 - signedDistance, 0, .075);
    return facing.clone().multiplyScalar(push);
  };
}

function inverseSkin(vertex) {
  const weighted = new THREE.Matrix4();
  weighted.elements.fill(0);
  for (let i = 0; i < 4; i++) {
    const weight = weights.getComponent(vertex, i);
    if (!weight) continue;
    const joint = joints.getComponent(vertex, i);
    const transform = new THREE.Matrix4().multiplyMatrices(
      coat.skeleton.bones[joint].matrixWorld, coat.skeleton.boneInverses[joint],
    );
    for (let entry = 0; entry < 16; entry++) weighted.elements[entry] += weight * transform.elements[entry];
  }
  return new THREE.Matrix4().multiplyMatrices(coat.matrixWorld, coat.bindMatrixInverse)
    .multiply(weighted).multiply(coat.bindMatrix).invert();
}

scene.updateMatrixWorld(true);
const hips = scene.getObjectByName("Hips");
const inverseRestHips = hips.matrixWorld.clone().invert();
const frameCount = 17;
const targetCount = frameCount * 2;

function bake(clip, animation, offset, trail) {
  mixer.stopAllAction();
  mixer.clipAction(clip).reset().play();
  const times = Float32Array.from({ length: frameCount }, (_, index) => clip.duration * index / (frameCount - 1));
  const frameWeights = new Float32Array(frameCount * targetCount);
  for (const [frame, seconds] of times.entries()) {
    mixer.setTime(Math.min(clip.duration - .000001, seconds));
    scene.updateMatrixWorld(true);
    const clearance = outfitSurface();
    const posed = Array.from({ length: positions.count }, (_, index) =>
      coat.getVertexPosition(index, new THREE.Vector3()).applyMatrix4(coat.matrixWorld));
    const hipMotion = hips.matrixWorld.clone().multiply(inverseRestHips);
    let corrections = posed.map((point, index) => {
      const y = positions.getY(index);
      if (y >= .95) return new THREE.Vector3();
      // Blend the hem away from the leg skinning toward a waist-driven tail.
      const tail = trail ? 1 - THREE.MathUtils.smoothstep(y, .43, .91) : 0;
      const trailing = new THREE.Vector3().fromBufferAttribute(positions, index)
        .applyMatrix4(coat.matrixWorld);
      trailing.z -= tail * .055;
      trailing.y += tail * .025;
      trailing.applyMatrix4(hipMotion);
      const shift = trailing.sub(point).multiplyScalar(.4 * tail);
      return shift.add(clearance(point.clone().add(shift)));
    });
    // Spread the push around the contact patch to reduce point-like creases.
    for (let iteration = 0; iteration < 7; iteration++) {
      corrections = corrections.map((push, index) => {
        if (positions.getY(index) >= .95 || !neighbors[index].size) return push;
        const mean = new THREE.Vector3();
        for (const neighbor of neighbors[index]) mean.add(corrections[neighbor]);
        const relaxed = push.clone().lerp(mean.multiplyScalar(1 / neighbors[index].size), .42);
        return relaxed.add(clearance(posed[index].clone().add(relaxed)));
      });
    }
    const deltas = new Float32Array(positions.count * 3);
    for (const [index, push] of corrections.entries()) {
      if (push.lengthSq() < 1e-10) continue;
      const rest = new THREE.Vector3().fromBufferAttribute(positions, index);
      posed[index].clone().add(push).applyMatrix4(inverseSkin(index)).sub(rest).toArray(deltas, 3 * index);
    }
    primitive.addTarget(result.createPrimitiveTarget().setAttribute("POSITION", accessor("VEC3", deltas)));
    frameWeights[frame * targetCount + offset + frame] = 1;
  }
  const sampler = result.createAnimationSampler().setInput(accessor("SCALAR", times))
    .setOutput(accessor("SCALAR", frameWeights));
  animation.addSampler(sampler).addChannel(result.createAnimationChannel().setSampler(sampler)
    .setTargetNode(outputNode).setTargetPath("weights"));
}

outputNode.getMesh().setWeights(Array(targetCount).fill(0));
const animation = result.createAnimation("Dodge with coat correction");
for (const track of dodge.tracks) {
  const [name, property] = track.name.split(".");
  const node = root.listNodes().find(candidate => candidate.getName() === name);
  const rotation = property === "quaternion";
  const sampler = result.createAnimationSampler().setInput(accessor("SCALAR", track.times))
    .setOutput(accessor(rotation ? "VEC4" : "VEC3", track.values));
  animation.addSampler(sampler).addChannel(result.createAnimationChannel().setSampler(sampler)
    .setTargetNode(node).setTargetPath(rotation ? "rotation" : "translation"));
}
const run = animations.find(candidate => candidate.name === "Run");
const runAnimation = root.listAnimations().find(candidate => candidate.getName() === "Run");
if (!run || !runAnimation) throw new Error("Missing native run clip");
bake(THREE.AnimationClip.parse(dodge), animation, 0, true);
bake(run, runAnimation, frameCount, false);
await io.write(output, result);
console.log("Baked", targetCount, "corrective poses to", output);
