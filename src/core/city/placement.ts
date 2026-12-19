import { size, tile, valid, x, y } from "../grid";
import type { View } from "../valley";

export const farmMarket = tile(12, 15);
export const riverMarket = tile(9, 15);
const trialFarms = new Set([tile(11, 15), tile(12, 14)]);

export interface DistrictPreview {
  at: number;
  blocked: string | null;
  farms: number[];
  rivers: number[];
  remembered: number[];
  unknownEdges: number;
}

function obstruction(view: View, at: number) {
  if (!valid(at)) return "Outside Northvale.";
  const ground = view.terrain[at];
  if (!ground) return "Scout this tile before planning a market.";
  if (at === view.fortress) return "Highkeep stands here.";
  if (view.wardstones.some((stone) => stone.at === at))
    return "A wardstone stands here.";
  const report = view.reports.find((site) => site.at === at);
  if (report) return report.name + " occupies this tile.";
  if (ground !== "Meadow")
    return ground + " terrain. Markets need open meadow.";
  if (view.roads.has(at)) return "Keep the road open.";
  if (trialFarms.has(at)) return "A trial farm occupies this tile.";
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

export function previewDistrict(view: View, at: number): DistrictPreview {
  const plan: DistrictPreview = {
    at,
    blocked: obstruction(view, at),
    farms: [],
    rivers: [],
    remembered: [],
    unknownEdges: 0,
  };
  if (view.terrain[at] && !view.visible.has(at)) plan.remembered.push(at);
  if (plan.blocked) return plan;
  for (const neighbor of sharedEdges(at)) {
    const ground = view.terrain[neighbor];
    if (!ground) {
      plan.unknownEdges++;
      continue;
    }
    if (!view.visible.has(neighbor)) plan.remembered.push(neighbor);
    if (ground === "River") plan.rivers.push(neighbor);
    if (ground === "Meadow" && trialFarms.has(neighbor))
      plan.farms.push(neighbor);
  }
  return plan;
}
