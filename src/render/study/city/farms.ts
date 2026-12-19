import { size, x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation } from "../landscape";
import type { Crop } from "../frames";
import {
  roadsidePlot,
  districtSizes,
  type DistrictBuilding,
} from "./structures";

export interface FieldPlot {
  crop: Crop;
  remembered: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
  sourceX: number;
  sourceY: number;
}

const furrowPixels = 6;
// Interior windows skip both six-pixel verges. Sample whole furrows so the
// rows line up across crops even when the adjoining plots differ in size.
function cropOffset(span: number, edge: "start" | "end" | "interior") {
  if (edge === "start") return 0;
  if (edge === "end") return tilePixels - span;
  return Math.floor((tilePixels - span) / (2 * furrowPixels)) * furrowPixels;
}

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
  const fields: FieldPlot[] = [];
  const buildings: DistrictBuilding[] = [];
  const farms = new Set(
    view.city.districts
      .filter(({ at, kind }) => kind === "farm" && view.terrain[at])
      .map(({ at }) => at),
  );
  for (const { at, buildings: improvements } of view.city.districts) {
    if (!farms.has(at)) continue;
    const sample = variation(x(at), y(at));
    const centerX = x(at) * tilePixels + tilePixels / 2;
    const centerY = y(at) * tilePixels + tilePixels / 2;
    const remembered = !view.visible.has(at);
    const west = x(at) > 0 && farms.has(at - 1);
    const east = x(at) < size - 1 && farms.has(at + 1);
    const north = farms.has(at - size);
    const south = farms.has(at + size);
    const layout = variation(centerX, centerY);
    // Split at three, four or five furrows. Keep a separate seed for
    // geometry so changing plot sizes never moves the farmhouse.
    const split = () => furrowPixels * (3 + layout(3));
    const northHeight = split();
    const westWidths = [split(), split()];
    cropsForHolding(sample).forEach((crop, index) => {
      const right = index % 2 === 1;
      const lower = index >= 2;
      const westWidth = westWidths[lower ? 1 : 0];
      const width = right ? tilePixels - westWidth : westWidth;
      const height = lower ? tilePixels - northHeight : northHeight;
      const joinsHorizontalNeighbor = right ? east : west;
      const joinsVerticalNeighbor = lower ? south : north;
      const horizontal = joinsHorizontalNeighbor
        ? "interior"
        : right
          ? "end"
          : "start";
      const vertical = joinsVerticalNeighbor
        ? "interior"
        : lower
          ? "end"
          : "start";
      fields.push({
        crop,
        remembered,
        left: x(at) * tilePixels + (right ? westWidth : 0),
        top: y(at) * tilePixels + (lower ? northHeight : 0),
        width,
        height,
        sourceX: cropOffset(width, horizontal),
        sourceY: cropOffset(height, vertical),
      });
    });
    const side = sample(2) ? 1 : -1;
    if (view.roads.has(at)) {
      buildings.push({
        frame: "farmhouse",
        ...roadsidePlot(at, { east: side > 0, south: false }),
        diameter: districtSizes.farmhouse,
        remembered,
      });
      improvements.forEach((frame, slot) =>
        buildings.push({
          frame,
          ...roadsidePlot(at, { east: side < 0, south: slot === 1 }),
          diameter: districtSizes[frame],
          remembered,
        }),
      );
      continue;
    }
    // Use stable sites for the two investments. Small dwellings are incidental.
    if (sample(3) !== 0)
      buildings.push({
        frame: "farmhouse",
        centerX: centerX + side * (8 + sample(4)),
        centerY: centerY - 8 + sample(5),
        diameter: districtSizes.farmhouse,
        remembered,
      });
    improvements.forEach((frame, slot) => {
      buildings.push({
        frame,
        centerX: centerX + (slot === 0 ? -side * 10 : side * 8),
        centerY: centerY + (slot === 0 ? -4 : 11),
        diameter: districtSizes[frame],
        remembered,
      });
    });
  }
  return { fields, buildings };
}
