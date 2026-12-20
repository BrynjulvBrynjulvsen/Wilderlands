import { expect, test } from "vitest";
import { inspectDomain } from "../domain";
import { resolve, terrainCost, type Command } from "../movement";
import {
  reveal,
  landscape,
  snapshot,
  tile,
  valley,
  type Game,
} from "../valley";
import { previewClearing, previewDistrict } from "./placement";

const wood = tile(10, 14);
const farm = { type: "buildDistrict", at: wood, kind: "farm" } as const;
const forestry = { ...farm, kind: "forestry" } as const;
const clear = { type: "clearForest", at: wood } as const;
const end = { type: "end" } as const;
function issue(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  return result.state;
}

test("one order exposes the ground now and adds the district after the closing harvest", () => {
  const game = valley();
  const view = snapshot(game);
  expect(view.ground[wood]).toBe("Meadow");
  expect(terrainCost(view, wood)).toBe(15);
  expect(inspectDomain(view, wood)?.power.schools.Nature).toBe(2);
  expect(previewDistrict(view, wood, "farm")).toMatchObject({
    clearsForest: true,
    foodGain: 1,
    blocked: null,
  });
  const work = issue(game, farm);
  expect(work.city).toMatchObject({
    timber: 6,
    project: { kind: "farm", at: wood },
  });
  expect(work.city.districts).toHaveLength(2);
  expect(work.ground).toBe(game.ground);
  expect(work.woods.has(wood)).toBe(false);
  expect(game.woods.has(wood)).toBe(true);
  expect(terrainCost(snapshot(work), wood)).toBe(10);
  expect(inspectDomain(snapshot(work), wood)?.power.schools).toMatchObject({
    Life: 1,
    Nature: 0,
  });
  expect(resolve(work, clear).state).toBe(work);
  expect(resolve(work, { ...farm, at: tile(10, 15) }).error).toMatch(/Already/);
  const visiting = { ...work, stack: { ...work.stack, at: wood } };
  expect(
    resolve(visiting, {
      type: "ward",
      stackId: work.stack.id,
      at: wood,
      power: 1,
      revision: work.wardRevision,
    }).error,
  ).toMatch(/district/);
  const done = issue(work, end);
  expect(done.city).toMatchObject({ timber: 6, food: 2, project: null });
  expect(done.city.districts.at(-1)).toMatchObject({ kind: "farm", at: wood });
  expect(issue(done, end).city.food).toBe(5);
});

test("standalone clearing pays once and preserves roads and journeys", () => {
  const game = valley();
  const start = {
    ...game,
    roads: new Set([...game.roads, wood]),
    stack: { ...game.stack, destination: wood },
  };
  const cleared = issue(start, clear);
  expect(cleared.roads).toBe(start.roads);
  expect(cleared.stack).toBe(start.stack);
  expect(cleared.city.project).toBeNull();
  expect(cleared.city.timber).toBe(6);
  const next = issue(cleared, end);
  expect(resolve(next, clear).state).toBe(next);
  expect(issue(next, farm).city.districts).toHaveLength(3);
});

test("check control against standing forest and mask both layers outside explored land", () => {
  const game = valley();
  const border = tile(16, 16);
  const hidden = tile(0, 0);
  const woods = new Set([...game.woods, border, hidden]);
  const frontier = { ...game, ...landscape(game.ground, woods) };
  const view = snapshot(frontier);
  expect(view.woods.has(hidden)).toBe(false);
  expect(view.ground[hidden]).toBeNull();
  expect(previewClearing(view, hidden).blocked).toMatch(/Scout/);
  expect(inspectDomain(view, border)?.projection).toBe(2);
  for (const command of [clear, farm, forestry]) {
    const result = resolve(frontier, { ...command, at: border });
    expect(result.error).toMatch(/control/);
    expect(result.state).toBe(frontier);
  }
  const site = game.sites[0];
  const visited = reveal({
    ...game,
    stack: { ...game.stack, at: site.at },
  }).state;
  expect(resolve(visited, { ...clear, at: site.at }).error).toMatch(/occupies/);
});

test.each(["road first", "mill first"])(
  "managed stands recover automatically with %s",
  (order) => {
    let game = issue(valley(), { type: "buildRoad", at: tile(10, 15) });
    const road = { type: "buildRoad", at: wood } as const;
    if (order === "road first") game = issue(issue(game, end), road);
    game = issue(issue(game, end), forestry);
    expect(resolve(game, clear).state).toBe(game);
    game = issue(game, end);
    expect(game.city.timber).toBe(2);
    game = issue(game, { type: "construct", building: "lumberMill", at: wood });
    game = issue(game, end);
    if (order === "mill first") game = issue(game, road);
    expect(game.city.timber).toBe(2);
    game = issue(game, end);
    expect(game.city.timber).toBe(2);
    game = issue(game, end);
    expect(game.city.timber).toBe(6);
    expect(game.terrain[wood]).toBe("Forest");
    expect(game.roads.has(wood)).toBe(true);
    expect(game.city.districts.at(-1)?.buildings).toEqual(["lumberMill"]);
    expect(resolve(game, clear).state).toBe(game);
  },
);

test("canopy construction requires a local tradition and leaves the forest alive", () => {
  const game = valley();
  const homes = { ...farm, kind: "canopy" } as const;
  expect(resolve(game, homes).error).toMatch(/tradition/);
  const built = issue(
    { ...game, city: { ...game.city, traditions: ["canopy"] } },
    homes,
  );
  expect(built.woods).toBe(game.woods);
  expect(built.city.timber).toBe(0);
  expect(built.city.districts.at(-1)?.kind).toBe("canopy");
  expect(resolve(game, { ...forestry, at: tile(10, 15) }).error).toMatch(
    /standing forest/,
  );
});

test("a forest project opens at low density and cannot upgrade before completion", () => {
  const started = issue(valley(), farm);
  expect(resolve(started, { type: "upgradeDistrict", at: wood }).error).toMatch(
    /known/,
  );
  expect(started.city.project?.density).toBe("low");
  const completed = issue(started, end);
  expect(completed.city.districts.at(-1)).toMatchObject({
    at: wood,
    kind: "farm",
    density: "low",
  });
});
