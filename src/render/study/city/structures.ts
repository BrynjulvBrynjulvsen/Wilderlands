import { x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation, type Detail } from "../landscape";

// Logical size including transparent margins. See the painted silhouette
// limits in ART_DIRECTION and the connected Highkeep comparison.
export const districtSizes = {
  farmhouse: 21,
  clearing: 22,
  treehouse: 23,
  lumberMill: 23,
  granary: 15,
  windmill: 24,
  warehouse: 19,
  well: 14,
  cottage: 18,
  villa: 20,
  garden: 17,
  townhouse: 20,
  rowhouse: 21,
  tenement: 23,
  smithy: 23,
  furnace: 24,
  workshop: 21,
  merchant: 22,
  shop: 20,
  lumber: 16,
  marketHall: 26,
  marketStall: 14,
} as const;
export type DistrictBuilding = Omit<Detail, "frame"> & {
  frame: keyof typeof districtSizes;
};
export type CityYard = Omit<Detail, "frame"> & {
  frame: "marketYard" | "paving";
};

// Reserve both central lanes so extending a road never moves established buildings.
export function roadsidePlot(
  at: number,
  corner: { east: boolean; south: boolean },
) {
  return {
    centerX: x(at) * tilePixels + (corner.east ? 37 : 11),
    centerY: y(at) * tilePixels + (corner.south ? 37 : 11),
  };
}

export function planMarkets(view: View) {
  const yards: CityYard[] = [];
  const buildings: DistrictBuilding[] = [];
  for (const { kind, at, buildings: improvements } of view.city.districts) {
    if (kind !== "market" || !view.terrain[at]) continue;
    const centerX = x(at) * tilePixels + tilePixels / 2;
    const centerY = y(at) * tilePixels + tilePixels / 2;
    const remembered = !view.visible.has(at);
    const sample = variation(x(at), y(at));
    yards.push({
      frame: "marketYard",
      centerX,
      centerY,
      diameter: 42 + sample(3) * 2,
      mirrored: sample(2) === 1,
      remembered,
    });
    if (view.roads.has(at)) {
      // Vendors occupy unused plots until a permanent building takes their place.
      for (let plot = 0; plot < 4; plot++) {
        const frame = improvements[plot] ?? "marketStall";
        buildings.push({
          frame,
          ...roadsidePlot(at, { east: plot % 2 === 1, south: plot >= 2 }),
          diameter: districtSizes[frame],
          remembered,
        });
      }
      continue;
    }
    // Leave the middle open to pedestrians, even with both slots filled.
    const busySide = sample(2) === 0 ? -1 : 1;
    improvements.forEach((frame, slot) => {
      buildings.push({
        frame,
        centerX: centerX + (slot === 0 ? -busySide * 8 : busySide * 10),
        centerY: centerY - 8,
        diameter: districtSizes[frame],
        remembered,
      });
    });
    function vendor(offset: { across: number; down: number }) {
      buildings.push({
        frame: "marketStall",
        centerX: centerX + busySide * offset.across,
        centerY: centerY + offset.down,
        diameter: districtSizes.marketStall,
        remembered,
      });
    }
    if (improvements.length < 2) vendor({ across: 13, down: -5 + sample(4) });
    vendor({ across: 8 + sample(6), down: 9 + sample(4) });
    vendor({ across: -8 - sample(6), down: 7 + sample(5) });
  }
  return { yards, buildings };
}
