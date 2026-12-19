import { expect, test } from "vitest";
import { inspectDomain, landPower, projectedStrength } from "./domain";
import { reveal, snapshot, tile, valley } from "./valley";

test("Highkeep needs one more point than the land and never projects negative influence", () => {
  const view = snapshot(valley());
  expect(inspectDomain(view, tile(16, 16))).toMatchObject({
    projection: 2,
    power: { total: 1 },
    controlled: true,
  });
  expect(inspectDomain(view, tile(17, 16))).toMatchObject({
    projection: 1,
    power: { total: 1 },
    controlled: false,
  });
  expect(inspectDomain(view, tile(18, 16))).toMatchObject({
    projection: 0,
    power: { schools: { Earth: 2 } },
    controlled: false,
  });
  const origin = view.fortress;
  expect(projectedStrength({ origin, strength: 8, target: tile(11, 17) })).toBe(
    6,
  );
  expect(projectedStrength({ origin, strength: 8, target: tile(31, 31) })).toBe(
    0,
  );
});

test("equal totals retain different school prerequisites", () => {
  const mixed = landPower([
    { school: "Nature", strength: 2 },
    { school: "Nature", strength: 2 },
    { school: "Death", strength: 3 },
  ]);
  const forest = landPower([{ school: "Nature", strength: 7 }]);
  expect(mixed.total).toBe(forest.total);
  expect(mixed.schools).toMatchObject({ Nature: 4, Death: 3 });
  expect(forest.schools.Death).toBe(0);
});

test("probing the whole field cannot distinguish an unseen mine, even on remembered ground", () => {
  const start = valley();
  const mine = tile(21, 16);
  const explored = new Set([...start.explored, mine]);
  const remembered = snapshot({ ...start, explored });
  const absent = snapshot({ ...start, explored, sites: [] });
  expect(inspectDomain(snapshot(start), mine)).toBeNull();
  expect(inspectDomain(remembered, mine)).toMatchObject({
    remembered: true,
    power: { total: 2 },
  });
  for (let at = 0; at < start.terrain.length; at++) {
    expect(inspectDomain(remembered, at)).toEqual(inspectDomain(absent, at));
  }
  const nearby = reveal({
    ...start,
    stack: { ...start.stack, at: tile(20, 16) },
  }).state;
  const reading = inspectDomain(snapshot(nearby), mine);
  expect(reading).toMatchObject({
    remembered: false,
    power: { total: 4, schools: { Earth: 2, Nature: 2 } },
    projection: 0,
    controlled: false,
  });
  expect(
    nearby.reports.find((site) => site.at === mine)?.visit,
  ).toBeUndefined();
  const returned = reveal({ ...nearby, stack: start.stack }).state;
  expect(inspectDomain(snapshot(returned), mine)).toEqual({
    ...reading,
    remembered: true,
  });
});
