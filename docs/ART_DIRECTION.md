# Wilderlands art direction

**Overworld working standard · 19 December 2026**

[Open the interactive reference sheet](http://127.0.0.1:5173/art/reference/) with `pnpm dev`. The centre panel, **Painted pixel art**, is the current [playable map](http://127.0.0.1:5173/) treatment. Compare [the original connected map](http://127.0.0.1:5173/?art=forest). This guide covers the overworld. Portraits, interface illustrations and future battles need their own scale studies.

## What the eye should find

Take the quick terrain recognition of *Master of Magic* and the inviting, richly modelled places of *Heroes of Might and Magic III* as reference points. Draw original silhouettes and architecture for Wilderlands. At a glance a player should find Vaelith, read the way through the pass and pick a destination. On closer inspection the timber supports at Ironfall, the eye glow at Thornmaw and the brass rings at Vesper should reward curiosity.

Use a steep overhead view with north up. Show enough of the south face to read a door or cave mouth. Light falls from upper left. Keep a tight contact shadow at the feet and bias cast shadows down and right. Give terrain broad areas of related colour. Save strong value changes and small bright accents for entrances, units and points of interest. A red cloak should read before individual leaves.

## Pixel budget

The live direction is the softer [Northvale valley and city study](../art/README.md#offline-city-scale-and-hex-study). Judge the mass of roofs at normal zoom against the canopy and Highkeep. Let warm tiles and cool slate form broad planes under upper-left light. Small facades need a contact shadow and a readable entrance. Avoid outlining every timber and window at full contrast. Keep streets and the largest landmarks legible through continuous neighborhoods. The live renderer paints small roofs at final size and retains the atlas for landmarks, trees and investments.

One point-up hex has the area of **96 × 96 native art pixels** and **48 × 48 logical map pixels**. At 100% zoom a hex is about 51.58 CSS pixels wide, with rows spaced 44.67 pixels apart. At display density 1 the native art is sampled at half resolution. Density 2 displays it at full resolution. A 2 × 2 native mark aligned to the logical grid gives a reliable single logical pixel. Use that scale or larger for essential features. Spend single native pixels on secondary highlights that can disappear at normal zoom.

The limits below describe the painted subject at its intended size, excluding the transparent margin and ground shadow. Smaller subjects retain their own proportions. Pack small subjects with transparent padding in the current square frame. Keep anchors and lighting stable between variants and animation frames.

| Subject | Native envelope | Logical envelope | What must survive at 100% |
| --- | ---: | ---: | --- |
| Ground or mountain | 96 × 96 | 48 × 48 | Traversable ridge versus blocked snowcap |
| Travelling hero | 80 × 88 | 40 × 44 | Cloak, facing and weapon silhouette |
| Fortress or major landmark | 88 × 88 | 44 × 44 | Roof or arch and a distinct approach |
| Market hall | 40 × 36 | 20 × 18 | Blue roof, warm gable and open lane |
| Windmill | 40 × 44 | 20 × 22 | Four pale sails and a dark hub |
| Warehouse | 34 × 30 | 17 × 15 | Timber walls, wide door and crates |
| Farmhouse | 30 × 26 | 15 × 13 | Cottage roof above crop rows |
| Granary, well or market stall | 24 × 26 | 12 × 13 | Store roof or striped awning |
| Wagon road | 8 across, 10–12 with shoulders | 4 across, 5–6 with shoulders | A continuous dirt lane through junctions |
| Footpath | 4 across, 8 with worn turf | 2 across, 4 with worn turf | A quieter approach to a yard |
| Wardstone | 40 × 80 | 20 × 40 | Narrow masonry tower, brass crown, jade beacon and steps |
| Main forest cluster | 80 × 80 | 40 × 40 | Joined mass with a lit upper edge |
| Small cluster | 48 × 48 | 24 × 24 | Recognizable canopy at a boundary |
| Single tree | 24 × 32 | 12 × 16 | Crown and contact with ground |
| Ground accent | 16 × 16 | 8 × 8 | Quiet patch, stone or tuft |
| Fine fog dot | 2 × 2 | 1 × 1 | One map-aligned step of the dither |

A future tall landmark may use **96 × 128** native pixels with its base anchored to one tile and the extra height extending north. This requires a taller frame, overlap tests and an explicit anchor. The current loader only accepts square frames.

**Current exceptions.** The importer scales larger illustrations into 96-pixel frames. Vaelith fits a 76 × 84 box and the longest side of each imported landmark is 86. Terrain detail sprites still change size at runtime, including small crowns by doorways. For final sprites, draw distinct size variants at their intended density. Vary placement and species before stretching a cluster. Global camera zoom still applies to every layer. A shared frame size alone cannot ensure consistent brushwork.

## City scale and cohesion

Use Highkeep’s wizard tower as the reference for permanent buildings. One dominant spire identifies the wizard’s seat. Keep the court low and leave room for neighboring houses to convey the size of the city. Anchor the 96-pixel frame at (48, 60) where the lane reaches the court. Measure the visible subject at its final map size. A district can fill 48 logical pixels with ground, crops, paths or paving. Divide its structures into separately placed pieces. Vaelith is oversized for selection and cannot set the scale for housing.

The developed city test measures each painted building at double density, counting pixels with alpha of at least 160. Relative to the keep, cap both width and height at 60% for the market hall or windmill, 50% for the warehouse, 45% for a farmhouse and 35% for a stall, well or granary. These are upper limits for the current roles. Compare roofs, doors, floor heights and shadows visually as well. Add an explicit role and scale comparison when introducing a new building. Document why any exceptional landmark needs to stand out.

Use the same pixel budget for procedural geometry as for atlas art. Judge wagon width against a tenement door and the gaps between shops. Break up paired wheel marks and soften the shoulders. Keep loose grit one native pixel high. Occasional horizontal flecks can span two native pixels. At 1× the lane must remain continuous even if individual specks and ruts disappear. At 2× check bends, junctions and fading track ends beside buildings.

Match the upper-left daylight, roof highlights, painted shadows and pixel detail of adjacent buildings. Let a few strong cues carry recognition at 100%. For markets, keep the striped awnings legible, vary vendor positions around the hall and break up the cobbles at the grass line. Keep an open lane to the steps. Footpaths fade at the field headland. Keep them quieter than wagon roads. Keep additions at stable slot anchors. A new road may displace decorative roofs and trees. Preserve the location and order of permanent investments. Show the resulting layout in the preview. Keep wheel tracks visible between corner plots, including at bends and intersections. Later road branches should leave roadside buildings in place.

Carry wagon roads and footpaths through bends with a continuous tangent. Ease branches away from each other and let the main road keep its course when a footpath joins. Follow the rim of a neighborhood and thread longer lanes through its interior. Keep every known wagon connection visible. Use the painted curve for roof and woodland clearance, including in previews. Check the riverside lane, market fork, industrial loop and woodland approach at both densities.

Use density to graduate the ground under urban districts. Let beaten earth, gardens and trees show through at low density. Mix in broken stone and rows of roofs at medium density. At high density carry courses of paving through continuous blocks of roofs and industrial yards. Align the stones in world coordinates and thin them at the edges. Keep farms in crops and preserve working woodland. Let each urban neighbor contribute a strip of ground and frontage toward Highkeep. Leave the spire, gate and eastern path readable and preserve meadow where no city has grown.

For the [neighborhood study](../art/README.md#developed-city) use gardens and visible turf at low density, more roof coverage in terraces and taller facades around paved courts at high density. Treat closely built neighborhoods like forest canopy. Fill across known shared boundaries, stagger rooflines and let nearer facades overlap the rear row. Reserve clearings for invested buildings and cut through the roofs where a real street runs. Avoid repeating footpaths through tile centers. Leave unconnected street arms built up. Check that a new branch clears a lane without moving existing investments. Ordinary structures should stay subordinate to the fortress even in groups. Cap visible width and height as a fraction of Highkeep at 40% for lumber, 45% for gardens and cottages, 50% for villas, townhouses and shops, 55% for rowhouses, merchant houses and workshops, and 60% for tenements, smithies and furnaces. Check the silhouettes again after any packing change.

In working forests keep trees on both sides of wagon tracks. Preserve the connected canopy over unused edges. Thin crowns around managed plots, retaining their positions as they regrow. Elevate treehouse roofs above supporting trees and clear the mill entrance. Cap the mill and treehouse at 60% of Highkeep in each dimension and the temporary stump group at 55%. Check the [woodland proofs](../art/README.md#developed-city) for recovery, road bends, visible investments and the transition to open farmland.

### Independent city art review

For new or revised city features affecting the map, follow the [city review workflow](DEVELOPMENT_WORKFLOW.md#city-art-review). Run `pnpm art:city` for the [developed city](../art/README.md#developed-city) and include the feature in the fixture. Inspect the normal scene first. Check the following at both densities.

- Can you identify Highkeep immediately and distinguish farms, markets and ward towers without labels? Does anything ordinary dominate through size, brightness or contrast?
- Compare repeated buildings. Look for identical layouts, isolated bases, clipped roofs, competing scales, grass gaps, misplaced foreground vegetation and entrances buried by canopies.
- Trace the road from the gate. Inspect the riverbank, woodland edge and adjacent districts. Compare the preview with the finished layout. Check that an occupying unit remains visible.
- Compare the [live progression](../art/README.md#highkeep-on-the-live-hex-map) at 1× and 2×. Display density controls sampling. District density controls the share of roofs, trees and paving. Hold the camera and roads fixed as the neighborhood grows. Check a full market for three distinct investments and trace the lane past the well.
- Report concrete locations and effects on play. Separate observed defects from stylistic preferences. Recheck the whole settlement after a correction.

## Colour and edges

Start from these material ramps in the [reference generator](../scripts/palette.ts). Move from shadow to local colour to light. Intermediate colours are useful on curved metal, cloth folds and warm stone. Keep them grouped into readable planes. Reserve high contrast outlines for overlaps that would otherwise disappear.

| Material | Shadow | Body | Light |
| --- | --- | --- | --- |
| Woodland and grass | `#203E35` | `#799649` | `#C7CE57` |
| River and shallows | `#19354D` | `#235B80` | `#80BFAC` |
| Timber and brass | `#503236` | `#965837` | `#E1A755` |
| Vaelith's cloak | `#461930` | `#AB2A25` | `#FB7850` |
| Roof and snow | `#242451` | `#5366A7` | `#F5FAFC` |

## Terrain integration

Every new terrain feature, site and structure must look rooted in the landscape. Preserve the surrounding terrain’s natural joins across tile boundaries. Use the place where a feature touches the ground to decide what passes in front of it. For example, if a tree trunk stands in front of a wall, its crown must overlap that wall too. Keep entrances, travel routes and distinctive silhouettes readable. Verify the result with the [terrain review checks](../art/README.md#required-checks-for-terrain-features).

- Break repeated contours across tile edges. Join crowns and foothills over shared ground. Keep a one-tile glade open, a pass legible and the dry bank continuous with its neighboring soil.
- Keep the 4 × 4 ordered fog pattern anchored to logical map pixels. Dither into the known side. Preserve solid unexplored ground and a lighter veil over remembered terrain.
- Draw a site as a feature on existing ground. Supply a ground anchor and an entrance clearance with each new design. The current depth estimate places the foundation 40 logical pixels below the tile top and reserves seven pixels on either side of centre. A foreground crown can cover the lower masonry while leaving the door open.
- Keep the hero above the scene and the route identifiable on both bright grass and dark forest. Check geometry as well as colour when introducing ward or encounter overlays.

Use Highkeep as the scale reference for everyday structures. Fields should dominate farmland. Keep crop rows parallel and aligned across the entire cultivated area. Join plots edge to edge. At the outer boundary, vary the last six logical pixels with scattered soil and stalks so meadow shows through. Vary crops and plot sizes under the trees and give the farmhouse and granary individual ground contacts. Their full frames span 21 and 15 logical pixels respectively, including transparent margins. Sow across shared farm edges without moving established buildings. Compare the [connected district scenes](../art/README.md#districts-and-roads) before accepting a new agricultural feature.

For [nodes](GAME_DESIGN.md#nodes), draw the landform first. Carry slopes, canopy or water through the tile and give the school a characteristic silhouette and a small material cue. Avoid circular bases and uniform outlines around natural features. Amberheart uses the mountain frame budget. Its two low crags and gold seams must read differently from a blocked white summit. Keep this distinction visible under the memory veil. Compare [normal density](../art/proofs/amberheart-1x.png) and [double density](../art/proofs/amberheart-2x.png) after running `pnpm art:proof`.

Compare the bottom of the trunk or rock with the foundation to decide overlap. A tree rooted in front should cover part of the wall. Leave room for the steps and vary the scale of neighboring growth. Keep the silhouette of a snowcap or mineral ridge intact.

Give built anchors a foundation at the same depth as nearby buildings. The tower wall meets the ground 39 logical pixels from the tile top. Keep four pixels clear on each side of its entrance. The wardstone’s steps reach 42 logical pixels down the tile. Place its beacon ten pixels from the west edge beside a landmark and fifteen on tiles without a landmark. Keep this placement fixed when a unit arrives. The jade light remains visible over Vaelith’s shoulder and goes dark when disabled. Compare [the four settings at normal density](../art/proofs/wardstone-1x.png) and [double density](../art/proofs/wardstone-2x.png).

## Map overlays

Give area overlays the same pixel scale and rounded contours as the terrain. Round both projecting corners and inward bends in visible pixel steps. Keep diagonal tips separate, one-tile gaps open and tile centres unambiguous. Use precise shapes for individual targets and warnings when their position matters.

Use the [shared 4 × 4 dither pattern](../src/render/dither.ts) for subtle tints and feathered edges. Anchor it to the world so it stays aligned as the camera moves. Keep terrain, routes, sites and units legible through the overlay. Where knowledge ends, fade on the known side. A solid border there would imply certainty about unseen land.

The [Domain playtest](../README.md#domain-playtest) is the reference for area overlays. Its bends join neighboring edge midpoints. The rim uses jade and mint over a dark outline. At 75%, 100% and 125% zoom, check the eastern meadow tip, the forest inlets, the route to Ironfall and the fading ends of the line at the fog.

In the [wardstone preview](../README.md#wardstone-playtest), the contour shows the proposed field. Use mint plus signs for gains and coral minus signs for losses. Keep these temporary marks in the upper right of each tile. Preview the tower at its final position and depth. Leave the centre clear for units and site entrances.

## How to review an asset

1. Record provenance, source crop, native bounds and ground anchor. Keep full-size source material separate from the packed atlas. Rebuild with `pnpm art:pack` and review the change in the connected scene.
2. Run `pnpm art:reference` to regenerate the [comparison images](../art/reference/). Compare at desktop width of at least 1088 CSS pixels and browser zoom 100%. Start at playing size. Use the linked magnifier to inspect Vaelith's bow, Ironfall's rails and the Vesper dome. On a standard display use the magnifier to inspect double-density detail.
3. Run `pnpm art:proof` and check [the visual fixtures](../art/README.md). Review 100%, 125% and 200% in the game. Walk east, hover Ironfall, then return west. Check route visibility, the remembered mine and the fog edge. Fractional zoom can make thin marks uneven.
4. Check the [scene ordering and knowledge rules](ARCHITECTURE.md#optional-illustrated-map). Run type checking, tests, the build and Docker smoke suite when changing the renderer.

### What the comparison establishes

The sheet uses the same small test valley and original artwork in all columns. The left column is the connected renderer. The middle renders the painted atlas. At pack time each texture colour moves 65% toward its closest match in a shared 41-colour palette. This retains intermediate shades and lets Pixi composite translucent edges naturally. The initial study applied the same mix after compositing, so shadows and overlaps can differ slightly. The right snaps fully to that palette at 48 samples per tile, even on a double-density display. The middle keeps fine edges while grouping nearby shades. The strict treatment can lose small highlights or produce speckles on detailed foliage. Redrawing clusters at native scale may improve either result. The blend amount remains provisional.
