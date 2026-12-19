# Wilderlands

Use Node 24 or 26 and pnpm 12. Run `pnpm install` and `pnpm dev`, then open the local Vite URL in a desktop browser. Reload to restart.

## Playtest

1. Drag the map and zoom with the wheel. Click the red hero if deselected.
2. Hover five tiles east of Elin at (19, 17). Check that the ridge shows arrival on turn 2. Gold marks this turn's steps.
3. Right-click there. Expect 0/40 after walking. Press Enter once, then click Continue. Expect 20/40 on the ridge.
4. Reload and repeat with Skip walk and the End Turn button. Try a snowy peak and an uncharted destination. Check tile seams, selection borders and route alignment at different zoom levels.

## Expedition playtest

Find Elin in the first slot of the 3 × 3 grid on the right. Hover for exact HP and right-click her portrait to inspect figures, health and attack. A regular click or Enter on the focused portrait also opens details. Press Esc, right-click Ironfall (22, 17) on the map and wait for the walk to finish. Inspect Elin again and check that the expedition has moved and spent its movement. Close the panel. The turn and the Continue order should be unchanged. Enter activates the focused control while the dialog is open.

## Checks

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. These checks require no browser.

### Headless smoke test

With a local Docker engine running, run `pnpm smoke:docker`. This builds the game and a Linux image with the locked Playwright version. The initial image build needs internet access. The test runs as a non-root user with loopback networking only, no host mounts and no published ports. The command copies test output including the route screenshot into `test-results/docker/` and removes the test container. The image and build cache stay local.

For the dedicated Colima VM on this Mac, run the following in a normal terminal from the project directory. Lima needs access to the macOS boot session ID, which can be blocked in a restricted agent session.

```sh
pnpm colima start
pnpm smoke:docker
```

The wrapper uses a private home at `~/code/.wilderlands-vm` and leaves the active Docker context alone. Use `pnpm colima status` to see the profile even when plain `colima list` omits it. Use `pnpm colima stop` when finished. The smoke test prefers this VM's socket when present, unless DOCKER_HOST or DOCKER_CONTEXT is explicitly set. Use a local engine you trust.

For restricted agent sessions, allow the dedicated Unix socket at `~/code/.wilderlands-vm/.colima/wilderlands/docker.sock` using its absolute path. The smoke script uses a separate Docker CLI configuration under the VM home to find Homebrew Buildx when available. An explicit `DOCKER_CONFIG` takes precedence.

On a machine with native browser support, an alternative is `pnpm exec playwright install chromium --only-shell` once, then `pnpm build && pnpm smoke`. Playwright serves dist on loopback port 4186.

## Discovery playtest

Scout east from Highkeep. Hover a landmark, click to inspect it or choose its name in Discoveries to center the map. Right-click the site to travel. Elin investigates on arrival. Reports last until reload.

For a repeatable check, right-click (22, 17) from the start. Inspect Thornmaw Lair from the list after the first walk. The Continue button should still target Ironfall Mine. End Turn and Continue twice. On turn 3, check the mine finding and the new observatory sighting. Return to Highkeep and inspect the mine again for a dated report.

## Route warning playtest

From a fresh game, right-click Ironfall (22, 17). After the walk, select Thornmaw in Discoveries. Look for a red diamond at the crossing from (19, 21) and an entry forecast for turn 4. Select Ironfall to compare the unguarded ridge route.

To preview a crossing, select Thornmaw again, end the turn and right-click the tile immediately west of the lair (19, 21). After Elin walks, hover one tile east of the lair (21, 21). The panel should show the danger and a conditional arrival. Hover (25, 20) to extend the route into unknown ground. Entry should still show turn 4 and the estimated arrival if clear should show turn 5. Continue should still point west of the lair. Warnings are advisory in this version. Elin can still walk through an occupied site.

At a window height of 720 or 600 pixels, scroll Discoveries and select Thornmaw twice. Check that the report heading, entry turn and End Turn stay visible.

See the [implementation sequence](docs/IMPLEMENTATION_PLAN.md) for the current milestone and playtest questions.

## Illustrated map experiment

See the [overworld art direction](docs/ART_DIRECTION.md) and [interactive reference sheet](http://127.0.0.1:5173/art/reference/) for sprite budgets and palette comparisons.

Run `pnpm dev` and open [painted pixel art](http://127.0.0.1:5173/). Compare [original connected terrain](http://127.0.0.1:5173/?art=forest), [individual illustrated tiles](http://127.0.0.1:5173/?art=study) or [the placeholders](http://127.0.0.1:5173/?art=placeholder). Each page starts a fresh game. See the [visual decisions](docs/GAME_DESIGN.md#visual-direction), [rendering architecture](docs/ARCHITECTURE.md#optional-illustrated-map) and [art study](art/README.md) for the source sheet and repeatable comparisons.
