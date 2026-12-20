import { expect, test } from "vitest";
import { resolve } from "../movement";
import { snapshot, tile, valley, type Game } from "../valley";
import {
  farmMarket,
  previewConstruction,
  previewDistrict,
  type District,
} from "./placement";
import {
  foodByDistrict,
  foodPerTurn,
  type Building,
  type Construct,
} from "./buildings";

const farm = tile(11, 15);
function order(at: number, building: Building): Construct {
  return { type: "construct", at, building };
}
function advance(game: Game) {
  return resolve(game, { type: "end" }).state;
}
function expectRejected(game: Game, command: Construct, reason: RegExp) {
  const result = resolve(game, command);
  expect(result.error).toMatch(reason);
  expect(result.state).toBe(game);
  expect(result.facts).toEqual([]);
}

test("build and improve share one turn allowance, preserve the journey and fill two permanent slots", () => {
  const game = valley();
  const traveling = {
    ...game,
    stack: { ...game.stack, destination: tile(19, 16) },
  };
  const start = resolve(traveling, {
    type: "buildDistrict",
    kind: "market",
    at: farmMarket,
  }).state;
  const hall = order(farmMarket, "marketHall");
  expectRejected(start, hall, /Already built/);
  const next = advance(start);
  expectRejected(next, order(farmMarket, "windmill"), /Incompatible/);
  const plan = previewConstruction(snapshot(next), {
    at: hall.at,
    kind: "farm",
    improvement: hall.building,
  });
  expect(plan.gains).toHaveLength(2);
  expect(plan.foodGain).toBe(2);
  expect(next.city.districts.at(-1)?.buildings).toEqual([]);
  const built = resolve(next, hall);
  expect(built.facts).toEqual([
    { type: "constructed", at: farmMarket, building: "marketHall" },
  ]);
  expect(built.state.stack).toBe(next.stack);
  expect(built.state.city.districts).toEqual(plan.after?.districts);
  expect(
    resolve(built.state, {
      type: "buildDistrict",
      kind: "farm",
      at: tile(10, 15),
    }).error,
  ).toMatch(/Already built/);
  const third = advance(built.state);
  expect(third.city.food).toBe(10);
  expectRejected(third, hall, /Already built here/);
  const upgraded = resolve(third, { type: "upgradeDistrict", at: farmMarket });
  expect(upgraded.error).toBeUndefined();
  const complete = resolve(
    advance(upgraded.state),
    order(farmMarket, "warehouse"),
  ).state;
  expect(foodPerTurn(snapshot(complete))).toBe(8);
  const fifth = advance(complete);
  expect(fifth.city.food).toBe(24);
  expectRejected(fifth, order(farmMarket, "well"), /full/);
});

test("a new market activates existing granaries and its preview includes both benefits", () => {
  const game = valley();
  const granary = resolve(game, order(farm, "granary")).state;
  expect(foodPerTurn(snapshot(granary))).toBe(2);
  const next = advance(granary);
  const preview = previewDistrict(snapshot(next), farmMarket);
  expect(preview.foodGain).toBe(4);
  expect(preview.gains).toContainEqual({ at: farm, amount: 3 });
  const market = resolve(next, {
    type: "buildDistrict",
    kind: "market",
    at: farmMarket,
  }).state;
  expect(foodPerTurn(snapshot(market))).toBe(6);
});

test("multiple wells, mills and halls each serve a farm once across shared edges", () => {
  const districts: District[] = [
    { at: farm, kind: "farm", buildings: [] },
    { at: tile(11, 14), kind: "market", buildings: ["well", "marketHall"] },
    { at: tile(12, 14), kind: "market", buildings: ["well", "marketHall"] },
    { at: tile(12, 16), kind: "farm", buildings: ["windmill"] },
    { at: tile(11, 16), kind: "farm", buildings: ["windmill"] },
  ];
  const income = foodByDistrict({
    city: { ...valley().city, districts },
    roads: new Set(),
  });
  expect(income.get(farm)).toBe(5);
  const view = snapshot(valley());
  const city = { ...view.city, districts };
  expect(
    previewConstruction(
      { ...view, city },
      { at: farm, kind: "farm", improvement: "well" },
    ).foodGain,
  ).toBe(2);
  const isolated = {
    ...view,
    city: { ...city, districts: districts.slice(0, 3) },
  };
  expect(
    previewConstruction(isolated, {
      at: farm,
      kind: "farm",
      improvement: "well",
    }).foodGain,
  ).toBe(0);
});

test("reject unknown, uncontrolled, incompatible or occupied construction sites", () => {
  const game = valley();
  expectRejected(game, order(tile(0, 0), "well"), /known/);
  expectRejected(game, order(farm, "marketHall"), /Incompatible/);
  expectRejected(
    { ...game, stack: { ...game.stack, at: farm } },
    order(farm, "well"),
    /camped/,
  );
  const outside = tile(16, 15);
  const remote = {
    ...game,
    city: {
      ...game.city,
      districts: [{ kind: "farm" as const, at: outside, buildings: [] }],
    },
  };
  expectRejected(remote, order(outside, "well"), /control/);
});

test("a warehouse cannot profit from an undiscovered road", () => {
  const game = valley();
  const at = tile(16, 15);
  const city = {
    ...game.city,
    districts: [
      { kind: "market" as const, at, buildings: ["warehouse" as const] },
    ],
  };
  const road = at + 1;
  const explored = new Set(game.explored);
  explored.delete(road);
  const hidden = { ...game, city, roads: new Set([road]), explored };
  expect(foodPerTurn(snapshot(hidden))).toBe(0);
  expect(advance(hidden).city.food).toBe(0);
  expect(
    foodPerTurn(
      snapshot({ ...hidden, explored: new Set([...explored, road]) }),
    ),
  ).toBe(2);
});
