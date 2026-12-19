import { expect, test } from "vitest";
import {
  attackPower,
  capabilityProviders,
  createStack,
  damage,
  stackMeetsRequirement,
  heal,
  livingFigures,
  movementBudget,
  type Unit,
} from "./units";
import { previewRoute, resolve } from "./movement";
import { reveal, snapshot, tile, valley } from "./valley";

const home = valley();
const vaelith = home.stack.units[0];
const spearmen: Unit = {
  id: "spearmen",
  name: "Spearmen",
  kind: "troops",
  figures: 6,
  hpPerFigure: 2,
  attackPerFigure: 3,
  hp: 12,
  capabilities: [],
};
const engineers: Unit = {
  ...spearmen,
  id: "engineers",
  name: "Engineers",
  capabilities: ["Engineer"],
};
const scout: Unit = {
  ...vaelith,
  id: "scout",
  name: "Scout",
  capabilities: ["Scouting", "Swimming"],
};

function muster(units: readonly Unit[]) {
  return createStack({ ...home.stack, id: "patrol", units });
}

test("one to nine distinct living units fit regardless of figure count", () => {
  const full = Array.from({ length: 9 }, (_, index) => ({
    ...spearmen,
    id: "troop-" + index,
  }));
  expect(muster(full).units).toHaveLength(9);
  expect(() => muster([...full, vaelith])).toThrow();
  expect(() => muster([])).toThrow();
  expect(() => muster([vaelith, vaelith])).toThrow("Duplicate");
  expect(() => muster([{ ...vaelith, id: "patrol" }])).toThrow("own ID");
  expect(() => muster([{ ...vaelith, figures: 2 }])).toThrow();
  expect(() => muster([damage(vaelith, vaelith.hp)])).toThrow();
  expect(() => muster([{ ...spearmen, hp: 13 }])).toThrow();
  expect(() => muster([{ ...spearmen, hpPerFigure: 1.5 }])).toThrow();
});

test("a stack can have two engineers, but a member can only have Engineer once", () => {
  const trainedHero: Unit = { ...vaelith, capabilities: ["Engineer"] };
  const shared = muster([trainedHero, engineers]);
  expect(capabilityProviders(shared, "Engineer")).toEqual([
    trainedHero,
    engineers,
  ]);
  expect(() =>
    muster([{ ...vaelith, capabilities: ["Engineer", "Engineer"] }]),
  ).toThrow("Duplicate unit capability");
});

test("construction accepts an exhausted or refreshed stack and rejects impossible movement balances", () => {
  for (const points of [0, movementBudget])
    expect(createStack({ ...home.stack, points }).points).toBe(points);
  for (const points of [-1, 1.5, NaN, Infinity, movementBudget + 1])
    expect(() => createStack({ ...home.stack, points })).toThrow(
      "movement points",
    );
});

test("a planned journey starts and ends on distinct tiles within the map", () => {
  const { stack, terrain } = home;
  const destination = tile(21, 16);
  expect(createStack({ ...stack, destination }).destination).toBe(destination);
  expect(() => createStack({ ...stack, destination: stack.at })).toThrow(
    "destination",
  );
  for (const invalidTile of [-1, 0.25, terrain.length]) {
    expect(() => createStack({ ...stack, at: invalidTile })).toThrow(
      "position",
    );
    expect(() => createStack({ ...stack, destination: invalidTile })).toThrow(
      "destination",
    );
  }
});

test("only losing a whole figure reduces attack and ordinary healing stops at death", () => {
  const wounded = damage(spearmen, 1);
  const five = damage(wounded, 1);
  expect(livingFigures(wounded)).toBe(6);
  expect(attackPower(wounded)).toBe(18);
  expect(livingFigures(five)).toBe(5);
  expect(attackPower(five)).toBe(15);
  expect(heal(five, 1)).toEqual(wounded);
  const survivor = damage(spearmen, 11);
  expect(attackPower(survivor)).toBe(3);
  expect(heal(survivor, 20)).toEqual(spearmen);
  for (const unit of [vaelith, spearmen]) {
    const dead = damage(unit, 100);
    expect(dead.hp).toBe(0);
    expect(attackPower(dead)).toBe(0);
    expect(heal(dead, 1)).toBe(dead);
  }
  expect(attackPower(damage(vaelith, vaelith.hp - 1))).toBe(
    attackPower(vaelith),
  );
  expect(() => damage(vaelith, -1)).toThrow();
  expect(() => heal(five, 0.5)).toThrow();
});

test("individual, shared and enabling requirements check the relevant members", () => {
  const mixed = muster([spearmen, scout, engineers]);
  expect(stackMeetsRequirement(mixed, "Swimming")).toBe(false);
  expect(stackMeetsRequirement(muster([scout]), "Swimming")).toBe(true);
  expect(stackMeetsRequirement(mixed, "Scouting")).toBe(true);
  expect(capabilityProviders(mixed, "Engineer")).toEqual([engineers]);
  expect(stackMeetsRequirement(muster([vaelith, scout]), "Engineer")).toBe(
    false,
  );
  const trained: Unit = { ...vaelith, capabilities: ["Engineer"] };
  expect(stackMeetsRequirement(muster([trained, spearmen]), "Engineer")).toBe(
    true,
  );
});

test("ordinary troops, one hero and multiple heroes can complete the same journey without changing discovery history", () => {
  const mine = tile(21, 16);
  const forecast = previewRoute(snapshot(home), mine);
  for (const units of [
    [spearmen, engineers],
    [vaelith],
    [scout, spearmen, vaelith],
  ]) {
    const stack = muster(units);
    const start = { ...home, stack };
    expect(previewRoute(snapshot(start), mine)).toEqual(forecast);
    let game = resolve(start, {
      type: "move",
      stackId: stack.id,
      to: mine,
    }).state;
    for (let turn = 2; turn <= 3; turn++) {
      game = resolve(game, { type: "end" }).state;
      game = resolve(game, { type: "continue", stackId: stack.id }).state;
    }
    expect(game.stack).toMatchObject({ at: mine, units, destination: null });
    const report = game.reports.find((site) => site.at === mine);
    expect(report?.visit).toMatchObject({ stackId: stack.id, turn: 3 });
    const replacement = { ...game, stack: { ...home.stack, at: mine } };
    const revisit = reveal(replacement);
    expect(revisit.facts).toEqual([]);
    expect(
      revisit.state.reports.find((site) => site.at === mine)?.visit,
    ).toEqual(report?.visit);
  }
});

test("a unit ID cannot issue an order for the expedition", () => {
  const game = { ...home, stack: { ...home.stack, destination: tile(21, 16) } };
  for (const command of [
    { type: "move", stackId: vaelith.id, to: tile(14, 16) },
    { type: "continue", stackId: vaelith.id },
  ] as const) {
    const result = resolve(game, command);
    expect(result.error).toBeTruthy();
    expect(result.state).toBe(game);
    expect(result.facts).toEqual([]);
  }
});
