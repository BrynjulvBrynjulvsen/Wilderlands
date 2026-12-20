import type { Density } from "./city/density";
import { hexNeighbors, hexDistance } from "./hex";
import { clearWoodland, finishCityTurn, clearingTimber } from "./city/woodland";
import {
  construct,
  districtAt,
  constructionLimit,
  foodPerTurn,
  type Construct,
  type Building,
} from "./city/buildings";
import {
  buildDistrict,
  previewClearing,
  planUpgrade,
  previewRoad,
  type BuildDistrict,
  type DistrictKind,
} from "./city/placement";
import {
  sameAllocation,
  validAllocation,
  type Allocate,
  type Allocation,
} from "./power";
import {
  advanceFunding,
  planWard,
  type WardOrder,
  type Wardstone,
} from "./wardstone";
import {
  forecastEncounter,
  matchesForecast,
  movementAtTurnStart,
  recordVictory,
  type Decision,
  type Victory,
} from "./encounter";
import {
  hasSpecialist,
  learnSpecialization,
  movementBudget,
  type Stack,
  type Specialize,
} from "./units";
import {
  isGuardedSite,
  type DiscoveryFact,
  type SiteReport,
} from "./discovery";
import { valid, reveal, snapshot, type View, type Game } from "./valley";
import {
  deliverOre,
  changeSupply,
  reinforcementCost,
  type Shipment,
  type IndustryCommand,
} from "./supply";
export const costs = {
  Meadow: 10,
  Forest: 15,
  Ridge: 20,
  River: Infinity,
  Peak: Infinity,
};

export function cost(view: View, { from, to }: { from: number; to: number }) {
  if (!valid(from) || !valid(to) || hexDistance(from, to) !== 1)
    return Infinity;
  return terrainCost(view, to);
}

export function terrainCost(view: View, tileId: number) {
  const terrain = view.terrain[tileId] ?? "Meadow";
  return entryCost(view.stack, terrain);
}

export function entryCost(stack: Stack, terrain: keyof typeof costs) {
  if (terrain === "Forest" && hasSpecialist(stack, "Trailblazer"))
    return costs.Meadow;
  return costs[terrain];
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

// Even the wounded allowance covers the most expensive legal step (20 MP).
// Arriving earlier still lets us take any step available to a later arrival.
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

    for (const neighbor of hexNeighbors(current.at)) {
      const stepCost = cost(view, { from: current.at, to: neighbor });
      if (stepCost > movementBudget) continue;

      const needsNewTurn = stepCost > current.points;
      const availablePoints = needsNewTurn
        ? movementAtTurnStart(view.stack, current.turn + 1)
        : current.points;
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
  | Construct
  | { type: "upgradeDistrict"; at: number }
  | { type: "buildRoad"; at: number }
  | { type: "clearForest"; at: number }
  | BuildDistrict
  | IndustryCommand
  | Allocate
  | WardOrder
  | Specialize
  | Decision
  | { type: "move"; stackId: string; to: number }
  | { type: "continue"; stackId: string }
  | { type: "end" };
export type Fact =
  | {
      type: "districtUpgraded";
      at: number;
      kind: DistrictKind;
      density: Density;
    }
  | { type: "constructed"; at: number; building: Building }
  | { type: "roadBuilt"; at: number }
  | { type: "forestCleared"; at: number; timber: number }
  | { type: "constructionStarted"; at: number; kind: DistrictKind }
  | { type: "districtBuilt"; at: number; kind: DistrictKind }
  | {
      type: "supplyChanged";
      mineId: string;
      waypoints: readonly number[] | null;
    }
  | Shipment
  | { type: "reinforced" }
  | { type: "allocated"; allocation: Allocation }
  | {
      type: "wardChanged";
      at: number;
      moveFrom?: number;
      stone: Wardstone | null;
      cost: number;
    }
  | DiscoveryFact
  | { type: "encounter"; encounterId: number }
  | { type: "withdrawn"; encounterId: number }
  | { type: "victory"; victory: Victory }
  | {
      type: "specialized";
      unitId: string;
      specialization: Specialize["specialization"];
    }
  | { type: "walk"; stackId: string; from: number; to: number }
  | { type: "turn"; turn: number }
  | { type: "planned"; stackId: string; to: number };
export interface Result {
  state: Game;
  facts: Fact[];
  error?: string;
}
export function resolve(game: Game, command: Command): Result {
  if (command.type === "engage" || command.type === "withdraw")
    return decideEncounter(game, command);
  if (game.encounter) return reject(game, "Resolve the encounter first");
  if (command.type === "upgradeDistrict") {
    const view = snapshot(game);
    const { at } = command;
    const existing = districtAt(view, at);
    if (!existing) return reject(game, "Select a known district first.");
    const blocked = constructionLimit(view, at);
    if (blocked) return reject(game, blocked);
    const plan = planUpgrade(view, existing);
    if (!plan) return reject(game, "Already at maximum density.");
    const city = { ...plan.after, builtTurn: view.turn };
    return {
      state: { ...game, city },
      facts: [
        {
          type: "districtUpgraded",
          at,
          kind: plan.proposed.kind,
          density: plan.upgrade,
        },
      ],
    };
  }
  if (command.type === "construct") {
    const city = construct(snapshot(game), command);
    if (typeof city === "string") return reject(game, city);
    return {
      state: { ...game, city },
      facts: [
        { type: "constructed", at: command.at, building: command.building },
      ],
    };
  }
  if (command.type === "clearForest") {
    const plan = previewClearing(snapshot(game), command.at);
    const error = plan.blocked ?? plan.unavailable;
    if (error) return reject(game, error);
    return {
      state: clearWoodland(game, command.at, null),
      facts: [
        { type: "forestCleared", at: command.at, timber: clearingTimber },
      ],
    };
  }
  if (command.type === "buildRoad") {
    const { at } = command;
    const plan = previewRoad(snapshot(game), at);
    const error = plan.blocked ?? plan.unavailable;
    if (error) return reject(game, error);
    // The preview contains only charted roads. Preserve unseen infrastructure.
    const roads = new Set(game.roads).add(at);
    const city = { ...game.city, builtTurn: game.turn };
    return {
      state: { ...game, roads, city },
      facts: [{ type: "roadBuilt", at }],
    };
  }
  if (command.type === "buildDistrict") {
    const city = buildDistrict(snapshot(game), command);
    if (typeof city === "string") return reject(game, city);
    if (city.project) {
      const { at, kind } = city.project;
      return {
        state: clearWoodland(game, at, city.project),
        facts: [
          { type: "forestCleared", at, timber: clearingTimber },
          { type: "constructionStarted", at, kind },
        ],
      };
    }
    return {
      state: { ...game, city },
      facts: [{ type: "districtBuilt", at: command.at, kind: command.kind }],
    };
  }
  if (command.type === "supply") {
    const industry = changeSupply(snapshot(game), command);
    if (typeof industry === "string") return reject(game, industry);
    return {
      state: { ...game, industry },
      facts: [
        {
          type: "supplyChanged",
          mineId: command.mineId,
          waypoints: command.waypoints,
        },
      ],
    };
  }
  if (command.type === "reinforce") {
    const { industry } = game;
    if (industry.reinforced || industry.ore < reinforcementCost)
      return reject(game, "Reinforcement unavailable");
    return {
      state: {
        ...game,
        industry: {
          ...industry,
          ore: industry.ore - reinforcementCost,
          reinforced: true,
        },
      },
      facts: [{ type: "reinforced" }],
    };
  }
  if (command.type === "ward") return changeWard(game, command);
  if (command.type === "allocate") {
    if (!validAllocation(game.power, command.allocation))
      return reject(game, "Invalid power allocation");
    if (sameAllocation(game.power.allocation, command.allocation))
      return reject(game, "Allocation unchanged");
    const allocation = { ...command.allocation };
    return {
      state: {
        ...game,
        power: { ...game.power, allocation },
        wardRevision: game.wardRevision + 1,
      },
      facts: [{ type: "allocated", allocation }],
    };
  }
  if (command.type === "specialize") {
    const stack = learnSpecialization(game.stack, command);
    if (!stack) return reject(game, "Specialization unavailable");
    // Lookout can reveal a blocked destination before the next movement order.
    const observation = reveal({ ...game, stack });
    return finishMovement(observation.state, [
      {
        type: "specialized",
        unitId: command.unitId,
        specialization: command.specialization,
      },
      ...observation.facts,
    ]);
  }
  if (command.type === "end") {
    const turn = game.turn + 1;
    const { industry, shipments } = deliverOre(game);
    const view = snapshot(game);
    const project = game.city.project;
    const completed: Fact[] = project
      ? [{ type: "districtBuilt", kind: project.kind, at: project.at }]
      : [];
    const { wardstones, power } = advanceFunding(game, game.sites);
    const observation = reveal({
      ...game,
      turn,
      city: finishCityTurn(view, foodPerTurn(view)),
      industry,
      power,
      wardstones,
      wardRevision:
        power.generation === game.power.generation
          ? game.wardRevision
          : game.wardRevision + 1,
      stack: {
        ...game.stack,
        points: movementAtTurnStart(game.stack, turn),
        woundedTurn:
          game.stack.woundedTurn === turn ? undefined : game.stack.woundedTurn,
      },
    });
    return {
      state: observation.state,
      facts: [
        ...shipments,
        { type: "turn", turn },
        ...completed,
        ...observation.facts,
      ],
    };
  }
  if (command.stackId !== game.stack.id)
    return reject(game, "Unknown expedition");
  const to = command.type === "move" ? command.to : game.stack.destination;
  const route = to === null ? null : previewRoute(snapshot(game), to);
  if (!route || to === null) return reject(game, "No available route");
  return followRoute(game, to, route);
}

function changeWard(game: Game, order: WardOrder): Result {
  const plan = planWard(game, order);
  if (plan.error !== undefined) return reject(game, plan.error);
  if (
    game.wardstones.some(
      (stone) => stone.at === order.at && stone.power === order.power,
    )
  )
    return reject(game, "Already committed");
  if (game.stack.points < plan.cost)
    return reject(game, "Insufficient movement");
  return {
    state: {
      ...game,
      wardstones: plan.wardstones,
      wardRevision: game.wardRevision + 1,
      stack: { ...game.stack, points: game.stack.points - plan.cost },
    },
    facts: [
      {
        type: "wardChanged",
        at: order.at,
        moveFrom: order.moveFrom,
        stone: plan.stone,
        cost: plan.cost,
      },
    ],
  };
}

function reject(game: Game, error: string): Result {
  return { state: game, facts: [], error };
}

function cancelJourney(game: Game): Game {
  return { ...game, stack: { ...game.stack, destination: null } };
}

function finishMovement(state: Game, facts: Fact[]): Result {
  const { destination, at } = state.stack;
  if (
    destination !== null &&
    (at === destination || !previewRoute(snapshot(state), destination))
  )
    state = cancelJourney(state);
  return { state, facts };
}

function enterTile(
  game: Game,
  step: { at: number; entryCost: number },
): Result {
  const { stack } = game;
  const observation = reveal({
    ...game,
    stack: { ...stack, at: step.at, points: stack.points - step.entryCost },
  });
  return {
    state: observation.state,
    facts: [
      { type: "walk", stackId: stack.id, from: stack.at, to: step.at },
      ...observation.facts,
    ],
  };
}

function followRoute(game: Game, to: number, route: Route): Result {
  let state: Game = { ...game, stack: { ...game.stack, destination: to } };
  const facts: Fact[] = [{ type: "planned", stackId: game.stack.id, to }];
  for (const { at } of route.steps) {
    // Each step may have revealed terrain that changes the price of the next one.
    const entryCost = cost(snapshot(state), { from: state.stack.at, to: at });
    if (entryCost > state.stack.points) break;
    const step = { at, entryCost };
    const encounter = forecastEncounter(state, step);
    if (encounter) {
      facts.push({ type: "encounter", encounterId: encounter.id });
      return {
        state: { ...state, encounter, lastEncounterId: encounter.id },
        facts,
      };
    }
    const entry = enterTile(state, step);
    state = entry.state;
    facts.push(...entry.facts);
  }
  return finishMovement(state, facts);
}

function decideEncounter(game: Game, command: Decision): Result {
  const pending = game.encounter;
  if (
    !pending ||
    command.encounterId !== pending.id ||
    command.stackId !== pending.stackId ||
    game.stack.id !== pending.stackId
  )
    return reject(game, "This encounter is no longer active");
  if (command.type === "withdraw") {
    return {
      state: cancelJourney({ ...game, encounter: null }),
      facts: [{ type: "withdrawn", encounterId: pending.id }],
    };
  }

  const entryCost = cost(snapshot(game), {
    from: game.stack.at,
    to: pending.at,
  });
  const current = forecastEncounter(game, { at: pending.at, entryCost });
  if (
    !current ||
    entryCost > game.stack.points ||
    !matchesForecast(pending, current)
  )
    return reject(
      game,
      "The encounter has changed. Withdraw and approach again.",
    );

  // Clear the site before observing the first visit. Stop here even on a through-route.
  const { state, victory } = recordVictory(game, current);
  const entry = enterTile(state, current);
  return finishMovement(entry.state, [
    ...entry.facts,
    { type: "victory", victory },
  ]);
}
