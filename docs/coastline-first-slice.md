# Coastline: first playable slice

Working plan based on the visual interview and questionnaire. The goal is a small playable version of the complete loop, not a full campaign. The established world direction is in `world-lore.md`; older prototype details may conflict with it.

**Target:** a desktop-browser game with WebAssembly, distributed through a direct web link. Phones and tablets are outside the first-release scope. The current prototype is JavaScript/Three.js; its WebAssembly architecture has not yet been selected or implemented. Decide which components need WebAssembly and how they integrate with rendering before committing to a rewrite.

**Opening direction:** Someone the player knows in town asks them to repair or retrieve needed equipment. The player leaves with almost no knowledge of the coast and learns by exploring. A hand-drawn map gradually records coastline and major landmarks, with notes added by the player. Preparation, route and treatment of someone encountered influence the first dangerous encounter; the trip's outcome depends on discoveries and choices. Returning to the house should feel like relief and give the player time to prepare. The specific job and choice-to-encounter connections still need to be designed and tested.

## Player experience

From the team's house in town, prepare filters and equipment; travel to a persistent, generated coast; explore, deal with environmental danger, people and creatures, and retrieve an artifact; return to research it with the team or consider offers at the dockside market. Use a discovery to build a tool, then revisit a route it opens. If defeated, return later to recover some belongings.

## First-slice scope

1. **A persistent coast.** Generate a small connected sample of regions with a dominant landscape, safe entry, a reachable return route and at least one place to revisit. Persist the generated layout and player discoveries. Test multiple seeds for reproducibility, reachable objectives and safe returns. The full multi-region coast and travel unlocks remain later work.
2. **One local explorer.** Establish an adult 1979 coastal-workwear target, long oilskin and full-face mask. Support movement, combat, manual mask use while moving and a genuine dodge. Review silhouette at the game camera and inspect outfit deformation through all required actions.
3. **Gas and the environment.** Make the unnatural blue-green gas recognizable, with a mix of persistent contaminated areas and arrivals that can be warned or surprising. Drain mask filters in gas and more slowly in clean air. Changing tides and gas should create pressure without a strict expedition timer; the existing prototype's countdown still needs to be redesigned. Make exposure and recovery understandable and recoverable; test it with actual play.
4. **Expedition risk and return.** Include a small number of hazards and encounters. Make combat one part of exploration, with people distinguishable enough to avoid accidental harm. After defeat, a safe pocket protects its contents, while the remaining belongings can be recovered or taken first by others. Choose and test exact capacity and recovery rules before implementing.
5. **Artifacts and research.** Include a small set of device-fragment finds, at least one hazardous to carry. Let the team identify and catalog a find and discover at least one combination through a mix of clues, research or experimentation. Build one useful traversal or safety device and use it to revisit a route.
6. **Town and trade.** Provide a minimal house and dockside market, a small local research team, and more than one buyer offer. Let players keep an artifact for research or sell it. Give team members clear roles; names and personalities are not yet decided.
7. **Continuity and consequences.** Track the player's discovered map and catalog, significant finds and constructed equipment. Design a testable response to rescuing or harming exposed people; rescue requires found or built nonlethal equipment. Details of reporting and relationship consequences are not yet fixed.

## Acceptance for the slice

- A new player can complete the prepare → explore → recover artifact → return → research or sell → build → revisit loop without developer intervention.
- Generated coast samples are reproducible, navigable and distinct enough to inspect; saved worlds survive reload and a generator update strategy is documented.
- Gas and filter state are readable, including while moving and with accessibility settings; the player gets a fair way to respond even to surprising arrivals.
- Defeat and recovery preserve the rules communicated to the player, without losing unrelated progress.
- The character, gas, items and routes are legible at the chosen camera scale; actual runtime visuals and animations receive human review.
- Relevant automated simulation, persistence, interaction, browser and production checks pass. Record asset provenance and retain unresolved art and historical accuracy questions.
- The production web build loads on supported browsers, survives reload, handles failed asset loads and storage errors, and meets measured load-time and frame-rate targets on agreed devices. Hosting, versioned updates and save migration are verified before public release.

## Decisions still needed

- Exact combat controls and nonlethal equipment; defeat and retrieval rules; gas arrival tells and timing.
- Character identity and the local team's people, roles and relationships.
- The first coast's size, terrain, specific landmarks and how region-to-region travel unlocks.
- The first artifact families, hazards, combinations, buyer personalities and prices.
- The scope of adaptive or procedural narrative, and how world facts remain consistent.
- Which existing prototype systems and assets to retain, replace or rebuild for this direction.
- Supported desktop browsers and minimum device requirements, hosting and the role of WebAssembly in the runtime.
