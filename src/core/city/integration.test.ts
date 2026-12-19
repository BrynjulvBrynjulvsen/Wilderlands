import { expect, test } from "vitest";
import { resolve } from "../movement";
import { tile, valley } from "../valley";
import { farmMarket, riverMarket } from "./placement";

const market = {
  type: "buildDistrict",
  kind: "market",
  at: farmMarket,
} as const;

test("a market preserves the journey and earns its first food at turn end", () => {
  const game = valley();
  const stack = { ...game.stack, destination: tile(21, 16) };
  const built = resolve({ ...game, stack }, market);
  expect(built.facts).toEqual([
    { type: "districtBuilt", at: farmMarket, kind: "market" },
  ]);
  expect(built.state.stack).toBe(stack);
  expect(built.state.city.food).toBe(0);
  expect(game.city.districts).toHaveLength(2);
  const repeated = resolve(built.state, { ...market, at: riverMarket });
  expect(repeated.error).toMatch(/Already built/);
  expect(repeated.state).toBe(built.state);
  const next = resolve(built.state, { type: "end" }).state;
  expect(next.city.food).toBe(4);
  const expanded = resolve(next, {
    ...market,
    kind: "farm",
    at: tile(13, 15),
  }).state;
  expect(resolve(expanded, { type: "end" }).state.city.food).toBe(10);
});

test("construction respects fog and keeps wardstones off completed districts", () => {
  const game = valley();
  const hidden = resolve(game, { ...market, at: tile(0, 0) });
  expect(hidden.error).toMatch(/Scout/);
  expect(hidden.state).toBe(game);
  const built = resolve(game, market).state;
  const arrived = { ...built, stack: { ...built.stack, at: farmMarket } };
  const tower = resolve(arrived, {
    type: "ward",
    at: farmMarket,
    stackId: arrived.stack.id,
    revision: arrived.wardRevision,
    power: 1,
  });
  expect(tower.error).toMatch(/district/);
  expect(tower.state).toBe(arrived);
});
