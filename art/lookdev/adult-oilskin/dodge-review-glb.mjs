// Build a temporary source-rig GLB so Blender's glTF importer handles axis
// conversion for the same dodge tracks used by the game. Not a runtime asset.
import { NodeIO } from '@gltf-transform/core';
import { readFile } from 'node:fs/promises';

const [master, dodgeFile, output] = process.argv.slice(2);
if (!master || !dodgeFile || !output) throw Error('Usage: node dodge-review-glb.mjs master.glb dodge.json output.glb');
const io = new NodeIO();
const doc = await io.read(master);
const tracks = JSON.parse(await readFile(dodgeFile, 'utf8')).tracks;
const nodes = doc.getRoot().listNodes();
const buffer = doc.getRoot().listBuffers()[0];
const animation = doc.createAnimation('Dodge review');
for (const track of tracks) {
  const [name, property] = track.name.split('.');
  const matches = nodes.filter(node => node.getName() === name);
  if (matches.length !== 1) throw Error(`Expected one ${name} node; found ${matches.length}`);
  const path = { position: 'translation', quaternion: 'rotation' }[property];
  if (!path) throw Error(`Unsupported track ${track.name}`);
  const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(track.times)).setBuffer(buffer);
  const outputAccessor = doc.createAccessor().setType(path === 'rotation' ? 'VEC4' : 'VEC3').setArray(new Float32Array(track.values)).setBuffer(buffer);
  const sampler = doc.createAnimationSampler().setInput(input).setOutput(outputAccessor).setInterpolation('LINEAR');
  animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(matches[0]).setTargetPath(path));
}
await io.write(output, doc);
console.log(`Wrote ${tracks.length} dodge tracks to ${output}`);
