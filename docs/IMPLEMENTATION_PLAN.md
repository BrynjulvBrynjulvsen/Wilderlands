# Implementation sequence

[Vision](../VISION.md) defines the experience. [Game design](GAME_DESIGN.md) holds the current rules and experiments. [Architecture](ARCHITECTURE.md) records the technical decisions. This plan sets the order in which we test those ideas.

## First milestone · Two journeys through Northvale

In roughly twenty turns, can a player discover a place, return home with a reason to change their plans and set out again by choice? Use the same valley, hero and fortress throughout. Turns are a playtest guide. Advance when the player can explain their decisions.

| Order | Playable change | Evidence to look for before advancing |
| --- | --- | --- |
| 0 · Walking map | **Baseline.** Scout terrain, preview routes and resume travel across turns. | Preview and movement agree on known ground. Fog, camera and skipped playback preserve the same outcome. |
| 1 · Discovery and inspection | **Current.** Find a mine, a lair and an observatory. Distinguish sightings from visits. Read past reports and locate a site again. | The player can name a place worth returning to and explain what prevents using it. Unseen changes stay hidden. |
| 2 · First expedition | Give the lair a visible risk preview and a choice to engage or withdraw. Resolve one fight immediately, explain losses, award one treasure and offer Elin a specialization. | The pass and ridge both merit consideration. Revisiting a cleared lair cannot duplicate a reward. The hero's choice changes a later journey. |
| 3 · Wizard's domain | Show Highkeep's limited ward capacity. Preview a connected corridor to the mine and the protection lost when redirecting it. Make mine output fund one visible improvement. | Elin can reach the mine before Highkeep can sustain it. Disconnecting protection stops output exactly as previewed. Compare weighted corridors with a simple radius if planning becomes repetitive. |
| 4 · Knowledge and return | Bring the copied inscription to Highkeep. Choose seal reading or easier mountain travel. Make the first unlock the observatory and the second open a useful alternate approach. | The player can predict a consequence of each choice and uses one to solve an earlier problem. Neither choice makes terrain irrelevant. |
| 5 · Changing wilderness | Let one roaming band occupy an abandoned site. Preserve the prior victory and loot history. Update the report on renewed contact. | A returning player can account for what changed and may reroute, intervene or leave the band alone. No recurring obligation to farm the camp. |
| 6 · Remote sanctuary | Try one specialized outpost at the observatory. Give it a limited local benefit and a destination beyond the old frontier. | A new expedition becomes feasible while the intervening valley remains wild. No second city queue. |

## How to deliver each step

1. Write the smallest concrete scenario in the design notes. Identify the new decision, what becomes obsolete and what the fiftieth repetition will cost in clicks.
2. Implement one playable change at a time. Test knowledge boundaries, deterministic transitions and repeated actions. Run type checking, tests, a build and the browser scenario when available. Record gaps.
3. Play from a fresh start without revealing the solution. Ask what the player intends to do next and why. Record observations and any changed rule before widening scope.

### Art study after discovery · 19 December 2026

Completed the [Northvale comparison](../art/README.md) with the same scenario and controls. Keep PixiJS and use connected terrain as the [visual reference](GAME_DESIGN.md#visual-direction). Painted pixel art is the current default. The earlier treatments remain available for comparison. The next gameplay step is still **2 · First expedition**. When adding the encounter preview, check that the lair, approach route and hero remain distinguishable in the woods at normal zoom. Animation and additional art variations can wait.

## Beyond the valley

Before lengthening campaigns, add save and resume with tests for reports, rewards and active plans. Then try a second region, party composition and deeper settlement choices one at a time. Revisit the turn-200 question after each expansion. Would a newly discovered pass still prompt an experienced player to reconsider equipment, companions or a route? Hold procedural worlds, tactical battles and rival factions until a specific playtest justifies them.
