import {
  housing,
  nextDensity,
  isHousing,
  slotLimit,
  type Density,
} from "./density";
import { keepsForest } from "./woodland";
import { tile, valid } from "../grid";
import {
  sharedEdges,
  constructionLimit,
  forecastFood,
  addBuilding,
  districtAt,
  options,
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
  "forestry",
  "canopy",
] as const;
export type DistrictKind = (typeof districtKinds)[number];
export type ProjectKind = DistrictKind | "road" | "clear";
export type District = {
  kind: DistrictKind;
  density?: Density;
  harvestTurn?: number;
  at: number;
  buildings: readonly Building[];
};
export type BuildDistrict = Pick<District, "at" | "kind"> & {
  type: "buildDistrict";
};
export interface City {
  districts: readonly District[];
  food: number;
  timber: number;
  project: District | null;
  traditions: readonly "canopy"[];
  builtTurn: number | null;
}

export function starterCity(): City {
  return {
    districts: [
      { kind: "farm", density: "low", buildings: [], at: tile(11, 15) },
      { kind: "farm", density: "low", buildings: [], at: tile(12, 14) },
    ],
    food: 0,
    timber: 0,
    project: null,
    traditions: [],
    builtTurn: null,
  };
}
export interface DistrictPreview {
  at: number;
  kind: ProjectKind;
  clearsForest?: boolean;
  afterRoads?: ReadonlySet<number>;
  existing?: District;
  building?: Building;
  proposed?: District;
  upgrade?: Density;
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
  if (view.city.project?.at === at) return "District under construction.";
  const wooded = ground === "Forest";
  if (kind === "clear" && !wooded) return "Select standing forest to clear.";
  if (kind !== "road" && kind !== "clear" && keepsForest(kind)) {
    if (!wooded) return "Requires standing forest.";
    if (kind === "canopy" && !view.city.traditions.includes("canopy"))
      return "Requires the canopy building tradition.";
  }
  if (ground !== "Meadow" && !(wooded && view.ground[at] === "Meadow"))
    return (
      ground +
      " terrain. " +
      (kind === "road" ? "Roads" : "Districts") +
      " need meadow ground."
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
  if (!plan.blocked) {
    plan.unavailable = constructionLimit(view, at);
    plan.clearsForest =
      view.terrain[at] === "Forest" &&
      kind !== "road" &&
      (kind === "clear" || !keepsForest(kind));
  }
  return plan;
}

export function previewClearing(view: View, at: number) {
  return startPlan(view, at, "clear");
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
  if (isHousing(kind) && kind !== housing.low)
    return { ...plan, blocked: "Build cottages first, then upgrade housing." };
  const proposed: District = { kind, at, density: "low", buildings: [] };
  plan.proposed = proposed;
  plan.after = {
    ...view.city,
    districts: [...view.city.districts, proposed],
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

// Both the renderer and the command resolver derive the next tier from
// the current district. An upgrade never takes a player-supplied target.
export function planUpgrade(view: View, existing: District) {
  const upgrade = nextDensity(existing);
  if (!upgrade) return null;
  const proposed: District = {
    ...existing,
    density: upgrade,
    kind: isHousing(existing.kind) ? housing[upgrade] : existing.kind,
  };
  const after = {
    ...view.city,
    districts: view.city.districts.map((block) =>
      block.at === existing.at ? proposed : block,
    ),
  };
  return { upgrade, proposed, after };
}

// Inspect until the player explicitly chooses a building or an upgrade.
export function previewConstruction(
  view: View,
  selection: {
    at: number;
    kind: ProjectKind;
    improvement: Building | "upgrade" | null;
  },
): DistrictPreview {
  const { at, kind, improvement } = selection;
  if (kind === "road") return previewRoad(view, at);
  if (kind === "clear") return previewClearing(view, at);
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
  // Upgrading a full district is how the next slot becomes available.
  if (improvement === "upgrade") {
    const change = planUpgrade(view, existing);
    if (!change) return { ...plan, unavailable: "Already at maximum density." };
    return { ...plan, ...change };
  }
  const building = improvement;
  const full = slotLimit(existing);
  if (full) return { ...plan, unavailable: full };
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
  command: BuildDistrict,
): City | string {
  const { at, kind } = command;
  if ("density" in command && command.density !== "low")
    return "Districts start at low density.";
  if (!districtKinds.includes(kind)) return "Unknown district.";
  const plan = previewDistrict(view, at, kind);
  if (plan.blocked) return plan.blocked;
  if (plan.unavailable) return plan.unavailable;
  if (!plan.after || !plan.proposed) return "Choose a valid district site.";
  if (plan.clearsForest)
    return {
      ...view.city,
      project: plan.proposed,
      builtTurn: view.turn,
    };
  return {
    ...plan.after,
    builtTurn: view.turn,
  };
}
