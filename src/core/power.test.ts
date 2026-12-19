import { expect, test } from "vitest";
import {
  investments,
  highkeepPower,
  redistribute,
  validAllocation,
  type Allocation,
  type Investment,
} from "./power";
import { resolve } from "./movement";
import { reveal, snapshot, tile, valley, type Game } from "./valley";
import {
  availablePower,
  forecastFunding,
  wardFunding,
  previewWard,
} from "./wardstone";
import { inspectDomain } from "./domain";

const researchAllocation: Allocation = {
  influence: 3,
  mana: 2,
  research: 5,
  skill: 2,
};
function allocate(game: Game, allocation: Allocation) {
  const result = resolve(game, { type: "allocate", allocation });
  expect(result.error).toBeUndefined();
  return result.state;
}
function end(game: Game) {
  return resolve(game, { type: "end" }).state;
}

test("locks preserve whole points, even at the ends of the scale", () => {
  const power = highkeepPower();
  for (const investment of investments) {
    for (let mask = 0; mask < 2 ** investments.length; mask++) {
      const locked = new Set(
        investments.filter((_, index) => mask & (1 << index)),
      );
      for (let amount = 0; amount <= power.generation; amount++) {
        const next = redistribute({
          allocation: power.allocation,
          investment,
          amount,
          locked,
        });
        expect(validAllocation(power, next)).toBe(true);
        for (const key of locked) expect(next[key]).toBe(power.allocation[key]);
      }
    }
  }
});

test("redistribution breaks exact ties consistently and can recover from a single funded gauge", () => {
  const locked = new Set<Investment>();
  const allMana = { mana: 12, influence: 0, skill: 0, research: 0 };
  const allocation = redistribute({
    allocation: allMana,
    investment: "mana",
    amount: 2,
    locked,
  });
  expect(allocation).toEqual({ mana: 2, influence: 4, research: 3, skill: 3 });
  expect(
    redistribute({ allocation, investment: "mana", amount: 12, locked }),
  ).toEqual(allMana);
  expect(
    redistribute({
      allocation: highkeepPower().allocation,
      investment: "influence",
      amount: 3,
      locked: new Set(["mana", "skill"]),
    }),
  ).toEqual(researchAllocation);
});

test("unlocked points follow unequal weights and the largest fractional remainder", () => {
  // After the skill edit, 7 points remain for weights 6, 2 and 2.
  // The exact shares are 4.2, 1.4 and 1.4. Mana wins the tie.
  const split = redistribute({
    allocation: highkeepPower().allocation,
    investment: "skill",
    amount: 5,
    locked: new Set(),
  });
  expect(split).toEqual({ influence: 4, mana: 2, research: 1, skill: 5 });
});

test("only the standing allocation earns resources, once per End Turn", () => {
  const start = valley();
  const edited = allocate(
    allocate(start, { mana: 12, skill: 0, influence: 0, research: 0 }),
    researchAllocation,
  );
  expect(edited.power).toMatchObject({ mana: 0, skill: 0, research: 0 });
  expect(edited.stack).toBe(start.stack);
  expect(edited.turn).toBe(start.turn);
  expect(end(end(edited)).power).toMatchObject({
    allocation: researchAllocation,
    mana: 4,
    skill: 4,
    research: 10,
  });
  for (const invalid of [
    { ...researchAllocation, research: 6 },
    { ...researchAllocation, mana: 1 },
    { ...researchAllocation, skill: -1, research: 8 },
    { ...researchAllocation, skill: 1.5, mana: 2.5 },
    { ...researchAllocation, mana: NaN },
    researchAllocation,
  ]) {
    const rejected = resolve(edited, { type: "allocate", allocation: invalid });
    expect(rejected.error).toBeTruthy();
    expect(rejected.state).toBe(edited);
    expect(rejected.facts).toEqual([]);
  }
});

test("cutting funding respects inertia, restores the standing request and invalidates prior ward orders", () => {
  const start = valley();
  const mine = tile(21, 16);
  const arrived = reveal({
    ...start,
    stack: { ...start.stack, at: mine },
  }).state;
  const build = {
    type: "ward",
    stackId: start.stack.id,
    revision: 0,
    at: mine,
    power: 5,
  } as const;
  const built = resolve(arrived, build).state;
  const held = end(end(end(built)));
  const before = held.wardstones[0];
  expect(before?.influence).toBe(4.4);
  const cut = allocate(held, researchAllocation);
  expect(cut.wardstones[0]).toBe(before);
  expect(availablePower(cut)).toBe(0);
  expect(wardFunding(cut)[0].funded).toBe(3);
  const overBudget = { ...build, power: 4, revision: cut.wardRevision };
  expect(resolve(cut, overBudget).state).toBe(cut);
  expect(previewWard(snapshot(cut), overBudget)).toBeNull();
  const stale = { ...build, power: 2, revision: held.wardRevision };
  expect(resolve(cut, stale).state).toBe(cut);
  const forecast = forecastFunding(snapshot(cut));
  expect(forecast.changes).toContainEqual({
    site: "Ironfall Mine",
    held: false,
    estimated: false,
    turn: cut.turn + 1,
  });
  const faded = end(cut);
  expect(faded.wardstones[0]?.influence).toBe(forecast.nextWards[0].influence);
  expect(inspectDomain(snapshot(faded), mine)?.controlled).toBe(false);
  const restored = allocate(faded, start.power.allocation);
  expect(wardFunding(restored)[0].funded).toBe(5);
  expect(end(restored).wardstones[0]?.influence).toBe(4.4);
  const zero = allocate(held, { influence: 0, mana: 3, research: 6, skill: 3 });
  expect(
    previewWard(snapshot(zero), { ...build, revision: zero.wardRevision })
      ?.after.wardstones[0]?.influence,
  ).toBe(0);
  expect(end(zero).wardstones[0]?.influence).toBe(2.2);
});

test("sighting limits also apply to power forecasts", () => {
  const start = valley();
  const built = resolve(start, {
    type: "ward",
    stackId: start.stack.id,
    revision: 0,
    at: start.stack.at,
    power: 6,
  }).state;
  expect(forecastFunding(snapshot(built))).toEqual(
    forecastFunding(snapshot({ ...built, sites: [] })),
  );
});

test("the forecast labels a remembered mine and ignores unseen changes to it", () => {
  const start = valley();
  const mine = tile(21, 16);
  const scouted = reveal({
    ...start,
    stack: { ...start.stack, at: mine },
  }).state;
  const returned = reveal({
    ...scouted,
    stack: start.stack,
    wardstones: [
      { at: mine, influence: 0, power: 5, status: "active" as const },
    ],
  }).state;
  const forecast = forecastFunding(snapshot(returned));
  expect(forecast.changes).toContainEqual({
    site: "Ironfall Mine",
    held: true,
    turn: returned.turn + 3,
    estimated: true,
  });
  const missingMine = {
    ...returned,
    sites: returned.sites.filter((site) => site.at !== mine),
  };
  expect(forecastFunding(snapshot(missingMine))).toEqual(forecast);
});
