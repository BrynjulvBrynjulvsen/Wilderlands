import type { DiscoveryFact } from "./discovery";
import {
  budget,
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
  return {
    steps: steps.reverse(),
    arrival: destination.turn,
    estimated: steps.some((step) => view.terrain[step.at] === null),
  };
}

export function previewRoute(view: View, target: number): Route | null {
  if (!valid(target) || target === view.hero) return null;
  const start: Arrival = {
    at: view.hero,
    turn: view.turn,
    points: view.points,
  };
  const bestByTile = new Map([[view.hero, start]]);
  const open = new Set([start]);
  while (open.size) {
    const current = takeBestArrival(open);
    if (!current) break;
    if (current.at === target) return reconstructRoute(view, current);

    for (const offset of neighborOffsets) {
      const neighbor = current.at + offset;
      const stepCost = cost(view, { from: current.at, to: neighbor });
      if (stepCost > budget) continue;

      const needsNewTurn = stepCost > current.points;
      const availablePoints = needsNewTurn ? budget : current.points;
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
  { type: "move"; to: number } | { type: "continue" } | { type: "end" };
export type Fact =
  | DiscoveryFact
  | { type: "walk"; from: number; to: number }
  | { type: "turn"; turn: number }
  | { type: "planned"; to: number };
export interface Result {
  state: Game;
  facts: Fact[];
  error?: string;
}
export function resolve(game: Game, command: Command): Result {
  if (command.type === "end") {
    const turn = game.turn + 1;
    const observation = reveal({ ...game, turn, points: budget });
    return {
      state: observation.state,
      facts: [{ type: "turn", turn }, ...observation.facts],
    };
  }
  const to = command.type === "move" ? command.to : game.destination;
  const route = to === null ? null : previewRoute(snapshot(game), to);
  if (!route || to === null)
    return { state: game, facts: [], error: "No available route" };
  return followRoute(game, to, route);
}

function followRoute(game: Game, to: number, route: Route): Result {
  let state: Game = { ...game, destination: to };
  const facts: Fact[] = [{ type: "planned", to }];
  for (const step of route.steps) {
    // Sight covers every adjacent tile, including both diagonal flanks.
    const price = cost(snapshot(state), { from: state.hero, to: step.at });
    if (price > state.points) break;
    facts.push({ type: "walk", from: state.hero, to: step.at });
    const observation = reveal({
      ...state,
      hero: step.at,
      points: state.points - price,
    });
    state = observation.state;
    facts.push(...observation.facts);
  }
  if (state.hero === to || !previewRoute(snapshot(state), to))
    state = { ...state, destination: null };
  return { state, facts };
}
