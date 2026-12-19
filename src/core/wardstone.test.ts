import { expect, test } from "vitest";
import { canReoccupy, inspectDomain } from "./domain";
import { resolve } from "./movement";
import { availablePower, previewWard, type WardOrder } from "./wardstone";
import { reveal, snapshot, tile, valley, type Game } from "./valley";

const mine = tile(21, 16);
const approach = tile(18, 20);
const den = tile(19, 20);

function atSite(at: number, points = 40) {
  const game = valley();
  return reveal({ ...game, stack: { ...game.stack, at, points } }).state;
}
function order(
  game: Game,
  power: number | null,
  at = game.stack.at,
): WardOrder {
  return {
    type: "ward",
    at,
    power,
    revision: game.wardRevision,
    stackId: game.stack.id,
  };
}
function advance(game: Game, turns: number) {
  let current = game;
  for (let turn = 0; turn < turns; turn++)
    current = resolve(current, { type: "end" }).state;
  return current;
}
function apply(game: Game, command: WardOrder) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  expect(result.facts).toEqual([
    {
      type: "wardChanged",
      stone: result.state.wardstone,
      cost: game.stack.points - result.state.stack.points,
    },
  ]);
  return result.state;
}
function expectRejected(game: Game, command: WardOrder) {
  const result = resolve(game, command);
  expect(result.error).toBeTruthy();
  expect(result.state).toBe(game);
  expect(result.facts).toEqual([]);
}

test("five holds Ironfall, an equal four falls short and removal keeps Highkeep's field", () => {
  const game = atSite(mine, 10);
  const view = snapshot(game);
  const build = order(game, 5);
  const preview = previewWard(view, build)!;
  expect(preview.gained.has(mine)).toBe(true);
  expect(previewWard(view, order(game, 4))?.gained.has(mine)).toBe(false);
  expect(view.wardstone).toBeNull();
  const built = apply(game, build);
  expect(built.stack.points).toBe(0);
  expect(availablePower(built.wardstone)).toBe(1);
  expect(built.reports).toBe(game.reports);
  const held = advance(built, preview.turnOffset);
  expect(inspectDomain(snapshot(held), mine)).toEqual(
    inspectDomain(preview.after, mine),
  );
  expectRejected(held, build);
  const remove = order(held, null);
  const withdrawal = previewWard(snapshot(held), remove)!;
  expect(withdrawal.lost).toEqual(preview.gained);
  expect(withdrawal.retained).toBeGreaterThan(0);
  expect(withdrawal.lost.has(game.fortress)).toBe(false);
  const removed = apply(held, remove);
  expect(availablePower(removed.wardstone)).toBe(6);
  expectRejected(removed, remove);
  expectRejected(removed, build);
});

test("construction checks position, commitment, stack and movement without replacing a plan", () => {
  const start = atSite(mine);
  const game = { ...start, stack: { ...start.stack, destination: approach } };
  for (const strength of [-1, 0, 1.5, 7, NaN])
    expectRejected(game, order(game, strength));
  expectRejected(game, order(game, 5, approach));
  expectRejected(game, { ...order(game, 5), stackId: "other" });
  expectRejected(atSite(mine, 9), order(game, 5));
  const built = apply(game, order(game, 5));
  expect(built.stack.destination).toBe(approach);
  expectRejected(built, order(built, 5));
  const west = tile(20, 16);
  const established = advance(built, 3);
  const walked = resolve(established, {
    type: "move",
    stackId: built.stack.id,
    to: west,
  }).state;
  expect(walked.stack.at).toBe(west);
  expect(inspectDomain(snapshot(walked), mine)?.controlled).toBe(true);
  const adjusted = apply(walked, order(walked, 6, mine));
  expect(adjusted.stack.points).toBe(walked.stack.points);
  const moved = apply(adjusted, order(adjusted, 6));
  expect(moved.stack.points).toBe(adjusted.stack.points - 10);
  expect(moved.wardstone?.at).toBe(west);
  expect(inspectDomain(snapshot(moved), mine)?.projection).toBe(0);
  expect(inspectDomain(snapshot(advance(moved, 6)), mine)?.projection).toBe(5);
  expect(availablePower(moved.wardstone)).toBe(0);
});

test("overlapping fields use the strongest projection and disabled stones reserve their power", () => {
  const start = valley();
  const built = advance(apply(start, order(start, 6)), 6);
  const at = start.stack.at;
  expect(inspectDomain(snapshot(built), at)).toMatchObject({
    highkeep: 5,
    ward: 6,
    projection: 6,
  });
  const disabled = {
    ...built,
    wardstone: { ...built.wardstone!, status: "disabled" as const },
  };
  expect(inspectDomain(snapshot(disabled), at)).toMatchObject({
    ward: 0,
    projection: 5,
  });
  expect(availablePower(disabled.wardstone)).toBe(0);
  expectRejected(disabled, order(disabled, 4));
  expect(apply(disabled, order(disabled, null)).wardstone).toBeNull();
});

test("control leaves the wolves in place and prevents ordinary return only while sustained", () => {
  const start = atSite(approach);
  const held = advance(apply(start, order(start, 5)), 3);
  expect(inspectDomain(snapshot(held), den)?.controlled).toBe(true);
  const stackId = held.stack.id;
  const pending = resolve(held, { type: "move", stackId, to: den }).state;
  expect(pending.encounter?.defenders).toBe("Wolf pack");
  expectRejected(pending, order(pending, null));
  const cleared = resolve(pending, {
    type: "engage",
    stackId,
    encounterId: pending.encounter!.id,
  }).state;
  expect(canReoccupy(cleared, den)).toBe(false);
  const next = resolve(cleared, { type: "end" }).state;
  expect(canReoccupy(next, den)).toBe(false);
  const fading = apply(next, order(next, 0, approach));
  expect(canReoccupy(fading, den)).toBe(false);
  expect(canReoccupy(advance(fading, 1), den)).toBe(true);
  const exposed = apply(next, order(next, null, approach));
  expect(canReoccupy(exposed, den)).toBe(true);
  expect(exposed.sites).toEqual(cleared.sites);
  expect(exposed.trophies).toEqual(cleared.trophies);
});

test("unseen sites cannot change the preview, tile counts or reports", () => {
  const game = valley();
  const build = order(game, 6);
  const empty = { ...game, sites: [] };
  expect(previewWard(snapshot(game), build)).toEqual(
    previewWard(snapshot(empty), build),
  );
  const built = apply(game, build);
  expect(built.explored).toBe(game.explored);
  expect(built.reports).toEqual([]);
});

test("only End Turn applies the final investment, even after several edits", () => {
  const start = atSite(mine);
  const built = apply(start, order(start, 6));
  const reduced = apply(built, order(built, 2));
  const restored = apply(reduced, order(reduced, 5));
  expect(restored.wardstone?.influence).toBe(0);
  const growing = advance(restored, 3);
  expect(growing.wardstone?.influence).toBe(4.4);
  const unfunded = apply(growing, order(growing, 0));
  expect(availablePower(unfunded.wardstone)).toBe(6);
  expect(unfunded.wardstone?.influence).toBe(4.4);
  expect(inspectDomain(snapshot(unfunded), mine)?.controlled).toBe(true);
  const fading = advance(unfunded, 1);
  expect(fading.wardstone?.influence).toBe(2.2);
  expect(inspectDomain(snapshot(fading), mine)?.controlled).toBe(false);
  const dormant = advance(fading, 10);
  expect(dormant.wardstone?.influence).toBe(0);
  const restarted = apply(dormant, order(dormant, 6));
  expect(restarted.stack.points).toBe(dormant.stack.points);
  expect(advance(restarted, 1).wardstone?.influence).toBe(3);
});

test("every forecast turn matches real growth and decline, including strict equality", () => {
  const start = atSite(mine);
  const mature = advance(apply(start, order(start, 6)), 6);
  for (const [game, power] of [
    [start, 5],
    [mature, 2],
  ] as const) {
    const command = order(game, power);
    const view = snapshot(game);
    const preview = previewWard(view, command)!;
    let actual = apply(game, command);
    for (let offset = 0; offset <= preview.turnOffset; offset++) {
      const forecast = previewWard(view, command, offset)!;
      expect(forecast.after.wardstone).toEqual(actual.wardstone);
      expect(inspectDomain(forecast.after, mine)).toEqual(
        inspectDomain(snapshot(actual), mine),
      );
      if (game === mature && offset === 1)
        expect(inspectDomain(forecast.after, mine)).toMatchObject({
          projection: 4,
          controlled: false,
        });
      actual = advance(actual, 1);
    }
  }
});
