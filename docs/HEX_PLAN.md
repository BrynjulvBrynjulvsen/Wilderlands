# Hex Northvale

Outcome: explore the same evolving valley, build districts and project control on the softer painted hex landscape in the ordinary game.

1. Keep the comparison studies reproducible. Preserve row-major addresses. Share point-up odd-row geometry with the studies, one equal-cost step per edge. A cell has the area of a 96px square at native density.
2. Work in parallel on rules and live settlement rendering. Migrate movement, visibility, supply, magic, range and adjacency together. Render from the player view including construction previews, known roads and ordered investments.
3. Combine the camera, picking, live terrain, fog, sites and units with the same projection. Keep explicit turns, skip, route warnings and transient orders. Use rounded dithered control borders and numbered route stops.
4. Rehearse discovery, movement, return, ward, construction and supply journeys. Check edge cells, hidden information, camera scaling, memory and a developed settlement at both densities. Obtain independent code and city art reviews before local promotion.

Tile IDs and ordering remain stable. Routes and derived fields must be recomputed for the new topology. There is no persistent save format yet. The fully revealed experiment remains a reference only.

## Implementation notes

- The live board uses the normal player snapshot and Pixi camera. Grid and Domain are optional overlays. Turn numbers use the movement forecast and retain its uncertainty and guard warnings.
- Hex distance increased the reach of the old five-step Thornmaw pack to Ironfall itself. Four steps preserves danger on the direct route and the option to spend 22 haul points on a detour. The river bends now join on shared edges. Its two intended land gaps remain traversable.
- Keep the fully revealed expedition and square comparison studies for reference. Only the live scene responds to discovery, construction, recovery, active wards and power changes.
- Check the route from Vaelith to Ironfall, the first build on forest, the two market slots, the detour through (20, 16), and the road through managed woodland. Repeat with the grid and the domain visible.
