# Model production plan

Working plan for the first playable coastline slice. The visual interview and `world-lore.md` set the direction; generated interview images are concept references, not production models. The selected character style is grounded realism, with credible adult proportions, weathered oilskin and believable 1979 workwear. Technical budgets below must be measured on the actual target devices before being treated as limits.

The selected character reference is `art/concepts/character-style-selected.png`, left panel. The player chose weathered olive for the coat. Aim for a long, loosely draped oilskin with natural shoulders rather than padding, a high-neck knit layer, tall rubber boots, a canvas cross-body satchel and a round-lensed respirator with a replaceable filter. The image is an artistic direction, not historical verification. The current fitted trench-coat and panoramic-mask study departs from it and remains experimental.

## First vertical slice

Build one cohesive in-engine scene before producing a large asset library: a local scavenger in a 1979-inspired long oilskin and full-face mask; a short walkable harbor/coast segment; one visitor device fragment; and one recognizable iridescent blue-green gas bank. Inspect the scene at the chosen elevated gameplay camera and normal screen sizes.

## Asset order

1. **Character and motion target.** Preserve the selected adult benchmark as the comparison master. Document its license, proportions, rig and actual in-game silhouette; identify what can be reused. The existing fitted oilskins through v9 fail motion review, especially dodge, and are research only. Assess whether to fit a purpose-made garment to the benchmark or source a suitable licensed character and garment; do not treat procedural geometry alone as a finished realistic character. Preserve the benchmark and document any change in asset direction.
2. **Clothing, mask and equipment.** Model a long weathered oilskin, practical 1979 workwear, full-face industrial mask and replaceable canister. Ensure mask-on/off and carried equipment read at game scale. Fit and skin garments on a separate copy; inspect shoulders, cuffs, hem and body intersections in idle, locomotion, attack, mask use and dodge. Record whether each motion and transition has actually been reviewed.
3. **Coastal kit.** Build a small reusable family of modular boardwalk, rail, rock, harbor structure and doorway pieces, with dimensions and connection rules so procedural coastlines can use them. First validate collision, routes and player scale with blockouts; dress only after the layout plays well.
4. **Artifacts and interaction props.** Produce one unfamiliar device fragment, one analog test instrument and one dockside-market prop family. Establish how an artifact is recognizable when lying in the world, being carried and shown in the catalog. Track source and rights for every model and texture.
5. **Gas and feedback.** Prototype the gas as a distinct blue-green effect with a readable boundary, not ordinary fog. Test mask state, safe visibility, exposure feedback and filter display in motion at the real camera. The exact warnings, behavior and accessible alternatives need design.

## Quality gates

- Start each asset from a short specification with intended use, scale, references, animation and interaction requirements, source and license.
- Review blockout and final forms from multiple angles, plus the actual game camera. Do not infer a good in-game result from a concept image or studio render.
- For Blender work, run asset QA for topology, geometry, materials, skin weights and intersections; inspect representative and extreme motion poses, especially the dodge. Resolve failures before promoting an asset.
- Export test GLBs with compatible rigs and clips, validate them, and verify loading, scale, materials, shadows, animation transitions and disposal in the pinned Three.js runtime. Measure triangles, draw calls, texture memory, file sizes and frame performance on target devices before setting budgets.
- Maintain an asset manifest with source, license, edit history, technical checks and review status. Human art review at gameplay scale is required before calling an asset approved.

## First decisions still open

- The local character's identity and exact appearance; this is one character, not a full character creator.
- Which benchmark or licensed source can support the desired quality and clothing without unacceptable deformation.
- Which type of coast to use for the representative scene; the final generator will produce varied surprise coasts.
- Target device/browser performance requirements, asset budgets, and the precise visual look of gas and artifacts in motion.
