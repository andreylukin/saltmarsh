import * as THREE from 'three';

// The material is cloned so the benchmark and any other character instance
// retain their existing appearance. This is a color study, not a garment swap.
export async function applyPeriodWorkwearStudy(root) {
  const texture = await new THREE.TextureLoader().loadAsync('/experimental/period-workwear-study.png');
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  let count = 0;
  root.traverse(node => {
    if (!node.isMesh || node.material?.name !== 'Outfit') return;
    node.material = node.material.clone();
    node.material.map = texture;
    node.material.color.setRGB(1, 1, 1);
    node.material.needsUpdate = true;
    count++;
  });
  if (!count) { texture.dispose(); throw new Error('Benchmark Outfit material not found'); }
  return texture;
}
