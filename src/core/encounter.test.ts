import { expect, test } from "vitest";
import { type Decision } from "./encounter";
import { previewRoute, resolve, type Command } from "./movement";
import { createStack, type Unit } from "./units";
import {
  reveal,
  snapshot,
  startingHeroId,
  tile,
  valley,
  type Game,
} from "./valley";

const approach = tile(18, 20);
const lair = tile(19, 20);
const beyond = tile(20, 20);

function atPass(points = 40) {
  const start = valley();
  return reveal({ ...start, stack: { ...start.stack, at: approach, points } })
    .state;
}

function move(game: Game, to: number) {
  return resolve(game, { type: "move", stackId: game.stack.id, to });
}

function decision(game: Game, type: Decision["type"]): Decision {
  if (!game.encounter) throw Error("Expected an encounter");
  return { type, stackId: game.stack.id, encounterId: game.encounter.id };
}

function expectRejected(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeTruthy();
  expect(result.state).toBe(game);
  expect(result.facts).toEqual([]);
}

test("approach stops before payment or investigation and withdrawal cancels only the remaining journey", () => {
  const start = atPass();
  const game = reveal({
    ...start,
    stack: { ...start.stack, at: tile(17, 20) },
  }).state;
  const stopped = move(game, beyond);
  expect(stopped.facts.map((fact) => fact.type)).toEqual([
    "planned",
    "walk",
    "encounter",
  ]);
  const pending = stopped.state;
  expect(pending.stack).toMatchObject({
    at: approach,
    destination: beyond,
    points: 25,
  });
  expect(
    pending.reports.find((report) => report.at === lair)?.visit,
  ).toBeUndefined();
  expect(pending.encounter).toMatchObject({
    entryCost: 15,
    nextTurnPoints: 30,
    defenders: "Wolf pack",
    soleHeroId: startingHeroId,
  });
  expect(pending.encounter).not.toHaveProperty("trophy");
  expectRejected(pending, { type: "end" });
  expectRejected(pending, {
    type: "allocate",
    allocation: { mana: 12, skill: 0, influence: 0, research: 0 },
  });
  expectRejected(pending, {
    type: "move",
    stackId: game.stack.id,
    to: approach,
  });
  expectRejected(pending, { type: "continue", stackId: game.stack.id });
  expectRejected(pending, { ...decision(pending, "engage"), stackId: "other" });
  const withdrawn = resolve(pending, decision(pending, "withdraw")).state;
  expect(withdrawn.stack).toEqual({ ...pending.stack, destination: null });
  expect(withdrawn.reports).toEqual(pending.reports);
  expect(withdrawn.encounter).toBeNull();
  expect(withdrawn.trophies).toEqual([]);
  const retry = move(withdrawn, lair).state;
  expect(retry.encounter).not.toBeNull();
  expectRejected(retry, decision(pending, "engage"));
});

test("an unaffordable step waits for Continue and victory never auto-resumes a through-route", () => {
  const planned = move(atPass(14), beyond).state;
  expect(planned.encounter).toBeNull();
  expect(planned.stack.points).toBe(14);
  const refreshed = resolve(planned, { type: "end" }).state;
  const pending = resolve(refreshed, {
    type: "continue",
    stackId: planned.stack.id,
  }).state;
  const engage = decision(pending, "engage");
  const victory = resolve(pending, engage);
  expect(victory.facts.map((fact) => fact.type)).toEqual([
    "walk",
    "investigated",
    "victory",
  ]);
  expect(victory.state.stack).toMatchObject({
    at: lair,
    points: 25,
    destination: beyond,
  });
  expect(victory.state.encounter).toBeNull();
  expect(
    victory.state.reports.find((report) => report.at === lair),
  ).toMatchObject({
    occupation: "cleared",
    visit: { turn: 2, stackId: planned.stack.id },
  });
  expectRejected(victory.state, engage);
  const continued = resolve(victory.state, {
    type: "continue",
    stackId: planned.stack.id,
  }).state;
  expect(continued.stack.at).toBe(beyond);
  expect(continued.stack.destination).toBeNull();
  const revisited = move(continued, lair).state;
  expect(revisited.stack.at).toBe(lair);
  expect(revisited.trophies).toEqual(victory.state.trophies);
  expect(revisited.encounter).toBeNull();
});

test("victory spends exact entry, forecasts one reduced turn and leaves figure HP intact", () => {
  const pending = move(atPass(15), lair).state;
  const won = resolve(pending, decision(pending, "engage")).state;
  expect(won.stack).toMatchObject({
    points: 0,
    destination: null,
    at: lair,
    units: pending.stack.units,
  });
  const goal = tile(23, 20);
  const preview = previewRoute(snapshot(won), goal)!;
  expect(preview.steps[0].points).toBe(20);
  expect(preview.arrival).toBe(3);
  const wounded = resolve(won, { type: "end" }).state;
  expect(wounded.stack.points).toBe(30);
  expect(previewRoute(snapshot(wounded), goal)).toEqual(preview);
  expect(resolve(wounded, { type: "end" }).state.stack.points).toBe(40);
});

test("the real occupant overrides stale reports and changing a forecast rejects engagement", () => {
  const game = atPass();
  const emptySites = game.sites.map((site) =>
    site.kind === "lair" ? { ...site, occupation: "empty" as const } : site,
  );
  const empty = { ...game, sites: emptySites };
  expect(previewRoute(snapshot(empty), lair)?.warning).toBeTruthy();
  expect(move(empty, lair).state.stack.at).toBe(lair);
  const outdated = { ...game, reports: reveal(empty).state.reports };
  expect(previewRoute(snapshot(outdated), lair)?.warning).toBeNull();
  const pending = move(outdated, lair).state;
  const engage = decision(pending, "engage");
  expectRejected({ ...pending, sites: emptySites }, engage);
  const terrain = [...pending.terrain];
  terrain[lair] = "Meadow";
  expectRejected({ ...pending, terrain }, engage);
  expectRejected(
    {
      ...pending,
      sites: pending.sites.map((site) =>
        site.kind === "lair" ? { ...site, firstClearedTurn: 1 } : site,
      ),
    },
    engage,
  );
});

test("the one-time prize belongs to the sole hero or the whole expedition, even after reoccupation", () => {
  const start = atPass();
  const vaelith = start.stack.units[0];
  const soldiers: Unit = {
    ...vaelith,
    id: "guard",
    kind: "troops",
    name: "Guard",
    figures: 4,
  };
  const second: Unit = { ...vaelith, id: "second", name: "Scout" };
  for (const { units, bearerId } of [
    { units: [soldiers], bearerId: null },
    { units: [vaelith], bearerId: vaelith.id },
    { units: [soldiers, second], bearerId: second.id },
    { units: [vaelith, second], bearerId: null },
  ]) {
    const game = { ...start, stack: createStack({ ...start.stack, units }) };
    const pending = move(game, lair).state;
    const won = resolve(pending, decision(pending, "engage")).state;
    expect(
      won.stack.units
        .filter((unit) => unit.specialization === "pending")
        .map((unit) => unit.id),
    ).toEqual(bearerId ? [bearerId] : []);
    expect(won.trophies).toHaveLength(1);
    expect(won.trophies[0]).toMatchObject({
      siteId: "thornmaw",
      bearerId,
    });
    const returned = reveal({
      ...won,
      sites: won.sites.map((site) =>
        site.kind === "lair"
          ? { ...site, occupation: "occupied" as const }
          : site,
      ),
      stack: start.stack,
    }).state;
    const again = move(returned, lair).state;
    expect(again.encounter?.firstClear).toBe(false);
    const repeat = resolve(again, decision(again, "engage")).state;
    expect(repeat.stack.units).toEqual(start.stack.units);
    expect(repeat.trophies).toEqual(won.trophies);
  }
});

test("northeast forest entry charges exactly what the decision shows", () => {
  const start = atPass(15);
  const approach = reveal({
    ...start,
    stack: { ...start.stack, at: tile(18, 21) },
  }).state;
  const pending = move(approach, lair).state;
  expect(pending.encounter?.entryCost).toBe(15);
  expect(pending.stack.points).toBe(15);
  const victory = resolve(pending, decision(pending, "engage"));
  expect(victory.state.stack).toMatchObject({ at: lair, points: 0 });
});

test("changing the cache cannot change any preview or approach fact before victory", () => {
  const game = atPass();
  const alternate = {
    ...game,
    sites: game.sites.map((site) =>
      site.kind === "lair" ? { ...site, treasure: "Old crown" } : site,
    ),
  };
  const observed = reveal(alternate).state;
  expect(snapshot(observed)).toEqual(snapshot(game));
  const original = move(game, lair);
  const alternateApproach = move(observed, lair);
  expect(snapshot(alternateApproach.state)).toEqual(snapshot(original.state));
  expect(alternateApproach.facts).toEqual(original.facts);
  const pending = alternateApproach.state;
  expect(
    resolve(pending, decision(pending, "engage")).state.trophies[0].name,
  ).toBe("Old crown");
});
