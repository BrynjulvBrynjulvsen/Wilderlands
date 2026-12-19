import { expect, test } from "vitest";
import { knowledgeReturn } from "./knowledgeReturn";
import { previewRoute, resolve, type Command } from "./movement";
import { reveal, snapshot, tile, valley, type Game, type View } from "./valley";

const vesper = tile(24, 10);
const stackId = valley().stack.id;

function report(view: View) {
  return view.reports.find((site) => site.at === vesper);
}

function inspect(view: View) {
  return knowledgeReturn(view, report(view));
}

function issue(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  return result.state;
}

test("neither sight nor route previews reveal a private finding", () => {
  const game = valley();
  expect(inspect(snapshot(game))).toBeNull();
  expect(inspect(snapshot({ ...game, sites: [] }))).toBeNull();

  for (const finding of ["first secret", "another secret"]) {
    const nearby = reveal({
      ...game,
      stack: { ...game.stack, at: vesper - 1 },
      sites: game.sites.map((site) => ({ ...site, finding })),
    }).state;
    const view = snapshot(nearby);
    expect(report(view)).toBeDefined();
    expect(previewRoute(view, vesper)).not.toBeNull();
    expect(inspect(view)).toBeNull();
  }
});

test("crossing Vesper investigates once, after stepping onto the tile", () => {
  const game = valley();
  const nearby = reveal({
    ...game,
    stack: { ...game.stack, at: vesper - 1 },
  }).state;
  const crossing = resolve(nearby, { type: "move", stackId, to: vesper + 1 });
  expect(crossing.state.stack.at).toBe(vesper + 1);
  expect(
    crossing.facts.filter(
      (fact) => fact.type === "walk" || fact.type === "investigated",
    ),
  ).toEqual([
    { type: "walk", stackId, from: vesper - 1, to: vesper },
    { type: "investigated", stackId, siteId: "vesper" },
    { type: "walk", stackId, from: vesper, to: vesper + 1 },
  ]);
  const first = snapshot(crossing.state);
  expect(inspect(first)).toBe("away");
  const next = issue(crossing.state, { type: "end" });
  const revisit = resolve(next, { type: "move", stackId, to: vesper });
  expect(revisit.state.stack.at).toBe(vesper);
  expect(revisit.facts.some((fact) => fact.type === "investigated")).toBe(
    false,
  );
  expect(report(snapshot(revisit.state))?.visit).toEqual(report(first)?.visit);
});

test("only the visitor ending a move at Highkeep has the copy there", () => {
  let game = valley();
  function continueNextTurn() {
    game = issue(game, { type: "end" });
    game = issue(game, { type: "continue", stackId });
  }
  game = issue(game, { type: "move", stackId, to: vesper });
  for (let turn = 2; turn <= 5; turn++) continueNextTurn();
  expect(game.stack.at).toBe(vesper);
  expect(inspect(snapshot(game))).toBe("away");

  game = issue(game, { type: "move", stackId, to: game.fortress });
  expect(game.stack.destination).toBe(game.fortress);
  for (let turn = 6; turn <= 10; turn++) {
    expect(inspect(snapshot(game))).toBe("away");
    continueNextTurn();
  }
  const home = snapshot(game);
  expect(home.visible.has(vesper)).toBe(false);
  expect(report(home)!.lastSeenTurn).toBeLessThan(home.turn);
  const before = structuredClone(home);
  expect(inspect(home)).toBe("atHome");
  expect(inspect(home)).toBe("atHome");
  expect(home).toEqual(before);
  expect(inspect({ ...home, stack: { ...home.stack, id: "other" } })).toBe(
    "away",
  );

  game = issue({ ...game, sites: [] }, { type: "end" });
  expect(report(snapshot(game))).toEqual(report(home));
  expect(inspect(snapshot(game))).toBe("atHome");
  game = issue(game, { type: "move", stackId, to: game.fortress + 1 });
  expect(inspect(snapshot(game))).toBe("away");
  const crossing = resolve(game, {
    type: "move",
    stackId,
    to: game.fortress - 1,
  });
  expect(crossing.facts).toContainEqual({
    type: "walk",
    stackId,
    from: game.fortress + 1,
    to: game.fortress,
  });
  expect(crossing.state.stack.at).toBe(game.fortress - 1);
  expect(inspect(snapshot(crossing.state))).toBe("away");
});
