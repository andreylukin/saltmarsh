# Coast blockout chunks

A chunk in `prototype/chunks/blockout.js` has an ID, habitat tags and a rectangular footprint in 480 × 320 rooms. Orthogonally adjacent rooms inside a chunk have open doors. The chunk's slots apply to each room in its footprint. The content pass chooses which eligible rooms actually receive creatures, a fragment or gas. The dressing pass chooses where to place the chunk's landmark prop.

A perimeter socket gives a side, a zero-based offset and the gate types it accepts. North and south offsets count from the left, and east and west offsets count from the top. These blockouts give each side a socket at every room and accept all gate types. Assembly requires both sockets to accept the route's type before fitting a door. Unused sockets remain walls. The validator rejects duplicate sockets, out-of-range offsets, unknown gate and slot types, and nonpositive footprints.

Inspect a fixture with `npm run coast:map -- 123`. A room's letter identifies its placed chunk and the map distinguishes internal doors from doors across chunk boundaries.
