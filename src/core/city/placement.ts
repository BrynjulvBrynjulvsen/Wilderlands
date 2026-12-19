import { inspectDomain } from "../domain";
import { size, tile, valid, x, y } from "../grid";
import type { View } from "../valley";

export const farmMarket = tile(12, 15);
export const riverMarket = tile(9, 15);
export type DistrictKind = "farm" | "market";
type District = { kind: DistrictKind; at: number };
export type BuildDistrict = District & { type: "buildDistrict" };
export interface City {
  districts: readonly District[];
  food: number;
  builtTurn: number | null;
}
export type CityView = View & { city: City };

export function starterCity(): City {
  return {
    districts: [
      { kind: "farm", at: tile(11, 15) },
      { kind: "farm", at: tile(12, 14) },
    ],
    food: 0,
    builtTurn: null,
  };
}
export interface DistrictPreview extends District {
  blocked: string | null;
  unavailable: string | null;
  foodGain: number;
  servedFarms: number[];
  farms: number[];
  rivers: number[];
  remembered: number[];
  unknownEdges: number;
}
function obstruction(view: CityView, at: number) {
  if (!valid(at)) return "Outside Northvale.";
  const ground = view.terrain[at];
  if (!ground) return "Scout this tile before building.";
  if (at === view.fortress) return "Highkeep stands here.";
  if (view.wardstones.some((stone) => stone.at === at))
    return "A wardstone stands here.";
  const report = view.reports.find((site) => site.at === at);
  if (report) return report.name + " occupies this tile.";
  if (ground !== "Meadow")
    return ground + " terrain. Districts need open meadow.";
  if (view.roads.has(at))
    return "Roads help ore shipments. Building here would block wagons.";
  const existing = view.city.districts.find((district) => district.at === at);
  if (existing) return "A " + existing.kind + " occupies this tile.";
  if (at === view.stack.at) return "The expedition is camped here.";
  return null;
}

function sharedEdges(at: number) {
  const edges: number[] = [];
  if (y(at) > 0) edges.push(at - size);
  if (x(at) < size - 1) edges.push(at + 1);
  if (y(at) < size - 1) edges.push(at + size);
  if (x(at) > 0) edges.push(at - 1);
  return edges;
}

function marketLocations(city: City) {
  return new Set(
    city.districts
      .filter((district) => district.kind === "market")
      .map((district) => district.at),
  );
}

function farmYield(at: number, markets: ReadonlySet<number>) {
  return sharedEdges(at).some((edge) => markets.has(edge)) ? 2 : 1;
}

export function foodPerTurn(city: City): number {
  const markets = marketLocations(city);
  let income = 0;
  for (const district of city.districts) {
    if (district.kind === "farm") income += farmYield(district.at, markets);
  }
  return income;
}

export function previewDistrict(
  view: CityView,
  at: number,
  kind: DistrictKind = "market",
): DistrictPreview {
  const plan: DistrictPreview = {
    at,
    kind,
    blocked: obstruction(view, at),
    unavailable: null,
    foodGain: 0,
    servedFarms: [],
    farms: [],
    rivers: [],
    remembered: [],
    unknownEdges: 0,
  };
  if (view.terrain[at] && !view.visible.has(at)) plan.remembered.push(at);
  if (plan.blocked) return plan;
  if (!inspectDomain(view, at)?.controlled)
    plan.unavailable = "Outside your control. Extend your wards first.";
  else if (view.city.builtTurn === view.turn)
    plan.unavailable = "Already built this turn. Build again next turn.";
  const markets = marketLocations(view.city);
  for (const neighbor of sharedEdges(at)) {
    const ground = view.terrain[neighbor];
    if (!ground) {
      plan.unknownEdges++;
      continue;
    }
    if (!view.visible.has(neighbor)) plan.remembered.push(neighbor);
    if (ground === "River") plan.rivers.push(neighbor);
    if (
      kind === "market" &&
      view.city.districts.some(
        (district) => district.at === neighbor && district.kind === "farm",
      )
    ) {
      if (farmYield(neighbor, markets) === 2) plan.servedFarms.push(neighbor);
      else plan.farms.push(neighbor);
    }
  }
  plan.foodGain = kind === "farm" ? farmYield(at, markets) : plan.farms.length;
  return plan;
}

export function buildDistrict(
  view: CityView,
  { at, kind }: BuildDistrict,
): City | string {
  if (kind !== "farm" && kind !== "market") return "Unknown district.";
  const plan = previewDistrict(view, at, kind);
  if (plan.blocked) return plan.blocked;
  if (plan.unavailable) return plan.unavailable;
  return {
    ...view.city,
    districts: [...view.city.districts, { kind, at }],
    builtTurn: view.turn,
  };
}
