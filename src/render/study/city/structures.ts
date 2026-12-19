import { x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation, type Detail } from "../landscape";

// Logical size including transparent margins. See the painted silhouette
// limits in ART_DIRECTION and the connected Highkeep comparison.
export const districtSizes = {
  farmhouse: 21,
  granary: 15,
  marketHall: 26,
  marketStall: 14,
} as const;
export type DistrictBuilding = Omit<Detail, "frame"> & {
  frame: keyof typeof districtSizes;
};
export type MarketYard = Omit<Detail, "frame"> & { frame: "marketYard" };

export function planMarkets(view: View) {
  const yards: MarketYard[] = [];
  const buildings: DistrictBuilding[] = [];
  for (const { kind, at } of view.city.districts) {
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
    // The busy side carries two vendors. The hall shifts away from them,
    // leaving a lane down the middle and a quieter patch of exposed grass.
    const busySide = sample(2) === 0 ? -1 : 1;
    const hallOffset = 2 + sample(3);
    buildings.push({
      frame: "marketHall",
      centerX: centerX - busySide * hallOffset,
      centerY: centerY - 7,
      diameter: districtSizes.marketHall,
      remembered,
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
    vendor({ across: 13, down: -3 + sample(4) });
    vendor({ across: 8 + sample(6), down: 9 + sample(4) });
    vendor({ across: -8 - sample(6), down: 4 + sample(8) });
  }
  return { yards, buildings };
}
