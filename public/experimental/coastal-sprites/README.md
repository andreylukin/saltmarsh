# Coastal adult sprite atlas

The sprite preview uses eight directions, four animation states and two mask states. The 80 px tiles share a ground pivot. The WebP is rendered with transparent padding and nearest-neighbor filtering in the coastal game.

Source: the adult benchmark, sewn-panel coat with run and dodge clearance shapes, and the existing mask and satchel studies. The export uses the adult animation clips and the game dodge. Source character and motion credits remain in the adult benchmark's [MakeHuman](../MAKEHUMAN-ASSETS-LICENSE.txt), [ARA](../ARA-MIT-LICENSE.txt) and [KinemIQ](../KINEMIQ-ANIMATION-LICENSE.txt) records. This is an experimental derived atlas.

Rebuild from the project root with `node scripts/bake-coastal-sprites.mjs`.
