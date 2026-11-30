# Low Tide Holdings

Run a small excavation company in Saltmarsh Bay, an English seaside town in 1979. Twelve summers ago something stopped on the seafront for one night. The old funfair has been wrong ever since, and full of *trippings*: strange objects worth real money.

By night you go into the Fair yourself, room by room, before the tide comes in. By day you work the village, read the Gazette, trade on the Corn Exchange and deal with your rival, Cormorant Salvage.

## Play the prototype
Run `npm install` and `npm run dev`, then open the local address printed in the terminal. The game now uses JavaScript modules, so opening the HTML file directly is not supported. The experimental 3D dive and shop are enabled by default; add `?2d` to use the original views.

For the work-in-progress Midway art benchmark, use `?lookdev` and enter the Fair. The crab model is static and the stall is a blockout; neither is a finished production asset.

To try the adult character with the experimental dodge, use `?lookdev&adult` and enter the Fair. The oilskin outfit is still under development; the standard character remains available without `adult`.

For the desktop coastal slice, open `?coast&lookdev&adult` and choose **Visit team house**. Begin an expedition, find the maintenance pass and an artifact, then return to the shore exit. At the house you can research or sell the find; research and build the signal key to open a new area on a later expedition. Press G to put the mask on or take it off. This is an early fixed-layout prototype: the house and market are menus, and the adult oilskin and mask remain experimental. The player uses directional sprites in the 3D coast. Add `&mesh` to compare the 3D player at the same camera.

For a generated expedition, open `?coast&gen&seed=123` and choose **Play coastal expedition**. Omit `seed` to use 980. The maintenance pass opens the blockout gates, and each expedition rebuilds the coast from the URL seed. Run `npm run coast:map -- 123` for a text map.

The Fair has a stable layout. Find the maintenance pass on a side path to open the locked routes, then leave safely to keep the pass for future dives. The map remembers visited rooms even after defeat.

Claude-voiced characters and the Claude-written Gazette use the server when configured; otherwise the game uses written lines.

Controls: WASD or arrows to walk, E or click to visit someone. In the Fair: tap J or click to swing, hold and release to charge a heavy attack, Space to dash, Tab for your bag, Q to signal the lifeboat. M mutes. The Controls button offers remapping, presets, tide speed, motion and aiming options.

## Status
The game is now a coastal expedition game (see `docs/design.md`); the village, Corn Exchange and Gazette from the first prototype belong to the archived funfair design. Today the coast is a fixed-layout early prototype behind `?coast`. Plan and milestones: `docs/ROADMAP.md`.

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
