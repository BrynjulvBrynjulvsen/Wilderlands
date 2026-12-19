import { tile, valley } from "../valley";
import type { District, DistrictKind } from "./placement";
import type { Building } from "./buildings";

// A playable snapshot of the valley, shared with the city art review.
export function cityShowcase() {
  const game = valley();
  const districts: District[] = [];
  function district(
    column: number,
    row: number,
    kind: DistrictKind,
    ...buildings: Building[]
  ) {
    districts.push({ at: tile(column, row), kind, buildings });
  }
  district(12, 14, "farm", "windmill", "granary");
  district(13, 14, "farm");
  district(14, 14, "farm");
  district(15, 14, "farm");
  district(9, 15, "cottages");
  district(10, 15, "terraces");
  district(11, 15, "tenements");
  district(12, 15, "market", "marketHall", "well");
  district(13, 15, "shops");
  district(14, 15, "cottages");
  district(15, 15, "farm");
  district(16, 15, "farm");
  district(9, 16, "terraces", "well");
  district(11, 16, "shops");
  district(12, 16, "tenements");
  district(14, 16, "smithies");
  district(15, 16, "industry", "warehouse");
  district(16, 16, "industry");
  district(9, 17, "cottages");
  district(10, 17, "terraces");
  district(11, 17, "tenements", "well");
  district(12, 17, "tenements");
  district(13, 17, "shops");
  district(14, 17, "smithies", "well");
  district(15, 17, "industry");
  district(10, 18, "cottages");
  district(11, 18, "cottages");
  district(12, 18, "terraces");
  district(13, 18, "market", "warehouse");
  district(14, 18, "farm");
  const roads = new Set(game.roads);
  for (let column = 13; column <= 16; column++) roads.add(tile(column, 16));
  for (const at of [
    tile(11, 15),
    tile(11, 17),
    tile(12, 17),
    tile(13, 17),
    tile(13, 18),
    tile(15, 17),
  ])
    roads.add(at);
  return { ...game, roads, city: { ...game.city, districts } };
}
