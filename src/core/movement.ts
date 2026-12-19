import { movementBudget } from "./units";
import {
  isGuardedSite,
  type DiscoveryFact,
  type SiteReport,
} from "./discovery";
import {
  valid,
  x,
  y,
  tile,
  size,
  reveal,
  snapshot,
  type View,
  type Game,
} from "./valley";
export const costs = {
  Meadow: 10,
  Forest: 15,
  Ridge: 20,
  River: Infinity,
  Peak: Infinity,
};

const north = -size;
const east = 1;
const south = size;
const west = -1;

// Equal routes keep the first one found. Visit cardinal directions first,
// then diagonals, clockwise within each group.
const neighborOffsets = [
  north,
  east,
  south,
  west,
  north + east,
  south + east,
  south + west,
  north + west,
] as const;

export function cost(view: View, { from, to }: { from: number; to: number }) {
  if (!valid(from) || !valid(to)) return Infinity;
  const dx = Math.abs(x(to) - x(from));
  const dy = Math.abs(y(to) - y(from));
  if (Math.max(dx, dy) !== 1) return Infinity;
  const entryCost = terrainCost(view, to);
  if (dx === 0 || dy === 0) return entryCost;

  const horizontalFlank = tile(x(to), y(from));
  const verticalFlank = tile(x(from), y(to));
  if (!canEnter(view, horizontalFlank) || !canEnter(view, verticalFlank))
    return Infinity;
  return (entryCost * 14) / 10;
}

function canEnter(view: View, tileId: number) {
  return Number.isFinite(terrainCost(view, tileId));
}

function terrainCost(view: View, tileId: number) {
  return costs[view.terrain[tileId] ?? "Meadow"];
}

export interface Step {
  at: number;
  turn: number;
  points: number;
}
export interface Route {
  steps: Step[];
  arrival: number;
  estimated: boolean;
  warning: RouteWarning | null;
}
export interface RouteWarning {
  report: SiteReport;
  approach: number;
  entryTurn: number;
  estimated: boolean;
}

// Annotate the chosen path without steering it around reported threats.
function firstRouteWarning(
  view: View,
  steps: readonly Step[],
): RouteWarning | null {
  let approach = view.stack.at;
  let estimated = false;
  for (const step of steps) {
    estimated ||= view.terrain[step.at] === null;
    const report = view.reports.find((site) => site.at === step.at);
    if (report && isGuardedSite(report))
      return { report, approach, entryTurn: step.turn, estimated };
    approach = step.at;
  }
  return null;
}
type Arrival = Step & { previous?: Arrival };

// Full movement resets make any earlier arrival preferable.
function isBetterArrival(candidate: Step, previous: Step) {
  if (candidate.turn !== previous.turn) return candidate.turn < previous.turn;
  return candidate.points > previous.points;
}

function takeBestArrival(open: Set<Arrival>) {
  let best: Arrival | undefined;
  for (const candidate of open) {
    if (!best || isBetterArrival(candidate, best)) best = candidate;
  }
  if (best) open.delete(best);
  return best;
}

function reconstructRoute(view: View, destination: Arrival): Route {
  const steps: Step[] = [];
  let current = destination;
  while (current.previous) {
    const { at, turn, points } = current;
    steps.push({ at, turn, points });
    current = current.previous;
  }
  steps.reverse();
  return {
    steps,
    warning: firstRouteWarning(view, steps),
    arrival: destination.turn,
    estimated: steps.some((step) => view.terrain[step.at] === null),
  };
}

export function previewRoute(view: View, target: number): Route | null {
  if (!valid(target) || target === view.stack.at) return null;
  const start: Arrival = {
    at: view.stack.at,
    turn: view.turn,
    points: view.stack.points,
  };
  const bestByTile = new Map([[view.stack.at, start]]);
  const open = new Set([start]);
  while (open.size) {
    const current = takeBestArrival(open);
    if (!current) break;
    if (current.at === target) return reconstructRoute(view, current);

    for (const offset of neighborOffsets) {
      const neighbor = current.at + offset;
      const stepCost = cost(view, { from: current.at, to: neighbor });
      if (stepCost > movementBudget) continue;

      const needsNewTurn = stepCost > current.points;
      const availablePoints = needsNewTurn ? movementBudget : current.points;
      const next = {
        at: neighbor,
        turn: needsNewTurn ? current.turn + 1 : current.turn,
        points: availablePoints - stepCost,
        previous: current,
      };
      const prior = bestByTile.get(neighbor);
      if (prior && !isBetterArrival(next, prior)) continue;
      if (prior) open.delete(prior);
      bestByTile.set(neighbor, next);
      open.add(next);
    }
  }
  return null;
}
export type Command =
  | { type: "move"; stackId: string; to: number }
  | { type: "continue"; stackId: string }
  | { type: "end" };
export type Fact =
  | DiscoveryFact
  | { type: "walk"; stackId: string; from: number; to: number }
  | { type: "turn"; turn: number }
  | { type: "planned"; stackId: string; to: number };
export interface Result {
  state: Game;
  facts: Fact[];
  error?: string;
}
export function resolve(game: Game, command: Command): Result {
  if (command.type === "end") {
    const turn = game.turn + 1;
    const observation = reveal({
      ...game,
      turn,
      stack: { ...game.stack, points: movementBudget },
    });
    return {
      state: observation.state,
      facts: [{ type: "turn", turn }, ...observation.facts],
    };
  }
  if (command.stackId !== game.stack.id)
    return { state: game, facts: [], error: "Unknown expedition" };
  const to = command.type === "move" ? command.to : game.stack.destination;
  const route = to === null ? null : previewRoute(snapshot(game), to);
  if (!route || to === null)
    return { state: game, facts: [], error: "No available route" };
  return followRoute(game, to, route);
}

function followRoute(game: Game, to: number, route: Route): Result {
  let state: Game = { ...game, stack: { ...game.stack, destination: to } };
  const facts: Fact[] = [{ type: "planned", stackId: game.stack.id, to }];
  for (const step of route.steps) {
    // Sight covers every adjacent tile, including both diagonal flanks.
    const { stack } = state;
    const price = cost(snapshot(state), { from: stack.at, to: step.at });
    if (price > stack.points) break;
    facts.push({
      type: "walk",
      stackId: stack.id,
      from: stack.at,
      to: step.at,
    });
    const observation = reveal({
      ...state,
      stack: { ...stack, at: step.at, points: stack.points - price },
    });
    state = observation.state;
    facts.push(...observation.facts);
  }
  if (state.stack.at === to || !previewRoute(snapshot(state), to))
    state = { ...state, stack: { ...state.stack, destination: null } };
  return { state, facts };
}
