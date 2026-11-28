# Low Tide Holdings

Run a small excavation company in Saltmarsh Bay, an English seaside town in 1979. Twelve summers ago something stopped on the seafront for one night. The old funfair has been wrong ever since, and full of *trippings*: strange objects worth real money.

By night you go into the Fair yourself, room by room, before the tide comes in. By day you work the village, read the Gazette, trade on the Corn Exchange and deal with your rival, Cormorant Salvage.

## Play the prototype
Run `npm install` and `npm run dev`, then open the local address printed in the terminal. The game now uses JavaScript modules, so opening the HTML file directly is not supported. The experimental 3D dive and shop are enabled by default; add `?2d` to use the original views.

For the work-in-progress Midway art benchmark, use `?lookdev` and enter the Fair. The crab model is static and the stall is a blockout; neither is a finished production asset.

To try the adult character with the experimental dodge, use `?lookdev&adult` and enter the Fair. The oilskin outfit is still under development; the standard character remains available without `adult`.

The Fair has a stable layout. Find the maintenance pass on a side path to open the locked routes, then leave safely to keep the pass for future dives. The map remembers visited rooms even after defeat.

Claude-voiced characters and the Claude-written Gazette use the server when configured; otherwise the game uses written lines.

Controls: WASD or arrows to walk, E or click to visit someone. In the Fair: tap J or click to swing, hold and release to charge a heavy attack, Space to dash, Tab for your bag, Q to signal the lifeboat. M mutes. The Controls button offers remapping, presets, tide speed, motion and aiming options.

## Status
Round 1 prototype: village square, Corn Exchange with moving prices, the morning Gazette, four villagers with tips, private buyers who haggle, upgrades, and the night dive.

Next: your explorer crew (hiring, levels, loyalty, betrayal). See `docs/design.md`.

## Deploy
https://saltmarsh.app, behind Google sign-in via Cloudflare Access: see `docs/deploy.md`.

## Test
```
npm install
npm run smoke
npm run test:worker
npm run test:sim
npm run test:input
npm run test:visual
npm run test:assets
npm run test:animation
```
`smoke` plays a full day headless with Playwright (Chromium: `npx playwright install chromium`) and fails on any page error. `test:worker` checks the Cloudflare Worker and its sign-in check offline.
