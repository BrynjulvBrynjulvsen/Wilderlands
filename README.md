# Wilderlands

Use Node 24 or 26 and pnpm 12. Run `pnpm install` and `pnpm dev`, then open the local Vite URL in a desktop browser. Reload to restart.

## Playtest

1. Drag the map and zoom with the wheel. Click the red hero if deselected.
2. Hover five tiles east of Elin at (19, 17). Check that the ridge shows arrival on turn 2. Gold marks this turn's steps.
3. Right-click there. Expect 0/40 after walking. Press Enter once, then click Continue. Expect 20/40 on the ridge.
4. Reload and repeat with Skip walk and the End Turn button. Try a snowy peak and an uncharted destination. Check tile seams, selection borders and route alignment at different zoom levels.

## Checks

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. These checks require no browser.

### Headless smoke test

With a local Docker engine running, run `pnpm smoke:docker`. This builds the game and a Linux image with the locked Playwright version. The initial image build needs internet access. The test runs as a non-root user with loopback networking only, no host mounts and no published ports. The command copies test output including the route screenshot into `test-results/docker/` and removes the test container. The image and build cache stay local.

For a separate Colima VM on this Mac, run the following in a normal terminal. The inline environment keeps VM files under ~/code and leaves the active Docker context alone.

```sh
HOME="$HOME/code/.wilderlands-vm" PATH="/opt/homebrew/opt/docker/bin:$PATH" colima start wilderlands --activate=false --mount none --disk 16 --memory 3
pnpm smoke:docker
```

The script prefers this VM's socket when present, unless DOCKER_HOST or DOCKER_CONTEXT is explicitly set. Use a local engine you trust. Stop the dedicated VM with `HOME="$HOME/code/.wilderlands-vm" PATH="/opt/homebrew/opt/docker/bin:$PATH" colima stop wilderlands`.

On a machine with native browser support, an alternative is `pnpm exec playwright install chromium --only-shell` once, then `pnpm build && pnpm smoke`. Playwright serves dist on loopback port 4186.

## Discovery playtest

Scout east from Highkeep. Hover a landmark, click to inspect it or choose its name in Discoveries to center the map. Right-click the site to travel. Elin investigates on arrival. Reports last until reload.

For a repeatable check, right-click (22, 17) from the start. Inspect Thornmaw Lair from the list after the first walk. The Continue button should still target Ironfall Mine. End Turn and Continue twice. On turn 3, check the mine finding and the new observatory sighting. Return to Highkeep and inspect the mine again for a dated report.

See the [implementation sequence](docs/IMPLEMENTATION_PLAN.md) for the current milestone and playtest questions.
