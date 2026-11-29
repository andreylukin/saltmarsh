// Optimize a copy of the Blender export for browser review; retain source blend.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { rename } from 'node:fs/promises';

const path = 'public/experimental/coastal-repairer-study.glb';
const temporary = 'public/experimental/coastal-repairer-study.optimized.glb';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(path);
const keep = new Set(['Idle', 'Run', 'Sword slash']);
for (const clip of doc.getRoot().listAnimations()) if (!keep.has(clip.getName())) clip.dispose();
// The source's magenta filter texture overrides its olive factor in glTF.
const filter = doc.getRoot().listMaterials().find(m => m.getName() === 'Filter canister olive prototype');
if (!filter) throw new Error('Filter material missing');
filter.setBaseColorTexture(null).setBaseColorFactor([0.18, 0.19, 0.13, 1]);
await doc.transform(dedup(), prune(), resample(), textureCompress({encoder: sharp, targetFormat:'webp', resize:[1024,1024], quality:85}));
await io.write(temporary, doc);
await rename(temporary, path);
