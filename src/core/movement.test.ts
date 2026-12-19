import { test, expect } from "vitest";
import { valley, snapshot, tile, type Terrain } from "./valley";
import { cost, previewRoute, resolve } from "./movement";
import { createSession } from "../session/session";
const start = valley(),
  hero = start.hero;
const east = tile(14, 16),
  south = tile(13, 17),
  southeast = tile(14, 17);

test("entry price and diagonal multiplier", () => {
  for (const [ground, straight, diagonal] of [
    ["Meadow", 10, 14],
    ["Forest", 15, 21],
    ["Ridge", 20, 28],
    ["Peak", Infinity, Infinity],
    ["River", Infinity, Infinity],
  ] as const) {
    const terrain = [...start.terrain];
    terrain[east] = terrain[southeast] = ground;
    const view = snapshot({ ...start, terrain });
    expect(cost(view, { from: hero, to: east })).toBe(straight);
    terrain[east] = "Meadow";
    expect(
      cost(snapshot({ ...start, terrain }), { from: hero, to: southeast }),
    ).toBe(diagonal);
  }
});

test("one or two blocked flanks prevent diagonal steps and edges never wrap", () => {
  const terrain = [...start.terrain];
  terrain[east] = "Peak";
  expect(
    cost(snapshot({ ...start, terrain }), { from: hero, to: southeast }),
  ).toBe(Infinity);
  terrain[south] = "River";
  expect(
    cost(snapshot({ ...start, terrain }), { from: hero, to: southeast }),
  ).toBe(Infinity);
  expect(cost(snapshot(start), { from: 31, to: 32 })).toBe(Infinity);
});

test("invalid commands preserve state and emit no facts", () => {
  for (const to of [-1, 1024, 1.5, hero, tile(18, 14), tile(8, 16)]) {
    const result = resolve(start, { type: "move", to });
    expect(result.state).toBe(start);
    expect(result.facts).toEqual([]);
    expect(result.error).toBeTruthy();
  }
  expect(resolve(start, { type: "continue" }).state).toBe(start);
});

test("preview matches the deterministic walk across a turn boundary", () => {
  const to = hero + 5;
  const preview = previewRoute(snapshot(start), to)!;
  expect(preview.arrival).toBe(2);
  expect(preview.estimated).toBe(false);
  const run = () => resolve(start, { type: "move", to });
  const first = run();
  expect(first).toEqual(run());
  expect(first.state).toMatchObject({
    hero: hero + 4,
    points: 0,
    destination: to,
  });
  const next = resolve(first.state, { type: "end" }).state;
  expect(next).toMatchObject({ hero: hero + 4, points: 40, destination: to });
  const last = resolve(next, { type: "continue" });
  expect(last.state).toMatchObject({
    hero: to,
    points: 20,
    destination: null,
    turn: 2,
  });
  expect(
    [...first.facts, ...last.facts]
      .filter((fact) => fact.type === "walk")
      .map((fact) => fact.to),
  ).toEqual(preview.steps.map((step) => step.at));
});

test("unknown peaks cannot affect previews and cannot be entered after discovery", () => {
  const terrain = Array<Terrain>(1024).fill("Meadow");
  const to = hero + 8;
  const route = previewRoute(snapshot({ ...start, terrain }), to);
  expect(route?.estimated).toBe(true);
  terrain[to] = "Peak";
  const hidden = { ...start, terrain };
  expect(previewRoute(snapshot(hidden), to)).toEqual(route);
  const result = resolve(hidden, { type: "move", to });
  expect(result.state.hero).toBe(hero + 4);
  expect(result.state.destination).toBeNull();
  expect(snapshot(result.state).terrain[to]).toBe("Peak");
});

test("a new turn discards spare points when a step is unaffordable", () => {
  const game = { ...start, points: 9 };
  const planned = resolve(game, { type: "move", to: east }).state;
  expect(planned.hero).toBe(hero);
  const nextTurn = resolve(planned, { type: "end" }).state;
  const resumed = resolve(nextTurn, { type: "continue" });
  expect(resumed.state.points).toBe(30);
});

test("nested commands wait for current notification", () => {
  const session = createSession();
  const turns: number[] = [];
  session.dispatch({ type: "end" }, () => {
    turns.push(session.view().turn);
    if (turns.length === 1)
      session.dispatch({ type: "end" }, () => turns.push(session.view().turn));
    turns.push(session.view().turn);
  });
  expect(turns).toEqual([2, 2, 3]);
});

test("equally good detours around a peak prefer north over south", () => {
  const terrain = Array<Terrain>(start.terrain.length).fill("Meadow");
  terrain[tile(14, 16)] = "Peak";
  const view = snapshot({ ...start, hero: tile(13, 16), terrain });
  const route = previewRoute(view, tile(15, 16));
  expect(route?.steps.map((step) => step.at)).toEqual([
    tile(13, 15),
    tile(14, 15),
    tile(15, 15),
    tile(15, 16),
  ]);
});
