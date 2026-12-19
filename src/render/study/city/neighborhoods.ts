import type { DistrictKind } from "../../../core/city/placement";
import { tile, x, y, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { variation, knownGround } from "../landscape";
import {
  districtSizes,
  type DistrictBuilding,
  type CityYard,
} from "./structures";

type Neighborhood = Exclude<
  DistrictKind,
  "farm" | "market" | "forestry" | "canopy"
>;
type Frame = DistrictBuilding["frame"];

// The first two corners always carry the district's identity. Ordinary scenery
// in the other two gives way to permanent investments in construction order.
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

const infill: Record<Neighborhood, readonly Frame[]> = {
  cottages: [],
  terraces: ["townhouse", "villa", "rowhouse"],
  tenements: ["tenement", "townhouse", "rowhouse", "tenement"],
  shops: ["merchant", "townhouse", "shop", "rowhouse"],
  smithies: ["workshop", "rowhouse", "smithy"],
  industry: ["workshop", "furnace", "workshop"],
};
const half = tilePixels / 2;

function blockEdges(view: View) {
  const blocks = new Set(
    view.city.districts
      .filter(({ kind, at }) => isDenseDistrict(kind) && view.terrain[at])
      .map(({ at }) => at),
  );
  const terrain = knownGround(view);
  return function edge(at: number, dx: number, dy: number) {
    const column = x(at) + dx;
    const row = y(at) + dy;
    if (!terrain(column, row)) return "open";
    const neighbor = tile(column, row);
    if (
      view.roads.has(at) &&
      (view.roads.has(neighbor) || neighbor === view.fortress)
    )
      return "street";
    return blocks.has(neighbor) ? "built" : "open";
  };
}

export function isDenseDistrict(kind: DistrictKind) {
  return (
    kind !== "farm" &&
    kind !== "market" &&
    kind !== "cottages" &&
    kind !== "forestry" &&
    kind !== "canopy"
  );
}

type Place = (frame: Frame, offset: { across: number; down: number }) => void;
type BlockEdge = ReturnType<typeof blockEdges>;
interface Lot {
  at: number;
  kind: Neighborhood;
  roadside: boolean;
  place: Place;
}

function placeCorners(
  { kind, roadside, place }: Lot,
  improvements: readonly Frame[],
  sample: ReturnType<typeof variation>,
) {
  const firstCorner = sample(4);
  const cottage = kind === "cottages";
  const rowOffset = cottage ? 10 : 16;
  for (let index = 0; index < 4; index++) {
    const investment = index >= 2 ? improvements[index - 2] : undefined;
    const frame = investment ?? plots[kind][index];
    const corner = (firstCorner + index) % 4;
    const dx = corner % 2 === 1 ? 1 : -1;
    const dy = corner >= 2 ? 1 : -1;
    const across = dx * (cottage ? 12 : 15) + sample(3) - 1;
    const down = dy * rowOffset + sample(5) - 2;
    if (!frame) continue;
    if (cottage && roadside) place(frame, { across: dx * 13, down: dy * 13 });
    else place(frame, { across, down });
  }
}

// Each frontage gets its own seed. Opening one street must not reshuffle
// the houses on the opposite side, or move a finished improvement.
function fillBlock({ at, kind, roadside, place }: Lot, edge: BlockEdge) {
  const palette = infill[kind];
  if (!palette.length) return;
  const west = edge(at, -1, 0),
    east = edge(at, 1, 0);
  const north = edge(at, 0, -1),
    south = edge(at, 0, 1);
  // A lone road uses the same short horizontal track as drawRoads.
  const isolated =
    roadside && [west, east, north, south].every((side) => side !== "street");
  function fillColumn(across: number) {
    const sample = variation(at, across + half);
    function house(down: number) {
      const frame = palette[sample(palette.length)];
      place(frame, {
        across: across + sample(5) - 2,
        down: down + sample(3) - 1,
      });
    }
    if (kind === "tenements" && !roadside) {
      house(-6);
      house(5);
    } else house(0);
  }
  if (!isolated && west !== "street") fillColumn(west === "built" ? -17 : -14);
  if (!isolated && east !== "street") fillColumn(east === "built" ? 17 : 14);
  if (!roadside) fillColumn(0);
  for (const dy of [-1, 1]) {
    const side = dy < 0 ? north : south;
    if (side === "street") continue;
    const sample = variation(at, dy);
    const frame = palette[sample(palette.length)];
    const reach = side === "built" ? 17 : 14;
    place(frame, { across: sample(5) - 2, down: dy * reach + sample(3) - 1 });
  }
}

export function planNeighborhoods(view: View) {
  const yards: CityYard[] = [];
  const buildings: DistrictBuilding[] = [];
  const edge = blockEdges(view);
  for (const { at, kind, buildings: improvements } of view.city.districts) {
    if (
      kind === "farm" ||
      kind === "market" ||
      kind === "forestry" ||
      kind === "canopy" ||
      !view.terrain[at]
    )
      continue;
    const sample = variation(x(at), y(at));
    const remembered = !view.visible.has(at);
    const centerX = x(at) * tilePixels + half;
    const centerY = y(at) * tilePixels + half;
    yards.push({
      frame: "paving",
      centerX,
      centerY,
      diameter: kind === "cottages" ? 26 : 55,
      mirrored: sample(2) === 1,
      remembered,
    });
    // Keep a small court around each investment. Only incidental buildings
    // yield to it, so the second slot cannot dislodge the first.
    const courts: { across: number; down: number }[] = [];
    const place: Place = (frame, { across, down }) => {
      if (frame === "well" || frame === "warehouse")
        courts.push({ across, down });
      else if (
        courts.some(
          (court) =>
            Math.abs(across - court.across) < 12 &&
            Math.abs(down - court.down) < 14,
        )
      )
        return;
      buildings.push({
        frame,
        centerX: centerX + across,
        centerY: centerY + down,
        diameter: districtSizes[frame],
        remembered,
      });
    };
    const lot: Lot = { at, kind, roadside: view.roads.has(at), place };
    placeCorners(lot, improvements, sample);
    fillBlock(lot, edge);
  }
  buildings.sort(
    (back, front) =>
      back.centerY - front.centerY || back.centerX - front.centerX,
  );
  return { yards, buildings };
}
