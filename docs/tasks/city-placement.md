# District placement preview

**Implemented as an opt-in trial.** See the [playtest](../../README.md#district-placement-playtest). The following brief records the original scope. This task can run against a fixed player view without the inscription, research or any other Stage 4 change.

## Player outcome

Compare two one-tile locations near Highkeep, explain what developing each would cost or benefit, then cancel without changing the expedition. Test one [city design experiment](../GAME_DESIGN.md#growing-a-city-on-the-world-map) in isolation.

**Open owner choices.** Which district and trade-off should we test? Which known conditions rule out a location, and which consequences should the player see? Should the preview use a footprint outline or district artwork? A proposed fixture pairs a market beside farms with a possible future dock location. Treat adjacency, values and land uses as fixture assumptions pending owner selection.

## Proposed handoff

- Own new files only under `src/core/city/`, `src/ui/city/` and `src/render/study/city/`, including colocated tests, plus `e2e/city-placement.spec.ts`. Supply a pure Node-compatible query, local preview controls and a disposable map overlay in strict TypeScript.
- Read the player-facing `View` from `src/core/valley.ts` and use existing grid helpers. Pass only known fields and explicit player-visible fixture data to the query. Keep draft selection in React. Treat session, camera and terrain placement APIs as read-only.
- Reserve shared files for the lead, including Northvale, session, app entry and shortcuts, map renderer, atlas, proof runner, build configuration and project docs. Agree on an opt-in fixture entry, tile input and overlay attachment with the lead before integration. Run isolated tests while awaiting wiring.
- Exclude construction commands, persistence, turn processing, economics, population, exploration changes and new production assets. No changes to movement, wards or supply.

## Proposed acceptance scenario

1. Open the fixture between walks with a journey planned. Compare both locations at normal zoom. Show affected known neighbors and explain the difference. Try a visibly blocked tile and check the reason. Ask the player which tile they would preserve and why.
2. Change unseen terrain, resources and occupants behind identical knowledge. Require identical candidates, explanations, totals and visible geometry. Distinguish remembered evidence from current observations. Leave unknown effects uncertain.
3. Pan and revisit each candidate. Follow [strategy controls](../GAME_DESIGN.md#strategy-controls--19-december-2026). Show shortcuts, respect focus and guard against held Enter and playback input. Escape restores focus, terrain and the planned journey. Reopening never dispatches orders or advances time.
4. Include a [connected scene proof](../../art/README.md#required-checks-for-terrain-features) at 1× and 2× on open ground and a wooded boundary. Check alignment, continuous edges, route readability and cancellation. For artwork, verify [ground contact and overlap](../ART_DIRECTION.md#terrain-integration), shadows and doorway clearance. Share one footprint between preview and proof.

## Verification

Follow [README](../../README.md). Run `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm art:proof` and, after lead integration, `pnpm smoke:docker` without switching Docker context. Report missing Docker coverage, proof paths, the player's reasoning and any measured rendering costs separately from suspected issues.
