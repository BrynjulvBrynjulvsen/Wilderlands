import { foodPerTurn } from "./buildings";
import { expect, test } from "vitest";
import { snapshot, tile, valley } from "../valley";
import {
  starterCity,
  buildDistrict,
  farmMarket,
  previewDistrict,
  riverMarket,
} from "./placement";

test("shared edges, not diagonals, determine the benefit and dock trade-off", () => {
  const view = { ...snapshot(valley()), city: starterCity() };
  expect(previewDistrict(view, farmMarket)).toMatchObject({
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
  const view = { ...snapshot(valley()), city: starterCity() };
  for (const [at, reason] of [
    [view.fortress, "Highkeep"],
    [view.stack.at, "expedition"],
    [tile(10, 14), "Forest"],
    [tile(11, 15), "farm"],
    [tile(11, 16), "wagons"],
    [tile(8, 15), "River"],
    [tile(0, 0), "Scout"],
    [-1, "Outside"],
  ] as const) {
    const plan = previewDistrict(view, at);
    expect(plan.blocked).toContain(reason);
    expect(
      buildDistrict(view, { type: "buildDistrict", kind: "farm", at }),
    ).toBe(plan.blocked);
    expect(plan.farms).toEqual([]);
    expect(plan.rivers).toEqual([]);
  }
});

test("unseen ground, minerals and guards cannot change even frontier previews", () => {
  const game = valley();
  const known = { ...snapshot(game), city: starterCity() };
  const changed = {
    ...snapshot({
      ...game,
      sites: [],
      roads: new Set([...game.roads, tile(0, 0)]),
      terrain: game.terrain.map((ground, at) =>
        game.explored.has(at) ? ground : "River",
      ),
    }),
    city: starterCity(),
  };
  const plans = known.terrain.map((_, at) => previewDistrict(known, at));
  expect(plans.some((plan) => plan.unknownEdges > 0)).toBe(true);
  expect(changed.terrain.map((_, at) => previewDistrict(changed, at))).toEqual(
    plans,
  );
});

test("remembered evidence is explicit and unexplored edges remain uncertain", () => {
  const view = { ...snapshot(valley()), city: starterCity() };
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
  const view = { ...snapshot(valley()), city: starterCity() };
  const terrain = view.terrain.slice();
  const at = tile(31, 16);
  terrain[at] = "Meadow";
  terrain[at + 1] = "River";
  expect(previewDistrict({ ...view, terrain }, at)).toMatchObject({
    rivers: [],
    unknownEdges: 3,
  });
});

test("one permanent district per turn and only one bonus per farm", () => {
  const view = { ...snapshot(valley()), city: starterCity() };
  expect(foodPerTurn(view)).toBe(2);
  const market = buildDistrict(view, {
    type: "buildDistrict",
    kind: "market",
    at: farmMarket,
  });
  if (typeof market === "string") throw Error(market);
  expect(foodPerTurn({ ...view, city: market })).toBe(4);
  expect(market.food).toBe(0);
  const built = { ...view, city: market };
  const farm = {
    type: "buildDistrict",
    kind: "farm",
    at: tile(13, 15),
  } as const;
  expect(previewDistrict(built, farm.at, farm.kind)).toMatchObject({
    blocked: null,
    foodGain: 2,
  });
  expect(buildDistrict(built, farm)).toContain("Already built");
  const next = { ...built, turn: 2 };
  expect(buildDistrict(next, { ...farm, at: farmMarket })).toContain(
    "market occupies",
  );
  expect(previewDistrict(next, tile(10, 15))).toMatchObject({
    foodGain: 0,
    servedFarms: [tile(11, 15)],
  });
  const expanded = buildDistrict(next, farm);
  if (typeof expanded === "string") throw Error(expanded);
  expect(foodPerTurn({ ...view, city: expanded })).toBe(6);
  expect(view.city.districts).toHaveLength(2);
});

test("a known meadow outside control can only be previewed", () => {
  const view = { ...snapshot(valley()), city: starterCity() };
  const at = tile(16, 15);
  expect(previewDistrict(view, at, "farm")).toMatchObject({
    blocked: null,
    foodGain: 1,
  });
  expect(
    buildDistrict(view, { type: "buildDistrict", kind: "farm", at }),
  ).toContain("control");
});

test("a wardstone or reported site reserves the meadow", () => {
  const game = valley();
  const view = { ...snapshot(game), city: starterCity() };
  const command = {
    type: "buildDistrict",
    at: farmMarket,
    kind: "market",
  } as const;
  const stone = {
    at: farmMarket,
    power: 0,
    influence: 0,
    status: "disabled",
  } as const;
  expect(buildDistrict({ ...view, wardstones: [stone] }, command)).toContain(
    "wardstone",
  );
  const mine = game.sites.find((site) => site.kind === "mine")!;
  const report = {
    ...mine,
    at: farmMarket,
    discoveredTurn: 1,
    lastSeenTurn: 1,
  };
  expect(buildDistrict({ ...view, reports: [report] }, command)).toContain(
    mine.name,
  );
});
