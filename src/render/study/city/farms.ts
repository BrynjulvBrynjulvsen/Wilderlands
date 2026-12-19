import { size, x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation, type Detail } from "../landscape";
import { fieldFrame, type Crop } from "../frames";

type FarmPiece = Omit<Detail, "frame"> & { frame: string };

// Grow one broad strip beside two smaller plots. Coordinate-based selection
// keeps existing crops and buildings fixed when the cultivated area expands.
function cropsForHolding(sample: (range: number) => number): Crop[] {
  const grain = sample(2) === 0 ? "barley" : "oats";
  const other = grain === "oats" ? "barley" : "oats";
  switch (sample(4)) {
    case 0:
      return [grain, grain, other, "vegetables"];
    case 1:
      return ["vegetables", other, grain, grain];
    case 2:
      return [grain, "vegetables", grain, other];
    default:
      return [other, grain, "vegetables", grain];
  }
}
export function planFarms(view: View) {
  const fields: FarmPiece[] = [];
  const buildings: FarmPiece[] = [];
  const farms = new Set(
    view.city.districts
      .filter(({ at, kind }) => kind === "farm" && view.terrain[at])
      .map(({ at }) => at),
  );
  for (const at of farms) {
    const sample = variation(x(at), y(at));
    const centerX = x(at) * tilePixels + tilePixels / 2;
    const centerY = y(at) * tilePixels + tilePixels / 2;
    const remembered = !view.visible.has(at);
    const west = x(at) > 0 && farms.has(at - 1);
    const east = x(at) < size - 1 && farms.has(at + 1);
    const north = farms.has(at - size);
    const south = farms.has(at + size);
    const quarter = tilePixels / 4;
    cropsForHolding(sample).forEach((crop, index) => {
      const right = index % 2 === 1;
      const lower = index >= 2;
      const horizontal = right ? (east ? 0 : 1) : west ? 0 : -1;
      const vertical = lower ? (south ? 0 : 1) : north ? 0 : -1;
      fields.push({
        frame: fieldFrame(crop, { horizontal, vertical }),
        centerX: centerX + (right ? quarter : -quarter),
        centerY: centerY + (lower ? quarter : -quarter),
        diameter: tilePixels / 2,
        remembered,
      });
    });
    const side = sample(2) ? 1 : -1;
    buildings.push({
      frame: "farmhouse",
      centerX: centerX + side * (4 + sample(6)),
      centerY: centerY - 7 + sample(9),
      diameter: 21,
      remembered,
    });
    buildings.push({
      frame: "granary",
      centerX: centerX - side * (7 + sample(5)),
      centerY: centerY + 3 + sample(8),
      diameter: 15,
      remembered,
    });
  }
  return { fields, buildings };
}
export type FarmPlan = ReturnType<typeof planFarms>;
