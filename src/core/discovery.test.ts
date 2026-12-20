import { expect, test } from "vitest";
import { previewRoute, resolve, type Command, type Fact } from "./movement";
import { reveal, snapshot, tile, valley } from "./valley";

const stackId = valley().stack.id;
const mine = tile(21, 16);
const lair = tile(19, 20);
const observatory = tile(24, 10);

test("unseen landmarks cannot affect the view or travel estimates", () => {
  const game = valley();
  const view = snapshot(game);
  expect(view.reports).toEqual([]);
  expect(view).not.toHaveProperty("sites");
  expect(view).toEqual(snapshot({ ...game, sites: [] }));
  const hiddenLair = previewRoute(view, lair);
  expect(hiddenLair?.warning).toBeNull();
  expect(hiddenLair).toEqual(
    previewRoute(snapshot({ ...game, sites: [] }), lair),
  );
  expect(previewRoute(view, mine)).toEqual(
    previewRoute(snapshot({ ...game, sites: [] }), mine),
  );
});

test("movement records sightings after the revealing step, without visit findings", () => {
  const { state, facts } = resolve(valley(), {
    type: "move",
    stackId,
    to: mine,
  });
  expect(facts.slice(0, 4)).toEqual([
    { type: "planned", stackId, to: mine },
    { type: "walk", stackId, from: tile(13, 16), to: tile(14, 16) },
    { type: "discovered", siteId: "ironfall" },
    { type: "discovered", siteId: "thornmaw" },
  ]);
  const reports = snapshot(state).reports;
  expect(reports.map((report) => report.at)).toEqual([mine, lair, tile(18, 9)]);
  for (const report of reports) {
    expect(report.visit).toBeUndefined();
    expect(report).not.toHaveProperty("finding");
  }
  expect(state.stack.destination).toBe(mine);
});

test("a round trip preserves each first investigation and its turn", () => {
  let game = valley();
  const facts: Fact[] = [];
  function issue(command: Command) {
    const result = resolve(game, command);
    expect(result.error).toBeUndefined();
    game = result.state;
    facts.push(...result.facts);
  }
  function travelTo(to: number) {
    issue({ type: "move", stackId, to });
    while (game.stack.at !== to) {
      expect(game.turn).toBeLessThan(20);
      if (game.encounter) {
        issue({ type: "engage", stackId, encounterId: game.encounter.id });
        continue;
      }
      issue({ type: "end" });
      issue({ type: "continue", stackId });
    }
  }
  for (const target of [mine, lair, observatory, game.fortress])
    travelTo(target);
  const home = snapshot(game);
  expect(home.reports.map((report) => [report.id, report.visit?.turn])).toEqual(
    [
      ["ironfall", 3],
      ["thornmaw", 5],
      ["amberheart", undefined],
      ["vesper", 8],
    ],
  );
  expect(home.visible.has(observatory)).toBe(false);
  const vesper = home.reports.find((report) => report.at === observatory)!;
  expect(vesper.visit?.finding).toContain("star seals");
  expect(vesper.lastSeenTurn).toBeLessThan(home.turn);
  travelTo(mine);
  expect(snapshot(game).reports[0].visit).toEqual(home.reports[0].visit);
  expect(facts.filter((fact) => fact.type === "discovered")).toHaveLength(4);
  expect(facts.filter((fact) => fact.type === "investigated")).toHaveLength(3);
});

test("a changed lair refreshes only when seen again", () => {
  const start = valley();
  const nearby = reveal({
    ...start,
    stack: { ...start.stack, at: tile(18, 20) },
  }).state;
  const distant = {
    ...nearby,
    stack: start.stack,
    sites: nearby.sites.map((site) =>
      site.kind === "lair" ? { ...site, occupation: "empty" as const } : site,
    ),
  };
  const away = resolve(distant, { type: "end" }).state;
  expect(previewRoute(snapshot(away), lair)?.warning?.report).toMatchObject({
    occupation: "occupied",
    lastSeenTurn: 1,
  });
  expect(
    snapshot(away).reports.find((report) => report.at === lair),
  ).toMatchObject({ occupation: "occupied", lastSeenTurn: 1 });
  const returned = reveal({ ...away, stack: nearby.stack });
  expect(previewRoute(snapshot(returned.state), lair)?.warning).toBeNull();
  expect(
    snapshot(returned.state).reports.find((report) => report.at === lair),
  ).toMatchObject({ occupation: "empty", lastSeenTurn: 2, discoveredTurn: 1 });
  expect(returned.facts).toEqual([]);
});

test("walking through a landmark records a visit even when the hero finishes elsewhere", () => {
  const start = valley();
  const approach = reveal({
    ...start,
    stack: { ...start.stack, at: tile(20, 16) },
  }).state;
  const { state, facts } = resolve(approach, {
    type: "move",
    stackId,
    to: tile(22, 16),
  });
  expect(state.stack.at).toBe(tile(22, 16));
  expect(facts).toContainEqual({
    type: "investigated",
    siteId: "ironfall",
    stackId,
  });
});
