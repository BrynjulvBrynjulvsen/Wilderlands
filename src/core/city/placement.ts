import { tile, valid } from "../grid";
import {
  sharedEdges,
  constructionLimit,
  forecastFood,
  addBuilding,
  districtAt,
  options,
  buildingSlots,
  type Building,
} from "./buildings";
import type { View } from "../valley";

export const farmMarket = tile(12, 15);
export const riverMarket = tile(9, 15);
export const districtKinds = [
  "farm",
  "market",
  "cottages",
  "terraces",
  "tenements",
  "shops",
  "smithies",
  "industry",
] as const;
export type DistrictKind = (typeof districtKinds)[number];
export type ProjectKind = DistrictKind | "road";
export type District = {
  kind: DistrictKind;
  at: number;
  buildings: readonly Building[];
};
export type BuildDistrict = Pick<District, "at" | "kind"> & {
  type: "buildDistrict";
};
export interface City {
  districts: readonly District[];
  food: number;
  builtTurn: number | null;
}

export function starterCity(): City {
  return {
    districts: [
      { kind: "farm", buildings: [], at: tile(11, 15) },
      { kind: "farm", buildings: [], at: tile(12, 14) },
    ],
    food: 0,
    builtTurn: null,
  };
}
export interface DistrictPreview {
  at: number;
  kind: ProjectKind;
  afterRoads?: ReadonlySet<number>;
  existing?: District;
  building?: Building;
  after?: City;
  gains: { at: number; amount: number }[];
  blocked: string | null;
  unavailable: string | null;
  foodGain: number;
  servedFarms: number[];
  farms: number[];
  rivers: number[];
  remembered: number[];
  unknownEdges: number;
}
function obstruction(view: View, at: number, kind: ProjectKind) {
  if (!valid(at)) return "Outside Northvale.";
  const ground = view.terrain[at];
  if (!ground) return "Scout this tile before building.";
  if (at === view.fortress) return "Highkeep stands here.";
  if (view.wardstones.some((stone) => stone.at === at))
    return "A wardstone stands here.";
  const report = view.reports.find((site) => site.at === at);
  if (report) return report.name + " occupies this tile.";
  if (ground !== "Meadow")
    return (
      ground +
      " terrain. " +
      (kind === "road" ? "Roads" : "Districts") +
      " need open meadow."
    );
  if (kind === "road") {
    if (view.roads.has(at)) return "A wagon road already runs here.";
    if (
      !sharedEdges(at).some(
        (edge) => edge === view.fortress || view.roads.has(edge),
      )
    )
      return "Connect to Highkeep or an existing road along a shared edge.";
    return null;
  }
  const existing = view.city.districts.find((district) => district.at === at);
  if (existing) return "A " + existing.kind + " occupies this tile.";
  if (at === view.stack.at) return "The expedition is camped here.";
  return null;
}

function startPlan(view: View, at: number, kind: ProjectKind): DistrictPreview {
  const plan: DistrictPreview = {
    at,
    kind,
    blocked: null,
    unavailable: null,
    foodGain: 0,
    gains: [],
    servedFarms: [],
    farms: [],
    rivers: [],
    remembered: [],
    unknownEdges: 0,
  };
  if (view.terrain[at] && !view.visible.has(at)) plan.remembered.push(at);
  plan.blocked = obstruction(view, at, kind);
  if (!plan.blocked) plan.unavailable = constructionLimit(view, at);
  return plan;
}

export function previewRoad(view: View, at: number) {
  const plan = startPlan(view, at, "road");
  if (plan.blocked) return plan;
  const afterRoads = new Set(view.roads).add(at);
  const forecast = forecastFood(view, { city: view.city, roads: afterRoads });
  return { ...plan, afterRoads, ...forecast };
}

export function previewDistrict(
  view: View,
  at: number,
  kind: DistrictKind = "market",
): DistrictPreview {
  const plan = startPlan(view, at, kind);
  if (plan.blocked) return plan;
  plan.after = {
    ...view.city,
    districts: [...view.city.districts, { kind, at, buildings: [] }],
  };
  const forecast = forecastFood(view, { city: plan.after, roads: view.roads });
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
      if (forecast.gains.some((gain) => gain.at === neighbor))
        plan.farms.push(neighbor);
      else plan.servedFarms.push(neighbor);
    }
  }
  return { ...plan, ...forecast };
}

// A selected district is inspected until the player explicitly picks a building.
export function previewConstruction(
  view: View,
  selection: { at: number; kind: ProjectKind; building: Building | null },
): DistrictPreview {
  const { at, kind, building } = selection;
  if (kind === "road") return previewRoad(view, at);
  const existing = districtAt(view, at);
  if (!existing) return previewDistrict(view, at, kind);
  const plan: DistrictPreview = {
    at,
    kind: existing.kind,
    existing,
    blocked: null,
    unavailable: constructionLimit(view, at),
    foodGain: 0,
    gains: [],
    servedFarms: [],
    farms: [],
    rivers: [],
    remembered: view.visible.has(at) ? [] : [at],
    unknownEdges: 0,
  };
  if (existing.buildings.length >= buildingSlots)
    return { ...plan, unavailable: "Both building slots are full." };
  if (
    !building ||
    !options[existing.kind].includes(building) ||
    existing.buildings.includes(building)
  )
    return plan;
  const after = addBuilding(view.city, existing, building);
  const forecast = forecastFood(view, { city: after, roads: view.roads });
  const farms = forecast.gains
    .filter((gain) => gain.at !== at)
    .map((gain) => gain.at);
  return { ...plan, building, after, farms, ...forecast };
}

export function buildDistrict(
  view: View,
  { at, kind }: BuildDistrict,
): City | string {
  if (!districtKinds.includes(kind)) return "Unknown district.";
  const plan = previewDistrict(view, at, kind);
  if (plan.blocked) return plan.blocked;
  if (plan.unavailable) return plan.unavailable;
  if (!plan.after) return "Choose a valid district site.";
  return {
    ...plan.after,
    builtTurn: view.turn,
  };
}
