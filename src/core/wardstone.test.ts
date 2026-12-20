import { expect, test } from "vitest";
import { canReoccupy, inspectDomain } from "./domain";
import { resolve } from "./movement";
import {
  availablePower,
  forecastFunding,
  previewWard,
  type WardOrder,
} from "./wardstone";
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
      stone:
        result.state.wardstones.find((stone) => stone.at === command.at) ??
        null,
      at: command.at,
      moveFrom: command.moveFrom,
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
  expect(view.wardstones).toHaveLength(0);
  const built = apply(game, build);
  expect(built.stack.points).toBe(0);
  expect(availablePower(built)).toBe(1);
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
  expect(availablePower(removed)).toBe(6);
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
  const moved = apply(adjusted, { ...order(adjusted, 6), moveFrom: mine });
  expect(moved.stack.points).toBe(adjusted.stack.points - 10);
  expect(moved.wardstones[0]?.at).toBe(west);
  expect(inspectDomain(snapshot(moved), mine)?.projection).toBe(0);
  expect(inspectDomain(snapshot(advance(moved, 6)), mine)?.projection).toBe(5);
  expect(availablePower(moved)).toBe(0);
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
    wardstones: [{ ...built.wardstones[0], status: "disabled" as const }],
  };
  expect(inspectDomain(snapshot(disabled), at)).toMatchObject({
    ward: 0,
    projection: 5,
  });
  expect(availablePower(disabled)).toBe(0);
  expectRejected(disabled, order(disabled, 4));
  expect(apply(disabled, order(disabled, null)).wardstones).toHaveLength(0);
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
  expect(restored.wardstones[0]?.influence).toBe(0);
  const growing = advance(restored, 3);
  expect(growing.wardstones[0]?.influence).toBe(4.4);
  const unfunded = apply(growing, order(growing, 0));
  expect(availablePower(unfunded)).toBe(6);
  expect(unfunded.wardstones[0]?.influence).toBe(4.4);
  expect(inspectDomain(snapshot(unfunded), mine)?.controlled).toBe(true);
  const fading = advance(unfunded, 1);
  expect(fading.wardstones[0]?.influence).toBe(2.2);
  expect(inspectDomain(snapshot(fading), mine)?.controlled).toBe(false);
  const dormant = advance(fading, 10);
  expect(dormant.wardstones[0]?.influence).toBe(0);
  const restarted = apply(dormant, order(dormant, 6));
  expect(restarted.stack.points).toBe(dormant.stack.points);
  expect(advance(restarted, 1).wardstones[0]?.influence).toBe(3);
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
      expect(forecast.after.wardstones[0]).toEqual(actual.wardstones[0]);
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

function stationed(game: Game, at: number) {
  return reveal({ ...game, stack: { ...game.stack, at } }).state;
}

test("four tiles between towers is inclusive and uses hex distance", () => {
  const start = atSite(mine);
  const built = apply(start, order(start, 3));
  for (const at of [tile(18, 16), tile(19, 18), tile(20, 18)]) {
    const near = stationed(built, at);
    const command = order(near, 2);
    expectRejected(near, command);
    expect(previewWard(snapshot(near), command)).toBeNull();
  }
  for (const at of [tile(17, 16), tile(18, 18), tile(18, 19), den]) {
    const far = stationed(built, at);
    const second = apply(far, order(far, 3));
    expect(second.wardstones.map((stone) => stone.at)).toEqual([mine, at]);
    expect(second.stack.points).toBe(20);
    expectRejected(second, order(far, 3));
  }
});

test("relocating ignores only the moving tower and preserves the other field", () => {
  const start = atSite(mine);
  const first = apply(start, order(start, 3));
  const west = tile(15, 16);
  const remote = stationed(first, west);
  const both = advance(apply(remote, order(remote, 3)), 4);
  const between = stationed(both, tile(17, 16));
  expectRejected(between, { ...order(between, 3), moveFrom: mine });
  expectRejected(between, { ...order(between, 3), moveFrom: den });
  const moved = apply(between, { ...order(between, 3), moveFrom: west });
  expect(moved.wardstones[0]).toBe(both.wardstones[0]);
  expect(moved.wardstones[1]).toMatchObject({
    at: between.stack.at,
    influence: 0,
  });
  const removed = apply(moved, order(moved, null, mine));
  expect(removed.wardstones).toEqual([moved.wardstones[1]]);
  expect(availablePower(removed)).toBe(3);
});

test("unpowered and disabled towers still occupy their sites", () => {
  const start = atSite(mine);
  const built = apply(start, order(start, 2));
  const dormant = apply(built, order(built, 0));
  const disabled = {
    ...built,
    wardstones: [{ ...built.wardstones[0], status: "disabled" as const }],
  };
  for (const game of [dormant, disabled]) {
    const near = stationed(game, tile(20, 16));
    expectRejected(near, order(near, 2));
    const far = stationed(game, den);
    expect(apply(far, order(far, 2)).wardstones).toHaveLength(2);
  }
});

test("two towers share a budget, project independently and recover in priority order", () => {
  const start = atSite(mine);
  const built = apply(start, order(start, 3));
  const west = stationed(built, tile(17, 16));
  expectRejected(west, order(west, 4));
  const settled = advance(apply(west, order(west, 3)), 6);
  expectRejected(settled, order(settled, 4, mine));
  expect(availablePower(settled)).toBe(0);
  expect(inspectDomain(snapshot(settled), tile(19, 16))?.ward).toBe(1);
  const cut = resolve(settled, {
    type: "allocate",
    allocation: { influence: 4, mana: 4, research: 2, skill: 2 },
  }).state;
  const forecast = previewWard(snapshot(cut), order(cut, 3, mine))!;
  expect(forecast.after.wardstones.map((stone) => stone.influence)).toEqual([
    3, 1,
  ]);
  const faded = advance(cut, forecast.turnOffset);
  expect(faded.wardstones).toEqual(forecast.after.wardstones);
  expect(faded.wardstones.map((stone) => stone.power)).toEqual([3, 3]);
  const restored = resolve(faded, {
    type: "allocate",
    allocation: start.power.allocation,
  }).state;
  expect(
    advance(restored, 1).wardstones.map((stone) => stone.influence),
  ).toEqual([3, 2]);
});

test("a fading tower can lose Ironfall before the replacement field reaches it", () => {
  const start = atSite(mine);
  const mature = advance(apply(start, order(start, 5)), 6);
  const released = apply(mature, order(mature, 0));
  const funded = resolve(released, {
    type: "allocate",
    allocation: { influence: 10, mana: 2, skill: 0, research: 0 },
  }).state;
  const west = stationed(funded, tile(17, 16));
  const paired = apply(west, order(west, 10));
  const changes = forecastFunding(snapshot(paired)).changes.filter(
    (change) => change.site === "Ironfall Mine",
  );
  expect(changes).toMatchObject([
    { turn: paired.turn + 1, held: false },
    { turn: paired.turn + 3, held: true },
  ]);
  for (const change of changes) {
    const actual = advance(paired, change.turn - paired.turn);
    expect(inspectDomain(snapshot(actual), mine)?.controlled).toBe(change.held);
  }
});
