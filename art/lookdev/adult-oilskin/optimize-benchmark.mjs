// Non-shipping benchmark: preserve the unoptimized source and re-encode a copy.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, resample, meshopt, textureCompress } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { stat } from "node:fs/promises";

const generator = process.argv[2];
if (!generator) throw new Error("Pass the Ara generator source directory for its local sharp dependency.");
const sharp = createRequire(resolve(generator, "package.json"))("sharp");
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const input = "art/lookdev/adult-oilskin/Saltmarsh_jacket_candidate_-_benchmark_only.glb";
const output = "art/lookdev/adult-oilskin/jacket-optimized.glb";
const doc = await io.read(input), keep = new Set(["Idle", "Run", "Sword slash"]);
for (const animation of doc.getRoot().listAnimations()) if (!keep.has(animation.getName())) animation.dispose();
await doc.transform(dedup(), prune(), resample(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 85 }), meshopt({ encoder: MeshoptEncoder }));
await io.write(output, doc);
const result = await io.read(output);
console.log(JSON.stringify({ inputBytes: (await stat(input)).size, outputBytes: (await stat(output)).size, clips: result.getRoot().listAnimations().map((clip) => clip.getName()), joints: result.getRoot().listSkins().map((skin) => skin.listJoints().length) }, null, 2));
