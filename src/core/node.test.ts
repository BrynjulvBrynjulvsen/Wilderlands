import { expect, test } from "vitest";
import { inspectDomain, nodeSupply } from "./domain";
import { resolve, type Command } from "./movement";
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
    wardstone: {
      at: approach,
      status: "active" as const,
      power: 8,
      influence: 8,
    },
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
  expect(growing.wardstone?.influence).toBe(4.5);
  expect(growing.power.generation).toBe(12);
  const held = end(growing);
  expect(held.wardstone?.influence).toBe(5.3);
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
  expect(game.wardstone?.influence).toBe(5);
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
