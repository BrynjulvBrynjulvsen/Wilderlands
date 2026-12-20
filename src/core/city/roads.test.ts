import { expect, test } from "vitest";
import { tile, snapshot, valley } from "../valley";
import { resolve, terrainCost } from "../movement";
import { previewRoad, previewDistrict } from "./placement";
import { foodPerTurn } from "./buildings";

const starterFarm = tile(11, 15);
const extension = { type: "buildRoad", at: starterFarm } as const;

test("a road extends through a farm without spending a slot or changing travel orders", () => {
  const game = valley();
  const stack = { ...game.stack, destination: tile(21, 16) };
  const before = { ...game, stack };
  const preview = previewRoad(snapshot(before), starterFarm);
  expect(preview.afterRoads?.has(starterFarm)).toBe(true);
  expect(game.roads.has(starterFarm)).toBe(false);
  const built = resolve(before, extension);
  expect(built.facts).toEqual([{ type: "roadBuilt", at: starterFarm }]);
  expect(built.state.city.districts).toBe(game.city.districts);
  expect(built.state.stack).toBe(stack);
  expect(built.state.roads).toEqual(preview.afterRoads);
  expect(terrainCost(snapshot(built.state), starterFarm)).toBe(
    terrainCost(snapshot(before), starterFarm),
  );
  const improvement = {
    type: "construct",
    at: starterFarm,
    building: "well",
  } as const;
  expect(resolve(built.state, improvement).error).toContain("Already built");
  expect(
    resolve(built.state, { type: "buildRoad", at: tile(10, 15) }).error,
  ).toContain("Already built");
  const next = resolve(built.state, { type: "end" }).state;
  expect(resolve(next, extension).state).toBe(next);
  expect(resolve(next, improvement).error).toBeUndefined();
});

test("warehouses earn their road bonus on the same tile only once", () => {
  const at = tile(11, 16);
  const game = { ...valley(), roads: new Set<number>() };
  const market = resolve(game, {
    type: "buildDistrict",
    kind: "market",
    at,
  }).state;
  const warehouse = resolve(resolve(market, { type: "end" }).state, {
    type: "construct",
    building: "warehouse",
    at,
  }).state;
  const before = resolve(warehouse, { type: "end" }).state;
  const plan = previewRoad(snapshot(before), at);
  expect(plan.foodGain).toBe(2);
  const built = resolve(before, { type: "buildRoad", at }).state;
  expect(foodPerTurn(snapshot(built))).toBe(foodPerTurn(snapshot(before)) + 2);
  const next = resolve(built, { type: "end" }).state;
  expect(previewRoad(snapshot(next), at + 1).foodGain).toBe(0);
  const expanded = resolve(next, { type: "upgradeDistrict", at });
  expect(expanded.error).toBeUndefined();
  const following = resolve(expanded.state, { type: "end" }).state;
  expect(
    resolve(following, {
      type: "construct",
      at,
      building: "marketHall",
    }).state.city.districts.at(-1)?.buildings,
  ).toEqual(["warehouse", "marketHall"]);
});

test("only known connected meadow qualifies and hidden roads survive building", () => {
  const game = valley();
  const hidden = tile(0, 0);
  const withHidden = { ...game, roads: new Set([...game.roads, hidden]) };
  expect(previewRoad(snapshot(withHidden), starterFarm)).toEqual(
    previewRoad(snapshot(game), starterFarm),
  );
  expect(resolve(withHidden, extension).state.roads.has(hidden)).toBe(true);
  for (const at of [
    hidden,
    tile(10, 14),
    tile(9, 14),
    game.stack.at,
    game.fortress,
    tile(11, 16),
    -1,
  ]) {
    const result = resolve(game, { type: "buildRoad", at });
    expect(result.state).toBe(game);
    expect(result.error).toBeTruthy();
  }
  const remote = tile(16, 15);
  const beyond = { ...game, roads: new Set([...game.roads, remote - 1]) };
  expect(resolve(beyond, { type: "buildRoad", at: remote }).error).toContain(
    "control",
  );
  const road = tile(11, 16);
  for (const kind of ["farm", "market"] as const) {
    expect(previewDistrict(snapshot(game), road, kind).blocked).toBeNull();
    const placed = resolve(game, {
      type: "buildDistrict",
      kind,
      at: road,
    }).state;
    expect(placed.roads).toBe(game.roads);
    expect(placed.city.districts.at(-1)).toEqual({
      kind,
      at: road,
      density: "low",
      buildings: [],
    });
  }
});
