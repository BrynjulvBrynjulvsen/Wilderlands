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
| Walking map | 32 × 32 point-up hex grid, six directions, camera, selection, click to move, movement points, end turn and fog | A route preview and the executed journey agree across a turn boundary. The party cannot squeeze through two blocked corners. |
| Expedition | One hero, one lair, simple combat, treasure and a level choice | A cleared lair cannot pay out the same unique item twice. |
| Domain | Fortress, protected terrain, one working mine and a stationary threat. Roaming begins in stage 5. | A mine stops contributing when protection is withdrawn. The preview predicts the loss. |
| Return journey | Two research options, a sealed site and a prototype outpost | The player can solve a previously visible problem in a new way. The outpost has no production queue. |

## Units and stacks

The player gives an expedition order to a **stack** of one to nine units. Each unit occupies one slot regardless of its figure count. A stack can contain zero, one or several heroes. No leader is required for ordinary travel, discovery or combat. Heroes use the same unit rules and can bring unique abilities and individual progression. Vaelith travelling alone is the smallest example.

**Playable in 2B.** The sidebar shows all nine slots in a 3 × 3 grid. Each occupied slot shows health and formations show their surviving figure count. The bars use green above half health, amber at half or less and red at a quarter or less. Hover for exact HP. Her one figure has a provisional 16 HP and 6 attack. Northvale still starts with only Vaelith. Figure damage, healing and capability requirements are exercised in core scenarios. The Thornmaw wound affects movement only. Tactical combat comes later.

**Engineer** is a capability. A specialist unit may start with it and a hero may learn it. An anchor type specifies what construction requires. For a project requiring Engineer, any eligible member at the site can provide it. A stack of two heroes without Engineer fails that requirement. Soldiers escorting a trained engineer satisfy it. A completed anchor can operate after the builders leave.

Explain whose skill enables an order and what is missing when it is unavailable. **Individual** capabilities apply to their bearer, so each traveller needs a way across water. **Shared** capabilities benefit companions, as when a scout extends the stack’s sight. **Enabling** capabilities let one eligible member perform a task for the stack, as with Engineer.

**First composition experiment.** Compare sending engineers with an escort, sending a hero who has learned engineering, and leaving construction for a return trip. See whether this creates a real choice about whom to spare. Leave movement sharing, splitting and merging, construction time and progression distribution open.

### Figures, healing and death

Each unit has a full complement of figures and a health value per figure. A hero always has a complement of one. Damage accumulates on one figure before carrying over to the next. Six figures with 2 HP each start at 12 HP. At 11 HP one is wounded. At 10 HP five remain. Healing back to 11 HP restores the sixth figure with 1 HP.

As long as one figure survives, ordinary healing can restore the unit up to its full complement. When the last figure falls, the unit dies even if its companions survive. Ordinary healing can no longer help. The dead unit becomes a target for Raise Dead, necromancy or other magic that uses remains. Individual casualties in a surviving unit supply no separate targets.

Each surviving figure contributes its attack power, including a wounded figure. Six spearmen with 3 attack each contribute 18 attack at 12 or 11 HP, 15 at 10 HP and 18 again after healing to 11 HP. A hero retains full attack until the last hit point is lost. These values describe attack before defences. Placement of raised units in a full stack remains open.

### Battlefield remains

**Proposed experiment.** Separate the time available to use a dead unit from the lifetime of a battlefield’s magical influence.

- **Fresh remains.** Give a nearby wizard a few turns to reach the battlefield and use eligible dead units. Show one entry in tile inspection with the remaining time. Let unused remains expire quietly. An ordinary skirmish needs no cleanup order.
- **Lasting battlefield.** Only a battle with a high total value of units lost can leave a persistent feature. Even qualifying battles should rarely leave one. A Death specialist could use a ritual or enchantment to improve the odds after the battle qualifies. Try Death influence first. The feature can outlast the bodies and coexist with an existing site. In a forest it might supply the missing Death strength for a Thorn Ossuary. Keep ordinary raising limited to fresh remains.
- **Response.** Test spending time to consecrate the ground or a spell to consume its lingering magic. Either removes the feature’s contribution. A wizard can also sustain enough influence to suppress new local spawns while leaving the feature intact. Monsters already present survive all three responses.

**First valuation experiment.** Sum the value of units from both sides that finish the battle dead. Count each unit once. A surviving formation contributes nothing even if only one figure remains. Exclude temporary summons for this trial. Each battle stands alone, so repeated skirmishes at a crossing cannot accumulate enough losses to qualify. Compare losing an elite unit with losing many inexpensive troops and check for incentives to sacrifice weakened units.

Show the danger before the first possible spawn. Leave the valuation formula, threshold, odds, ritual timing, expiry interval, school contributions and interaction between using bodies and clearing the feature open.

## Magic of the land

**Design direction · 19 December 2026** — Each tile has a strength for each school. Terrain supplies the baseline. Local features and nearby nodes can strengthen a school or introduce another. Keep all contributions when schools overlap. A dominant school describes the character of a place. The total magical power determines how hard it is to hold.

| School | Natural affinity | Example source or expression |
| --- | --- | --- |
| Nature | Forests, jungles and other wild growth | A dryad grove |
| Fire / Chaos | Deserts and volcanoes | A volcanic fissure |
| Earth | Mountains, hills and caves | A deep cavern |
| Death | Swamps and marshes | A cursed crypt |
| Life | Plains and grasslands are candidates | An old temple |
| Sorcery | Islands, beaches and open sea | A tidal node |

Life's terrain affinity is open. Try weak Life in fertile grasslands and stronger concentrations around springs and sacred places. Nature expresses growth that reclaims cleared land. Life expresses vitality, healing and renewal. Even a place rich in Life can resist a wizard's control. Test this distinction before assigning a school to every meadow.

### Reading Highkeep’s domain · 3A

Toggle Domain once and hover along the road east. At (17, 17) Highkeep projects 2 against Life 1. At (18, 17) the tie leaves the meadow wild. Scout Ironfall to see how its veins raise the strength needed to hold the mine. The overlay follows the current inspection without changing travel orders or requiring a turn action.

Start Highkeep at 8 and subtract one per hex of distance. Try Life 1 on meadow, Nature 2 in forest, Earth 2 on ridges and 3 on peaks, Sorcery 2 on rivers. Add Earth 2 for a mine, Earth 1 for a den and Sorcery 2 for an observatory. These local features persist through changes of occupation. Treat remembered land as an estimate and leave uncharted land unresolved.

### Overlapping schools and rare discoveries

Add all six strengths at full value for territorial control. Keep the individual values for creature, site and lair eligibility. For example, the proposed **Thorn Ossuary** requires Nature ≥ 4 and Death ≥ 3 on the same tile. Both conditions must hold. Nature 7 alone gives the same resistance to control but cannot produce the ossuary.

Use these prerequisites for initial placement and later arrivals. Check the underlying land before adding a candidate's own magical contribution. Meeting the thresholds makes a candidate possible. Rarity, suitable terrain, existing occupants and history still matter. A later change in affinity can open new possibilities without erasing an established dungeon. Let visible features suggest promising destinations without revealing a hidden encounter.

### Control and recurrence

**A wizard controls a tile only when projected influence there is strictly greater than local magical power.** Equality leaves the tile uncontrolled. Show both values and the contributing schools where known. A change of control leaves the land's affinities intact.

| Local situation | Outside control | Under sustained control |
| --- | --- | --- |
| Occupied den | The pack remains a threat. | The same pack still threatens workers within reach. |
| Cleared den | A new occupant may eventually settle here. | Suppress ordinary local reoccupation. |

For the first trial, control also prevents new local hostile spawns. Losing control restores eligibility for recurrence. It does not instantly refill sites, erase past victories or replenish treasure. Movement by an existing band from outside is a separate question. A ward over the mine cannot by itself suppress a den beyond its boundary.

### Nodes

A node radiates its school into surrounding tiles and offers substantial power to a wizard who can hold it. Its location should create a decision even before capture. A nearby Earth node might make the shortest route to a mine expensive to sustain while offering a reason to mount a separate expedition.

**Visual direction under study.** Give each node a recognizable place in its landscape. The ground determines travel and the node supplies additional magic, guardians and power. When generating a region, choose a compatible landform and a reachable approach together. A coastal ruin might be worked from a tidal causeway. A truly submerged ruin would need a separate rule for reaching and holding it. Check that the approach makes sense for the intended stage of play.

| School | Candidate form | How to recognize it on the map |
| --- | --- | --- |
| Earth | Mineral ridge | Two crags split by luminous amber seams, with a pass through the foothills |
| Fire / Chaos | Volcano | A dark caldera with glowing vents and a scorched slope |
| Nature | Enchanted forest | A towering ancient crown joined to the surrounding canopy by spreading roots |
| Sorcery | Sunken city | Broken towers in the shallows and pale streets beneath the water |
| Death | Cursed tomb | A burial mound with a sunken entrance and a stand of blighted trees |
| Life | Sacred temple | A spring running from a bright sanctuary into fertile terraces |

Only Earth is playable. Keep the school legible from shape as well as colour. Reserve each node’s distinctive feature for places that yield power so an ordinary crypt or temple can contribute local magic without promising a node.

**Amberheart · Playable in 3C.4.** The ridge at (19, 10) has Earth 2. Its node adds Earth 3, falling by one per hex of distance, even after capture. Bypassing the sentinels saves a wound and leaves the starting Influence budget available for Ironfall. To draw power, defeat the sentinels and project more than five influence here. This encounter grants neither treasure nor a hero specialization. The node supplies raw power only.

At End Turn, collect the existing allocation and advance influence, then check the cleared node for control. Holding it adds six to the next budget. For this trial, gains go to Mana until redirected. Losses reduce Mana, Skill, Research and finally Influence in that order. Gauge locks apply only to manual edits. **Power** previews the turn and rates of each supply change, plus the net change in known ground once the ward settles. **Wardstone** shows those rates alongside the turn slider and map. Moving a stone can temporarily interrupt supply. The new stone starts at zero, grows on the existing allocation and can regain control even if its funding falls in the meantime. Recovered power goes to Mana and leaves any reduced allocations in place. Treat a remembered node as an estimate.

### Fortress and anchors

Highkeep radiates influence automatically. Upgrades and research can strengthen that field. The wizard can commit a limited amount of directed influence to anchors. Each anchor projects the influence built up at its location. Its current power allocation determines the level it can sustain. A node is a natural source of magic. An anchor redistributes the wizard's existing power. Establishing one adds no population, production queue or routine turn action.

**Playable in 3B and 3C.** Highkeep has a steady home field. The initial power allocation provides six directed points. Assigning four to a pass leaves two free. Keep the commitment until the anchor is weakened or removed. Try losing one strength per tile of distance, down to zero. Use the strongest arriving field at each tile for the first test. This avoids making a pile of small adjacent anchors the efficient way to hold every difficult tile. School strengths still add in full.

At a pass with Earth 2 and Nature 1, a fully established four-point anchor controls the centre. One tile away it projects three, enough for a meadow of power one but insufficient for another tile of power three. A six-point anchor reaches farther but commits the entire pool. Show the affected tiles, newly exposed sites and changes in output before confirming a transfer. Derive coverage automatically. Never require individual tile orders.

Build with a [stack on site](#units-and-stacks). Reserve Engineer requirements for a later specialized asset such as a watchtower. Revisit construction costs and range after testing whether repeated relocation pays better than holding ground. Keep the decision to sustain a distant pocket separate from the safety of the road home.

### Highkeep’s power budget · 3C.1–3

Try 12 raw power each turn from Highkeep. Begin with six for influence and two each for mana, research and casting skill. At Ironfall, establish a five-point ward. Move three points from influence to research. Compare the extra research with the turn on which the mine will become wild. Restore funding before or after losing control and watch the same stone recover. Keep the allocation until changed so ordinary turns take no extra clicks.

Choose **Power** in the header. The gauges show whole points per turn and rounded percentages. Lock a gauge to keep its amount fixed while editing another. Apply the draft to replace the standing allocation. Esc discards the draft. Locks are editing preferences for this session. They survive closing the dialog.

Mana, research and skill accumulate once per End Turn. Spell costs, research projects and casting thresholds come later. Influence funds wardstones in construction order up to their requested amounts. A shortage affects the newest towers first. Moving a tower preserves its priority. Unused influence expires. Reducing the budget preserves the request, so raising it again restores funding automatically. The stone still needs time to recover its field. When comparing a move with staying put, remember the original site’s draft. A new placement requires at least one funded point, even if the existing stone is dormant or underfunded.

### Power and influence over time

The wizard distributes renewable raw power from Highkeep and controlled nodes among influence, mana, research, casting skill and later investments. Within the influence allocation, concentrate power at chosen anchors. The current trial starts with six points assigned to influence and lets ore strengthen the home field independently. Test permanent structures with higher construction costs once physical production exists.

**Playable rule.** Investment sets a target. Each End Turn closes a fraction of the distance to it, using the final allocation for that turn. Growth and decline each start at 50%. The [balance settings](../src/core/influence.ts) also set the cap per point of invested power, initially one. For current influence I, power P, cap C and rate r, the unrounded curve is

    C = P × capPerPower
    I_next = I + r × (C − I)

Round the cap to tenths and round each change up in magnitude to the next tenth, stopping at the target. This lets the field reach its cap exactly. Use the growth rate when below target and the decline rate when above it. Keep rates between zero exclusive and one inclusive. Apply distance falloff to current influence and keep fractional values for the strict control test.

| End Turns since change | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Invest five from zero | 0 | 2.5 | 3.8 | 4.4 | 4.7 | 4.9 | 5 |
| Withdraw all from five | 5 | 2.5 | 1.2 | 0.6 | 0.3 | 0.1 | 0 |

A new or relocated stone starts at zero. Changing the investment keeps its existing influence. Set power to zero to let the field fade while the stone remains. Dismantling or disabling a stone stops projection immediately. The forecast opens at equilibrium. Scrub through earlier turns to see when sites change hands, assuming the proposed investment and known conditions persist.

### Wardstone trial · 3B

Walk to Ironfall (22, 17). Compare four points with five before building. A tie leaves the mine wild. Five holds it after three End Turns and leaves one point free. Six reaches control a turn earlier. From the approach west of Thornmaw (19, 21), five holds the den but leaves the wolves in place. A controlled, cleared den resists ordinary reoccupation while control lasts. No turn requires tending the stone.

**Multiple wardstones · Playable.** Any expedition can build a new tower or relocate a selected one to its tile for 10 MP. The trial minimum is four hex steps between centers, ignoring obstacles. This keeps neighboring towers from crowding one site while allowing separate towers at Ironfall and Thornmaw. Dormant and disabled structures still occupy space. Highkeep is exempt. Require at least one free point to build and let the shared budget limit simultaneous funding.

Choose **Build here** to keep existing towers or **Move here** to relocate the selected tower. The latter releases the old position immediately on confirmation and starts the new field at zero. Use the location list to select a tower for remote orders. Adjust power or remove the stone remotely for free. Removal returns the commitment. Disablement stops projection but keeps the points reserved until removal. Preview the strongest field after each change, including retained ground and reported sites. The preview grants no sight. Check the first affected ore delivery before confirming an order. Leave upkeep and attackers for later experiments.

### Anchors as strategic assets

The owner makes three lasting decisions about an anchor. Where should it stand? How much influence should it receive? What is worth doing to keep it operational? Its normal turn requires zero clicks. Keep settlement status independent of anchor type. A settlement may host an anchor. A solitary stone can hold a pass for an entire campaign.

| Candidate type | Reason to place it | What is at stake |
| --- | --- | --- |
| Wardstone | Sustain a cleared pass or a cluster of nearby worksites | Losing it can expose a road and allow a cleared den to be occupied again. |
| Watchtower | Project influence and provide early warning along an approach | Losing it shortens warning time. Prior observations remain as dated reports. |
| Sanctuary | Maintain a distant refuge where an expedition can recover | Losing it may force a longer return journey through hostile country. |

These are examples to test, beginning with the wardstone. Give each later type a distinct reason to choose its location. Avoid a universal ladder of upgrades that every anchor eventually needs. Reserve growth, recruitment and production decisions for the few places where the player wants to build a settlement.

**Proposed loss rule.** An existing enemy that can reach an anchor may threaten it. Show a credible approach and the likely consequences in time to respond. Allow the player to defend, redirect influence or accept the loss. A disabled anchor stops projecting. Recalculate actual coverage from surviving sources before interrupting dependent benefits. Keep cleared sites cleared until something settles there. A fallen anchor can become a recovery expedition. Avoid routine repairs, scheduled attacks and compulsory garrison management.

## Growing a city on the world map

The castle marks the heart of the city. As it grows, the player places farms, markets, docks, military compounds and walls on the same terrain that expeditions cross and supply routes use. The shape of a settlement should tell the story of the opportunities its wizard pursued. Keep decisions about growth and investment at the settlement level so each new building adds no recurring orders.

**One tile represents one district or compound.** Use that tile for placement, selection and adjacency. A farm district might show fields, a barn and a farmhouse. A military compound might show barracks around a training yard. The player manages each as a single place. Keep its purpose legible at normal map zoom as its buildings develop.

Tie exploration and research back to construction. A discovery should sometimes change which land the player wants to develop. A breakthrough should sometimes make a site useful that the player had good reason to leave undeveloped. In turn, what the city builds should affect where the next expedition can go and how long it can stay away.

### One decision per project

Let the player decide the purpose, site and acceptable consequences. Automate routine preparation and completion. Show the entire project before confirmation, including any loss of resources, changes in access and timing. Keep deliberate clearing available as an action in its own right. Reserve interruptions for new information that warrants another decision. Apply the same principle to harvests, logistics, household choices and influence.

### Terrain, resources and pollution

Let terrain, access to supplies and the location of fresh water shape the city. Leaving a tile undeveloped can be valuable. Paving over fertile soil may cost future food production. Clearing a rare grove may remove a source of reagents. Before construction, show which known resources would be lost, which would become inaccessible and whether the player could recover them later. Respect scouting limits when showing those consequences.

Give players reasons to separate polluting extraction from homes and drinking water. A deposit fixes where mining can happen. The player can decide which deposit to work, where to expand housing and whether a longer haul is worth keeping a water source clean. Show the homes and water sources at risk when planning either side of that decision, including when placing new homes near an existing operation.

### Peoples and settlement growth

A campaign usually begins with one founding species. Different species thrive under different living conditions and excel at different kinds of work. A change of founders should give the player reasons to reconsider where to settle, what to preserve and which opportunities to pursue first on the same map.

Distinguish what makes a district a good place to live from what makes it productive. A people skilled at metalworking may still need clean water and homes away from foundry smoke. Show relevant conditions and trade-offs in placement previews. Keep routine work assignments automatic so a growing population remains manageable.

**Cities can have mixed populations.** People of different species can live and work alongside one another in the same districts. Give newcomers a continuing role in the life of the city. Their needs and skills should influence shared decisions about housing, land use and public works. Let the player see who benefits and who bears the costs as conditions change.

**Community tensions arise from competing needs and preferences.** Never apply a stability penalty solely because two species share a city. Make the cause legible. Residents downstream may oppose a forge because they depend on clean water. Workers from several communities may support it for the livelihoods it provides. A smith whose family lives downstream has a stake in both outcomes. Show which conditions the player can change and what each remedy would cost.

For a first population experiment, track residents by species and district. Let households choose homes and jobs automatically. Give the player control through building placement, investment and policy. Test discovery, diplomacy and welcoming displaced families as ways to bring new skills and needs into an established city. Consider distinct building traditions and recruitment options alongside habitat and livelihoods. Leave the species roster open.

When generating a starting region, check that the founders have a viable way to meet their early needs. Leave some desirable conditions beyond the initial domain to reward exploration. How other peoples join the wizard’s domain and how residents choose homes and jobs remain open questions.

### Grievances and community memory · design direction

Separate current harm from the memory of what happened. Cleaning up the river ends the effects of polluted drinking water. Families whose wells were poisoned may still distrust the wizard who promised to protect them. If the wells remain unsafe, time alone cannot resolve that problem.

Give a historical grievance a cause, the affected community, a severity and the turn of the last incident. Let its remaining weight fade over time. Try a tunable half-life that varies with disposition. Dwarves might remember a broken promise for many seasons while easy-going halflings let the same slight go sooner. A disposition changes how long an experienced harm matters. It creates no grievance by itself. A dwarf living upstream who suffered no loss has no reason to inherit the downstream grievance.

Give the player several responses to the same dispute. Move the forge, import fuel, invest in water treatment, research cleaner smelting or use magic to restore the woodland. The wizard might also accept the cost of pressing ahead to arm the city before an invasion. Make the immediate benefit and the risk to future trust visible when the choice is made.

Test whether repeated breaches deepen mistrust and whether restitution or keeping a later promise helps repair it. Avoid counting each turn of one continuous incident as another broken promise. Show the original event, any continuing harm and whether trust is recovering. Let settled grievances fade without recurring orders. Leave exact rates, remedies and political consequences open for playtesting.

The same history can create opportunities. For example, a city where smiths and enchanters have worked together for years might develop a shared craft. Try linking such discoveries to sustained cooperation and local conditions. Keep the wizard’s magical specialization independent of the founding species.

### Playable district rules

Highkeep begins with two low-density farms. Each turn, place one permanent district on known, controlled, unoccupied meadow ground, including wooded meadow, or add one compatible building to a controlled district without a visiting expedition. Roads, districts, density upgrades and buildings share one free construction allowance. A wagon road occupies its own layer. All building slots remain usable whether the district or the road comes first. Wagons spend one haul point entering road tiles instead of two. Expedition movement is unchanged.

Choose **Districts → Road** to extend the network one tile along a shared edge from Highkeep or an existing road. Use known, controlled open or wooded meadow clear of sites, towers and the expedition. All districts are eligible even when every slot is full. Built roads are permanent. Existing supply orders keep their paths and benefit immediately where the road follows them. Construction checks control at placement. Later loss of influence leaves production unchanged in this experiment.

**Woodland trial.** Check control while the forest is still standing. Clearing alone returns six timber once, reveals meadow and changes local Nature 2 to Life 1. Independent magical sources remain. Farm, market, urban and industrial orders can include this preparation. The cleared tile is reserved immediately. Finish automatically after the current turn’s food collection. A new district can supply food or a service starting next turn. Open ground remains immediately buildable. Clearing and combined orders each spend the shared construction allowance once.

Keep forest movement and magic along roads, in forestry districts and under canopy homes. A managed stand produces two timber on its first End Turn, then spends two turns regrowing before repeating. A lumber mill raises subsequent harvests to four. The harvest clock belongs to the stand and survives road or mill construction. Forestry accepts a mill, well or warehouse. Canopy homes accept the latter two. Standing districts protect their forest from clearing. Timber spending, natural succession on vacant cleared land and ancient stands are future work.

The [canopy scenario](../README.md#woodland-playtest) grants a construction tradition to the city. Later, particular communities could contribute such traditions, enabling a mixed city to preserve a grove that conventional housing would clear. Keep access, habitat preferences and local productivity separate.

Each farm sends one food to Highkeep at turn end, plus one if any market shares an edge with it. Markets reduce spoilage. New districts have one empty building slot. Buildings are permanent and unique within a district. Choose the district in **Districts**, then select an improvement to see its placement, affected tiles and net income before confirming. Different services combine. A second source of the same service gives a farm no extra benefit.

| Building | District | Food per turn |
| --- | --- | --- |
| Granary | Farm | +2 on its own farm if any market shares an edge |
| Windmill | Farm | +1 on each bordering farm |
| Well | Any district | +1 on its own farm and each bordering farm |
| Market hall | Market | +1 on each bordering farm |
| Warehouse | Any district except a farm | +2 in its district if a known wagon road crosses it or shares an edge, once per warehouse |

The [neighborhood study](../README.md#neighborhood-playtest) adds three residential densities (cottages, terraces, tenements), commercial shops, smithies and industry. Shops do not provide the open market’s farm service. These six districts start with no income. Wells and warehouses give them a provisional use until we test population, employment and production. Ordinary houses, stalls and workshops describe land use and consume no investment slots. Upgrade density on an existing district. Changing its land use remains open.

A zero-gain investment can become useful later. Close-packed districts share continuous rooflines. Wagon roads clear a passage and permanent investments take priority over ordinary houses. Decorative footpaths follow neighborhood edges and connect fields, building fronts, roads and the keep. Only wagon roads affect supply costs. Food accumulates without consumption for now. Docks are a future opportunity, so reserving a riverbank has no immediate reward.

### District density

**Playable.** Choose a land use on a vacant site. Every new district starts at low density, including projects that clear woodland. Inspect an existing district to preview and confirm a one-tier upgrade. Upgrades are permanent and take the turn’s construction action. They require control and no visiting expedition. An empty slot is never required. A full district can grow. Housing advances from cottages to terraces to tenements. Other districts keep their use. Buildings, roads and harvest schedules stay in place. The tier changes appearance and capacity. There is no downgrade action. Whether to allow conversion or demolition and how to handle displaced buildings remain open. Current food, timber, road effects and construction time stay the same across tiers. A denser district can still earn more through additional buildings. Unique building choices remain limited. For example, tenements can currently fill only two of three slots. Decide what further investments fit each use before treating every dense slot as productive.

| Density | Housing | Permanent slots | Urban ground |
| --- | --- | ---: | --- |
| Low | Cottages | 1 | Gardens, trees and beaten earth |
| Medium | Terraces | 2 | Rows of houses, scattered trees and broken paving |
| Dense | Tenements | 3 | Continuous roofs, paved courts and few trees |

**Next yield experiment.** Give each district use a base yield for each tier. Housing supplies capacity, workshops supply production and future scholarly districts supply research. Keep housing capacity separate from income collected each turn. Use a table per use so farms, forestry and urban districts can scale differently. Balance values remain open.

1. Read the completed district’s base yield from its use and tier. Preserve harvest timing and delayed opening after forest clearance.
2. Apply building, adjacency and service bonuses to the receiving district. Count overlapping services once. A higher tier does not multiply every bonus.
3. Show base, modifiers and net change in the construction preview. Use the same calculation at turn end and keep uncharted features out of it.

Reaching dense takes two construction actions after founding. Test whether that opportunity cost is enough to keep lower tiers attractive before adding costs such as greater food or service demand. Compare identical sites with and without road access.

### Questions for a future playtest

- **Founders.** Play the same wooded river valley twice. Try one people who can grow food beneath a living canopy and another who can cultivate seasonally flooded ground. Which tiles does each preserve for food, where do they build homes, and which route do they scout first? These are trial abilities.
- **Mixed city.** Welcome a group of smiths into a town that relies on woodland farms. Compare expanding the riverside workshops with building a road to a distant forge. Can the player protect the town’s water and food supply while making good use of the smiths’ skills? Keep the population fixed and introduce cleaner smelting. Does the concern about water quality ease while the pressure on woodland fuel remains? Several turns later, can players point to a change in the city and explain how those families shaped it?
- **Memory.** Give two downstream communities the same loss and different dispositions. Restore clean water. Both recover access immediately, while their memories of the breach fade at different rates. Compare an upstream community, a second breach and a run where the pollution continues. Can players explain whose trust is at risk and why?
- **Land use.** Try a fertile riverbank with room for a farm or a future dock. Can the player see why they might reserve the bank before knowing everything upstream? Repeat with different geography and check that the preferred layout changes.
- **Extraction and water.** Offer a rich deposit upstream of the town’s water intake and a smaller one across the ridge with a longer haul. Try dust that affects nearby homes and runoff that follows the river downstream. Move the intake upstream of both deposits and repeat. Does the preferred mine change? Can the player explain why moving homes away solves only part of the problem?
- **Adjacency.** [Build a market](../README.md#district-placement-playtest) between two farms. Can players predict which farm gains food and why a second market would give it no further bonus? Would they save the riverbank for a future dock?
- **Shared infrastructure.** Let two worksites share a road into the city. Compare improving the road, guarding the crossing and extending influence. Faster transport, protection against existing enemies and suppression of new threats should each solve a distinct problem.
- **Defence.** Try enclosing a compact core with a gate on the trade road. What happens to farms outside the walls during a raid? Can the player understand the consequences from the map?

Keep the placement of walls and gates and the choice of where shipments enter a city open for testing. Use the [terrain integration rules](#visual-direction) for every structure. On generated maps, check that the starting area supports viable growth while leaving room for different city layouts.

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

**Northvale study · 20 December 2026**

Aim for original, richly coloured fantasy pixel art with the overhead readability of early 1990s strategy games and a larger pixel budget. At normal zoom, the player should recognize Vaelith, pick out a destination and judge a route through the landscape. Keep hexes reliable for orders while letting natural features and neighborhoods cross their edges.

| What we saw | Direction for the next art pass |
| --- | --- |
| Streets traced angular segments between hex centers. | Round bends through a shared tangent, leave the main road legible at junctions and join footpaths into longer lanes. |
| The castle represented the whole city and its replacement tower stood on an island of grass. | Let one spire identify the wizard. Extend the neighboring yards and houses toward its court as the city grows. Keep the original castle available. Its future site, civic or military role remains open. |
| Repeated tree clusters made a single meadow look like a square courtyard. | Join the canopy across wooded edges. Round its inner corners and leave a sunlit glade when six forest tiles surround a meadow. Keep narrow gaps and paths legible. |
| Grass showed through where woodland met mountains or water. | Carry trees into foothills and forest litter or stone down to the waterline. Keep real meadow openings, crossings and the distinction between passable ridges and blocked snowcaps. |
| Discovering a site seemed to clear the forest. | Treat each site as a feature on its existing ground. Preserve terrain costs and let its entrance meet the ground with a small patch of rubble or worn earth. |
| Trees rooted in front of Ironfall disappeared behind its facade. | Let nearby crowns overlap the lower stones. Keep the roof, doorway, tracks and hero readable. Dim remembered sites without making walls translucent. |
| A square Domain border made the grid dominate the landscape. | Follow the [map overlay guidelines](ART_DIRECTION.md#map-overlays). Round the visible boundary and feather the tint into fog. Tile inspection gives the exact control ruling even at a curved edge. |
| Straight fog edges exposed the grid even along curved terrain. | Round the corners and dither the known side of the boundary. Leave unexplored land opaque. Use a lighter transition into remembered terrain so players can still plan a return journey. |

Use painted pixel art for the overworld. The shared palette gives it a retro character while preserving fine detail in buildings and equipment. Use [the connected study](../art/README.md) for terrain composition and [the art direction guide](ART_DIRECTION.md) for pixel budgets, materials and lighting. The artwork, zoom steps and tree density remain provisional. Check busy terrain at normal zoom before adding more variants or ambient animation. Future ward boundaries should be distinguishable from routes by shape as well as colour.

### Working with coding agents

Give each task one player-visible outcome, a small scenario and an acceptance test. Ask for a short account of what was actually run. Review the rule changes and play the scenario before broadening scope. Record a changed design decision here with its date and the playtest observation behind it.

**First task** — Put a fortress, a hero and a ridge on screen. On hover, show the route and the turn of arrival. On right-click, walk as far as this turn allows. End turn and finish the journey. Test terrain costs and impassable corners in the core. Leave research, combat and generated art out of this change.

## Walking map playtest defaults · 19 December 2026

Vaelith starts with 40 movement points. Entering meadow costs 10, forest 15 and ridge 20. All six neighbors share an edge. The same entry cost applies from every direction. Rivers and peaks block travel. Unused points expire on End Turn. Continue resumes a journey explicitly.

Unknown ground is estimated as meadow. As each step reveals terrain, the hero stops before any blocked or unaffordable step. Check whether the estimate feels fair when a peak appears, and whether Continue feels worthwhile after several turns.

## Strategy controls · 19 December 2026

Use G to toggle the grid and D to inspect the domain from the map. Mint route segments show movement available now. Gold dots show later steps. Numbers mark the turn at each stop.

Use familiar desktop strategy conventions where they fit. Give frequent commands a visible button and a discoverable keyboard shortcut. Keep consequential choices explicit and show their effects before commitment where possible. Let focused controls and future dialogs take priority over map shortcuts.

Choose **Wardstone** between walks. The map shows projected control. Hover to inspect and drag to pan. Plus and minus marks show gains and losses on known ground. Keep controls that propose an order visually separate from controls that inspect its consequences. The numbered **Set power** buttons change the proposed investment. The **Influence preview** slider changes only the turn being inspected. When the proposal matches the current investment, explain why **Apply power** is disabled beside the button. Confirm with the named action or press Esc to cancel. Keep movement and End Turn unavailable while planning. Preserve any saved journey.

Right-click a portrait between walks to inspect that unit. A regular click or Enter on the focused portrait also opens details. The current order stays intact. Close receives focus. Escape dismisses the dialog and returns focus to the portrait. Holding Enter must never cycle the dialog or advance time.

The player ends each turn by clicking End Turn or pressing Enter on the map, even when movement is exhausted. Holding Enter never advances several turns. End Turn refreshes movement and leaves the planned journey waiting for Continue. During a walk, End Turn is unavailable.

## Discovery and inspection · 19 December 2026

The [implementation sequence](IMPLEMENTATION_PLAN.md) splits discovery from the first fight so we can test whether finding a place gives the player a plan.

| Landmark | Map coordinates | Seen from a distance | First visit |
| --- | --- | --- | --- |
| Ironfall Mine | 22, 17 | Abandoned mine beyond the ridge | A rich iron deposit needs protection from Highkeep. |
| Thornmaw Lair | 20, 21 | Occupied den at the southern pass | Defeat the pack and recover the Silver Torc. |
| Vesper Observatory | 25, 11 | Sealed building in the northeast | Vaelith copies an inscription. Reading the star seals is required for entry. |

A sighting adds the name, position and visible condition to Discoveries. Hover for a preview. Left-click a marker to keep its report available or choose a list entry to center the map. Neither changes the current journey. Moving onto a site records its finding once, even when passing through. This avoids a recurring search click. Entry costs the underlying terrain. An occupied lair requires a decision before entry. Visiting Ironfall enables supply orders. Observatory research comes later.

Scroll the Discoveries list independently so selecting another site keeps the inspection heading visible. Reports remain available for the current session. Outside sight the marker dims, the last observation is dated and the first visit stays on record. A return refreshes the condition. Test whether a player can distinguish a report from current intelligence, explain a reason to return and find the site again without a quest marker. A sighting off the route never interrupts a walk.

### Vesper return trial · Stage 4

The first living hero to reach Vesper copies the inscription once. The site records the investigation. Inspect the hero for the object or open **Journal** for finds, carriers and discovery history. A hero arriving after a hero-less expedition can still obtain it. At Highkeep the Journal confirms the copy is home. It travels with its bearer when they leave. Permanent delivery, research and unlocking the seals remain open.

## Sites in a changing region

**Design proposal · 19 December 2026** — A site should give the player a reason to act now, come back better prepared, or leave it alone. Its value can change even when its occupants and treasure stay the same. A wolf den beside an unused trail might become urgent when the wizard commits to a mine beyond it.

### Placing sites

1. Identify regional opportunities such as a mineral deposit, a crossing or an observatory. Use terrain and plausible settlement locations to find approaches, including routes a later capability could open.
2. Give candidate sites a purpose. Compare routes from several plausible origins with and without a guarded passage. Check travel in both directions, alternative routes and which investments could become exposed. Use movement rules for expeditions and, once available, separate protection costs for supply. Nearby tiles on opposite sides of an impassable ridge may have little effect on each other.
3. Choose inhabitants whose behaviour fits the place. Decide what they defend, where they can reach and what would prompt them to act. A sealed guardian can be dangerous to enter and harmless to leave alone. A weak raiding party can be strategically urgent.
4. Place rewards with a plausible origin and use. Count access, safety and information among the benefits of clearing a site. A remote cache can justify a deliberate expedition. A valuable crossing may need little portable treasure. Let players discover a clue to the opportunity before committing.
5. Check the region as a whole. Can a starting party pursue a useful goal without a forced, unwinnable fight? Does an intended shortcut actually shorten a relevant journey? Can the player respond to an emerging danger? Preserve quiet sites and occasional windfalls. Avoid making every detour equally profitable or every discovery a deadline.

### From discovery to exploitation

Most discoveries should widen the player's options. Finding a den gives the player useful information. It creates no upkeep, escalation timer or recurring demand for attention. Reserve unsolicited warnings for credible danger to something the player already cares about.

For the first domain experiment, distinguish three questions.

1. **Can Vaelith reach Ironfall?** A ranger can scout the deposit and leave, even if a crew could never operate there safely.
2. **Can Highkeep extend influence there?** Preview the fortress field, any required anchor commitment and what would lose protection elsewhere. The player can choose to hold ground before putting it to use.
3. **Can miners work and bring ore home?** Check the worksite and its actual supply route against threats capable of reaching and harming them. For this trial an unresolved exposure prevents reliable output. A den across an impassable ridge or a guardian confined to its vault may be irrelevant.

When planning expansion, highlight the exposed stretch and explain the known cause, expected output and available remedies. Mark uncertain sections using dated reports or gaps in scouting. Never identify an unseen pack through the preview. Make it possible to compare clearing the den, routing around its reach or postponing the investment. Rerouting helps only if it also leaves the worksite safe. A durable solution should remain effective until conditions change.

**Ironfall · Playable in 3D.** Open Supply to plan from Highkeep. Click near the section of the route to bend it through a waypoint. You can start at either end or adjust the middle. Click a diamond to remove it. Lowest cost clears all waypoints. Undo last reverses the latest successful edit, including a removal or reset. An unreachable edit leaves the previous path in place. Each leg follows the cheapest known ground. Threats affect the forecast and leave the path choice to the player. Visit the mine once to confirm an order. The mine needs control. The road can pass through wild country.

For this trial a crew spends up to 40 haul points per turn. Entering a tile costs two points on ordinary land or one on a road. Divide 40 by total cost, round down and cap at the deposit’s ore limit. A pack stops shipments within its land reach of any tile including the mine. Count shared hex edges, respecting peaks and rivers. Vaelith still fights only on entry to the den.

In Northvale the cheapest route crosses Thornmaw’s four-step reach at (18, 17) and (19, 17). Try a waypoint at (20, 16) to skirt the wolves at a cost of one ore per turn in capacity. Clearing the den restores the shorter route’s potential. A threat at the mine stops all deliveries. End Turn pays for the field just worked, before influence changes. The confirmed route persists through interruptions until paused or replaced.

**Shipment forecasts.** Power and Wardstone show when an active route’s delivery changes. Removing a tower can cost the very next shipment. Cutting its funding allows a last delivery for each turn the existing field still holds. Show the arrival turn and the expected amount before and after the change. Mark estimates from remembered ground and avoid predicting losses for routes already blocked.

Spend four ore once to raise Highkeep’s base influence from eight to nine. The boundary expands immediately. The upgrade leaves power income and directed commitments unchanged. These are trial values for Northvale.

### Leaving a site unattended

Separate the price of entering from the consequences of waiting. Start with existing effects such as a blocked path or a missed opportunity. For active threats, define a reachable target, a trigger, a warning, a consequence and a way to prevent or recover from it. Advance the world from its actual state. Discovering a site changes the player's knowledge and should not start a hidden countdown.

| Example | If left alone | Why intervene or wait? |
| --- | --- | --- |
| Wolves guarding a pass | The trail remains contested. An alternate route still works. | Clear it for repeated journeys or take the ridge while scouting. |
| Wolves ranging near a working mine | A later experiment could show tracks on the supply trail before a raid interrupts output. No traffic means no shipment to lose. | Clear the source, protect the approach or accept the interruption while pursuing a better opportunity. |
| Sealed archive | The knowledge remains inaccessible. No escalating harm. | Mark it for a better equipped party. |

Keep first-clear rewards separate from ordinary progression and repeat occupation. Test whether clearing a returning threat is worth the relief it provides even after the original treasure is gone. Avoid a cycle of compulsory patrols.

## Thornmaw expedition

**Playable in stage 2 · 19 December 2026** — Use Thornmaw as one [regional site experiment](#sites-in-a-changing-region). Its pack, wound, torc and advancement are provisional scenario choices. Other lairs can have different consequences and rewards.

### The approach

The ridge offers a faster trip to Ironfall. Clearing Thornmaw opens the occupied tile and earns a lasting improvement. Guard only the lair tile in this experiment. Adjacent ground stays open under ordinary movement rules. Check whether players can bypass the encounter so easily that the pass loses its meaning.

**Playable in 2A.** A red diamond marks the crossing into the first reported occupied lair on the path. The panel identifies the approach tile and forecast entry turn. Onward arrival depends on a clear passage. When only the path beyond the lair is uncharted, show an estimated onward arrival while keeping the known entry turn precise. Reports outside sight show the last observation. Recheck actual occupation before entering.

Reveal the wolf pack and exact price at the entrance. Keep treasure hidden until victory. Ordinary scouting, hovering and opening Discoveries never commit to a fight.

### The decision

**Playable in 2C.** The forecast is deterministic. The wound reduces the stack’s next movement allowance without changing any figure’s HP. The sole hero receives the trophy. For expeditions with zero or several heroes, this trial credits the expedition and leaves the personal recipient unset.

- After each revealing step, recheck the next tile. Before an affordable step into a currently occupied Thornmaw, stop on the previous tile without charging entry or recording a visit. If the step is unaffordable, use the usual End Turn and Continue flow. A sighting beside the route causes no interruption.
- Display the decision after movement playback finishes or is skipped. Show the wolves, entry cost and expected loss together. Keep the map visible. Block conflicting commands while the decision is pending. Focus Withdraw. Escape withdraws. Enter must never both accept an encounter and advance the turn.
- **Withdraw** cancels the journey at the approach tile. Keep movement already spent, charge nothing further and leave the lair occupied. A fresh order can approach again.
- **Engage** confirms the forecast. For the first trial Vaelith defeats the wolves, pays normal entry cost and suffers a wound that leaves her with 30 of 40 MP at the start of her next turn. The following turn restores the usual 40. Show this loss before engagement and in the result. Preserve that one-turn reduction in route forecasts, even when planning before End Turn. Compare this predictable cost with the value of the reward before trying random losses.
- On victory enter the tile, record the visit, update its condition to Cleared and give Vaelith the **Silver Torc** from the stolen cache. Keep the trophy on her record. The first clearance also earns the sole hero a specialization, independent of the item recovered. If the original destination was beyond the lair, retain it for explicit Continue and recalculate after the choice. A journey ending at the lair is complete.

### Advancement and history

**Playable in 2D.** Compare **Trailblazer** (forest entry costs 10 MP instead of 15) against **Lookout** (Vaelith's sight radius increases from seven to nine tiles). Show both benefits before selection. Confirm a permanent choice, or use Later or Esc and return to the starred portrait. Lookout reveals new ground immediately. Neither choice spends movement or resumes travel. Expeditions with zero or several heroes get the shared trophy and no advancement prompt in this trial. Leave ridge travel for the later research experiment. Compare route times and the first sighting of Vesper. The choice should influence a real trip.

For future treasure, draw from a random table appropriate to the cleared site’s tier on first victory. Most previews should leave the prize unknown. A specific quest or a known relic could explicitly reveal a promised reward. Northvale uses a fixed torc to keep the playtest repeatable.

Keep occupation, first visit, treasure claimed and Vaelith's advancement separate. A future pack may occupy the den again without replacing the torc. Validate the pending encounter and reward eligibility in the core so stale or duplicate commands cannot charge twice or duplicate loot. Keep hidden state out of previews. Future saves must preserve the pending decision, any remaining wound and the reward history. The result and choice should appear once. Cleared sites behave like ordinary visited landmarks thereafter.
