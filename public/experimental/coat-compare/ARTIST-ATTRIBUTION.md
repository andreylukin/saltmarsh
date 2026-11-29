# Artist coat candidates

Each artist model below is licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The three Sketchfab models came from the public Ai2 Objaverse 1.0 archive.

| Preview GLB | Artist and original | Changes for browser review |
| --- | --- | --- |
| `lov3d-coat.glb` | Lov3D (Lovric), [Coat](https://sketchfab.com/3d-models/coat-6f1504578f9343d088643cdbce38903e), [archived GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-157/6f1504578f9343d088643cdbce38903e.glb) | Converted legacy specular/glossiness materials to glTF metallic/roughness. Geometry untouched. |
| `chambersu-coat.glb` | ChamberSu, [Coat For Ray II](https://sketchfab.com/3d-models/coat-for-ray-ii-2dffc6fe260343ea8c768ff498bd348a), [archived GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-073/2dffc6fe260343ea8c768ff498bd348a.glb). Fabric shader based on [Weavr – Procedural Textile Shader](https://simonthommes.artstation.com/projects/1nQrZ8) by Simon Thommes, also credited under CC BY by ChamberSu. | Reduced geometry to 55,409 triangles and compressed textures to WebP. |
| `frock-coat.glb` | Digital Dressmaker, [1830s Frock Coat (Unbuttoned)](https://sketchfab.com/3d-models/1830s-frock-coat-unbuttoned-bb2d52721c394447904afa41f70ca56c), [archived GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-112/bb2d52721c394447904afa41f70ca56c.glb) | Compressed textures to WebP. Geometry untouched. |

| `elvs-trench-coat.glb` | Elvaerwyn, Elvs Male Trench Coat1, [community index](https://files.makehumancommunity.org/sites/default/files/assets.json) record 1815, [original OBJ](https://files.makehumancommunity.org/sites/default/files/clothes/2512/2708597/mens_trench_coat_elv1.obj), [original texture](https://files.makehumancommunity.org/sites/default/files/clothes/2512/333012365/trench1.jpg) | Converted OBJ to GLB, adjusted units, smoothed shading and set roughness. |

`triposr-reference.glb` was generated locally from the selected concept image using [TripoSR](https://huggingface.co/stabilityai/TripoSR).

The motion study adapts Elvaerwyn’s trench for the adult benchmark. Changes include an olive color map and variable roughness derived from the original texture, sleeve and torso fitting, and skin weights. The source garment remains available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
