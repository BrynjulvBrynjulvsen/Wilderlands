import { expect, test } from "vitest";
import { inspectDomain } from "./domain";
import { resolve, type Command } from "./movement";
import { forecastFunding, previewWard } from "./wardstone";
import { toggleWaypoint } from "./waypoints";
import { previewSupply } from "./supply";
import { reveal, snapshot, tile, valley, type Game } from "./valley";

const mine = tile(21, 16);
const crossing = tile(20, 16);
const den = tile(19, 20);
const direct = {
  type: "supply",
  mineId: "ironfall",
  waypoints: [],
} as const;
const north = {
  type: "supply",
  mineId: "ironfall",
  waypoints: [tile(19, 15)],
} as const;
const end = { type: "end" } as const;

function issue(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  return result.state;
}

function arrive() {
  let game = valley();
  const stackId = game.stack.id;
  game = issue(game, { type: "move", stackId, to: mine });
  for (let leg = 0; leg < 2; leg++) {
    game = issue(game, end);
    game = issue(game, { type: "continue", stackId });
  }
  return game;
}

function build(game: Game) {
  return issue(game, {
    type: "ward",
    revision: game.wardRevision,
    stackId: game.stack.id,
    at: mine,
    power: 5,
  });
}

function heldMine() {
  let game = build(arrive());
  for (let turn = 0; turn < 3; turn++) game = issue(game, end);
  return game;
}

test("a sighting cannot start shipments and the entire selected route needs scouting", () => {
  const start = valley();
  expect(previewSupply(snapshot(start), direct)).toBeNull();
  const approach = issue(start, {
    type: "move",
    stackId: start.stack.id,
    to: mine,
  });
  expect(previewSupply(snapshot(approach), direct)?.surveyed).toBe(false);
  expect(resolve(approach, direct).state).toBe(approach);
  const game = heldMine();
  const explored = new Set(game.explored);
  explored.delete(crossing);
  const gap = { ...game, explored };
  expect(previewSupply(snapshot(gap), direct)?.path).not.toContain(crossing);
  expect(resolve(gap, { ...direct, waypoints: [crossing] }).state).toBe(gap);
  expect(issue(gap, north).industry.ore).toBe(0);
});

test("pay once for the outgoing field, then spend four ore to extend Highkeep permanently", () => {
  let game = issue(build(arrive()), north);
  for (let step = 0; step < 3; step++) game = issue(game, end);
  expect(game.industry.orders[0].lastDelivery).toBe(0);
  expect(previewSupply(snapshot(game), north)?.output).toBe(1);
  expect(resolve(game, north).state).toBe(game);
  expect(resolve(game, { type: "reinforce" }).state).toBe(game);
  for (let step = 0; step < 4; step++) game = issue(game, end);
  expect(game.industry.ore).toBe(4);
  const meadow = tile(17, 16);
  expect(inspectDomain(snapshot(game), meadow)?.controlled).toBe(false);
  game = issue(game, { type: "reinforce" });
  expect(game.industry.ore).toBe(0);
  expect(inspectDomain(snapshot(game), meadow)?.controlled).toBe(true);
  for (let step = 0; step < 4; step++) game = issue(game, end);
  expect(resolve(game, { type: "reinforce" }).state).toBe(game);
  game = issue(game, { type: "supply", mineId: "ironfall", waypoints: null });
  expect(issue(game, end).industry.ore).toBe(4);
});

test("an active detour stops on loss of control and resumes without another order", () => {
  let game = issue(heldMine(), north);
  game = issue(game, {
    type: "ward",
    revision: game.wardRevision,
    stackId: game.stack.id,
    at: mine,
    power: null,
  });
  game = issue(game, end);
  expect(game.industry.orders[0].lastDelivery).toBe(0);
  game = build(game);
  for (let step = 0; step < 4; step++) game = issue(game, end);
  expect(game.industry.ore).toBe(1);
});

test("clearing Thornmaw opens the exposed crossing and doubles the detour rate", () => {
  let game = issue(heldMine(), direct);
  expect(previewSupply(snapshot(game), direct)?.exposed).toEqual(
    new Set([tile(17, 16), tile(18, 16)]),
  );
  game = issue(game, end);
  expect(game.industry.orders[0].lastDelivery).toBe(0);
  const stackId = game.stack.id;
  game = issue(game, { type: "move", stackId, to: den });
  for (let leg = 0; leg < 3 && !game.encounter; leg++) {
    game = issue(game, end);
    game = issue(game, { type: "continue", stackId });
  }
  expect(resolve(game, north).state).toBe(game);
  game = issue(game, {
    type: "engage",
    stackId,
    encounterId: game.encounter!.id,
  });
  expect(issue(game, end).industry.orders[0].lastDelivery).toBe(2);
});

test("a pack at the worksite stops both routes while an impassable barrier cuts off pursuit", () => {
  const game = heldMine();
  const sites = game.sites.map((site) =>
    site.kind === "lair" ? { ...site, at: tile(21, 17) } : site,
  );
  const nearby = reveal({ ...game, sites }).state;
  for (const order of [direct, north]) {
    expect(previewSupply(snapshot(nearby), order)?.worksiteExposed).toBe(true);
    expect(
      issue(issue(nearby, order), end).industry.orders[0].lastDelivery,
    ).toBe(0);
  }
  const terrain = [...game.terrain];
  terrain[tile(18, 19)] = "Peak";
  terrain[tile(20, 20)] = "River";
  expect(
    issue(issue({ ...game, terrain }, direct), end).industry.orders[0]
      .lastDelivery,
  ).toBe(2);
});

test("unseen wolves change payment without disclosing their location or vetoing orders", () => {
  const held = heldMine();
  const away = reveal({
    ...held,
    stack: { ...held.stack, at: held.fortress },
  }).state;
  const emptySites = away.sites.filter((site) => site.kind !== "lair");
  const stale = { ...away, sites: emptySites };
  expect(previewSupply(snapshot(stale), direct)).toEqual(
    previewSupply(snapshot(away), direct),
  );
  expect(issue(issue(stale, direct), end).industry.orders[0].lastDelivery).toBe(
    2,
  );
  const reports = away.reports.filter((site) => site.kind !== "lair");
  const hidden = { ...away, reports };
  const clear = { ...hidden, sites: emptySites };
  expect(previewSupply(snapshot(hidden), direct)).toEqual(
    previewSupply(snapshot(clear), direct),
  );
  expect(previewSupply(snapshot(hidden), direct)?.output).toBe(2);
  expect(resolve(hidden, direct).facts).toEqual(resolve(clear, direct).facts);
  const result = resolve(issue(hidden, direct), end);
  expect(result.facts).toEqual([
    { type: "shipment", mineId: "ironfall", ore: 0 },
    { type: "turn", turn: away.turn + 1 },
  ]);
  expect(result.state.reports.some((site) => site.kind === "lair")).toBe(false);
});

test("two mines choose routes and ship independently", () => {
  const game = heldMine();
  const at = tile(12, 16);
  const second = {
    id: "quarry",
    kind: "mine",
    name: "Old Quarry",
    condition: "abandoned",
    at,
    finding: "Ore",
    oreLimit: 3,
  } as const;
  const surveyed = reveal({
    ...game,
    sites: [second, ...game.sites],
    stack: { ...game.stack, at },
  }).state;
  const cart = { type: "supply", mineId: second.id, waypoints: [] } as const;
  expect(previewSupply(snapshot(surveyed), cart)?.output).toBe(3);
  expect(resolve(surveyed, { ...direct, mineId: "unknown" }).state).toBe(
    surveyed,
  );
  const both = issue(issue(surveyed, north), cart);
  const delivered = issue(both, end);
  expect(delivered.industry.ore).toBe(4);
  const paused = issue(delivered, { ...north, waypoints: null });
  expect(issue(paused, end).industry.ore).toBe(7);
});

test("waypoints cannot force a jump over a barrier or repeat a stop", () => {
  const game = heldMine();
  const terrain = [...game.terrain];
  terrain[crossing] = "Peak";
  const blocked = { ...game, terrain };
  for (const waypoints of [
    [crossing],
    [mine],
    [game.fortress],
    [-1],
    [den, den],
  ]) {
    expect(resolve(blocked, { ...direct, waypoints }).state).toBe(blocked);
  }
  expect(previewSupply(snapshot(blocked), direct)?.path).not.toContain(
    crossing,
  );
});

test("roads lower haul costs and a standing order keeps its path when new roads appear", () => {
  const game = heldMine();
  const view = snapshot(game);
  expect(previewSupply(view, direct)).toMatchObject({
    cost: 20,
    capacity: 2,
    output: 0,
  });
  expect(previewSupply(view, north)).toMatchObject({
    cost: 22,
    capacity: 1,
    output: 1,
  });
  const ordered = issue(game, direct);
  const path = ordered.industry.orders[0].path;
  const roads = new Set(
    previewSupply(view, { ...north, waypoints: [tile(16, 15)] })!.path,
  );
  const improved = { ...ordered, roads };
  const draft = previewSupply(snapshot(improved), direct)!;
  expect(draft.cost).toBeLessThan(20);
  expect(draft.path).not.toEqual(path);
  expect(issue(improved, end).industry.orders[0].path).toEqual(path);
});

test.each([
  { range: 3, road: 2, detour: 1 },
  { range: 4, road: 0, detour: 1 },
  { range: 5, road: 0, detour: 0 },
])(
  "lair reach of $range land steps determines exposure independently of route labels",
  ({ range, road, detour }) => {
    const game = heldMine();
    const sites = game.sites.map((site) =>
      site.kind === "lair" ? { ...site, threatRange: range } : site,
    );
    const observed = reveal({ ...game, sites }).state;
    for (const [route, expected] of [
      [direct, road],
      [north, detour],
    ] as const) {
      expect(previewSupply(snapshot(observed), route)?.output).toBe(expected);
      expect(issue(issue(observed, route), end).industry.ore).toBe(expected);
    }
  },
);

test("unexplored roads and barriers cannot change a draft or reveal a shortcut", () => {
  const game = heldMine();
  const explored = new Set(game.explored);
  explored.delete(crossing);
  const terrain = [...game.terrain];
  terrain[crossing] = "River";
  const road = { ...game, explored, roads: new Set([...game.roads, crossing]) };
  const river = { ...game, explored, terrain };
  const forecast = previewSupply(snapshot(road), direct)!;
  expect(forecast.path.length).toBeGreaterThan(0);
  expect(forecast.path).not.toContain(crossing);
  expect(forecast).toEqual(previewSupply(snapshot(river), direct));
  expect(issue(road, direct).industry).toEqual(issue(river, direct).industry);
});

test("road improvements raise output along the confirmed route up to the deposit limit", () => {
  const ordered = issue(heldMine(), north);
  const path = ordered.industry.orders[0].path;
  const roads = new Set(path);
  const improved = { ...ordered, roads };
  expect(issue(improved, end).industry.ore).toBe(3);
  expect(issue(ordered, end).industry.ore).toBe(1);
});

test("orders preserve the sequence of waypoints and copy them before the next edit", () => {
  const game = heldMine();
  const waypoints = [tile(16, 15), tile(19, 15)];
  const ordered = issue(game, { ...direct, waypoints });
  const order = ordered.industry.orders[0];
  expect(order.path.filter((at) => waypoints.includes(at))).toEqual(waypoints);
  expect(new Set(order.path).size).toBe(order.path.length);
  waypoints.length = 0;
  expect(order.waypoints).toHaveLength(2);
  expect(issue(ordered, end).industry.ore).toBe(1);
});

test("reverse clicks along the Ironfall approach avoid a loop through Thornmaw", () => {
  const view = snapshot(heldMine());
  const pins = [
    tile(14, 16),
    tile(15, 16),
    tile(16, 16),
    tile(17, 15),
    tile(18, 15),
    tile(19, 15),
    tile(21, 15),
  ];
  let plan = previewSupply(view, direct)!;
  for (const at of [...pins].reverse()) {
    plan = previewSupply(view, toggleWaypoint(plan, at))!;
    expect(plan.path.length).toBeGreaterThan(0);
    expect(plan.path.length).toBeLessThanOrEqual(14);
  }
  expect(plan.waypoints).toEqual(pins);
  expect(plan.output).toBe(1);
  expect(plan.path).not.toContain(den);
});

test("inserting into a bend follows the drawn path and removing the pin restores the draft", () => {
  const view = snapshot(heldMine());
  const first = tile(16, 15);
  const last = tile(21, 15);
  const before = previewSupply(view, { ...direct, waypoints: [first, last] })!;
  const middle = tile(18, 15);
  expect(before.path).toContain(middle);
  const inserted = previewSupply(view, toggleWaypoint(before, middle))!;
  expect(inserted.waypoints).toEqual([first, middle, last]);
  expect(inserted.path).toEqual(before.path);
  expect(previewSupply(view, toggleWaypoint(inserted, middle))).toEqual(before);
});

test("the first missing delivery depends on whether the ward is removed or allowed to fade", () => {
  const game = issue(heldMine(), north);
  const remove = {
    type: "ward",
    stackId: game.stack.id,
    revision: game.wardRevision,
    at: mine,
    power: null,
  } as const;
  const immediate = previewWard(snapshot(game), remove);
  expect(immediate?.deliveryChanges).toMatchObject([
    { arrivalTurn: 7, before: 1, after: 0 },
  ]);
  expect(issue(issue(game, remove), end).industry.orders[0].lastDelivery).toBe(
    0,
  );

  const cut = issue(game, {
    type: "allocate",
    allocation: { influence: 3, mana: 2, research: 5, skill: 2 },
  });
  const forecast = forecastFunding(snapshot(cut));
  expect(forecast.deliveryChanges).toMatchObject([
    {
      mineId: "ironfall",
      arrivalTurn: 8,
      before: 1,
      after: 0,
      estimated: false,
    },
  ]);
  const wild = issue(cut, end);
  expect(wild.industry.ore).toBe(1);
  expect(issue(wild, end).industry.ore).toBe(1);

  const restore = issue(wild, {
    type: "allocate",
    allocation: game.power.allocation,
  });
  expect(forecastFunding(snapshot(restore)).deliveryChanges).toMatchObject([
    { arrivalTurn: 9, before: 0, after: 1 },
  ]);
  const heldAgain = issue(restore, end);
  expect(heldAgain.industry.ore).toBe(1);
  expect(issue(heldAgain, end).industry.ore).toBe(2);
});

test("delivery forecasts use dated reports and never predict a loss for a blocked or paused route", () => {
  const game = heldMine();
  const remove = {
    type: "ward",
    stackId: game.stack.id,
    revision: game.wardRevision,
    at: mine,
    power: null,
  } as const;
  expect(previewWard(snapshot(game), remove)?.deliveryChanges).toEqual([]);
  const blocked = issue(game, direct);
  expect(previewWard(snapshot(blocked), remove)?.deliveryChanges).toEqual([]);
  const away = reveal({
    ...game,
    stack: { ...game.stack, at: game.fortress },
  }).state;
  const standing = issue(away, north);
  const forecast = previewWard(snapshot(standing), remove)?.deliveryChanges;
  expect(forecast).toMatchObject([{ estimated: true, arrivalTurn: 7 }]);
  const sites = standing.sites.map((site) =>
    site.kind === "lair" ? { ...site, at: tile(21, 17) } : site,
  );
  const hidden = { ...standing, sites };
  expect(previewWard(snapshot(hidden), remove)?.deliveryChanges).toEqual(
    forecast,
  );
  expect(issue(hidden, end).industry.ore).toBe(0);
});

test("developing the road preserves the confirmed ore path and extending it lowers haul cost", () => {
  const ordered = issue(heldMine(), direct);
  const path = ordered.industry.orders[0].path;
  const market = issue(ordered, {
    type: "buildDistrict",
    at: tile(11, 16),
    kind: "market",
  });
  const farm = issue(issue(market, end), {
    type: "buildDistrict",
    at: tile(12, 16),
    kind: "farm",
  });
  expect(previewSupply(snapshot(farm), { ...direct, path })).toMatchObject({
    cost: 20,
    roadSteps: 2,
  });
  const extended = issue(issue(farm, end), {
    type: "buildRoad",
    at: tile(13, 16),
  });
  expect(previewSupply(snapshot(extended), { ...direct, path })).toMatchObject({
    cost: 19,
    roadSteps: 3,
  });
  expect(issue(extended, end).industry.orders[0].path).toEqual(path);
});
