# Stage 4 proposal · Bring the inscription home

**Implemented as a temporary prompt.** See the [playtest](../../README.md#vesper-return-playtest). The following brief records the original scope.

**Player outcome.** After visiting Vesper, the player can explain why they might return to Highkeep and tell when the expedition is in position to study the copy. Test this first step of [Knowledge and return](../IMPLEMENTATION_PLAN.md#first-milestone--two-journeys-through-northvale) before committing to a research economy.

## Proposed independent assignment

Build a pure query and a read-only line for the existing observatory report. Try “Bring the copy to Highkeep” away from home and “Copy at Highkeep” while the visiting stack stands on the fortress. Keep the original finding visible. This tests a prompt with no extra orders. It cannot establish whether the research payoff justifies the trip.

- Own only new `src/core/knowledgeReturn.ts`, `src/core/knowledgeReturn.test.ts`, `src/ui/KnowledgeReturn.tsx` and `src/ui/KnowledgeReturn.test.tsx`. Exercise the component in isolation and the journey in Node with strict TypeScript.
- Read `SiteReport` from `src/core/discovery.ts` and the current stack and fortress from `View` in `src/core/valley.ts`. Match the observatory visit by stack ID. Use the existing movement resolver and Northvale fixture in tests. No city data, placement preview or new command is needed.
- Reserve all existing files for the lead, including core types and resolution, session, `App.tsx`, `Discoveries.tsx`, `TileInfo.tsx`, styles, browser scenarios and shared docs. Hand off the component signature and test results. The lead mounts the line in report inspection and verifies the integrated journey.

Exclude inventory, permanent delivery, research spending or selection, seal entry, movement changes, new art and save infrastructure. Derive the line from each snapshot. No new save field or UI history is required.

## Proposed acceptance cases

1. Unseen Vesper and an absent observatory give identical output. A sighting, hover or route preview reveals no copy. Changing a private finding cannot affect the line before a visit.
2. Enter Vesper (25, 11), including on a through-route. Check that the walk precedes investigation and the first visit supplies the prompt once. Revisit without replacing the visit. Under fog, retain the dated report despite unseen changes.
3. Return with Move or Continue. A planned arrival, a stop short and a different stack at home do not qualify. Evaluate the completed snapshot after playback or Skip walk. Passing through Highkeep and ending elsewhere still gives the away prompt in this trial.
4. Repeated inspection and End Turn at home leave the line stable. Inspection never spends movement, advances time, changes a route or awards research. Leaving home restores the away prompt.

## Verification and owner playtest

Follow [README checks](../../README.md#checks). Run `pnpm typecheck`, `pnpm test` and `pnpm build`. After integration run `pnpm smoke:docker` with the active context unchanged. Report actual checks and any Docker gap.

Start fresh, scout Vesper, visit it and ask what the player would do next before suggesting home. Return to Highkeep (11, 17), then leave again. Record whether the prompt made sense or implied a delivery already completed.

**Open owner choices.** Should crossing Highkeep permanently deposit the copy? Who can use it afterward? When and at what price should seal reading or easier mountain travel become available? A lasting handoff would need explicit arrival ordering and saved history before extending this trial.
