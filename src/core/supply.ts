import { size, x, y, valid } from "./grid";
import { readField } from "./domain";
import type { Site, SiteReport } from "./discovery";
import type { Game, View, Terrain } from "./valley";

export const reinforcementCost = 4;

export interface Selection {
  mineId: string;
  waypoints: readonly number[];
  // Include the path only when inspecting an existing order.
  path?: readonly number[];
}
interface Order extends Selection {
  path: readonly number[];
  lastDelivery: number | null;
}
export type SupplyOrder = {
  type: "supply";
  mineId: string;
  waypoints: readonly number[] | null;
};
export type Shipment = { type: "shipment"; mineId: string; ore: number };

export interface Industry {
  ore: number;
  reinforced: boolean;
  orders: readonly Order[];
}
export type IndustryCommand = SupplyOrder | { type: "reinforce" };

type Ground = readonly (Terrain | null)[];
function passable(ground: Ground, at: number) {
  const terrain = ground[at];
  return !!terrain && terrain !== "Peak" && terrain !== "River";
}

// Pack reach counts land steps, independent of hero speed. Unscouted ground
// cannot establish a known threat path. Resolve with actual ground at turn end.
function packReach(
  ground: Ground,
  { at: origin, threatRange }: Extract<Site | SiteReport, { kind: "lair" }>,
) {
  const reached = new Set([origin]);
  let frontier = [origin];
  for (
    let distance = 0;
    distance < threatRange && frontier.length > 0;
    distance++
  ) {
    const next: number[] = [];
    for (const at of frontier) {
      for (const neighbor of neighbors(at)) {
        if (reached.has(neighbor) || !passable(ground, neighbor)) continue;
        reached.add(neighbor);
        next.push(neighbor);
      }
    }
    frontier = next;
  }
  return reached;
}

type Field = Pick<
  View,
  "terrain" | "roads" | "fortress" | "wardstones" | "industry"
>;
export type Mine = Extract<SiteReport, { kind: "mine" }>;

export const haulBudget = 40;
function stepCost(roads: ReadonlySet<number>, at: number) {
  return roads.has(at) ? 1 : 2;
}
function neighbors(at: number) {
  const adjacent = [];
  if (x(at) < size - 1) adjacent.push(at + 1);
  if (x(at) > 0) adjacent.push(at - 1);
  adjacent.push(at - size, at + size);
  return adjacent;
}

// Dijkstra with integer cost buckets. Equal costs keep discovery order.
// Only charted ground and roads guide the path. The player weighs danger.
function cheapestLeg(
  view: View,
  {
    from,
    to,
    excluded,
  }: { from: number; to: number; excluded: ReadonlySet<number> },
) {
  const buckets: number[][] = [[from]];
  const costs = new Map([[from, 0]]);
  const previous = new Map<number, number>();
  for (let cost = 0; cost < buckets.length; cost++) {
    for (const at of buckets[cost] ?? []) {
      if (costs.get(at) !== cost) continue;
      if (at === to) {
        const leg = [];
        for (
          let current = to;
          current !== from;
          current = previous.get(current)!
        )
          leg.push(current);
        return leg.reverse();
      }
      for (const next of neighbors(at)) {
        if (excluded.has(next) || !passable(view.terrain, next)) continue;
        const candidate = cost + stepCost(view.roads, next);
        if (candidate >= (costs.get(next) ?? Infinity)) continue;
        costs.set(next, candidate);
        previous.set(next, at);
        (buckets[candidate] ??= []).push(next);
      }
    }
  }
  return null;
}

function chartPath(view: View, mine: Mine, waypoints: readonly number[]) {
  if (
    waypoints.length > view.terrain.length ||
    !waypoints.every((at) => valid(at) && passable(view.terrain, at))
  )
    return [];
  const stops = [...waypoints, mine.at];
  const excluded = new Set([view.fortress, ...stops]);
  if (excluded.size !== stops.length + 1) return [];
  const path = [view.fortress];
  for (const to of stops) {
    excluded.delete(to);
    const leg = cheapestLeg(view, {
      from: path[path.length - 1],
      to,
      excluded,
    });
    if (!leg) return [];
    for (const at of leg) {
      path.push(at);
      excluded.add(at);
    }
  }
  return path;
}

function assessTrail(
  field: Field,
  sites: readonly (Site | SiteReport)[],
  mine: Mine,
  path: readonly number[],
) {
  const steps = path.slice(1);
  const roadSteps = steps.filter((at) => field.roads.has(at)).length;
  const cost = steps.reduce((sum, at) => sum + stepCost(field.roads, at), 0);
  const capacity = cost
    ? Math.min(mine.oreLimit, Math.floor(haulBudget / cost))
    : 0;
  const uncharted = path.filter((at) => field.terrain[at] === null);
  const blocked = path.filter(
    (at) => field.terrain[at] !== null && !passable(field.terrain, at),
  );
  const exposed = new Set<number>();
  const threats = [];
  for (const site of sites) {
    if (site.kind !== "lair" || site.occupation !== "occupied") continue;
    const reach = packReach(field.terrain, site);
    const stretch = path.filter((at) => reach.has(at));
    if (!stretch.length) continue;
    for (const at of stretch) exposed.add(at);
    threats.push({
      name: site.name,
      at: site.at,
      range: site.threatRange,
      stretch,
    });
  }
  const controlled = readField(field, mine.at, sites)?.controlled === true;
  const surveyed = !!mine.visit;
  const usable =
    path.length > 1 && surveyed && !uncharted.length && !blocked.length;
  const safeCapacity = usable && !exposed.size ? capacity : 0;
  const output = controlled ? safeCapacity : 0;
  return {
    path,
    cost,
    capacity,
    safeCapacity,
    roadSteps,
    uncharted,
    blocked,
    threats,
    exposed,
    controlled,
    surveyed,
    usable,
    output,
    worksiteExposed: exposed.has(mine.at),
  };
}

export function isMine(site: SiteReport): site is Mine {
  return site.kind === "mine";
}

export function selectedTrail(view: View, mine: Mine): Selection {
  const order = view.industry.orders.find((entry) => entry.mineId === mine.id);
  return order ?? { mineId: mine.id, waypoints: [] };
}

function reportedMine(view: Pick<View, "reports">, id: string) {
  const site = view.reports.find((site) => site.id === id);
  return site && isMine(site) ? site : null;
}
export function previewSupply(
  view: View,
  { mineId, waypoints, path }: Selection,
) {
  const mine = reportedMine(view, mineId);
  if (!mine) return null;
  const assessment = assessTrail(
    view,
    view.reports,
    mine,
    path ?? chartPath(view, mine, waypoints),
  );
  const remembered = view.reports.filter((report) => {
    if (view.visible.has(report.at)) return false;
    if (report.id === mine.id) return true;
    if (report.kind !== "lair") return false;
    return assessment.path.some(
      (at) =>
        Math.abs(x(at) - x(report.at)) + Math.abs(y(at) - y(report.at)) <=
        report.threatRange,
    );
  });
  const uncertain = new Set(
    assessment.path.filter((at) => !view.visible.has(at)),
  );
  return {
    ...assessment,
    roads: view.roads,
    waypoints,
    mine,
    remembered,
    uncertain,
  };
}
export type SupplyPreview = NonNullable<ReturnType<typeof previewSupply>>;

export interface DeliveryChange {
  mineId: string;
  mine: string;
  arrivalTurn: number;
  before: number;
  after: number;
  estimated: boolean;
}

// The route and reported dangers stay fixed throughout a funding preview.
// Frame zero includes immediate removals. Each field pays on the next turn.
export function forecastDeliveries(
  view: View,
  frames: readonly Pick<View, "wardstones">[],
) {
  const changes: DeliveryChange[] = [];
  for (const order of view.industry.orders) {
    const plan = previewSupply(view, order);
    if (!plan?.safeCapacity) continue;
    let before = plan.output;
    for (const [offset, frame] of frames.entries()) {
      const field = { ...view, wardstones: frame.wardstones };
      const held = readField(field, plan.mine.at, view.reports)?.controlled;
      const after = held ? plan.safeCapacity : 0;
      if (after === before) continue;
      changes.push({
        mineId: plan.mine.id,
        mine: plan.mine.name,
        arrivalTurn: view.turn + offset + 1,
        before,
        after,
        estimated: plan.uncertain.size > 0 || plan.remembered.length > 0,
      });
      before = after;
    }
  }
  return changes.sort((left, right) => left.arrivalTurn - right.arrivalTurn);
}

// A shipment pays once for the turn just worked. Standing orders resume
// automatically when access and protection return.
export function deliverOre(game: Game) {
  const shipments: Shipment[] = [];
  let ore = game.industry.ore;
  const orders = game.industry.orders.map((order) => {
    const mine = reportedMine(game, order.mineId);
    if (!mine) return order;
    const { output } = assessTrail(game, game.sites, mine, order.path);
    shipments.push({ type: "shipment", mineId: mine.id, ore: output });
    ore += output;
    return { ...order, lastDelivery: output };
  });
  return { industry: { ...game.industry, ore, orders }, shipments };
}

export function samePath(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((at, index) => at === b[index]);
}

// A hidden blockade cannot veto an order.
export function changeSupply(view: View, { mineId, waypoints }: SupplyOrder) {
  const { industry } = view;
  const current = industry.orders.find((order) => order.mineId === mineId);
  const orders = industry.orders.filter((order) => order.mineId !== mineId);
  if (waypoints === null) {
    if (!current) return "Shipments already paused";
  } else {
    // Derive every tile again from player knowledge. Commands cannot supply a shortcut or a yield.
    const plan = previewSupply(view, { mineId, waypoints });
    if (!plan?.usable)
      return "Visit the mine and chart a continuous route first";
    if (current && samePath(current.path, plan.path))
      return "Supply order unchanged";
    orders.push({
      mineId,
      waypoints: [...waypoints],
      path: plan.path,
      lastDelivery: null,
    });
  }
  return { ...industry, orders };
}
