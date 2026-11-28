# Low Tide Holdings

Run a small excavation company in Saltmarsh Bay, an English seaside town in 1979. Twelve summers ago something stopped on the seafront for one night. The old funfair has been wrong ever since, and full of *trippings*: strange objects worth real money.

By night you go into the Fair yourself, room by room, before the tide comes in. By day you work the village, read the Gazette, trade on the Corn Exchange and deal with your rival, Cormorant Salvage.

## Play the prototype
Open `prototype/index.html` in a browser.

Claude-voiced characters and the Claude-written Gazette only work when the page runs as a claude.ai artifact, because they use the artifact runtime. Anywhere else the game uses written lines instead.

Controls: WASD or arrows to walk, E or click to visit someone. In the Fair: J or click to swing, Space to dash, Tab for your bag, Q to signal the lifeboat. M mutes.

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
```
`smoke` plays a full day headless with Playwright (Chromium: `npx playwright install chromium`) and fails on any page error. `test:worker` checks the Cloudflare Worker and its sign-in check offline.
