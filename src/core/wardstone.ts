import { forecastDeliveries } from "./supply";
import { collectPower, withNodeSupply } from "./power";
import type { Site, SiteReport } from "./discovery";
import { nextInfluence } from "./influence";
import { inspectDomain, nodeSupply } from "./domain";
import type { View } from "./valley";
import { x, y } from "./grid";

export const minimumWardDistance = 4;
const constructionCost = 10;
export interface Wardstone {
  at: number;
  power: number;
  influence: number;
  status: "active" | "disabled";
}

export interface WardOrder {
  type: "ward";
  stackId: string;
  revision: number;
  at: number;
  // Relocating a specific tower is the only way to replace it at a different tile.
  moveFrom?: number;
  // Zero lets the existing field decay. Only null dismantles the stone.
  power: number | null;
}

type Funding = Pick<View, "wardstones" | "power">;

// Array order is funding priority. Reductions leave requests intact.
export function wardFunding(view: Funding) {
  let remaining = view.power.allocation.influence;
  return view.wardstones.map((stone) => {
    const funded = Math.min(remaining, stone.power);
    remaining -= funded;
    return { stone, funded };
  });
}

export function availablePower(view: Funding) {
  const requested = view.wardstones.reduce(
    (sum, stone) => sum + stone.power,
    0,
  );
  return Math.max(0, view.power.allocation.influence - requested);
}

export function commitmentLimit(view: Funding, source?: number) {
  return availablePower({
    ...view,
    wardstones: view.wardstones.filter((stone) => stone.at !== source),
  });
}

export function nearbyWard(
  view: Funding,
  { at, moveFrom }: Pick<WardOrder, "at" | "moveFrom">,
) {
  return view.wardstones.find(
    (stone) =>
      stone.at !== moveFrom &&
      Math.hypot(x(stone.at) - x(at), y(stone.at) - y(at)) <
        minimumWardDistance,
  );
}

export function districtReservesSite(city: View["city"], at: number) {
  return (
    city.project?.at === at ||
    city.districts.some((district) => district.at === at)
  );
}

export function planWard(
  view: Funding & Pick<View, "city" | "stack" | "wardRevision" | "encounter">,
  order: WardOrder,
) {
  const { at, power, moveFrom } = order;
  const current = view.wardstones.find(
    (stone) => stone.at === (moveFrom ?? at),
  );
  if (
    view.encounter ||
    order.revision !== view.wardRevision ||
    order.stackId !== view.stack.id
  )
    return { error: "The expedition or wardstone has changed." } as const;
  if (moveFrom !== undefined && (!current || moveFrom === at || power === null))
    return { error: "Invalid relocation." } as const;
  if (power === null) {
    if (!current) return { error: "No stone here to remove." } as const;
    return {
      wardstones: view.wardstones.filter((stone) => stone !== current),
      stone: null,
      cost: 0,
    } as const;
  }
  if (current?.status === "disabled")
    return { error: "Remove the disabled stone first." } as const;
  const building = current?.at !== at;
  if (building && at !== view.stack.at)
    return { error: "The expedition must be on site." } as const;
  if (building && districtReservesSite(view.city, at))
    return { error: "A district occupies this tile." } as const;
  if (building && nearbyWard(view, order))
    return {
      error:
        "Wardstones must be at least " + minimumWardDistance + " tiles apart.",
    } as const;
  // A funding cut must still allow reviewing and reducing standing requests.
  const limit = commitmentLimit(view, current?.at);
  const keeping = !building && power === current.power;
  const reducing =
    !building &&
    power < current.power &&
    power <= view.power.allocation.influence;
  if (
    !Number.isInteger(power) ||
    power < 0 ||
    (building && power === 0) ||
    (!keeping && !reducing && power > limit)
  )
    return { error: "Choose a valid commitment." } as const;
  const stone: Wardstone = {
    at,
    power,
    influence: building ? 0 : current.influence,
    status: "active",
  };
  const wardstones = current
    ? view.wardstones.map((previous) =>
        previous === current ? stone : previous,
      )
    : [...view.wardstones, stone];
  return { wardstones, stone, cost: building ? constructionCost : 0 } as const;
}

function advanceWards(view: Funding) {
  return wardFunding(view).map(({ stone, funded }) => {
    if (stone.status === "disabled") return stone;
    return {
      ...stone,
      influence: nextInfluence({ current: stone.influence, power: funded }),
    };
  });
}

// The outgoing allocation pays for growth. Only the resulting field can earn
// node power for the next turn. Forecasts pass reports, resolution passes sites.
export function advanceFunding(
  view: Funding & Pick<View, "terrain" | "fortress" | "industry">,
  sites: readonly (Site | SiteReport)[],
): Funding {
  const wardstones = advanceWards(view);
  const supply = nodeSupply({
    terrain: view.terrain,
    industry: view.industry,
    fortress: view.fortress,
    wardstones,
    sites,
  });
  return {
    wardstones,
    power: withNodeSupply(collectPower(view.power), supply),
  };
}

export interface SupplyChange {
  turn: number;
  before: View["power"];
  after: View["power"];
  estimated: boolean;
}

function wardTimeline(view: View) {
  let current: Funding = { wardstones: view.wardstones, power: view.power };
  const turns = [current];
  const supplyChanges: SupplyChange[] = [];
  const estimated = view.reports.some(
    (report) => report.kind === "node" && !view.visible.has(report.at),
  );
  // With fixed reports, gains go to mana and losses can only lower the cap.
  // Stop when both field and generation settle. Stored balances keep growing.
  while (true) {
    const next = advanceFunding({ ...view, ...current }, view.reports);
    if (next.power.generation !== current.power.generation) {
      supplyChanges.push({
        turn: view.turn + turns.length,
        before: current.power,
        after: next.power,
        estimated,
      });
    } else if (
      next.wardstones.every(
        (stone, index) =>
          stone.influence === current.wardstones[index].influence,
      )
    )
      break;
    turns.push(next);
    current = next;
  }
  return { turns, supplyChanges };
}

function compareCoverage(view: View, after: View) {
  const gained = new Set<number>();
  const lost = new Set<number>();
  let retained = 0;
  view.terrain.forEach((terrain, at) => {
    if (!terrain) return;
    const held = inspectDomain(view, at)?.controlled;
    const projected = inspectDomain(after, at)?.controlled;
    if (held && projected) retained++;
    else if (held) lost.add(at);
    else if (projected) gained.add(at);
  });
  return { gained, lost, retained };
}

export function previewWard(view: View, order: WardOrder, offset?: number) {
  const plan = planWard(view, order);
  if (plan.error !== undefined) return null;
  const { turns, supplyChanges } = wardTimeline({
    ...view,
    wardstones: plan.wardstones,
  });
  const timeline = turns.map((turn) =>
    turn.wardstones.find((stone) => stone.at === order.at),
  );
  const last = timeline.length - 1;
  const turnOffset = Math.max(0, Math.min(Math.trunc(offset ?? last), last));
  const after: View = {
    ...view,
    ...turns[turnOffset],
    turn: view.turn + turnOffset,
  };
  return {
    after,
    ...compareCoverage(view, after),
    supplyChanges,
    deliveryChanges: forecastDeliveries(view, turns),
    initial: turns[0],
    cost: plan.cost,
    timeline,
    turnOffset,
  };
}
export type WardPreview = NonNullable<ReturnType<typeof previewWard>>;

// Forecast from reports only. A funding edit changes the target immediately,
// but the stone's stored influence changes only at the next turn boundary.
export function forecastFunding(view: View) {
  const { turns, supplyChanges } = wardTimeline(view);
  const changes = [];
  for (const report of view.reports) {
    // One field can fade before another reaches the same site.
    let held = inspectDomain(view, report.at)?.controlled;
    if (held === undefined) continue;
    for (let offset = 1; offset < turns.length; offset++) {
      const projected = inspectDomain(
        { ...view, ...turns[offset] },
        report.at,
      )?.controlled;
      if (projected === undefined || projected === held) continue;
      held = projected;
      changes.push({
        site: report.name,
        held,
        turn: view.turn + offset,
        estimated: !view.visible.has(report.at),
      });
    }
  }
  changes.sort((left, right) => left.turn - right.turn);
  return {
    nextWards: (turns[1] ?? turns[0]).wardstones,
    supplyChanges,
    deliveryChanges: forecastDeliveries(view, turns),
    coverage: supplyChanges.length
      ? compareCoverage(view, { ...view, ...turns[turns.length - 1] })
      : null,
    changes,
  };
}
