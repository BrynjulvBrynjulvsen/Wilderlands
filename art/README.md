# Northvale art study · 19 December 2026

[Play painted pixel art](http://127.0.0.1:5173/) or [compare the original colours](http://127.0.0.1:5173/?art=forest). The older study and placeholder URLs now use the same unpainted atlas on live hexes. Opening a new session resets travel. The study uses the ordinary camera, movement, hidden information and React interface.

## Decision

[Art direction and pixel budgets](../docs/ART_DIRECTION.md) · [Interactive comparison](http://127.0.0.1:5173/art/reference/). Rebuild the reference images with `pnpm art:reference` after packing the atlas.

Keep PixiJS for the next art pass. See the [visual decisions](../docs/GAME_DESIGN.md#visual-direction) and [rendering architecture](../docs/ARCHITECTURE.md#optional-illustrated-map). The live renderer places native art on point-up hexes. Use the historical square studies below for material and scale comparisons. The current trial uses a single 576 × 1536 texture with 94 frames, about 3.38 MiB of decoded RGBA pixels before renderer overhead. Actual GPU memory use remains unmeasured.

## Highkeep on the live hex map

Run `pnpm art:pack` and `pnpm art:city` after editing the tower. Compare [the starting meadow](proofs/live-start-1x.png) with [the built city](proofs/live-city-1x.png) and repeat at double density for [the meadow](proofs/live-start-2x.png) and [the city](proofs/live-city-2x.png). Keep the crescent and lantern visible over the roofs. Check that the eastern road meets the curved walk to the gate. The live renderer uses `highkeep`. The older `fortress` castle remains in the atlas for the historical studies and future reuse.

Compare the same streets with [low](proofs/live-density-low-1x.png), [medium](proofs/live-density-medium-1x.png) and [dense](proofs/live-density-dense-1x.png) housing around the tower and industry to the east. At double density inspect [gardens](proofs/live-density-low-2x.png), [mixed courts](proofs/live-density-medium-2x.png) and [paving and three occupied market plots](proofs/live-density-dense-2x.png). Check that the keep's approach and both road widths remain clear across the sequence.

## Review at gameplay scale

- At 100%, look for Vaelith's red cloak and Highkeep's indigo spire against busy terrain. At 125%, check the thin edges of the bow and tower against the 100% view. Nearest sampling preserves crisp edges but fractional pixel ratios can make thin features uneven.
- Move east once, then hover over Ironfall. The route passes behind the landmark so the mine entrance stays legible. Check whether the destination is obvious. Move back west to see the last report in dimmed terrain.
- Compare 200% on a standard display with 100% at double pixel density. Both give a 96-pixel frame 96 physical pixels. Extra detail is useful there. At 100% on a standard display it is much easier to read a strong silhouette than the observatory's brass rings.

The strongest remaining visual issue is repeated clusters of identical trees and rocks. The connected study below tests how far we can take the existing silhouettes. Review the more frontal buildings against the overhead terrain. Keep selection and movement readable through every change. For a first motion test, swap a few painted water or pennant frames independently of the movement clock, stop updating while hidden and respect reduced motion. This study is static apart from existing movement.

## Required checks for new icons

Every new icon and state variant must match the painted pixel art reference. Use the [subject budget, material ramps and lighting](../docs/ART_DIRECTION.md). Keep coarse placeholder graphics confined to placeholder mode.

For map icons, pack the artwork in a transparent 96 × 96 frame and apply the shared palette during packing. Include a scene proof at 100% zoom at both display densities. Review it beside existing painted sites and with an occupying unit. Check remembered, disabled and preview states where applicable. Verify that the silhouette and essential details survive at 48 logical pixels before merging.

## Required checks for terrain features

For every new terrain feature, site or structure, include a repeatable scene in `pnpm art:proof`. Show it in its natural surroundings and at a relevant terrain boundary at both display densities. Check ground contact, shadows, continuous edges, foreground overlap and access to entrances. Compare against the [terrain integration rules](../docs/ART_DIRECTION.md#terrain-integration) at playing size.

For placeable features, check that preview and construction use the same footprint. Cancel the preview and verify the original terrain returns. Check removal where supported and confirm that unseen terrain cannot affect visible placement.

For [magical terrain](../docs/GAME_DESIGN.md#nodes), compare [the ordinary ground and the magical variant](proofs/mineral-ridge-2x.png) in the same neighborhood. Check that the natural joins survive and that the player can read the cost of travel from the terrain. Review [Amberheart](proofs/amberheart-2x.png) bare, warded, occupied, disabled and remembered.

Review the [wardstone at normal density](proofs/wardstone-1x.png) and [double density](proofs/wardstone-2x.png) on meadow, Amberheart, Ironfall and Highkeep. Check that the foundation meets the ground and the beacon remains visible behind the expedition. The packed artwork includes the contact shadow, stairs, masonry and light. Both operating states use the same foundation.

## Source and build

The built-in OpenAI image generator produced [the original transparent sheet](source/northvale.png) from the [recorded prompt](source/prompt.txt). No third-party game images were supplied. Treat it as visual development material. The source spacing is uneven. The import script records the crop boxes explicitly.

- Run `pnpm art:pack` on Node 24 or 26 to rebuild [the original atlas](../src/render/study/northvale.png). It packs the nine illustrations, [Highkeep’s tower](../scripts/highkeep.ts), [Amberheart and both wardstone states](../scripts/magic-sites.ts), seeded ground textures, fog, transparent terrain details, 16 whole-tile river masks and 20 channel frames for quarter selection. The same command builds the [painted atlas](../src/render/study/northvale-painted.png) using the shared palette. Both ship in the build and each session loads at most one. The Node canvas dependency is for tooling and tests.
- Run `pnpm art:proof` to generate local PNGs under `art/proofs/`. These use the real Pixi scene and Canvas renderer in Node. The overview fixture deliberately shows all sites for comparison. The fog and memory fixtures exercise different levels of player knowledge. The browser study keeps normal visibility.
- For browser verification, run `pnpm smoke:docker` with a local Docker engine. Compare the study on actual displays before choosing final resolution, filtering and zoom steps. Offscreen tests do not measure browser frame time, device-specific sampling or GPU memory.

## Connected woodland experiment

[Play the connected version](http://127.0.0.1:5173/) or compare [the same test layout at normal scale](proofs/glades.png) and [double density](proofs/glades-2x.png) after running `pnpm art:proof`. The left half uses individual terrain sprites. The right half uses the canopy layer. The upper left ring in each half surrounds one meadow. Compare it with the broken ring and the diagonal gaps on the right. The fixture is separate from the playable valley.

The experiment reuses the original pine and oak artwork. Large groups cover woodland interiors. Smaller trees vary in size and position along the meadow boundary. Three forest quadrants soften a concave corner. Diagonal pairs leave an opening. An entirely enclosed meadow gets a warm patch of light and a shaded rim. The effects are cosmetic. Hover over an uneven edge and check that the cost and movement preview remain understandable.

The atlas now includes two transparent canopy frames and a glade floor. Review [the valley overview](proofs/forest-map.png), [initial fog](proofs/forest-start.png) and [remembered terrain](proofs/forest-memory.png). The current tree clusters can feel dense. Check the readability of single-tile paths before deciding whether to replace the original study.

## Rivers and highlands

Compare the [island, bends and mountain pass](proofs/terrain.png) or [double density version](proofs/terrain-2x.png). On the right, the banks curve around an island and taper around the ends of a channel. Each river quarter chooses from five shapes in four variations. The bank profiles match at the joins. Reusing the atlas costs four quarter sprites per river tile.

The ridges share rocky outcrops. Smaller foothills overlap meadow edges and the trees come closer to the water. Snowcaps draw last in the background relief pass so blocked peaks remain recognizable. In the playable valley, hover across the western river crossing and the ridge east of Vaelith. Watch for a difference between the apparent terrain and the movement preview, especially where diagonal rocks meet. The original grid still determines movement.

## Mixed borders

Compare [forest, highlands and river](proofs/mixed.png) or [double density](proofs/mixed-2x.png). On the right, look for trees growing between rocks and different ground on opposite banks. The meadow strip below the mountains should stay open. Shared edges and corners use patches of forest litter, loose stone or a mix of both. The dry areas of river sprites are transparent so the underlying soil reaches the waterline.

## Landmark overlays

Check [site movement](proofs/site-movement.png) after running `pnpm art:proof`. Each row shows a site before arrival, while occupied, halfway through departure and during the following step. Only the part behind Vaelith should be obscured.

Compare [the known sites](proofs/sites.png) with [the same ground without reports](proofs/sites-terrain.png). Highkeep remains in both because it belongs to the player. Ironfall and Thornmaw should sit among trees while Vesper stands on open ground. A small patch of rubble or worn earth is packed into each transparent illustration. Check [remembered sites](proofs/forest-memory.png) for legible, dimmed buildings.

## Foreground trees

Compare the [terrain surrounding towers](proofs/foundations-1x.png) at normal and [double density](proofs/foundations-2x.png). The columns show dense forest, a forest edge, a wooded slope and a ridge. Check where each tree or outcrop touches the ground relative to the tower steps. Preview a new tower, then cancel and check that the original terrain returns exactly.

Inspect [Ironfall at double density](proofs/ironfall.png). A foreground oak overlaps the lower left stones while the rails and roof stay clear. The connected study estimates trunk depth from each cluster's painted base. Adjust the foundation and entrance measurements in `landscape.ts` if the sprite proportions change.

## Developed city

The ordinary game and `?city=developed` use the live hex renderer. The legacy `?art=forest`, `?art=study` and `?art=placeholder` URLs now share the unpainted hex atlas. Historical square proofs remain available offline. Run `pnpm art:city` for the current `live-` proof pairs and historical comparisons.

### Playable hex expedition

Generate the valley proof below before opening [Hex expedition](http://127.0.0.1:5173/art/hex-walk/) on a fresh checkout. The experiment reads the local hex PNG. Run `HEX_STUDY=1 pnpm smoke:docker` for the two expedition scenarios. The ordinary build and smoke command exercise the live hex game.

Hover Ironfall east of town, then click to pin the route. Mint shows this turn and amber shows future turns. The disks show absolute turn numbers. Choose Move or press M. Right-clicking a hex issues the order directly. At the first stop press Enter, then C to continue. Compare the northern bridge with a blocked river hex. Toggle the grid with G, zoom with Z and drag to pan. D previews Highkeep's domain. Pin a hex before changing strength to see whether projection beats its combined land power. Escape dismisses a pin first, then cancels a saved journey.

Only complete cells inside the painting are playable. The entire region is known. Roads have no discount. Combat, discovery, settlement orders, influence growth and saving are outside this study. The slider changes the assumed strength immediately. Reloading resets the expedition.

### Offline city scale and hex study

For the [whole valley](http://127.0.0.1:5173/art/valley-study/), run `VALLEY_STUDY=1 pnpm exec vitest run src/render/study/valley-study.test.ts`. Compare the western channel, the tree line around the northern farms and the approaches to Ironfall and Thornmaw. Each grid projects the same Northvale terrain, site and district addresses around Highkeep. Forest clusters share a scatter pattern and rivers interpolate between water cells. The bridge, ford and road itineraries are illustrations. A river bend can extend past the cell edge. The study does not test legal movement, procedural generation or the cost of drawing a live map.

Both studies use 96 native pixels per square side and an equal area per hex. Group the small roofs into lit and shaded planes. Keep doors and essential wall details at least two native pixels wide and reserve single pixels for secondary glints. Inspect at 1× as well as native size before changing the playable atlas.

Run `CITY_STUDY=1 pnpm art:city` and open the [comparison](http://127.0.0.1:5173/art/city-study/) with Vite running. Compare separate and joined edges on the same grid first. Then compare squares and point-up hexes with the grid hidden. Check the bend around Highkeep, the roof masses between markets and the industrial fringe. Toggle the grid to locate seams and use 2× to judge individual roofs.

The studies use the developed city's districts with terraces in the hero's place, smaller hand-drawn houses, three belfries and a shared set of hand-planned street routes. Joined blocks share paving, roof styles and density across their edges. Each hex covers one square tile's area. Only city geometry changes between grids. The river, forest and keep stay fixed for comparison. The current game view is a visual reference with its original streets and hero. The offline renderer in `scripts/city-study.ts` makes no gameplay, visibility or pathfinding decisions.

### Playable showcase

Start with the [live hex proofs](#highkeep-on-the-live-hex-map) and [developed game](http://127.0.0.1:5173/?city=developed). For woodland work, trace the road through the [mill](proofs/live-mill-1x.png) and [harvest](proofs/live-harvest-1x.png), then repeat at [2×](proofs/live-mill-2x.png) and [2× after harvest](proofs/live-harvest-2x.png). Check the [Domain overlay](proofs/live-domain-1x.png) and [double-density overlay](proofs/live-domain-2x.png) on the same streets.

The following square studies preserve older layouts and the original castle. Their building slots, streets and roof counts can differ from the playable city.

Compare the [woodland works](proofs/woodland-1x.png) and [double-density view](proofs/woodland-2x.png) with [the next turn](proofs/woodland-harvest-1x.png) and [its double-density view](proofs/woodland-harvest-2x.png). Check the saw shed, treehouses by the river, recovering trees and road bend. The stump clearing should become a farm. Repack with `pnpm art:pack` after changing `scripts/woodland-art.ts`.

Compare [neighborhoods at 1×](proofs/neighborhoods-1x.png) and [2×](proofs/neighborhoods-2x.png) with the [playable layout](http://127.0.0.1:5173/?city=developed). Look for gardens giving way to tall roofs, an open market beside shop fronts, and the difference between smithies and the eastern furnace yards. The offline painters in `scripts/housing-art.ts`, `scripts/workshop-art.ts` and `scripts/paving.ts` feed the shared atlas.

Compare the tenements southeast of Highkeep in the neighborhood scene with the [street preview](proofs/street-preview-1x.png) and [completed branch](proofs/street-built-1x.png). Repeat at [2× preview](proofs/street-preview-2x.png) and [2× completed](proofs/street-built-2x.png). Check the well and the remaining houses. The [original road layout](proofs/street-grid-1x.png) and [2× view](proofs/street-grid-2x.png) exercise every junction with the new density rules.

Run `pnpm art:city` after packing artwork. This subset of `pnpm art:proof` renders Highkeep at [normal density](proofs/developed-city-1x.png) and [double density](proofs/developed-city-2x.png). It includes 16 farms, five markets with zero to two investments, all five building choices, shared footpaths, the keep, a tower, the expedition and the supply road between river and woodland. Inspect the crossroads market beside Highkeep, the windmill east of it and the bend through the southern fields. Compare the same central market [under Vaelith](proofs/occupied-city-1x.png) and [at double density](proofs/occupied-city-2x.png). This fully charted test layout leaves the campaign unchanged. Keep it stable for comparisons and add examples of new features. See the [independent review checklist](../docs/ART_DIRECTION.md#independent-city-art-review).

## Districts and roads

For road scale, compare the carriageway east of Highkeep with the tenement entrances in the neighborhood proofs. Verify the wheel tracks read as wear at 2× and the lane survives 1×. Look for continuous crossings and small grit along the verges, including the road end near the furnaces. Footpaths should read as the narrower of the two surfaces.

Inspect the [road through an improved market](proofs/road-market-1x.png) at playing size and [double density](proofs/road-market-2x.png). From left to right, compare the original hall and warehouse, road preview and completed junction. Both permanent buildings should remain visible.

Compare [districts at gameplay scale](proofs/market-1x.png) and [double density](proofs/market-2x.png). The first row compares a market by two farms and one on the wooded riverbank. The second compares a farm preview and its completed layout. The third shows fields joining across edges near trees and Highkeep. Inspect both wheel tracks on the road east of the fortress. Cancel must restore the original pixels and route.

## Dithered fog

Compare [first sight](proofs/forest-start.png) with [the return journey](proofs/forest-memory.png). The connected study uses a 4 × 4 ordered pattern with one logical pixel per dot. Two-pixel dots competed with tree and bank detail at normal zoom. Check fractional zoom for uneven spacing. The mine should remain recognizable after leaving sight and paths should stay legible into the unknown.
