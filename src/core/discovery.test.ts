import { expect, test } from "vitest";
import { previewRoute, resolve, type Command, type Fact } from "./movement";
import { reveal, snapshot, tile, valley } from "./valley";

const mine = tile(21, 16);
const lair = tile(19, 20);
const observatory = tile(24, 10);

test("unseen landmarks cannot affect the view or travel estimates", () => {
  const game = valley();
  const view = snapshot(game);
  expect(view.reports).toEqual([]);
  expect(view).not.toHaveProperty("sites");
  expect(view).toEqual(snapshot({ ...game, sites: [] }));
  expect(previewRoute(view, mine)).toEqual(
    previewRoute(snapshot({ ...game, sites: [] }), mine),
  );
});

test("movement records sightings after the revealing step, without visit findings", () => {
  const { state, facts } = resolve(valley(), { type: "move", to: mine });
  expect(facts.slice(0, 4)).toEqual([
    { type: "planned", to: mine },
    { type: "walk", from: tile(13, 16), to: tile(14, 16) },
    { type: "discovered", siteId: "ironfall" },
    { type: "discovered", siteId: "thornmaw" },
  ]);
  const reports = snapshot(state).reports;
  expect(reports.map((report) => report.at)).toEqual([mine, lair]);
  for (const report of reports) {
    expect(report.visit).toBeUndefined();
    expect(report).not.toHaveProperty("finding");
  }
  expect(state.destination).toBe(mine);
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
    issue({ type: "move", to });
    while (game.hero !== to) {
      expect(game.turn).toBeLessThan(20);
      issue({ type: "end" });
      issue({ type: "continue" });
    }
  }
  for (const target of [mine, lair, observatory, game.fortress])
    travelTo(target);
  const home = snapshot(game);
  expect(home.reports.map((report) => report.visit?.turn)).toEqual([3, 5, 8]);
  expect(home.visible.has(observatory)).toBe(false);
  const vesper = home.reports.find((report) => report.at === observatory)!;
  expect(vesper.visit?.finding).toContain("star seals");
  expect(vesper.lastSeenTurn).toBeLessThan(home.turn);
  travelTo(mine);
  expect(snapshot(game).reports[0].visit).toEqual(home.reports[0].visit);
  for (const type of ["discovered", "investigated"]) {
    expect(facts.filter((fact) => fact.type === type)).toHaveLength(3);
  }
});

test("a changed lair refreshes only when seen again", () => {
  const start = valley();
  const nearby = reveal({ ...start, hero: tile(18, 20) }).state;
  const distant = {
    ...nearby,
    hero: start.hero,
    sites: nearby.sites.map((site) =>
      site.at === lair ? { ...site, condition: "Empty" } : site,
    ),
  };
  const away = resolve(distant, { type: "end" }).state;
  expect(
    snapshot(away).reports.find((report) => report.at === lair),
  ).toMatchObject({ condition: "Occupied", lastSeenTurn: 1 });
  const returned = reveal({ ...away, hero: nearby.hero });
  expect(
    snapshot(returned.state).reports.find((report) => report.at === lair),
  ).toMatchObject({ condition: "Empty", lastSeenTurn: 2, discoveredTurn: 1 });
  expect(returned.facts).toEqual([]);
});

test("walking through a landmark records a visit even when the hero finishes elsewhere", () => {
  const start = valley();
  const approach = reveal({ ...start, hero: tile(20, 16) }).state;
  const { state, facts } = resolve(approach, {
    type: "move",
    to: tile(22, 16),
  });
  expect(state.hero).toBe(tile(22, 16));
  expect(facts).toContainEqual({
    type: "investigated",
    siteId: "ironfall",
    heroId: "elin",
  });
});
