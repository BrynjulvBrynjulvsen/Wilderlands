import { inspectDomain } from "../domain";
import { size, x, y, valid } from "../grid";
import type { View } from "../valley";
import type { City, District, DistrictKind } from "./placement";

export const buildingSlots = 2;
export const buildings = {
  lumberMill: {
    name: "Lumber mill",
    effect: "Adds 2 timber to every local harvest.",
  },
  granary: { name: "Granary", effect: "+2 here if a market shares an edge." },
  windmill: {
    name: "Windmill",
    effect: "+1 to each bordering farm without mill service.",
  },
  well: {
    name: "Well",
    effect: "+1 to farms here or across an edge without a water supply.",
  },
  marketHall: {
    name: "Market hall",
    effect: "+1 to each bordering farm without hall service.",
  },
  warehouse: {
    name: "Warehouse",
    effect: "+2 here on or beside a wagon road.",
  },
};
export type Building = keyof typeof buildings;
export const options: Record<DistrictKind, readonly Building[]> = {
  forestry: ["lumberMill", "well", "warehouse"],
  canopy: ["well", "warehouse"],
  farm: ["granary", "windmill", "well"],
  market: ["marketHall", "warehouse", "well"],
  cottages: ["well", "warehouse"],
  terraces: ["well", "warehouse"],
  tenements: ["well", "warehouse"],
  shops: ["well", "warehouse"],
  smithies: ["well", "warehouse"],
  industry: ["well", "warehouse"],
};
export type Construct = { type: "construct"; at: number; building: Building };

export function sharedEdges(at: number) {
  const edges: number[] = [];
  if (y(at) > 0) edges.push(at - size);
  if (y(at) < size - 1) edges.push(at + size);
  if (x(at) > 0) edges.push(at - 1);
  if (x(at) < size - 1) edges.push(at + 1);
  return edges;
}

type Economy = Pick<View, "city" | "roads">;
export function foodByDistrict({ city, roads }: Economy) {
  const layout = new Map(
    city.districts.map((district) => [district.at, district]),
  );
  const income = new Map<number, number>();
  for (const district of city.districts) {
    const edges = sharedEdges(district.at);
    const has = (building: Building) => district.buildings.includes(building);
    if (district.kind !== "farm") {
      income.set(
        district.at,
        has("warehouse") &&
          (roads.has(district.at) || edges.some((at) => roads.has(at)))
          ? 2
          : 0,
      );
      continue;
    }
    // Count services once per receiving farm, regardless of how many sources reach it.
    const servedBy = (building: Building) =>
      edges.some((at) => layout.get(at)?.buildings.includes(building));
    const market = edges.some((at) => layout.get(at)?.kind === "market");
    let food = 1;
    if (market) food++;
    if (market && has("granary")) food += 2;
    if (has("well") || servedBy("well")) food++;
    if (servedBy("windmill")) food++;
    if (servedBy("marketHall")) food++;
    income.set(district.at, food);
  }
  return income;
}

export function foodPerTurn(field: Economy) {
  let total = 0;
  for (const food of foodByDistrict(field).values()) total += food;
  return total;
}

export function forecastFood(view: View, proposal: Economy) {
  const before = foodByDistrict(view);
  const after = foodByDistrict(proposal);
  const gains = [];
  let foodGain = 0;
  for (const [at, food] of after) {
    const amount = food - (before.get(at) ?? 0);
    if (amount > 0) gains.push({ at, amount });
    foodGain += amount;
  }
  return { foodGain, gains };
}

export function districtAt(view: View, at: number) {
  if (!valid(at) || !view.terrain[at]) return;
  return view.city.districts.find((district) => district.at === at);
}

export function constructionLimit(view: View, at: number) {
  if (view.city.builtTurn === view.turn)
    return "Already built this turn. Build again next turn.";
  if (!inspectDomain(view, at)?.controlled)
    return "Outside your control. Extend your wards first.";
  if (view.stack.at === at) return "The expedition is camped here.";
  return null;
}

export function addBuilding(
  city: City,
  district: District,
  building: Building,
): City {
  const upgraded = {
    ...district,
    buildings: [...district.buildings, building],
  };
  return {
    ...city,
    districts: city.districts.map((current) =>
      current.at === district.at ? upgraded : current,
    ),
  };
}

export function construct(
  view: View,
  { at, building }: Construct,
): City | string {
  const district = districtAt(view, at);
  if (!district) return "Select a known district first.";
  if (!options[district.kind].includes(building))
    return "Incompatible building.";
  if (district.buildings.includes(building)) return "Already built here.";
  if (district.buildings.length >= buildingSlots)
    return "Both building slots are full.";
  const blocked = constructionLimit(view, at);
  if (blocked) return blocked;
  return {
    ...addBuilding(view.city, district, building),
    builtTurn: view.turn,
  };
}
