# Provisional salvager silhouette pass

The current character still uses KayKit's Adventurers pack, recorded in `art/CREDITS.json` (CC0-1.0). `prototype/salvager-proportions.js` clones the existing head mesh in memory, scales its width/depth to 80% and height to 87% about its lower edge, and hides the fantasy crossbow attachments. It does not edit source GLBs, skins, weights or animation clips. The existing oilskin-coloured costume, pack and boat hook remain a separate runtime look-development layer.

This is a proportional experiment, not an adult-proportioned replacement or production asset approval. It retains the visibly stylized face and body. `tests/salvager-proportions.mjs` checks source geometry remains unchanged and both appearance variants load. `tests/salvager-motion-review.mjs` samples both variants during idle, run, dash and swing and renders front, side and back views. A thin rear hood/neck seam is visible in both the baseline and adjusted model. This sampling cannot rule out all clipping, and full gameplay-camera and visual approval remain outstanding.

The preview uses the existing runtime costume in both normal and look-development modes. With reduced motion enabled it applies one fixed idle pose rather than showing the rig's T-pose; no animation loop runs in this mode.

The more naturalistic Grab3D candidate and its unresolved rigging, UV, deformation and clearance concerns are documented in the adjacent README; it is not used by this pass.
