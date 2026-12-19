## Engineering decisions

Use strict TypeScript throughout, React for the management interface, PixiJS for the map, Vite, pnpm, Vitest and Playwright. Target desktop browsers on macOS and Linux first. Use Zod for external content when needed. Defer desktop packaging. No JVM process, separate backend or game editor required.

Start with one project and ordinary directories. Keep the core importable in Node without browser globals. Separate session orchestration, presentation, rendering and React components. Share types and pure queries. Only introduce a separate package when it buys something concrete.

### Communication and ownership

- A command expresses intent. One handler validates it against current state. A rejected command leaves state unchanged. Queries such as previewRoute are pure, share rules with execution and respect what the player knows.
- Use an in-process queue like a channel with one deterministic consumer. A command and its immediate consequences run to completion before the next command. No asynchronous races, broker or distributed messaging infrastructure. Direct function calls are fine for calculations and invariants.
- A domain event records a fact after a change. As reactions appear, append their events to a FIFO queue and drain iteratively in explicit order. Document phase dependencies. Bound runaway chains and retain causal information for debugging. Keep a failed transition from exposing partially resolved state. Avoid building a generic bus in advance.
- Start with a movement result and an ordered list of facts. Introduce reaction handlers when a second system needs one. For a future example, movement reveals ruins, discovery grants experience and recovering an inscription unlocks research. Movement knows nothing about research.
- Each domain system owns writes to its state. Keep turn phases explicit. Future scheduled actions belong to saved game time. Use controlled randomness, stable iteration and no wall clock in game rules. Cosmetic randomness must never affect outcomes. Prefer snapshots and command logs over full event sourcing.
- Presentation receives a player-visible snapshot and ordered facts sufficient to animate the change. PixiJS owns camera, scene graph, frame updates and transient sprite positions. React owns panels and interaction state. Keep simulation time, animation time and ambient motion independent. Skipping playback must lead to the same result. Avoid leaking hidden facts through traces shown to the player.
- A modifier affects a calculation before resolution. A reaction follows a fact. A delayed action has a due turn. Keep these distinct and implement concrete mechanics before designing any content language.


### World creation and procedural generation

Keep Northvale as a handcrafted scenario and a repeatable regression fixture, including after generated maps become playable. The boundary today is `createSession(initial = valley())`. A session accepts an initialized `Game`. Movement, discovery and rendering should behave identically for equivalent worlds regardless of how they were built.

**While Northvale is the only map**

- Keep placement decisions in scenario construction. A mine rule should work for two mines in different locations. Use the site kind for shared rules and the stable instance ID for a particular mine's history. Reserve Northvale coordinates and names for scenario content and scenario-specific tests.
- Use map-local tile IDs and shared coordinate helpers. The current 32 × 32 grid is a prototype constraint. Avoid spreading that assumption into new rules. Generation can start on the existing grid.
- Keep terrain, sites and player knowledge separate. Apply the usual visibility rules to the starting position. Previews and renderers receive only the player's view.

**When adding a second world source**

1. Extract shared initialization from `valley()`. Both the handcrafted builder and a seeded generator should supply terrain, named sites with stable IDs and starting positions. Initialize turn state, movement and first observations once in the shared code. Introduce map dimensions into the world and coordinate helpers when sizes actually vary.
2. Make generation reproducible from a seed, generator version and settings. Keep generation randomness independent of gameplay and cosmetics. Save the realized world and its history so a generator update cannot change an existing campaign.
3. Test repeatability and playability across fixed seeds. Check valid starts, unique site IDs, legal placement and required routes using the game's movement rules. Distinguish sites that must be reachable immediately from those intentionally gated by later abilities. Keep a failing seed as a regression case.

Playtest whether the terrain creates meaningful choices. In Northvale the ridge and guarded pass offer different approaches. A generated valley can pose the same decision with different geography.

### Walking map decisions

- The fixed scenario and rules live in `src/core`. Tile IDs are zero-based row-major integers. UI coordinates start at (1, 1). The session commits a resolved state before notifying the caller. Reentrant requests wait in FIFO order.
- Route search prioritizes earliest arrival, then most points left. Full resets make an earlier visit at least as useful as a later one. Equal labels retain the first path found, with cardinal neighbors first and clockwise ordering within each group. A linear frontier scan keeps this small map simple.
- Only explored terrain reaches the UI. Sight is a radius of seven for Elin and four for Highkeep, without occlusion. Static terrain stays known. The session keeps the destination and replans from current knowledge. A newly unreachable goal is cleared. Refreshing the page resets play.
- React owns selection, pending input and the displayed snapshot. Ordered walk facts drive playback. Input is locked during movement except for skipping. Tab hiding and reduced motion finish playback immediately. The renderer draws on changes and during walking, with shared nearest-neighbor terrain textures per variant. Camera and picking use CSS pixels, with device resolution applied at the canvas. The renderer owns texture and listener cleanup.
- React binds Enter to the existing End Turn button. Its disabled state gates keyboard and mouse input together. DOM shortcut tests use jsdom. Playwright covers native key activation in the full game.

### Discovery and inspection

The scenario owns landmark IDs and positions independently of terrain. After initialization, each successful step and each turn change, reveal terrain and observe visible landmarks in scenario order. Discovery owns the reports, ordered by first sighting. A walk or turn fact precedes any new discovery and first investigation facts. Reports persist in session state. A future save will need the original visit and last observation because neither can be reconstructed from the current world alone.

The player snapshot excludes world site definitions. A sighting copies the observable condition. Only the first visit adds a finding. Out-of-sight reports retain the earlier observation until sight returns. Route search has no site costs. Pixi draws markers from reports and React keeps the inspected tile separate from the simulation destination. Hover temporarily overrides inspection. Playback and skipping publish the same completed observations.
