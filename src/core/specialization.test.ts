import { expect, test } from "vitest";
import { cost, previewRoute, resolve, type Command } from "./movement";
import { snapshot, startingHeroId, tile, valley, type Game } from "./valley";
import type { Specialization, Specialize } from "./units";

const lair = tile(19, 20);
const overlook = tile(21, 18);

function execute(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  return result.state;
}

function travel(game: Game, to: number) {
  const stackId = game.stack.id;
  const forecast = previewRoute(snapshot(game), to)!;
  let current = execute(game, { type: "move", stackId, to });
  while (current.stack.destination !== null && !current.encounter) {
    expect(current.turn).toBeLessThan(forecast.arrival);
    current = execute(current, { type: "end" });
    current = execute(current, { type: "continue", stackId });
  }
  expect(current.turn).toBe(forecast.arrival);
  return current;
}

function winAtThornmaw() {
  const pending = travel(valley(), lair);
  expect(pending.encounter).toBeTruthy();
  return execute(pending, {
    type: "engage",
    stackId: pending.stack.id,
    encounterId: pending.encounter!.id,
  });
}

function choose(specialization: Specialization): Specialize {
  return { type: "specialize", unitId: startingHeroId, specialization };
}

test("Trailblazer saves a turn on the walk back to Highkeep, including the wound", () => {
  const won = winAtThornmaw();
  const trailblazer = execute(won, choose("Trailblazer"));
  const lookout = execute(won, choose("Lookout"));
  const slantedEdge = { from: tile(18, 21), to: lair };
  expect(cost(snapshot(trailblazer), slantedEdge)).toBe(10);
  expect(cost(snapshot(lookout), slantedEdge)).toBe(15);
  expect(travel(trailblazer, won.fortress).turn).toBe(6);
  expect(travel(lookout, won.fortress).turn).toBe(7);
});

test("only Lookout spots Vesper from the overlook, even if chosen on arrival", () => {
  const won = winAtThornmaw();
  const scouting = travel(execute(won, choose("Lookout")), overlook);
  const hiking = travel(execute(won, choose("Trailblazer")), overlook);
  const deferred = travel(won, overlook);
  expect(scouting.turn).toBe(4);
  expect(hiking.turn).toBe(4);
  function vesper(game: Game) {
    return game.reports.find((report) => report.id === "vesper");
  }
  expect(vesper(hiking)).toBeUndefined();
  expect(vesper(deferred)).toBeUndefined();
  const trained = execute(deferred, choose("Lookout"));
  expect(trained.stack.points).toBe(deferred.stack.points);
  expect(trained.turn).toBe(deferred.turn);
  expect(vesper(trained)?.discoveredTurn).toBe(4);
  expect(vesper(trained)?.visit).toBeUndefined();
  expect(vesper(trained)).toEqual(vesper(scouting));
});

test("only the eligible hero can confirm once", () => {
  const start = valley();
  const won = winAtThornmaw();
  const command = choose("Lookout");
  expect(resolve(start, command).state).toBe(start);
  expect(resolve(won, { ...command, unitId: "other" }).state).toBe(won);
  const trained = execute(won, command);
  expect(resolve(trained, command).state).toBe(trained);
  expect(resolve(trained, choose("Trailblazer")).state).toBe(trained);
});
