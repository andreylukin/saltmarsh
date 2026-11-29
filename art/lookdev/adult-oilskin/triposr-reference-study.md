# TripoSR comparison study

The input was the left panel of the approved `art/concepts/character-style-selected.png`, cropped to the full figure (416 × 879 pixels, offset x=8 and y=4) and segmented locally with [rembg U2Net](https://github.com/danielgatis/rembg). The reference remained on this machine.

[TripoSR](https://github.com/VAST-AI-Research/TripoSR/tree/107cefdc244c39106fa830359024f6a2f1c78871) used the [published MIT-licensed checkpoint](https://huggingface.co/stabilityai/TripoSR/tree/5b521936b01fbe1890f6f9baed0254ab6351c04a) on Apple MPS. Extraction used a 160³ grid with scikit-image marching cubes in place of the upstream CUDA-oriented helper. The result retains predicted vertex colors and was converted to Y-up, grounded, and scaled to an overall height of 1.75 m for the comparison. It has 22,186 triangles, one draw call, and no texture images, skeleton, or animation.

The six-angle Three.js review (`triposr-reference-review.png`) shows the long drape, collar, tall boots, and satchel more clearly than the existing blockout. Wrinkles, hands, mask, and closures blur together. The coat is fused to the figure, and the rear is inferred from a single view. Treat this as a static silhouette and material reference in the comparison. The garment would need to be modeled as a separate mesh before fitting and rigging.
