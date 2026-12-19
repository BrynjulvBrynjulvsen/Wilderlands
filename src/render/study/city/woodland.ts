import { recoveryTurns } from "../../../core/city/woodland";
import type { View } from "../../../core/valley";
import {
  districtSizes,
  roadsidePlot,
  type DistrictBuilding,
} from "./structures";

export function managedStands(view: View) {
  const recovery = new Map<number, number>();
  for (const district of view.city.districts) {
    if (district.kind === "forestry" && view.terrain[district.at] === "Forest")
      recovery.set(district.at, recoveryTurns(district, view.turn));
  }
  return recovery;
}

export function planWoodlandBuildings(view: View) {
  const buildings: DistrictBuilding[] = [];
  function add(at: number, frame: DistrictBuilding["frame"], plot: number) {
    if (!view.terrain[at]) return;
    buildings.push({
      frame,
      ...roadsidePlot(at, { east: plot % 2 === 1, south: plot >= 2 }),
      diameter: districtSizes[frame],
      remembered: !view.visible.has(at),
    });
  }
  for (const { at, kind, buildings: investments } of view.city.districts) {
    if (kind !== "forestry" && kind !== "canopy") continue;
    if (kind === "forestry") {
      add(at, "lumber", 2);
      add(at, "workshop", 1);
    } else {
      add(at, "treehouse", 0);
      add(at, "treehouse", 3);
    }
    const slots = kind === "forestry" ? [0, 3] : [1, 2];
    investments.forEach((frame, slot) => add(at, frame, slots[slot]));
  }
  if (view.city.project) add(view.city.project.at, "clearing", 2);
  return buildings.sort((back, front) => back.centerY - front.centerY);
}
