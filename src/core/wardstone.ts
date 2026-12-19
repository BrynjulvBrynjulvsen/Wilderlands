import { influenceCap, nextInfluence } from "./influence";
import { inspectDomain } from "./domain";
import type { View } from "./valley";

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
  // Zero lets the existing field decay. Only null dismantles the stone.
  power: number | null;
}

type Funding = Pick<View, "wardstone" | "power">;
// A shortage limits funding without erasing the standing request.
export function fundedPower({ wardstone, power }: Funding) {
  return Math.min(wardstone?.power ?? 0, power.allocation.influence);
}
export function availablePower(view: Funding) {
  return view.power.allocation.influence - fundedPower(view);
}

// A valid placement can still be previewed when movement is exhausted.
export function planWard(
  view: Pick<
    View,
    "power" | "stack" | "wardstone" | "wardRevision" | "encounter"
  >,
  order: WardOrder,
) {
  const current = view.wardstone;
  if (
    view.encounter ||
    order.revision !== view.wardRevision ||
    order.stackId !== view.stack.id
  )
    return { error: "The expedition or wardstone has changed." } as const;
  if (order.power === null) {
    if (current?.at !== order.at)
      return { error: "No stone here to remove." } as const;
    return { stone: null, cost: 0 } as const;
  }
  if (current?.status === "disabled")
    return { error: "Remove the disabled stone first." } as const;
  const building = current?.at !== order.at;
  // Allow inspection of an existing request even when supply has dropped.
  const keepingRequest = !building && current.power === order.power;
  if (
    !Number.isInteger(order.power) ||
    order.power < 0 ||
    (!keepingRequest && order.power > view.power.allocation.influence) ||
    (building && order.power === 0)
  )
    return { error: "Choose a valid commitment." } as const;
  if (building && order.at !== view.stack.at)
    return { error: "The expedition must be on site." } as const;
  const stone: Wardstone = {
    at: order.at,
    power: order.power,
    influence: building ? 0 : current.influence,
    status: "active",
  };
  return { stone, cost: building ? constructionCost : 0 } as const;
}

export function advanceWard(view: Funding) {
  const stone = view.wardstone;
  if (!stone || stone.status === "disabled") return stone;
  const influence = nextInfluence({
    current: stone.influence,
    power: fundedPower(view),
  });
  return { ...stone, influence };
}

// Simulate only this source. Hold knowledge and every other source fixed.
function wardTimeline({ wardstone: stone, power }: Funding) {
  const turns = [stone];
  if (!stone) return turns;
  const cap = influenceCap(fundedPower({ wardstone: stone, power }));
  let current = stone;
  while (current.influence !== cap) {
    const next = advanceWard({ wardstone: current, power });
    if (!next || next.influence === current.influence) break;
    turns.push(next);
    current = next;
  }
  return turns;
}

export function previewWard(view: View, order: WardOrder, offset?: number) {
  const plan = planWard(view, order);
  if (plan.error) return null;
  const timeline = wardTimeline({ wardstone: plan.stone, power: view.power });
  const last = timeline.length - 1;
  const turnOffset = Math.max(0, Math.min(Math.trunc(offset ?? last), last));
  const after: View = { ...view, wardstone: timeline[turnOffset] };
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
  return {
    after,
    gained,
    lost,
    retained,
    cost: plan.cost,
    timeline,
    turnOffset,
  };
}
export type WardPreview = NonNullable<ReturnType<typeof previewWard>>;

// Forecast from reports only. A funding edit changes the target immediately,
// but the stone's stored influence changes only at the next turn boundary.
export function forecastFunding(view: View) {
  const timeline = wardTimeline(view);
  const changes = [];
  for (const report of view.reports) {
    const held = inspectDomain(view, report.at)?.controlled;
    const offset = timeline.findIndex(
      (wardstone) =>
        inspectDomain({ ...view, wardstone }, report.at)?.controlled !== held,
    );
    if (offset > 0)
      changes.push({
        site: report.name,
        held: !held,
        turn: view.turn + offset,
        estimated: !view.visible.has(report.at),
      });
  }
  return {
    next: timeline[1]?.influence ?? view.wardstone?.influence ?? 0,
    changes,
  };
}
