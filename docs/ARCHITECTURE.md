## Engineering decisions

### Live hex world

[Hex geometry](../src/core/hex.ts) keeps Northvale's row-major addresses. Point-up cells on odd rows shift east by half a width. All six edges count equally. Cube distance governs projection, sight and ward spacing. Travel, shipments and monster reach traverse legal edges. Recompute derived fields and any stored journey from its destination when migrating old data. A stored supply path must be revalidated before use. The fully revealed [expedition study](../art/README.md#playable-hex-expedition) remains isolated.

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

Use the [regional site cases](GAME_DESIGN.md#sites-in-a-changing-region) to evaluate placements. Scenario construction chooses a location, occupants, behaviour and reward policy. The simulation owns changes to those occupants, reachable targets and claimed rewards. Keep the reason a generator chose a site out of its runtime rules. For example, a pack placed near a potential supply trail should respond to actual traffic there, even if the player establishes a different route. A placement check can inspect the complete candidate world. In play, route warnings and forecasts still use only player knowledge.

### Units and stacks

Northvale has one player [stack](GAME_DESIGN.md#units-and-stacks). It owns the map position, remaining movement, destination and an ordered list of one to nine living units. Units have stable IDs, figure stats, current HP and capabilities. Construct stacks with `createStack`. Check distinct member IDs, unique capabilities per member, health limits, valid map positions and whole movement points within the turn budget. A pending destination must differ from the current tile. Terrain reachability is checked when planning from player knowledge. Move and Continue address the stack by ID. A stale ID fails before route planning. Turn refresh changes stack movement and preserves the members and destination. The map still depicts Vaelith. Her sprite has no role in determining who can act.

The sidebar renders the stack in membership order and fills unused slots with inert placeholders. Health bars use current HP divided by the full complement’s HP. The portrait and detail view share the map atlas URL and frame order. Units without artwork use initials. React tracks the inspected unit by ID. The native dialog confines focus. Escape and Close clear the selection immediately so reopening the same unit works even before the browser delivers its close event. Unit inspection sends no simulation commands. Save stack and unit IDs, membership, health, capabilities, travel and discovery history when persistence arrives. Keep dialog focus and derived totals transient.

The core checks individual requirements across every traveller and shared or enabling requirements through at least one living provider. Use the same query for future previews and resolution. For an Engineer requirement, identify eligible living members and validate the actual builder when the order resolves. Recheck eligibility when membership or survival changes. Retain the builder's identity for history without tying an operating anchor to their continued presence.

For [figure health](GAME_DESIGN.md#figures-healing-and-death), store current HP per unit and derive surviving figures as `ceil(currentHP / hpPerFigure)`. Bound HP between zero and the full complement times HP per figure. Check for death before adding ordinary healing. Preserve the dead unit’s identity and spell eligibility independently of the travelling stack, even if its last member dies. Save that state while remains matter. Revalidate the target at spell resolution so a second spell cannot reuse remains already raised or consumed.

Discovery belongs to the player. The first visit records the stack ID and turn. Address encounters to the stack and individual feats to the unit responsible. Keep first visits and unique rewards keyed to the site across changes of membership. An expedition without heroes must be able to finish an encounter without triggering a hero advancement prompt. With several heroes, identify the recipient of any personal effect explicitly.

Derive attack from surviving figures and attack per figure. Use the same calculation for previews, damage resolution and healing so no separate attack total can drift.

### Battlefield remains · proposed

Keep [fresh remains and lasting features](GAME_DESIGN.md#battlefield-remains) independent. Record the tile, dead unit identity and expiry turn for each available target. Expiry follows world turns even under fog. Check expiry and consumption again when resolving a spell. Group targets by tile for display and retain only dated observations outside sight.

At battle resolution, calculate the value lost in this battle from the final casualties. Below the threshold, skip the feature roll entirely. Otherwise apply eligible Death magic to the probability and roll once using deterministic game randomness. Persist the result across save and reload. Later use or expiry of remains cannot change that result.

Add a new feature’s contribution before checking control. Defer spawn checks until a later turn, after any removal and recalculation of control. Test repeated battles on the same tile without overwriting an existing site or refreshing older remains.

### Wizard power

Keep generation, the standing allocation and accumulated balances in the simulation. A valid order assigns the entire budget in whole points. Resolve only the final allocation on End Turn. Credit mana, research and skill once, and use the same allocation for that turn’s influence step. Persist the standing plan and totals when saves arrive. Keep drafts and locks in the UI.

Redistribute unlocked points in proportion to their earlier amounts. Where all weights are zero use equal shares. Give remaining points to the largest fractional remainders with ties in gauge order. Keep a baseline while editing one gauge so dragging back restores its original distribution. Display percentages as rounded summaries. Only point amounts determine payouts.

The stone retains its requested commitment when the influence share drops. Its funded power is the lesser of the request and the influence share. Both the turn step and forecasts use this value. Recheck pending ward orders after any budget edit. The power dialog forecasts known sites using the same per-turn field calculation and dated reports as the map.

### Magical influence

Stage 3A derives the [domain inspection](GAME_DESIGN.md#reading-highkeeps-domain--3a) from the player snapshot. Only known terrain and reported sites contribute. A sighting reveals the local affinity without granting the visit finding. Never substitute private sites when drawing borders. Preserve individual school totals alongside their sum. Highkeep’s projection is independent of sight, movement and route selection.

Tint known holdings in the cached surface. Only stroke a frontier between known controlled and known wild cells. Follow adjacent edge midpoints around shared corners and terminate where evidence ends. Hover and playback reuse the surface. Keep the toggle local to the UI and omit the overlay from saves.

Retain the six school strengths per tile. Sum them for resistance and check every school minimum separately for spawn eligibility. Test equal totals with different eligibility, including a feature that would otherwise qualify itself. Keep placement eligibility separate from recurrence and persistence.

Amberheart uses the ordinary guarded approach and visit sequence. Save the encounter kind, the node’s condition and the current turn’s generation alongside its allocation. A restored mid-turn budget can include income from a ward already removed. Recompute supply from cleared sites and the advanced field only at the next turn boundary. Derive radiation from reported nodes in previews and actual sites in resolution, independently of guardians and control. The connected map paints the reported node as part of the ridge. Wardstones use depth-sorted atlas frames behind the expedition, switching frames when disabled. Placement depends only on Highkeep and reported sites at the tile. The preview and built structure use the same placement.

Persist wardstones in funding order, including location, commitment, accumulated influence and operating state. A tile identifies a tower within a single order revision shared across the network. Append new construction and preserve the slot on explicit relocation. Validate the four-tile minimum against every tower except the relocation source, including disabled and unfunded structures. Use the same placement check for previews and commands. Fund all towers from the outgoing budget in order before advancing their fields together. Compare the strongest arriving projection with local magic and count each controlled, cleared node once. A successful order advances the revision so replaying it cannot charge movement twice or remove a replacement. Zero power preserves the stone. An explicit null commitment dismantles it. The UI owns the unconfirmed order. Validate it again on dispatch, then charge construction and replace the previous commitment together. Movement points may change while a route is saved. Keep the destination and recompute the forecast.

Advance influence once on End Turn before observation and any future recurrence check. The [influence function](../src/core/influence.ts) computes a signed step in integer tenths. Power and ward previews call the same funding transition as End Turn with reports in place of actual sites. Keep the reports fixed and advance both the field and the budget until influence and generation are unchanged. Even a removed stone needs a supply check. Stored balances keep accumulating and do not determine convergence. This termination rule assumes gains route to Mana and shortages can only lower the influence cap. Revisit it if gains can fund influence automatically. Never persist forecast frames. The slider selects a forecast frame. Only the investment order is sent to the core. Moving a stone discards its stored influence so it cannot transport a mature field.

Use the strongest projection at each tile. Compute preview changes from the same snapshot before and after substituting the proposed stone. Never expose hidden sites through counts or markers. The recurrence check uses actual terrain and occupants. Losing control only restores eligibility. It leaves occupation, discovery history and prizes intact. Ordinary reoccupation events arrive in stage 5.

Treat fortress and active anchors as sources of projected influence. An anchor needs identity, type, location, committed strength and operating state. Keep these independent of settlement simulation. Derive coverage and affected operations from current sources so removal previews and resolution use the same rules. Save commitments and damage or occupation where relevant. An inactive source has no field. A disabled wardstone reserves its commitment until removal. Revisit this rule before introducing capture.

Keep [the land's school strengths](GAME_DESIGN.md#magic-of-the-land), the wizard's projection and the site's occupants separate. Derive local power from terrain and feature contributions, including nodes. Use one strict comparison for forecast and resolution given the same inputs. A player forecast must label uncertainty when its inputs are incomplete. Avoid leaking a hidden source through an exact cost or automatically optimized route.

Check control where a new occupant would arise. Recomputing influence must never remove an existing occupant or reset site history. Keep node income separate from the projection used to establish its initial control. Generated scenarios should check that at least one intended early expansion can be sustained with available power.

### Mine shipments

World construction places mines with an ore limit, lairs with a threat range and roads on land tiles. Keep routes out of scenario data. A placement check can use the full map to test access. The [player planner](../src/core/supply.ts) works from charted terrain, road tiles and reported sites. Never use secret obstacles, roads or packs to choose a path or shape a warning.

The [waypoint editor](../src/core/waypoints.ts) inserts a click in the nearest leg of the displayed route. Ties favor the smaller additional hex distance between stops. Keep draft history local to the open worksite so undo follows edit order. Supply orders specify a stable mine ID and ordered waypoints from the fortress. The resolver computes each leg by Dijkstra search with integer cost buckets and a fixed neighbor order. Each leg excludes earlier tiles and later stops. This greedy approach can fail on tight bends where a different approach to an earlier waypoint would work. Players can guide the approach with another waypoint. Only the map overlay and the order preview use the draft. Redraw the overlay when the plan changes, using the world camera.

Save one confirmed path per mine, including its waypoints and last delivery. Keep that path fixed through scouting, changes in road costs and interruptions. Also save roads, ore and fortress reinforcement. Recompute reach and yield from the path. Resolve one shipment per active mine against actual terrain, occupants and outgoing control before advancing funding. Shipment events identify the mine and delivered amount. They omit the cause of a shortfall.

The delivery forecast reuses the ward timeline. Evaluate each standing route once against known terrain and reported threats. Compare its current output with the proposed field at offset zero, then with each subsequent field. A change at offset N affects the shipment arriving on current turn + N + 1. Include both loss and recovery when a replacement field takes time to grow. Scrubbing the ward slider changes the displayed coverage, leaving the shipment dates fixed.

### Walking map decisions

- The fixed scenario and rules live in `src/core`. Tile IDs are zero-based row-major integers. UI coordinates start at (1, 1). The session commits a resolved state before notifying the caller. Reentrant requests wait in FIFO order.
- Route search prioritizes earliest arrival, then most points left. The wounded turn still grants 30 MP, enough for the most expensive legal step (20 MP). An earlier visit remains at least as useful as a later arrival. Revisit this assumption if a turn can begin below a step’s cost. Equal labels retain the first path found, clockwise starting at the northeast edge. A linear frontier scan keeps this small map simple.
- Only explored terrain reaches the UI. Sight is a radius of seven for the stack and four for Highkeep, without occlusion. Static terrain stays known. The session keeps the destination and replans from current knowledge. A newly unreachable goal is cleared. Refreshing the page resets play.
- React owns selection, pending input and the displayed snapshot. Ordered walk facts drive playback. Input is locked during movement except for skipping. Tab hiding and reduced motion finish playback immediately. The renderer draws on changes and during walking, with a cached nearest-sampled terrain layer. Camera and picking use CSS pixels, with device resolution applied at the canvas. The renderer owns texture and listener cleanup.
- React binds Enter to the existing End Turn button. Its disabled state gates keyboard and mouse input together. DOM shortcut tests use jsdom. Playwright covers native key activation in the full game.

### Discovery and inspection

The scenario owns landmark IDs and positions independently of terrain. After initialization, each successful step and each turn change, reveal terrain and observe visible landmarks in scenario order. Discovery owns the reports, ordered by first sighting. A walk or turn fact precedes any new discovery and first investigation facts. Reports persist in session state. A future save will need the original visit and last observation because neither can be reconstructed from the current world alone.

The player snapshot excludes world site definitions. A sighting copies the observable fields for its site kind. Lair reports carry typed occupation. Use `isGuardedSite` on reports for forecasts and on actual sites for encounter resolution. Keep display labels in the UI. Only the first visit adds a finding. Out-of-sight reports retain the earlier observation until sight returns. Route search has no site costs. Pixi draws markers from reports and React keeps the inspected tile separate from the simulation destination. Hover temporarily overrides inspection. Playback and skipping publish the same completed observations.

After reconstructing a route in travel order, annotate the first step with a report of an occupied lair. Use the preceding tile or the traveller's starting tile as the approach. Unknown ground beyond that step affects only the onward estimate. Warnings are derived from the snapshot, require no save fields and never change path selection. React and Pixi share that annotation. One reusable graphic marks the crossing above the landmarks, in world coordinates. Hide it during playback.

### Ground and woodland

Northvale generates ground first, then a set of wooded meadow tiles. The land factory in `core/land.ts` materializes the combined terrain array for movement, domain, supply and rendering. Rebuild it from ground and cover on load or cover change. Never persist three independent authorities. Mask all layers at the snapshot boundary. Standing forest currently supplies Nature in place of the meadow contribution to preserve existing control thresholds. The layered representation leaves room for a future climate pass. Avoid generating cover on impassable ground until there are explicit combination rules.

The resolver checks the proposal against the current snapshot before clearing. Remove only the selected stand from authoritative woodland. A combined order records the district in `city.project`, which reserves the site against competing orders including wards. One construction per turn and completion on the next turn boundary bound this to one project. Settle existing food and timber before publishing the new district. Save timber, pending district, traditions and each managed stand’s absolute next harvest turn. Regrowth is derived. Hold founding species outside the construction rule.

A clearing preview substitutes known base ground for the selected surface. Rebuild forest relief from the temporary field for woodland changes and again on dismissal. Never change visibility. Managed forest age scales crowns. Real road arms constrain overlapping groups including those owned by adjacent cells. Keep lane envelopes in sync with road widths and tails. Treetop homes keep their supporting foliage behind their roofs.

### Independent city and exploration trials

Observation assigns an inscription to the first living hero at the observatory. The unit’s inventory holds the item and its provenance. The report’s copiedTurn prevents a second claim even if the roster changes. Keep both fields in any future save. Visiting without a hero leaves the copy available. Inventory and Journal derive the return objective from the carrier’s position in the published view, so walking and skipping publish the same result.

The city stores district locations, ordered building lists, food and the last construction turn. Preserve building order for stable automatic placement in future saves. Each construct command specifies the district tile and building kind. It rechecks compatibility, duplicates, remaining capacity and the shared construction allowance before emitting a constructed fact. The scenario supplies two farms and example camera targets. Site eligibility and yields use the same rules anywhere on the map. A preview stays local to the UI. The resolver rechecks a build against the player snapshot after the encounter guard, preserves the journey and emits districtBuilt. Ward placement checks for districts too. End Turn adds food from the completed layout once. Save city state with the turn when persistence arrives. Derive income per receiving district from the layout and known roads. At turn end use the player snapshot to prevent an unknown road leaking through warehouse production. Both placement and improvement previews compare the same income calculation before and after the proposal.

The optional `?city=developed` session and neighborhood proof share a scenario factory. The normal start uses the valley unchanged. Keep scenario coordinates out of placement, income and art. New placements and pending forest projects store low density. The developed showcase begins with established districts. Older scenarios without a tier use the defaults in [density.ts](../src/core/city/density.ts). Only cottages can be placed directly as housing. The upgradeDistrict command takes a tile. Recheck the current district and construction allowance, then derive its next tier with the same planUpgrade function used by the preview. Copy the existing district in place so ordered buildings and harvest timing survive. Change the housing kind along with its tier. Record districtUpgraded and spend the construction action once. Future saves must retain the tier. Derive appearance from kind, density, tile, known roads and ordered investments. Highkeep and vacant road tiles borrow ground from visible urban neighbors at paint time. These approaches confer no ownership, yield or building slots. Reserve fixed plots between potential street arms for ordered investments. Adjacent districts share frontage on a continuous lattice.

The renderer includes a valid physical prospect in a temporary city layout. The same placement pass draws a completed district. Roads remain an independent set of tile IDs. The construction preview adds to a temporary copy of known roads. The resolver rechecks the proposal and extends the authoritative set so hidden roads survive. Keep this set alongside the city in future saves. Render road links from known hex neighbors. The path to a nearby holding is decorative.

### Thornmaw encounters

Move and Continue check actual guards after confirming the next step is affordable. Stop before charging entry. Only then expose the defenders and cost. Keep treasure out of the forecast and movement facts. A pending decision blocks other orders in the core. Its sequence number distinguishes a new approach from a stale response to the previous one. Withdraw cancels the route. Engage rechecks the offer, marks the site cleared, records any trophy and wound, then enters through the ordinary movement and discovery path. A through-route waits for Continue.

Record the first clearance turn on the lair independently of trophy ownership and current occupation. Resolve treasure only on first victory. When tier tables arrive, draw once using deterministic campaign randomness and persist the outcome. Scouting, withdrawing and retrying must consume no draws.

Store pending or learned specialization on the hero. A living specialist benefits the current stack once. Forest entry uses the same cost for planning, movement, inspection and the legend. Lookout changes the mobile sight source used by observation and snapshots. Refresh observations and recheck the destination on confirmation without walking.

Publish the decision or victory after the last walk frame, including skipped playback. The victory dialog is transient. Future saves must include the pending forecast and sequence counter, occupation, first clearance, first visits, pending or learned specialization, trophy claims by site with optional bearer ID, and the stack’s wounded turn. Forecasts and End Turn use the same movement allowance. The prototype still resets on reload.

### Optional illustrated map

The [live map](../src/render/hex/scene.ts) composites the player snapshot into a scene-owned native texture. Each hex occupies the area of a 96 × 96 native square. At 100% zoom PixiJS maps two native pixels to one CSS pixel and the renderer applies device density independently. Picking tests sloped caps after undoing the camera transform. Pan limits use the projected board extent.

Repaint the terrain on changed observations, construction or ward previews and domain toggles. Hover uses a separate overlay. Moving the hero updates only the actor transform during playback. Reuse the grid geometry and turn labels. Release the canvas textures after destroying the stage. A full native layer at this map size is about 37 MiB of RGBA before GPU copies. Profile larger worlds and consider chunking before scaling up.

Only charted terrain, roads and site reports reach this renderer. Rounded contour loops and ordered dithering separate unseen and remembered terrain. Known water rows determine the channel. A timber crossing illustrates an existing land gap and confers no new travel permission. Streets pass under the fortress. Reserve open space around entrances and invested buildings. The [live proofs](../src/render/hex/land.test.ts) exercise the same painting code.

#### Street geometry and settlement layers

[Plan streets](../src/render/hex/townStreets.ts) once per terrain repaint from the effective player view, including temporary proposals. Every known wagon connection follows an actual shared hex edge. An isolated road gets a short visible stub. Decorative paths follow the neighborhood perimeter and then connect interior rows. Keep their geometry out of supply costs and saved paths.

Use deterministic offsets for junctions and shared tangents through bends. Footpaths entering a road cannot redirect it. Sample each cubic into 16 segments and reuse those points for strokes, dust, roof clearance and roadside forest relief. Batch strokes by lane type. If cities grow substantially, measure street clearance checks per potential rooftop and terrain upload time before adding a spatial index or chunk cache.

[Paint urban yards](../src/render/hex/townGround.ts) in map order with world-aligned paving. Extend ground toward Highkeep and through adjacent vacant meadow roads. Cover stray stones with crop margins before painting lanes. Draw the sorted frontage, then terrain relief and landmarks, then visibility shading. Highkeep’s court meets the road 12 native pixels below the frame center. Keep the tower in its own atlas frame so older castle references remain valid.

Keep purchased buildings in order. The first two occupy the northwest and northeast plots. The third occupies the southwest plot and can replace decorative goods or a stall. Ordinary roofs, trees and paving remain derived. An upgrade or a new street may change them. Dismissing a preview must restore the previous layout without committing a turn action.

### Historical square art study

The rest of this section documents the retained offline square reference renderer. The current game uses hexes in every palette.

#### What the atlas owns

The [overworld pixel budget](ART_DIRECTION.md#pixel-budget) describes the intended artwork inside each frame and records current scaling exceptions.

[The importer](../scripts/pack-study.ts) crops the original sheet and paints reusable ground, bank and transparent detail frames offline. [Frame order](../src/render/study/frames.ts) is shared with [the loader](../src/render/study/atlas.ts). A 96 × 96 frame spans 48 × 48 logical map units with nearest sampling. Canvas device resolution and camera zoom are independent. The importer also bakes the [painted palette](../scripts/palette.ts) into a second PNG with identical frame layout and alpha. Each illustrated session loads only its selected atlas. Routes and selection graphics keep their original colours. Destroy the scene children first, then release the frames and their shared source once.

#### What the map computes

Use a small set of painted shapes and select or place them from known neighbors. This preserves control over silhouettes without painting every combination of terrain types. The cost is extra overlapping sprites and work when the view changes.

- Read only player-known terrain. Unknown ground supplies no land evidence for banks and no support for shared corners. A new observation can change a local seam. Derive variation from map coordinates so unrelated discoveries leave existing trees still. Handcrafted and generated maps follow the same rules. Save world state and knowledge independently of the cosmetic placements.
- [Forest placement](../src/render/study/forest.ts) assigns one owner to each center, shared edge and four-tile corner. Fill three wooded quadrants to round an inside corner. Leave diagonal pairs open. Only a meadow with eight known wooded neighbors gets a glade floor.
- [Highlands and soil](../src/render/study/landscape.ts) share outcrops between ridges and peaks. Diagonal joins require two known meadow shoulders. Ground patches shade mixed edges while avoiding real meadow and fog. Each river quarter tests two sides and a diagonal to select open water, a straight bank, a bend or a cove. Transparent dry banks expose the ground below.
- A reported Earth node on a ridge replaces the central outcrop frame in the relief pass. Keep its position, scale, neighboring outcrops and ground patches. It receives terrain fog and needs no separate landmark sprite or doorway clearance. The isolated tile study retains a separate sprite.
- Each tile exposes a combined terrain type for movement and illustration. In the connected renderer it supplies a ground surface and a set of features with independent positions, sizes and ground contacts. A tree cluster or rocky spur can straddle a seam. Derive these features from the visible map independently of building placement. Do not save them or use them for movement costs.
- Resolve visible structures against that plan. Compare each trunk or rock base with the foundation. A cluster that would grow through masonry can shrink back toward its northern edge. Fit lower growth and smaller outcrops beside the steps, preserving contact depth when splitting a foreground group. Reserve both doorways when a tower shares a site. Use the same footprint for preview and placement. Keep reported sites drawn beneath Vaelith, just like Highkeep. Moving away uncovers the building frame by frame, even before the session publishes the next view. Remembered illustrations use tint so branches stay behind opaque walls.

#### Draw order and lifetime

[The connected scene](../src/render/scene.ts) draws from back to front in this order.

1. Ground or fog, soil patches, then river quarters.
2. Background trees and rocks sorted by ground contact, followed by mineral ridges and finally impassable summits.
3. [Fog edges](../src/render/study/fog.ts) and remembered terrain. Use a translucent veil over explored ground outside sight. Quarter masks extend the stipple into better-known ground, with opaque dots beside unexplored tiles. Keep the pattern anchored to map pixels. Unknown cells retain their solid base.
4. Highkeep, route and selection graphics, then reported buildings and wardstones. The route crosses the fortress but passes behind site entrances.
5. Foreground crowns and rocks, route warnings, then Vaelith. The shared foundation and doorway measurements are specific to this atlas. Recheck them when changing crops or proportions.

Recompute base placements when the view object changes. Reuse the cached plan when a tower preview changes position or count and repeat the foundation and depth pass. Scrubbing influence at fixed locations reuses both passes. Reuse sprite slots and hide surplus ones. Hover and camera changes reuse the current plan. Walk frames move the hero independently. Profile snapshot cost, overdraw and memory on larger worlds before adding chunking or caching.

[Rendering tests](../src/render/study/atlas.test.ts) exercise the Pixi canvas renderer, including visibility changes, mixed borders and the Ironfall doorway. [Browser tests](../e2e/walk.spec.ts) exercise discovery in all illustrated modes. Neither suite measures GPU performance. See the [art review guide](../art/README.md) for reproducible comparisons.
