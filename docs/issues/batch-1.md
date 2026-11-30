# Issues, batch 1 (draft)

Draft for Andrey's review. None of these exist on GitHub yet. Each is sized to be one Codex branch and one PR, except the ones marked **Andrey** (a decision or a playtest, not code). Milestones are in `docs/ROADMAP.md`.

Labels: `m0` to `m7` for the milestone, `code`, `docs`, `decision`, `art`.

---

## M0: Foundation

### M0-01 Make the coast the default game
Labels: m0, code
- Remove the `?coast` gate. Opening the game starts the coast slice. The funfair dive moves behind `?fair`.
- The 2D/3D switches and the `?lookdev` and `?adult` flags keep working.
- Acceptance: `npm run smoke`, `test:sim`, `test:input` and `test:worker` pass, updated for the new default. No test is deleted to get green.
- Touches: `prototype/main.js`, `prototype/index.html`, the tests that open `?coast`.

### M0-02 Spike: calling Claude from the browser with the player's own key
Labels: m0, docs
- Find out, with a minimal test page and a real key kept out of the repo, whether OpenRouter and Anthropic can be called straight from a browser: CORS, required headers, streaming, error shapes.
- Output: `docs/byok.md` with the findings, a recommendation, and what to tell the player about cost and key storage.
- Acceptance: a written answer for each provider, with any failed attempt recorded. No key in the repo or build.
- **Andrey** provides a throwaway key as a local environment variable, never in chat.

### M0-03 Hosting plan: private preview and public play
Labels: m0, decision
- saltmarsh.app sits behind Cloudflare Access. Decide how to separate a private preview from public play, and what the Worker still does once it no longer holds a key.
- Acceptance: a short decision record in `docs/deploy.md`. Any Cloudflare change needs Andrey's yes.
- **Andrey** decides.

### M0-04 Client-side Claude, after the spike
Labels: m0, code
- Depends on M0-02.
- A settings panel to enter, test and clear a key. Stored in `localStorage` only. The existing fallback text stays for every call.
- Remove the Worker's key requirement without breaking its asset serving.
- Acceptance: with no key, every Claude feature shows its written line. With a bad key, the same, with a clear message. The key never appears in a request to our own server, in logs or in the build. Worker tests are updated.
- Touches: `prototype/claude-shim.js`, `prototype/main.js`, `prototype/shop.js`, `worker/index.js`, `tests/worker.mjs`, `CLAUDE.md`.

### M0-05 Load-size report and budget
Labels: m0, code
- `dist` is 52 MB, 45 MB of it the experimental adult character. Measure what a first visit downloads and when the game becomes playable.
- Lazy-load the experimental assets so they do not load unless used.
- Acceptance: a report in `docs/performance.md` with measured numbers, and a proposed budget for Andrey to approve. No budget numbers are invented before measuring.

### M0-06 Asset license ledger
Labels: m0, docs, art
- Build one table of every file that ships in `dist`: source, license, whether credit is required, whether it is a placeholder. Start from `art/CREDITS.json` and the license files already in the repo.
- Acceptance: every shipped file has a row. Unknown rows are listed as blockers, not guessed. A script fails the build if a shipped file has no row.
- Note: this records what the files say. It is not legal advice.

### M0-07 CI
Labels: m0, code
- Run build, smoke, `test:worker` and `test:sim` on every PR in GitHub Actions. Measure how long `test:production` takes before deciding what runs per PR and what runs nightly.
- Acceptance: a PR with a deliberately failing test is blocked. The workflow caches dependencies and Playwright's browser.

### M0-08 Audit of the retired old-design systems
Labels: m0, docs
- For the Corn Exchange, Gazette, village square, real-time shop, private-buyer haggling, bag puzzle and Tom's choices: what does the code do, what depends on it, and what would the coast game use? Recommend keep, shrink or cut for each.
- Acceptance: a table in `docs/audit-old-systems.md`. No code is removed in this issue.
- **Andrey** decides each row afterward.

### M0-09 Repo size and art storage
Labels: m0, decision
- `art/` is 319 MB (275 MB in `art/lookdev`) and `.git` is 122 MB. Propose what stays in git, what goes to Git LFS, and what moves out. Do not rewrite history in this issue.
- **Andrey** decides.

---

## M1: First Expedition

### M1-01 Slice decisions
Labels: m1, decision
- Resolve the items in the "Decisions still needed" list of `docs/coastline-first-slice.md` and the open questions in `docs/design.md`: the first job and who gives it, the player's identity, the team, the first region's landmarks, the first fragment families, defeat and recovery numbers, gas arrival timing.
- Output: a short decisions file. I draft options with a recommendation for each. **Andrey** picks.
- Blocks M1-03 to M1-09.

### M1-02 Full-loop test harness
Labels: m1, code
- A scripted browser test that plays the slice from the first screen to the revisited route, plus a manual checklist `docs/playtest.md` and a note template.
- Acceptance: the script fails when any step of the loop breaks. The slice as it exists today passes or fails honestly; it is not mocked to pass.

### M1-03 Tide as a traversal rule
Labels: m1, code
- Replace the dive countdown with a predictable tide cycle that opens and closes routes. Show where the tide is and where it is going.
- Acceptance: simulation tests for tide state at any time. A route that is closed at high tide and open at low tide. No hard expedition timer.

### M1-04 Gas system
Labels: m1, code
- Persistent gas areas and arriving gas. Some arrivals have a warning and some do not. Mask on and off by hand while moving. Filter drains slowly in clean air and faster in gas.
- Acceptance: tests cover the filter rates, the warning and no-warning arrivals, and an accessible way to read the state. Numbers are named constants with the reasons in comments, to be tuned in play.

### M1-05 Hand-drawn map and notes
Labels: m1, code, art
- A map that records coastline and landmarks as the player passes them, with notes the player can add. Saved with the game.
- Acceptance: map state survives reload and a save migration, with a regression test. The look is a placeholder until Andrey approves it.

### M1-06 Defeat and recovery
Labels: m1, code
- A safe pocket whose contents survive defeat. Belongings outside it stay where the player fell. Another actor can reach them first.
- Acceptance: tests for each rule and for a save made mid-recovery. The pocket size and the time limit are named constants taken from M1-01.

### M1-07 Home loop with real buyers
Labels: m1, code
- Research, sell and build at the house, with at least two buyers who offer different prices and wants. Keep or sell a fragment.
- Acceptance: deterministic tests for offers, selling and building. Authored text only, no model call.

### M1-08 The first person you meet
Labels: m1, code
- One encounter with a person on the first expedition. How the player prepared and treated them changes the first dangerous encounter. They can be put down and carried to clean air.
- Depends on M1-01 and M1-04.
- Acceptance: tests for both treatments and their different outcomes, and for the persistence of the result.

### M1-09 First region, hand-authored
Labels: m1, code, art
- Three or four large connected areas of cliffs and sea caves, with tide-gated routes and one place to revisit. Placeholder art is allowed and labelled as such.
- Depends on M1-01, M1-03.
- Acceptance: every area is reachable, every area has a safe way back, and a test checks both.

### M1-10 Playtest 1
Labels: m1, decision
- **Andrey** plays the first 10 minutes and the whole loop, and fills in the note. The exit test of M1 passes or it does not, and the notes decide what changes before M2.

---

## Order and parallel work
- Start now, in parallel (disjoint files): M0-01, M0-02, M0-05, M0-06, M0-07, M0-08, M0-09.
- Needs Andrey first: M0-03, M1-01.
- Then: M0-04 after M0-02. M1-03 and M1-04 after M1-01, and they can run together if they use separate files.
- M1-10 comes last.
