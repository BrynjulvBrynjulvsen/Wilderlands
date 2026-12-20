import { cityShowcase } from "../../src/core/city/showcase";
import { movementBudget } from "../../src/core/units";
import { costs } from "../../src/core/movement";
import { readField } from "../../src/core/domain";
import { neighbors, hexDistance, cells } from "./geometry";

export const valley = cityShowcase();
export const start = { at: valley.stack.at, turn: 1, points: movementBudget };
export type Arrival = typeof start;
type Visit = Arrival & { previous?: Visit; length: number };

export function fieldAt(at: number, strength: number) {
  return readField(
    valley,
    at,
    valley.sites,
    ({ origin, target, strength: base }) => {
      const power = origin === valley.fortress ? strength : base;
      return Math.max(0, power - hexDistance(origin, target));
    },
  )!;
}
export function control(strength: number) {
  return new Set(cells.filter((at) => fieldAt(at, strength).controlled));
}

function earlier(a: Visit, b: Visit) {
  if (a.turn !== b.turn) return a.turn < b.turn;
  if (a.points !== b.points) return a.points > b.points;
  return a.length < b.length;
}
// Solve once per position, not per hover. Earlier turns win over raw MP
// because wrapping a turn discards the movement left before a costly step.
export function journeys(origin: Arrival) {
  const first = { ...origin, length: 0 };
  const best = new Map<number, Visit>([[origin.at, first]]);
  const pending = new Set<Visit>([first]);
  while (pending.size) {
    let current: Visit | undefined;
    for (const visit of pending)
      if (!current || earlier(visit, current)) current = visit;
    if (!current) break;
    pending.delete(current);
    for (const at of neighbors(current.at)) {
      const price = costs[valley.terrain[at]];
      if (price > movementBudget) continue;
      const refresh = current.points < price;
      const next: Visit = {
        at,
        turn: current.turn + Number(refresh),
        points: (refresh ? movementBudget : current.points) - price,
        previous: current,
        length: current.length + 1,
      };
      const prior = best.get(at);
      if (prior && !earlier(next, prior)) continue;
      if (prior) pending.delete(prior);
      best.set(at, next);
      pending.add(next);
    }
  }
  return function route(target: number | null) {
    const steps: Arrival[] = [];
    if (target === null) return steps;
    let visit = best.get(target);
    while (visit?.previous) {
      const { at, turn, points } = visit;
      steps.push({ at, turn, points });
      visit = visit.previous;
    }
    return steps.reverse();
  };
}
