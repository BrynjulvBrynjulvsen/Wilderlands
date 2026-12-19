# Wilderlands — Codex project handoff

Target checkout on this Mac is /Users/brynjulv/code/wilderlands. The repo was empty on main when inspected on 19 December 2026. Inspect it again and respect any existing files. This document supersedes the earlier Godot draft.

## Start here

Use this handoff to establish durable repository context. Put the design section in docs/GAME_DESIGN.md, record the technical decisions in docs/ARCHITECTURE.md and put concise contributor guidance in AGENTS.md. Keep the README focused on running and testing the project. Then implement the walking map increment below. Stop after verifying that increment and report what was actually run, what remains unverified and which decisions merit human review. Do not publish or push.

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

### Guidance for collaborating with the owner

The owner is a staff engineer experienced in Kotlin, Go, TypeScript, React, Elm, distributed systems and event-driven architecture. Assume fluency in those areas. Explain unfamiliar game engineering trade-offs, especially when normal application practices can mislead. Identify the most consequential review points for each change and give a practical way to inspect them.

For relevant changes review frame allocations, batching, overdraw, texture ownership, ticker and listener cleanup, camera transforms, pixel alignment, DPI, input during playback and suspended tabs. Distinguish measured problems from hypotheses. Do not optimize speculatively. For gameplay changes review deterministic ordering, player information, save implications, exploits and repetitive chores. Keep the design and decisions current.

### First increment acceptance

Use a fixed 32 × 32 valley with a fortress, one hero, a ridge and distinct placeholder terrain. Include camera pan and zoom, selection, hover path with arrival turn, right-click movement, End Turn, basic visibility and a small information panel. Preserve a route across turns and let the player continue it. Specify movement budget, diagonal costs, corner rules and unknown terrain behaviour in tests. Do not let route previews reveal hidden obstacles. Keep art generation, combat and research outside this change.

Run type checking, core tests, a production build and a browser smoke test. Verify preview versus execution across turn boundaries, illegal movement, determinism and identical results with animations skipped. Exercise pointer picking after pan and zoom. Inspect a screenshot for alignment and readability. Give the owner a short manual playtest and document runnable commands.

# Wilderlands — game design

Living design document · Draft 0.2 · 19 December 2026

**Design promise** — On turn 200, the player should still be excited to equip an expedition and set off into the unknown. A powerful civilization makes stranger and more ambitious journeys possible.

## What we want to preserve

- **A few places worth remembering.** The wizard invests deeply in a fortress and its settlements. A remote outpost should never add another full production queue to manage.
- **A world with a history.** Monsters roam and lairs can be occupied again. A cleared site retains the consequences of the player's visit. Familiar territory can reward a return trip.
- **Knowledge changes the map.** Research, equipment and hero specializations open routes and reveal uses for old discoveries. A player can learn about a destination long before they can exploit it.
- **Readable decisions.** Show travel time, known dangers and the cost and benefit of extending protection before the player commits. Distinguish current observations from old reports.

## The first twenty turns

Build one handcrafted valley. The following values are experiments. Adjust them after watching someone play.

A fortress sits on grassland beside a river. An abandoned mine is just outside the wards, across a wooded ridge. The longer route follows a valley past a lair. Beyond the ridge stands a sealed observatory. The player has one party and enough magical capacity to protect one approach.

1. Scout either route. Preview movement in turns and reveal the cost of securing each tile as it becomes visible.
2. Clear the lair for a temporary respite or cross the ridge at a higher movement cost. Resolve a fight immediately and explain the result.
3. Secure the mine to improve the settlement. Allow the player to preview which protected tiles would be lost if they redirect power.
4. Discover the observatory and record its location and entry requirement. Offer a research choice between reading the seals and cheaper mountain travel. Give the hero one advancement that changes the other route.
5. Change conditions on the return journey. A roaming band can occupy an abandoned lair beyond the wards. Preserve its previous loot state. Allow a second expedition to reach the observatory by a different route.

**Playtest questions** — Can the player explain why they chose a route? Did they remember the observatory without a mandatory quest marker? Did they want another turn to try a plan of their own? If returning to the lair felt like maintenance, change how the region recovers before adding more enemies.

## Build order

| Increment | Playable result | Check before moving on |
| --- | --- | --- |
| Walking map | 32 × 32 square grid, eight directions, camera, selection, click to move, movement points, end turn and fog | A route preview and the executed journey agree across a turn boundary. The party cannot squeeze through two blocked corners. |
| Expedition | One hero, one lair, simple combat, treasure and a level choice | A cleared lair cannot pay out the same unique item twice. |
| Domain | Fortress, protected terrain, one working mine, one roaming band | A mine stops contributing when protection is withdrawn. The preview predicts the loss. |
| Return journey | Two research options, a sealed site and a prototype outpost | The player can solve a previously visible problem in a new way. The outpost has no production queue. |

### Influence experiment

Compare a uniform radius with terrain-weighted expansion on the same map. Start with weighted path cost from the fortress. Let the player select a target and preview the cheapest connected corridor. Reserve capacity for each protected tile once, even where corridors overlap. Count a tile as safe for settlement use only while connected to an active source. Initially prevent new hostile spawns inside the wards. Decide separately whether existing enemies can enter.

Keep movement cost and protection cost independent. A ranger can make a forest easy to traverse without making it cheap to settle. Test whether selecting corridors is worth the extra clicks. If it becomes a chore, try automatic coverage with a player-selected direction.

## Future features and decisions to keep open

These are possible directions. Add only the small accommodation in the middle column when touching the relevant code. Defer the rest until there is a playable need.

| Future direction | Keep open now | Defer |
| --- | --- | --- |
| Deep settlements and specialized outposts | Track sources of protection separately from settlements. Identify a resource deposit independently of its current beneficiary. | Multiple city economies, logistics and remote construction |
| Branching magic and lost knowledge | Give discoveries and research stable IDs. Let a discovery unlock a research option without granting the spell. | Large research graphs, schools, rituals and artifact crafting |
| RPG parties and equipment | Give each hero an identity independent of party membership. Ask for capabilities such as reading seals when evaluating an action. | Class trees, companions, inventories and injuries |
| Tactical battles | Pass a snapshot of participants and terrain into combat and apply a result once. Keep the overworld able to wait for a result. | Battle maps, tactical AI and spell targeting |
| Rival wizards and diplomacy | Track ownership separately from visibility. Keep the active player out of terrain definitions. | Rival economies, diplomacy and victory conditions |
| Additional planes and generated worlds | Keep coordinates local to a map. Load the handcrafted scenario into the same world model used by play. | Portals, world generator, map editor and scenario validation tools |
| Modding and multiplayer | Keep content IDs stable and player actions explicit. Record the seed and ordered actions for debugging. | Public mod API, network protocol, lockstep guarantees and compatibility commitments |

### Visual direction

Original, richly coloured fantasy pixel art with the overhead readability of early 1990s strategy games. Try 48-pixel square terrain tiles first. Use separate layers for ground, landmarks, units, wards and fog. Keep silhouettes legible at normal zoom. Show protection and movement with distinct shapes as well as colour.

Start with flat terrain and simple markers. Generate one small reference set of original art for the fortress, mine, lair, observatory and hero. Review them together at gameplay size for perspective, light direction, palette and scale before generating variations. Check tile seams in a repeated grid. Keep source images separate from imported game assets and record provenance.

### Working with coding agents

Give each task one player-visible outcome, a small scenario and an acceptance test. Ask for a short account of what was actually run. Review the rule changes and play the scenario before broadening scope. Record a changed design decision here with its date and the playtest observation behind it.

**First task** — Put a fortress, a hero and a ridge on screen. On hover, show the route and the turn of arrival. On right-click, walk as far as this turn allows. End turn and finish the journey. Test terrain costs and impassable corners in the core. Leave research, combat and generated art out of this change.
