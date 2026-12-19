import type { DistrictKind } from "../../../core/city/placement";
import { x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation } from "../landscape";
import {
  districtSizes,
  roadsidePlot,
  type DistrictBuilding,
  type CityYard,
} from "./structures";

type Neighborhood = Exclude<DistrictKind, "farm" | "market">;
type Frame = DistrictBuilding["frame"];
// The first two plots identify the district even when both investments are built.
// The other two start with ordinary scenery, in construction order.
const plots: Record<
  Neighborhood,
  readonly [Frame, Frame, Frame, Frame | null]
> = {
  cottages: ["cottage", "garden", "villa", null],
  terraces: ["rowhouse", "townhouse", "townhouse", "garden"],
  tenements: ["tenement", "tenement", "townhouse", "tenement"],
  shops: ["merchant", "shop", "shop", "marketStall"],
  smithies: ["smithy", "lumber", "workshop", "lumber"],
  industry: ["furnace", "workshop", "workshop", "lumber"],
};

export function planNeighborhoods(view: View) {
  const yards: CityYard[] = [];
  const buildings: DistrictBuilding[] = [];
  for (const { at, kind, buildings: improvements } of view.city.districts) {
    if (kind === "farm" || kind === "market" || !view.terrain[at]) continue;
    const sample = variation(x(at), y(at));
    const remembered = !view.visible.has(at);
    const centerX = x(at) * tilePixels + tilePixels / 2;
    const centerY = y(at) * tilePixels + tilePixels / 2;
    yards.push({
      frame: "paving",
      centerX,
      centerY,
      diameter: kind === "cottages" ? 26 : 55,
      mirrored: sample(2) === 1,
      remembered,
    });

    const roadside = view.roads.has(at);
    const firstCorner = sample(4);
    const lot = plots[kind];
    for (let index = 0; index < 4; index++) {
      const investment = index >= 2 ? improvements[index - 2] : undefined;
      const frame = investment ?? lot[index];
      const corner = (firstCorner + index) % 4;
      const east = corner % 2 === 1;
      const south = corner >= 2;
      const inset = kind === "cottages" ? 12 : 10;
      const position = roadside
        ? roadsidePlot(at, { east, south })
        : {
            centerX: centerX + (east ? inset : -inset) + sample(3) - 1,
            centerY: centerY + (south ? 10 : -10) + sample(5) - 2,
          };
      if (frame)
        buildings.push({
          frame,
          ...position,
          diameter: districtSizes[frame],
          remembered,
        });
    }
  }
  buildings.sort((a, b) => a.centerY - b.centerY);
  return { yards, buildings };
}
