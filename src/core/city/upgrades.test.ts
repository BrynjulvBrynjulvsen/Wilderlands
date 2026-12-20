import { expect, test } from "vitest";
import { resolve } from "../movement";
import { snapshot, tile, valley, type Game } from "../valley";
import { previewConstruction, previewDistrict, farmMarket } from "./placement";
import { buildingSlots } from "./density";
import { foodPerTurn } from "./buildings";

function endTurn(game: Game) {
  return resolve(game, { type: "end" }).state;
}

function expectBlocked(game: Game, at: number, reason: RegExp) {
  const result = resolve(game, { type: "upgradeDistrict", at });
  expect(result.error).toMatch(reason);
  expect(result.state).toBe(game);
  expect(result.facts).toEqual([]);
}

test("neither a placement order nor an advanced housing kind can skip a tier", () => {
  const game = valley();
  for (const district of game.city.districts)
    expect(buildingSlots(district)).toBe(1);
  for (const kind of ["terraces", "tenements"] as const) {
    const preview = previewDistrict(snapshot(game), farmMarket, kind);
    expect(preview.blocked).toMatch(/cottages/);
    expect(
      resolve(game, { type: "buildDistrict", kind, at: farmMarket }).state,
    ).toBe(game);
  }
  const staleOrder = {
    type: "buildDistrict",
    kind: "industry",
    at: farmMarket,
    density: "dense",
  } as const;
  expect(resolve(game, staleOrder).error).toMatch(/low density/);
});

test("an upgrade adds exactly one slot, retaining a full market, its road and the journey", () => {
  const game = valley();
  const at = tile(11, 16);
  const traveling = {
    ...game,
    stack: { ...game.stack, destination: tile(19, 16) },
  };
  const placed = resolve(traveling, {
    type: "buildDistrict",
    kind: "market",
    at,
  }).state;
  expectBlocked(placed, at, /Already built/);
  let current = endTurn(placed);
  const choices = ["warehouse", "marketHall", "well"] as const;
  for (const [index, building] of choices.entries()) {
    const built = resolve(current, { type: "construct", at, building });
    expect(built.error).toBeUndefined();
    current = endTurn(built.state);
    const preview = previewConstruction(snapshot(current), {
      kind: "farm",
      at,
      improvement: "upgrade",
    });
    expect(preview.existing?.buildings).toEqual(choices.slice(0, index + 1));
    if (index === 2) {
      expect(preview.after).toBeUndefined();
      expectBlocked(current, at, /maximum/);
      break;
    }
    const upgraded = resolve(current, { type: "upgradeDistrict", at });
    expect(upgraded.error).toBeUndefined();
    expect(upgraded.facts).toEqual([
      {
        type: "districtUpgraded",
        at,
        kind: "market",
        density: index === 0 ? "medium" : "dense",
      },
    ]);
    expect(upgraded.state.city.districts).toEqual(preview.after?.districts);
    expect(upgraded.state.stack).toBe(current.stack);
    expect(upgraded.state.roads).toBe(current.roads);
    expect(foodPerTurn(snapshot(upgraded.state))).toBe(
      foodPerTurn(snapshot(current)),
    );
    expectBlocked(upgraded.state, at, /Already built/);
    expect(
      resolve(upgraded.state, {
        type: "construct",
        at,
        building: choices[index + 1],
      }).error,
    ).toMatch(/Already built/);
    current = endTurn(upgraded.state);
  }
});

test("a managed stand keeps its recovery clock when upgraded", () => {
  const at = tile(10, 14);
  const stand = resolve(valley(), {
    type: "buildDistrict",
    kind: "forestry",
    at,
  }).state;
  const harvested = endTurn(stand);
  const upgraded = resolve(harvested, { type: "upgradeDistrict", at });
  expect(upgraded.state.city.districts.at(-1)).toMatchObject({
    density: "medium",
    harvestTurn: 4,
  });
  expect(upgraded.state.woods).toBe(stand.woods);
  expect(endTurn(upgraded.state).city.timber).toBe(2);
});

test("upgrades require a known, controlled district without a visiting expedition", () => {
  const game = valley();
  const farm = game.city.districts[0];
  expectBlocked(game, farmMarket, /known/);
  expectBlocked(
    { ...game, stack: { ...game.stack, at: farm.at } },
    farm.at,
    /camped/,
  );
  const explored = new Set(game.explored);
  explored.delete(farm.at);
  expectBlocked({ ...game, explored }, farm.at, /known/);
  const remote = tile(16, 15);
  expectBlocked(
    { ...game, city: { ...game.city, districts: [{ ...farm, at: remote }] } },
    remote,
    /control/,
  );
});
