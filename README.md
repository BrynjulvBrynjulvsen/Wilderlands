# Wilderlands

Use Node 24 or 26 and pnpm 12. Run `pnpm install` and `pnpm dev`, then open the local Vite URL in a desktop browser. Reload to restart.

## Playtest

The default game uses point-up hexes. Press G for grid lines or D for Domain while the map has keyboard focus. Open [developed Highkeep](http://127.0.0.1:5173/?city=developed) for the denser settlement. The [hex plan](docs/HEX_PLAN.md) records the migration.

1. Drag the map and zoom with the wheel. Click the red hero if deselected.
2. Hover five tiles east of Vaelith at (19, 17). Check that the ridge shows arrival on turn 2. Mint marks this turn, gold marks later turns and numbered stops show arrival turns.
3. Right-click there. Expect 0/40 after walking. Press Enter once, then click Continue. Expect 20/40 on the ridge.
4. Reload and repeat with Skip walk and the End Turn button. Try a snowy peak and an uncharted destination. Check tile seams, selection borders and route alignment at different zoom levels.

## Expedition playtest

Find Vaelith in the first slot of the 3 × 3 grid on the right. Hover for exact HP and right-click her portrait to inspect figures, health and attack. A regular click or Enter on the focused portrait also opens details. Press Esc, right-click Ironfall (22, 17) on the map and wait for the walk to finish. Inspect Vaelith again and check that the expedition has moved and spent its movement. Close the panel. The turn and the Continue order should be unchanged. Enter activates the focused control while the dialog is open.

## Vesper return playtest

Start fresh at 50% zoom and right-click Vesper (25, 11). End Turn and Continue four times. Open **Journal** before arriving to check the sighting. On turn 5 right-click Vaelith’s portrait to inspect her inscription copy. The Journal lists its origin, turn, bearer and return objective alongside your discoveries. Order a return to Highkeep (11, 17) and repeat End Turn and Continue five times. Check the Journal at home and again after leaving. The copy stays with Vaelith. Delivery and research are still pending.

## District placement playtest

Choose **Districts** on the normal map. Click the road immediately east of Highkeep and check that the preview preserves wagon access. Compare **Riverbank** and **Farmland**, then build a market at Farmland (13, 16). Open Districts again to check that production rose from 2 to 4. End Turn to store 4 food. Select **Farm**, click (14, 16) and build to reach 6 per turn. To see adjoining fields instead, try a farm at (11, 16). Esc cancels a preview and restores the camera and any planned journey. Reload resets the game.

## Road playtest

Open **Districts** and build a **Market** one tile east of Highkeep (12, 17). Check the wagon tracks between stalls. End Turn, then build a **Warehouse** on that market for two food. End Turn again. Choose **Road** and click the existing farm directly north of the market (12, 16). Try Esc to cancel before committing. The preview should clear the junction and restore the farm. Build the extension, then add a **Windmill** there next turn. The road remains in place. Upgrade the farm on a later turn for a second slot.

## Building slots playtest

From a fresh game open **Districts** and build a market at **Farmland** (13, 16). End Turn. Reopen Districts and choose **Market hall** to see both neighboring farms gain food. Esc cancels without filling a slot. Reopen and build it. End Turn, select the full market and choose **Preview upgrade to Medium**. Confirm with **Upgrade to Medium**. The hall remains and a second slot opens. End Turn again and add a **Warehouse** beside the road. The market now has two permanent buildings and Highkeep produces 8 food per turn. End Turn once more, select the farm immediately west at (12, 16) and add a **Granary** for 10 per turn.

Alternatively build a **Well** instead of the warehouse. Preview a second well on the western farm and check how existing coverage changes its value. Compare the roads and footpaths with the [developed city proof](art/README.md#developed-city).

## Woodland playtest

Open the [normal valley](http://127.0.0.1:5173/). Choose **Districts** and click the forest two tiles north of Highkeep (11, 15). Compare **Clear**, **Farm** and **Forestry**. Esc leaves the forest untouched. **Clear & build farm** pays six timber immediately and begins work. Press **End Turn** once. The new farm is ready, with two food in store and three due at the next turn end.

Reload and build **Forestry** there. End Turn for two timber. Add a **Lumber mill** to that district. Check the next harvest at the end of turn four. You can extend **Road** through (11, 16) and then into the managed forest. Compare the [canopy tradition scenario](http://127.0.0.1:5173/?tradition=canopy) to build treetop homes on the same site. Timber accumulates for now. See the [implementation plan](docs/WOODLAND_PLAN.md).

## Neighborhood playtest

Open [developed Highkeep](http://127.0.0.1:5173/?city=developed) for a playable city of 30 districts. Follow the western gardens through the taller houses near the keep to the eastern furnaces. Try identifying each trade before selecting it in **Districts**. Compare the rooflines at 100% and 200%. Choose **Districts → Road** and click the tenements one tile southeast of Highkeep (12, 18). Check how the houses give way around the well. Cancel with Esc to restore the block or build to keep the street.

In a [fresh valley](http://127.0.0.1:5173/), choose **Districts → Housing** and build cottages on the road east of Highkeep. End Turn and inspect the cottages. Choose **Preview upgrade to Terraces** and cancel with Esc. The cottages still have one slot. Reopen the preview and confirm **Upgrade to Terraces** for a second slot. End Turn, then upgrade to tenements for three slots. The road stays in place. Housing currently accepts only a well and a warehouse.

## Checks

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. These checks require no browser.

### Headless smoke test

With a local Docker engine running, run `pnpm smoke:docker`. This builds the game and a Linux image with the locked Playwright version. The initial image build needs internet access. The test runs as a non-root user with loopback networking only, no host mounts and no published ports. The command copies test output including the route screenshot into `test-results/docker/` and removes the test container. The image and build cache stay local.

If a build reports insufficient space, check the dedicated engine with `docker -H "unix://$HOME/code/.wilderlands-vm/.colima/wilderlands/docker.sock" system df`. Inspect unused images on that same engine before cleanup. Keep a known working test image when possible. Avoid switching the active context or pruning unrelated data.

For the dedicated Colima VM on this Mac, run the following in a normal terminal from the project directory. Lima needs access to the macOS boot session ID, which can be blocked in a restricted agent session.

```sh
pnpm colima start
pnpm smoke:docker
```

The wrapper uses a private home at `~/code/.wilderlands-vm` and leaves the active Docker context alone. Use `pnpm colima status` to see the profile even when plain `colima list` omits it. Use `pnpm colima stop` when finished. The smoke test prefers this VM's socket when present, unless DOCKER_HOST or DOCKER_CONTEXT is explicitly set. Use a local engine you trust.

For restricted agent sessions, allow the dedicated Unix socket at `~/code/.wilderlands-vm/.colima/wilderlands/docker.sock` using its absolute path. The smoke script uses a separate Docker CLI configuration under the VM home to find Homebrew Buildx when available. An explicit `DOCKER_CONFIG` takes precedence.

On a machine with native browser support, an alternative is `pnpm exec playwright install chromium --only-shell` once, then `pnpm build && pnpm smoke`. Playwright serves dist on loopback port 4186.

## Discovery playtest

Scout east from Highkeep. Hover a landmark, click to inspect it or choose its name in Discoveries to center the map. Right-click the site to travel. Vaelith investigates on arrival. Reports last until reload.

For a repeatable check, right-click (22, 17) from the start. Inspect Thornmaw Lair from the list after the first walk. The Continue button should still target Ironfall Mine. End Turn and Continue twice. On turn 3, check the mine finding and the new observatory sighting. Return to Highkeep and inspect the mine again for a dated report.

## Route warning playtest

From a fresh game, right-click Ironfall (22, 17). After the walk, select Thornmaw in Discoveries. Look for a red diamond at the crossing from (19, 20) and an entry forecast for turn 3. Select Ironfall to compare the unguarded ridge route.

To preview a crossing, select Thornmaw again, end the turn and right-click the tile immediately west of the lair (19, 21). After Vaelith walks, hover one tile east of the lair (21, 21). The panel should show the danger and a conditional arrival. Hover (26, 20) to extend the route into unknown ground. Entry should still show turn 3 and the estimated arrival if clear should show turn 5. Continue should still point west of the lair. Vaelith stops before entering an occupied lair.

At a window height of 720 or 600 pixels, scroll Discoveries and select Thornmaw twice. Check that the report heading, entry turn and End Turn stay visible.

## Domain playtest

1. Reload and click **Domain** beside Center expedition. Hover (17, 17) and (18, 17). The first meadow is controlled at 2 against 1. The second is wild at 1 against 1. Check the Earth contribution on the ridge at (19, 17).
2. Hover (22, 17). It should be uncharted. Right-click there and wait for the first walk. Ironfall now shows Nature 2 from forest and Earth 2 from the mine. Control requires more than 4 influence. Zoom in and out. Look for rounded mint edges where control ends and a fading tint where exploration ends. Turn Domain off and check that Continue still targets the mine.

## Wardstone playtest

1. From a fresh start, right-click Ironfall (22, 17). End Turn and Continue twice. On turn 3, open **Wardstone** beside Domain with 15 MP left. Compare four and five directed points. Five leaves one free. Drag the forecast slider to turn 6 and compare it with turn 5. Build the stone with five power.
2. End Turn three times. Expect 2.5, 3.8 and 4.4 influence. Ironfall comes under control on turn 6. Reopen Wardstone. Moving the preview slider alone should leave Apply power disabled. Choose 0 under Set power and apply it. The stone stays put and holds Ironfall until the next turn, when influence drops to 2.2. Reinvest five and advance two turns to regain control.
3. Walk one tile west. Open Wardstone. Try **Move here** with five, then six points. Compare the first turn and the settled field. Preview removal to see the ground Highkeep keeps. Esc cancels without spending movement or power.
4. Reload and order a walk to (19, 21), immediately west of Thornmaw. End Turn and Continue twice. Build with five points. End Turn three times. The den comes under control and the wolves remain. Engage one tile east. After victory, open Wardstone and preview removal. Check that the cleared den becomes vulnerable without immediately gaining a new pack.

## Multiple wardstones playtest

1. On a fresh map build a three-point wardstone at (14, 17). Right-click (18, 17). The first walk stops one tile short. Open **Wardstone** and check that **Build here** explains the four-tile minimum. **Move here** can still relocate the original stone.
2. Cancel, end the turn and continue. At (18, 17), choose **Wardstone → Build here → Build stone**. Both towers should remain on the map with three points each.
3. Open **Power** and lower Influence to four. The older tower should receive three points and the newer one should receive one. Cancel. Open **Wardstone**, choose the original tower in the list and preview removal. Check that the other tower remains.

For a longer test, hold Amberheart as below, then raise Influence to eleven in **Power**. Travel to Ironfall and build a five-point stone alongside the six-point commitment at Amberheart. Three turns later both sites should be controlled. Remove the Amberheart stone and check that Ironfall remains held when the budget drops to twelve.

## Amberheart playtest

1. Reload and right-click (19, 10), five tiles east and seven north of Vaelith. Use End Turn and Continue until the sentinels stop you on turn 4. Inspect the ridge in Domain along the way. Amberheart adds three Earth at its center and two one step south.
2. Engage and close the victory report. Build a six-power wardstone on the crystals. At five the ward can only tie the ridge and node. Check that the preview shows Amberheart gaining control at 5.3 influence on turn 7.
3. End three turns. Open **Power** on turn 7. The budget should be 18, with Mana showing 12 → 20. Remove the wardstone and end once more. The budget returns to 12 and the crystals still radiate Earth.

## Supply forecast playtest

1. Hold Amberheart on turn 7 as above. Open **Power** and lower Influence to zero. Look for the projected loss of control, Power 18 → 12 and Mana 12 → 6 on turn 8. The Mana balance still includes this turn’s full allocation.
2. Cancel with Esc. Choose **Wardstone** and **Preview removal**. Check the map for lost ground and compare the standing allocation’s Mana 8 → 2. Remove the stone. This turn still has 18 power. End Turn once and check for 12 power and 20 stored mana.
3. Rebuild with six power. The preview should show the bonus returning three turns later. Scrub the turn slider and check that the actual turn and budget stay fixed until you act.

## Ironfall supply playtest

1. [Build a five-point wardstone](#wardstone-playtest) at Ironfall and reach turn 6. Open **Supply** in the header. Look for the exposed crossings at (18, 17) and (19, 17) and the pack at (20, 21). The 11-step path carries up to two ore but delivers zero. Press Esc to leave orders unchanged.
2. Reopen Supply. Click (20, 16), one tile north and two west of the mine. The new path should cost 22 haul points and deliver one ore. Check the 12-step route. Click (19, 17) to insert an earlier waypoint and see the threat return. Use **Undo last** to remove that edit. Choose **Use route**.
3. Before ending turn 6, open **Wardstone** and preview removal. The turn 7 delivery should drop from one to zero. Cancel, open **Power** and lower Influence from six to three. Ironfall goes wild on turn 7, so the first missing delivery is on turn 8. Cancel to keep the original funding.
4. End Turn four times and spend four ore in **Supply** to reinforce Highkeep. Inspect (18, 17) in Domain. Highkeep now projects two against one, bringing the meadow under control.
5. Select **Lowest cost** and **Use route**. End Turn and check the last shipment in **Supply**. Expect zero until you clear Thornmaw, then two per turn without renewing the order. Try removing the mine ward. Shipments should stop while the mine is wild.

## Power allocation playtest

1. [Build a five-point wardstone](#wardstone-playtest) at Ironfall and reach turn 6 with 4.4 influence. Open **Power** in the header. Lock Mana and Skill and lower Influence from six to three. Research should rise from two to five. Check the warning about losing Ironfall on turn 7.
2. Apply the allocation. The mine stays held until End Turn. On turn 7, check that the mine is wild and research has reached 15. Restore six influence and end the turn. The stone should regain control without a new construction order.

## Thornmaw playtest

1. Reload and right-click (20, 21) directly from the starting position. Use End Turn and Continue twice. On turn 3 Vaelith should stop at (19, 21) with 25 MP. Try Skip walk on the last approach.
2. Press Esc to withdraw. Verify the destination disappears and all 25 MP remain. Right-click the lair again and choose Engage. Compare the 15 MP entry forecast with the 10 MP left after victory. The Silver Torc should first appear with the victory result.
3. Choose Trailblazer and confirm. Check the 10 MP forest cost and the Cleared report. Right-click Vaelith’s portrait to find her specialization and trophy. Order a return to Highkeep (11, 17). Expect 30 MP at the start of turn 4, then 40 on turn 5. Continue home for arrival on turn 6. Repeat with Lookout for arrival on turn 7.
4. Alternatively, choose Later and travel from the lair to (22, 19). On turn 4, right-click the starred portrait and confirm Lookout. Vesper should appear immediately in Discoveries. Trailblazer leaves it unseen from here.
5. To test a through-route, repeat step 1, withdraw, end the turn and right-click (21, 21). Engage and choose Later. Vaelith waits on the lair until you explicitly Continue. Returning to the cleared tile gives no second reward.

See the [implementation sequence](docs/IMPLEMENTATION_PLAN.md) for the current milestone and playtest questions.

## Illustrated map experiment

See the [overworld art direction](docs/ART_DIRECTION.md) and [interactive reference sheet](http://127.0.0.1:5173/art/reference/) for sprite budgets and palette comparisons.

Run `pnpm dev` and open [painted pixel art](http://127.0.0.1:5173/). Use the [unpainted palette](http://127.0.0.1:5173/?art=forest) for comparison. Each page starts a fresh game. See the [visual decisions](docs/GAME_DESIGN.md#visual-direction), [rendering architecture](docs/ARCHITECTURE.md#optional-illustrated-map) and [art study](art/README.md) for the source sheet and repeatable comparisons.
