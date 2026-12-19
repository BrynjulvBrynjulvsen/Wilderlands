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

**Northvale study · 19 December 2026**

Aim for original, richly coloured fantasy pixel art with the overhead readability of early 1990s strategy games and a larger pixel budget. At normal zoom, the player should recognize Elin, pick out a destination and judge a route through the landscape. Keep the square grid reliable for orders while letting natural features cross its edges.

| What we saw | Direction for the next art pass |
| --- | --- |
| Repeated tree clusters made a single meadow look like a square courtyard. | Join the canopy across wooded edges. Round its inner corners and leave a sunlit glade when eight forest tiles surround a meadow. Keep diagonal gaps and narrow paths legible. |
| Grass showed through where woodland met mountains or water. | Carry trees into foothills and forest litter or stone down to the waterline. Keep real meadow openings, crossings and the distinction between passable ridges and blocked snowcaps. |
| Discovering a site seemed to clear the forest. | Treat each site as a feature on its existing ground. Preserve terrain costs and let its entrance meet the ground with a small patch of rubble or worn earth. |
| Trees rooted in front of Ironfall disappeared behind its facade. | Let nearby crowns overlap the lower stones. Keep the roof, doorway, tracks and hero readable. Dim remembered sites without making walls translucent. |
| Straight fog edges exposed the grid even along curved terrain. | Round the corners and dither the known side of the boundary. Leave unexplored land opaque. Use a lighter transition into remembered terrain so players can still plan a return journey. |

Use painted pixel art for the overworld. The shared palette gives it a retro character while preserving fine detail in buildings and equipment. Use [the connected study](../art/README.md) for terrain composition and [the art direction guide](ART_DIRECTION.md) for pixel budgets, materials and lighting. The artwork, zoom steps and tree density remain provisional. Check busy terrain at normal zoom before adding more variants or ambient animation. Future ward boundaries should be distinguishable from routes by shape as well as colour.

### Working with coding agents

Give each task one player-visible outcome, a small scenario and an acceptance test. Ask for a short account of what was actually run. Review the rule changes and play the scenario before broadening scope. Record a changed design decision here with its date and the playtest observation behind it.

**First task** — Put a fortress, a hero and a ridge on screen. On hover, show the route and the turn of arrival. On right-click, walk as far as this turn allows. End turn and finish the journey. Test terrain costs and impassable corners in the core. Leave research, combat and generated art out of this change.

## Walking map playtest defaults · 19 December 2026

Elin starts with 40 movement points. Entering meadow costs 10, forest 15 and ridge 20. Diagonals cost 14, 21 and 28 respectively. Both flanking tiles must be passable. Rivers and peaks block travel. Unused points expire on End Turn. Continue resumes a journey explicitly.

Unknown ground is estimated as meadow. As each step reveals terrain, the hero stops before any blocked or unaffordable step. Check whether the estimate feels fair when a peak appears, and whether Continue feels worthwhile after several turns.

## Strategy controls · 19 December 2026

Use familiar desktop strategy conventions where they fit. Give frequent commands a visible button and a discoverable keyboard shortcut. Keep consequential choices explicit and show their effects before commitment where possible. Let focused controls and future dialogs take priority over map shortcuts.

The player ends each turn by clicking End Turn or pressing Enter on the map, even when movement is exhausted. Holding Enter never advances several turns. End Turn refreshes movement and leaves the planned journey waiting for Continue. During a walk, End Turn is unavailable.

## Discovery and inspection · 19 December 2026

The [implementation sequence](IMPLEMENTATION_PLAN.md) splits discovery from the first fight so we can test whether finding a place gives the player a plan.

| Landmark | Map coordinates | Seen from a distance | First visit |
| --- | --- | --- | --- |
| Ironfall Mine | 22, 17 | Abandoned mine beyond the ridge | A rich iron deposit needs protection from Highkeep. |
| Thornmaw Lair | 20, 21 | Occupied den at the southern pass | A wolf pack guards stolen goods. |
| Vesper Observatory | 25, 11 | Sealed building in the northeast | Elin copies an inscription. Reading the star seals is required for entry. |

A sighting adds the name, position and visible condition to Discoveries. Hover for a preview. Left-click a marker to keep its report available or choose a list entry to center the map. Neither changes the current journey. Moving onto a site records its finding once, even when passing through. This avoids a recurring search click. The sites cost only the underlying terrain and do not start fights, pay rewards, produce ore or unlock research yet.

Reports remain available for the current session. Outside sight the marker dims, the last observation is dated and the first visit stays on record. A return refreshes the condition. Test whether a player can distinguish a report from current intelligence, explain a reason to return and find the site again without a quest marker. Before adding combat, revisit whether automatic movement should pause at a known threat.
