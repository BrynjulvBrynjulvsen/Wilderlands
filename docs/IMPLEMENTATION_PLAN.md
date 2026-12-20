# Implementation sequence

[Vision](../VISION.md) defines the experience. [Game design](GAME_DESIGN.md) holds the current rules and experiments. [Architecture](ARCHITECTURE.md) records the technical decisions. This plan sets the order in which we test those ideas.

The [hex migration](HEX_PLAN.md) now carries movement, discovery, domain, settlement and supply through one six-neighbor map.

## First milestone · Two journeys through Northvale

In roughly twenty turns, can a player discover a place, return home with a reason to change their plans and set out again by choice? Use the same valley, hero and fortress throughout. Turns are a playtest guide. Advance when the player can explain their decisions.

| Order | Playable change | Evidence to look for before advancing |
| --- | --- | --- |
| 0 · Walking map | **Baseline.** Scout terrain, preview routes and resume travel across turns. | Preview and movement agree on known ground. Fog, camera and skipped playback preserve the same outcome. |
| 1 · Discovery and inspection | **Playable.** Find a mine, a lair and an observatory. Distinguish sightings from visits. Read past reports and locate a site again. | The player can name a place worth returning to and explain what prevents using it. Unseen changes stay hidden. |
| 2 · First expedition | **Playable.** Give the lair a visible risk preview and a choice to engage or withdraw. Resolve one fight immediately, explain losses, award one treasure and offer Vaelith a specialization. | The pass and ridge both merit consideration. Revisiting a cleared lair cannot duplicate a reward. The hero's choice changes a later journey. |
| 3 · Wizard's domain | **Playable.** Show Highkeep's field and share influence across [multiple wardstones](../README.md#multiple-wardstones-playtest). Preview coverage gained and lost. Make mine output fund one visible improvement. | Vaelith can reach the mine before Highkeep can sustain it. The player can explain what the stone protects and predict what disabling it would change. Ordinary turns require no anchor management. |
| 4 · Knowledge and return | **[Hero inventory and Journal playable](../README.md#vesper-return-playtest).** Bring the copied inscription to Highkeep. Delivery rules and the research choice remain open. Choose seal reading or easier mountain travel. Make the first unlock the observatory and the second open a useful alternate approach. | The player can predict a consequence of each choice and uses one to solve an earlier problem. Neither choice makes terrain irrelevant. |
| 5 · Changing wilderness | Let one roaming band occupy an abandoned site. Preserve the prior victory and loot history. Update the report on renewed contact. | A returning player can account for what changed and may reroute, intervene or leave the band alone. No recurring obligation to farm the camp. |
| 6 · Remote sanctuary | Try one specialized outpost at the observatory. Give it a limited local benefit and a destination beyond the old frontier. | A new expedition becomes feasible while the intervening valley remains wild. No second city queue. |

The [building slots experiment](../README.md#building-slots-playtest) separates land use from investment. Start with one slot and spend one construction action per upgrade to reach two and then three slots. Next, [test base yields by district use and density](GAME_DESIGN.md#district-density) and a reason to keep lower-density land. Check whether shared services, road access and the yield preview change where the next district goes. The [road experiment](../README.md#road-playtest) allows wagon access through developed districts and construction in either order. Use the [neighborhood study](../README.md#neighborhood-playtest) to judge housing density and trades at normal zoom before adding residents or jobs. Food spending, upgraded roads and construction costs remain open.

## Stage 2 · First expedition

**When does a site become worth tackling, and what can the player do instead?**

Northvale is a regression fixture. On 19 December 2026 the current resolver reached Ironfall on turn 3 directly or turn 5 via Thornmaw, before combat and specialization. Those timings describe a particular itinerary. They set no target for treasure value or generated site spacing.

### 2A preparation · Compare site placements

Use [the regional site proposal](GAME_DESIGN.md#sites-in-a-changing-region) to test three small handcrafted variants before building a generator. Hold the party and pack constant. Vary one factor at a time.

| Fixture | Question | Evidence |
| --- | --- | --- |
| Optional den off the main trail | Would I go there for the cache? | Compare a useful lead with an already claimed cache. Walking past should be viable. |
| Guarded shortcut | Would I fight for access alone? | Compare the best safe approach and return trip before and after clearance with the same reward. Include a second origin. |
| Exposed approach | Can Vaelith scout safely where miners could not work? | Compare an idle deposit, a proposed supply trail within the pack's reach and an alternative behind a ridge. Check that scouting alone incurs no obligation. |

In stage 2, test route denial as the immediate cost of inaction. Keep the third case a design exercise until there is an investment to threaten. Use the same scenario inputs and commands across fixtures. Keep the generator, economic simulation and tactical battles outside this stage.

The [proposed encounter rules](GAME_DESIGN.md#thornmaw-expedition) are playtest defaults. Deliver each row as a separate playable change.

Keep the Thornmaw movement penalty separate from [figure health](GAME_DESIGN.md#figures-healing-and-death). The core accepts nine units and rejects a tenth regardless of figure count. When casualties reach the map, test the following cases. Compare a six-figure unit at 1 HP and at zero alongside a surviving ally. Verify that healing restores figures only in the first case and death magic can target only the second. Repeat with a single-figure hero and with the final unit in a stack.

Keep the first playable expedition focused on Vaelith. Keep the acting [stack](GAME_DESIGN.md#units-and-stacks) separate from the recipient of personal effects. Exercise the same encounter with ordinary units only, Vaelith alone and two heroes together in core fixtures. Verify one site reward regardless of membership. Allow specialization from the portrait. Defer recruitment and split or merge commands.

| Step | Player experience | Implementation and acceptance check |
| --- | --- | --- |
| 2A · Read the danger | **Playable.** Scout east. Compare the ridge with a route to the occupied lair. Inspect the last report and see where the party would have to decide. | Derive a route warning from reports in the player view. Show it in the route preview and inspection panel. Previewing never commits a move. An unseen lair must produce the same preview as an empty map with identical terrain. |
| 2B · Units and stacks | **Playable.** Read health in the nine-slot grid and [inspect Vaelith](../README.md#expedition-playtest) from her portrait. | Separate stack identity and membership from personal health and abilities. Test ordinary and mixed stacks in the core. Preserve route forecasts and discovery history. |
| 2C · Decide at the entrance | **Playable.** [Walk to Thornmaw](../README.md#thornmaw-playtest), stop outside and choose **Engage** or **Withdraw**. Try both outcomes from a fresh start. | Ship the stop, choice, immediate resolution and one-time treasure together. Enforce the decision in the core for Move and Continue. Test interrupted through-routes, exact entry cost, stale reports, repeated input and skipped playback. Update the existing discovery round trip to make its lair decision explicit. |
| 2D · Change the next journey | **Playable.** Choose one specialization after victory or defer it from the result. Compare the trip home and a second outing with the other choice. | Store the choice on Vaelith. Route all affected previews and execution through the same cost or sight rule. Check a route where the difference changes a turn or reveals a site earlier. A second visit grants neither treasure nor advancement. |

### Stage 2 playtest

1. Start fresh. Preview Ironfall (22, 17), walk east once and inspect Thornmaw (20, 21). Can the player explain the extra time and the potential benefit without being told which to choose?
2. Approach Thornmaw and withdraw. Verify the last safe tile, remaining movement, unchanged report and ability to redirect to the ridge. Repeat with Skip walk and a route that would cross the occupied tile.
3. On another run, engage. Compare the forecast with the result, then revisit and leave sight. Check that the report records the victory and the reward cannot repeat. End the turn explicitly.
4. Repeat with each specialization. Record arrival turns, first sightings and the player's reason for the next destination. A player may reasonably ignore a particular den. Look for a change of plan across placements or investments and ask which information prompted it.

In the direct Thornmaw playtest, Trailblazer returns to Highkeep on turn 6 and Lookout on turn 7. On a separate trip from the lair, both reach (22, 19) on turn 5. Only Lookout reveals Vesper there. Keep the fixed torc for repeatable comparisons. Hide the prize until victory in preparation for tier-based treasure.

Leave tactical battles, roster management, a general inventory, roaming enemies and ward rules for later. Keep the game playable between steps. Run the checks in the [README](../README.md#checks) and keep the Docker scenarios covering withdrawal and victory green before closing the stage.

## Stage 3 · Ironfall and the wards

Use [the magic of the land](GAME_DESIGN.md#magic-of-the-land) to price the first ward experiment. Keep the stage 2 encounter independent of territorial control.

For the first specialized construction project, test the same requirement with an escorted engineer, a hero with Engineer and a stack lacking the skill. The first two should both qualify. Verify that the completed anchor keeps working when the builders move away.

1. **3A · Read the land.** [Playable](../README.md#domain-playtest). Ironfall combines Nature 2 and Earth 2. Highkeep projects zero there, so a local source must deliver more than four influence. Inspect a forest, a ridge and a tile with a second school from a feature. Show the known contributions and compare projected strength at equality and one point above. Test that an unseen source cannot be identified by probing previews.
2. **3B · Hold the approach.** [Playable](../README.md#wardstone-playtest). Compare one [wardstone](GAME_DESIGN.md#anchors-as-strategic-assets) near Ironfall with one at the pass. Show the remaining directed power and preview removal, including tiles Highkeep would still control. Test a disabled stone in a fixture before adding attackers. Extending influence over an occupied den leaves the pack in place. Clearing it under sustained control prevents ordinary reoccupation. Stage 5 supplies the live return scenario.
   - **Influence timing · Playable.** Compare the [growth and decline curve](GAME_DESIGN.md#power-and-influence-over-time) with the turn slider at Ironfall. Changing the target repeatedly in a turn cannot accelerate growth.
3. **3C · Power economy and one node.**
   - **3C.1–3 · [Power allocation](../README.md#power-allocation-playtest) · Playable.** Highkeep generates twelve points per turn. Use the four gauges to set standing allocations. Compare the turn of lost control at Ironfall with the extra research earned. Restore the budget and verify the stone recovers without a new order. Mana, research and skill have balances, with spending and unlocks deferred.
   - **3C.4 · [Guarded Earth node](../README.md#amberheart-playtest) · Playable.** Compare the cost of bypassing its field with the cost and benefit of holding it. Keep the Earth contribution after capture. Check guardians and control before granting raw power on the following turn.
   - **3C.5 · [Changes in supply](../README.md#supply-forecast-playtest) · Playable.** Test acquisition, loss and reacquisition without duplicate income or self-funding the initial claim. Preview how reduced income would change allocations and ward coverage. Defer a full network of nodes.
4. **3D · Put Ironfall to work.** [Playable](../README.md#ironfall-supply-playtest). Spend four ore to extend Highkeep’s field. Test [worksite and supply safety](GAME_DESIGN.md#from-discovery-to-exploitation) alongside ward capacity. Compare the cheapest charted path with a player-directed detour around a stationary pack. Can the player explain why an affordable extension might yield no ore, locate the exposed stretch and compare a safer route with clearing the den? Move the threat to the worksite and verify that rerouting alone no longer solves it. Test the same plan with incomplete scouting for information leaks. Compare the first missed shipment after immediate removal with the one after a funding cut. Leave actual raids and roaming for stage 5.

## Later experiment · Battlefield remains

Test losses just below and exactly at the threshold. Below it, even an active Death ritual cannot create a lasting site. At the threshold, use the same random draw between the ordinary and enhanced chances to demonstrate the ritual making a difference. Across seeded campaigns, track how often battles qualify and how many lasting sites appear with and without the ritual.

Once unit casualties and wilderness recurrence exist, test [battlefield remains](GAME_DESIGN.md#battlefield-remains) at a forest crossing. First verify that losing a spearman lowers attack and healing restores it, while a wounded hero keeps full attack. Return after a skirmish just before and just after expiry. Then use a fixed major battle outcome that leaves a lasting feature. Compare leaving it wild, extending a ward and clearing the ground. Can the player predict the risk after the bodies disappear? Check that an unseen change stays hidden and that reloading cannot reroll the feature.

## How to deliver each step

1. Write the smallest concrete scenario in the design notes. Identify the new decision, what becomes obsolete and what the fiftieth repetition will cost in clicks.
2. Implement one playable change at a time. Test knowledge boundaries, deterministic transitions and repeated actions. Run type checking, tests, a build and the browser scenario when available. Record gaps.
3. Play from a fresh start without revealing the solution. Ask what the player intends to do next and why. Record observations and any changed rule before widening scope.

### Art study after discovery · 19 December 2026

Completed the [Northvale comparison](../art/README.md) with the same scenario and controls. Keep PixiJS and use connected terrain as the [visual reference](GAME_DESIGN.md#visual-direction). Painted pixel art is the current default. The earlier treatments remain available for comparison. The [route warning playtest](../README.md#route-warning-playtest) checks the lair, approach route and hero together in the woods at normal zoom. Animation and additional art variations can wait.

## Beyond the valley

Before lengthening campaigns, add save and resume with tests for reports, rewards and active plans. Then try a second region, party composition and deeper settlement choices one at a time. Revisit the turn-200 question after each expansion. Would a newly discovered pass still prompt an experienced player to reconsider equipment, companions or a route? Hold procedural worlds, tactical battles and rival factions until a specific playtest justifies them.

## Woodland construction

Follow the [woodland sequence](WOODLAND_PLAN.md) for layered ground, automatic preparation, managed harvests and canopy housing.
