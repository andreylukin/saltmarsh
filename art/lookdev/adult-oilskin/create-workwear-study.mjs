// Recolor the benchmark's existing workwear texture for the experimental viewer.
// The source model remains unchanged; this does not replace the overalls mesh.
import { NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const source = process.argv[2] ?? 'public/experimental/rigged-coat-slim.glb';
const output = process.argv[3] ?? 'public/experimental/period-workwear-study.png';
const doc = await new NodeIO().read(source);
const material = doc.getRoot().listMaterials().find(item => item.getName() === 'Outfit');
if (!material?.getBaseColorTexture()) throw new Error('Benchmark Outfit texture missing');
const { data, info } = await sharp(material.getBaseColorTexture().getImage())
  .resize(1024, 1024).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += info.channels) {
  const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
  // Preserve the source texture's stitching and shading while muting the
  // saturated blue denim and the bright shirt to worn brown and charcoal.
  data[i] = Math.min(255, y * .45);
  data[i + 1] = Math.min(255, y * .41);
  data[i + 2] = Math.min(255, y * .35);
}
const result = await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).png().toBuffer();
await writeFile(output, result);
console.log(`Wrote ${output}`);
