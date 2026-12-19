import { expect, test } from "vitest";
import { inspectDomain, nodeSupply } from "./domain";
import { resolve, type Command } from "./movement";
import { forecastFunding, previewWard } from "./wardstone";
import { validAllocation } from "./power";
import { reveal, snapshot, tile, valley, type Game } from "./valley";

const node = tile(18, 9);
const approach = tile(18, 10);
const stackId = valley().stack.id;

function issue(game: Game, command: Command) {
  const result = resolve(game, command);
  expect(result.error).toBeUndefined();
  return result.state;
}
function end(game: Game) {
  return issue(game, { type: "end" });
}
function approachNode() {
  const start = valley();
  const nearby = reveal({
    ...start,
    stack: { ...start.stack, at: approach },
  }).state;
  return issue(nearby, { type: "move", stackId, to: node });
}
function clearNode() {
  const pending = approachNode();
  return issue(pending, {
    type: "engage",
    stackId,
    encounterId: pending.encounter!.id,
  });
}
function setWard(game: Game, power: number | null) {
  return issue(game, {
    type: "ward",
    revision: game.wardRevision,
    at: node,
    stackId,
    power,
  });
}

test("only reported crystals contribute to inspection, even at the edge of sight", () => {
  const start = valley();
  const fringe = tile(18, 11);
  const edge = reveal({
    ...start,
    stack: { ...start.stack, at: tile(13, 15) },
  }).state;
  const view = snapshot(edge);
  expect(view.visible.has(node)).toBe(false);
  expect(view.terrain[fringe]).not.toBeNull();
  expect(inspectDomain(view, fringe)).toEqual(
    inspectDomain(snapshot({ ...edge, sites: [] }), fringe),
  );
  const scouted = snapshot(approachNode());
  const report = scouted.reports.find((site) => site.at === node);
  expect(report).toMatchObject({ kind: "node", condition: "guarded" });
  expect(report).not.toHaveProperty("defenders");
  const cleared = snapshot(clearNode());
  for (const field of [scouted, cleared]) {
    expect(inspectDomain(field, node)?.power.schools.Earth).toBe(5);
    function radiation(at: number) {
      return (
        inspectDomain(field, at)?.contributions.find(
          (source) => source.source === "Amberheart",
        )?.strength ?? 0
      );
    }
    expect(
      [node, approach, tile(19, 10), tile(18, 11), tile(18, 12)].map(radiation),
    ).toEqual([3, 2, 1, 1, 0]);
  }
});

test("control cannot evict sentinels and a victory alone earns no power or lair reward", () => {
  const pending = approachNode();
  const withdrawn = issue(pending, {
    type: "withdraw",
    stackId,
    encounterId: pending.encounter!.id,
  });
  expect(withdrawn.stack.at).toBe(approach);
  const guarded = {
    ...withdrawn,
    wardstones: [
      {
        at: approach,
        status: "active" as const,
        power: 8,
        influence: 8,
      },
    ],
  };
  expect(inspectDomain(snapshot(guarded), node)?.controlled).toBe(true);
  expect(nodeSupply(guarded)).toBe(0);
  const cleared = clearNode();
  expect(cleared.trophies).toEqual([]);
  expect(cleared.stack.units[0].specialization).toBeUndefined();
  expect(
    cleared.reports.find((report) => report.at === node)?.visit?.turn,
  ).toBe(1);
  expect(end(cleared).power.generation).toBe(12);
});

test("a new budget starts after growth, pays exactly once and survives a mid-turn removal", () => {
  const built = setWard(clearNode(), 6);
  const growing = end(end(built));
  expect(growing.wardstones[0]?.influence).toBe(4.5);
  expect(growing.power.generation).toBe(12);
  const held = end(growing);
  expect(held.wardstones[0]?.influence).toBe(5.3);
  expect(held.power).toMatchObject({
    generation: 18,
    mana: 6,
    allocation: { mana: 8 },
  });
  expect(end(held).power).toMatchObject({
    generation: 18,
    mana: 14,
    allocation: { mana: 8 },
  });
  const removed = setWard(held, null);
  expect(removed.power).toEqual(held.power);
  const lost = end(removed);
  expect(lost.power).toMatchObject({
    generation: 12,
    mana: 14,
    allocation: { mana: 2 },
  });
  const rebuilt = setWard(lost, 6);
  expect(end(end(end(rebuilt))).power).toMatchObject({
    generation: 18,
    mana: 20,
  });
});

test("a tie earns nothing and losing the full bonus cannot overdraw an investment", () => {
  const tied = setWard(clearNode(), 5);
  let game = tied;
  for (let turn = 0; turn < 8; turn++) game = end(game);
  expect(game.wardstones[0]?.influence).toBe(5);
  expect(game.power.generation).toBe(12);
  const held = end(setWard(game, 6));
  const committed = issue(held, {
    type: "allocate",
    allocation: { mana: 0, skill: 1, research: 1, influence: 16 },
  });
  const lost = end(setWard(committed, null));
  expect(lost.power.allocation).toEqual({
    mana: 0,
    skill: 0,
    research: 0,
    influence: 12,
  });
  expect(validAllocation(lost.power, lost.power.allocation)).toBe(true);
});

test("moving a fully funded stone forecasts a temporary outage, the lower cap and reacquisition", () => {
  const held = end(end(end(setWard(clearNode(), 6))));
  const invested = issue(held, {
    type: "allocate",
    allocation: { influence: 18, mana: 0, research: 0, skill: 0 },
  });
  // Five tiles from Amberheart, a new stone needs more than ten influence.
  const destination = tile(18, 14);
  const ready = reveal({
    ...invested,
    stack: { ...invested.stack, at: destination },
  }).state;
  const order = {
    type: "ward",
    revision: ready.wardRevision,
    stackId,
    at: destination,
    moveFrom: node,
    power: 18,
  } as const;
  const view = snapshot(ready);
  const preview = previewWard(view, order)!;
  expect(
    preview.supplyChanges.map((change) => [
      change.turn,
      change.after.generation,
    ]),
  ).toEqual([
    [ready.turn + 1, 12],
    [ready.turn + 2, 18],
  ]);
  expect(preview.timeline.slice(0, 3).map((stone) => stone?.influence)).toEqual(
    [0, 9, 10.5],
  );
  expect(preview.after.wardstones[0]).toMatchObject({
    influence: 12,
    power: 18,
  });
  expect(preview.after.power.allocation).toEqual({
    influence: 12,
    mana: 6,
    research: 0,
    skill: 0,
  });
  expect(previewWard(view, order, 1)?.lost.has(node)).toBe(true);
  expect(previewWard(view, order, 2)?.lost.has(node)).toBe(false);
  let actual = issue(ready, order);
  for (let offset = 0; offset <= preview.turnOffset; offset++) {
    const frame = previewWard(view, order, offset)!.after;
    expect(frame.turn).toBe(actual.turn);
    expect(frame.power).toEqual(actual.power);
    expect(frame.wardstones[0]).toEqual(actual.wardstones[0]);
    actual = end(actual);
  }
  expect(snapshot(ready)).toEqual(view);
});

test("a remembered node estimates supply from the report even if the guardians returned unseen", () => {
  const held = end(end(end(setWard(clearNode(), 6))));
  const away = reveal({
    ...held,
    stack: { ...held.stack, at: held.fortress },
  }).state;
  const cut = issue(away, {
    type: "allocate",
    allocation: { influence: 0, mana: 14, skill: 2, research: 2 },
  });
  const forecast = forecastFunding(snapshot(cut));
  expect(forecast.supplyChanges).toMatchObject([
    {
      estimated: true,
      turn: cut.turn + 1,
      before: { generation: 18 },
      after: { generation: 12, allocation: { mana: 8 } },
    },
  ]);
  expect(forecast.coverage?.lost.has(node)).toBe(true);
  const changed = { ...cut, sites: valley().sites };
  expect(forecastFunding(snapshot(changed))).toEqual(forecast);
  expect(
    forecastFunding(snapshot({ ...away, sites: valley().sites })).supplyChanges,
  ).toEqual([]);
  expect(end({ ...away, sites: valley().sites }).power.generation).toBe(12);
});

test("removal forecasts next turn's rate even when the field is already gone", () => {
  const held = end(end(end(setWard(clearNode(), 6))));
  const removed = setWard(held, null);
  const forecast = forecastFunding(snapshot(removed));
  expect(forecast.supplyChanges).toMatchObject([
    { turn: held.turn + 1, after: end(removed).power },
  ]);
  expect(forecastFunding(snapshot(end(removed))).supplyChanges).toHaveLength(0);
});

test("Amberheart can fund a second ward at Ironfall while its first tower stays in service", () => {
  const held = end(end(end(setWard(clearNode(), 6))));
  const invested = issue(held, {
    type: "allocate",
    allocation: { influence: 11, mana: 3, research: 2, skill: 2 },
  });
  const mine = tile(21, 16);
  let expedition = issue(invested, { type: "move", stackId, to: mine });
  while (expedition.stack.at !== mine) {
    expect(expedition.turn).toBeLessThan(held.turn + 10);
    expedition = issue(end(expedition), { type: "continue", stackId });
  }
  if (expedition.stack.points < 10) expedition = end(expedition);
  const order = {
    type: "ward",
    at: mine,
    stackId,
    power: 5,
    revision: expedition.wardRevision,
  } as const;
  const preview = previewWard(snapshot(expedition), order)!;
  expect(preview.gained.has(mine)).toBe(true);
  expect(preview.lost.has(node)).toBe(false);
  const built = issue(expedition, order);
  const settled = end(end(end(built)));
  expect(settled.power.generation).toBe(18);
  expect(settled.wardstones.map((stone) => stone.at)).toEqual([node, mine]);
  for (const at of [node, mine])
    expect(inspectDomain(snapshot(settled), at)?.controlled).toBe(true);
  const released = setWard(settled, null);
  expect(end(released).power.generation).toBe(12);
  expect(inspectDomain(snapshot(end(released)), mine)?.controlled).toBe(true);
});
