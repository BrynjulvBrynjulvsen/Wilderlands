import { expect, test } from "vitest";
import { snapshot, tile, valley } from "../valley";
import { farmMarket, previewDistrict, riverMarket } from "./placement";

test("shared edges, not diagonals, determine the benefit and dock trade-off", () => {
  const view = snapshot(valley());
  expect(previewDistrict(view, farmMarket)).toEqual({
    at: farmMarket,
    blocked: null,
    farms: [tile(12, 14), tile(11, 15)],
    rivers: [],
    remembered: [],
    unknownEdges: 0,
  });
  expect(previewDistrict(view, riverMarket)).toMatchObject({
    blocked: null,
    farms: [],
    rivers: [tile(8, 15)],
  });
  expect(previewDistrict(view, tile(10, 15)).farms).toEqual([tile(11, 15)]);
  expect(previewDistrict(view, tile(13, 15)).farms).toEqual([]);
});

test("obstructions suppress even nearby gains", () => {
  const view = snapshot(valley());
  for (const [at, reason] of [
    [view.fortress, "Highkeep"],
    [view.stack.at, "expedition"],
    [tile(10, 14), "Forest"],
    [tile(11, 15), "farm"],
    [tile(11, 16), "road"],
    [tile(8, 15), "River"],
    [tile(0, 0), "Scout"],
    [-1, "Outside"],
  ] as const) {
    const plan = previewDistrict(view, at);
    expect(plan.blocked).toContain(reason);
    expect(plan.farms).toEqual([]);
    expect(plan.rivers).toEqual([]);
  }
});

test("unseen ground, minerals and guards cannot change even frontier previews", () => {
  const game = valley();
  const known = snapshot(game);
  const changed = snapshot({
    ...game,
    sites: [],
    roads: new Set([...game.roads, tile(0, 0)]),
    terrain: game.terrain.map((ground, at) =>
      game.explored.has(at) ? ground : "River",
    ),
  });
  const plans = known.terrain.map((_, at) => previewDistrict(known, at));
  expect(plans.some((plan) => plan.unknownEdges > 0)).toBe(true);
  expect(changed.terrain.map((_, at) => previewDistrict(changed, at))).toEqual(
    plans,
  );
});

test("remembered evidence is explicit and unexplored edges remain uncertain", () => {
  const view = snapshot(valley());
  const hidden = tile(11, 15);
  const remembered = tile(12, 14);
  const terrain = view.terrain.slice();
  terrain[hidden] = null;
  const visible = new Set(view.visible);
  visible.delete(hidden);
  visible.delete(remembered);
  visible.delete(farmMarket);
  expect(
    previewDistrict({ ...view, visible, terrain }, farmMarket),
  ).toMatchObject({
    farms: [remembered],
    remembered: [farmMarket, remembered],
    unknownEdges: 1,
  });
});

test("the east edge never wraps across the valley", () => {
  const view = snapshot(valley());
  const terrain = view.terrain.slice();
  const at = tile(31, 16);
  terrain[at] = "Meadow";
  terrain[at + 1] = "River";
  expect(previewDistrict({ ...view, terrain }, at)).toMatchObject({
    rivers: [],
    unknownEdges: 3,
  });
});
