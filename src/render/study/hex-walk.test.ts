import { expect, test } from "vitest";
import { tile } from "../../core/grid";
import {
  cells,
  neighbors,
  hexDistance,
  mapPoint,
  pick,
} from "../../../art/hex-walk/geometry";
import {
  control,
  fieldAt,
  journeys,
  start,
  valley,
} from "../../../art/hex-walk/rules";
import { costs } from "../../core/movement";

test("picking follows the six shared edges on odd and even rows", () => {
  for (const at of cells) expect(pick(mapPoint(at))).toBe(at);
  expect(pick({ x: 0, y: 0 })).toBeNull();
  for (const at of [tile(12, 15), tile(13, 16)]) {
    const p = mapPoint(at);
    expect(neighbors(at)).toHaveLength(6);
    for (const next of neighbors(at)) {
      const n = mapPoint(next);
      expect(neighbors(next)).toContain(at);
      expect(
        pick({ x: p.x * 0.49 + n.x * 0.51, y: p.y * 0.49 + n.y * 0.51 }),
      ).toBe(next);
    }
  }
});
test("every preview pays terrain on entry and crosses a single edge per step", () => {
  const route = journeys(start);
  for (const at of cells) {
    const path = route(at);
    if (!Number.isFinite(costs[valley.terrain[at]])) expect(path).toEqual([]);
    let previous = start;
    for (const step of path) {
      expect(hexDistance(previous.at, step.at)).toBe(1);
      const cost = costs[valley.terrain[step.at]];
      const refresh = cost > previous.points;
      expect(step.turn).toBe(previous.turn + Number(refresh));
      expect(step.points).toBe((refresh ? 40 : previous.points) - cost);
      previous = step;
    }
  }
});
test("a route across the river uses a crossing, and Ironfall requires an explicit second turn", () => {
  const route = journeys(start);
  expect(
    route(tile(6, 16)).some(
      (step) => step.at === tile(8, 13) || step.at === tile(7, 13),
    ),
  ).toBe(true);
  const trip = route(tile(21, 16));
  expect(trip.at(-1)?.turn).toBe(3);
  expect(trip.filter((step) => step.turn === 1).at(-1)).toEqual({
    at: tile(17, 16),
    turn: 1,
    points: 0,
  });
  expect(
    journeys({ at: tile(17, 16), turn: 2, points: 40 })(tile(21, 16)),
  ).toEqual(trip.slice(4));
});
test("a tied hex stays wild and a stronger projection adds territory without changing the base", () => {
  const meadow = tile(13, 16);
  expect(fieldAt(meadow, 4).controlled).toBe(false);
  expect(fieldAt(meadow, 5).controlled).toBe(true);
  expect(control(8).size).toBeGreaterThan(control(5).size);
  expect(fieldAt(valley.fortress, 8).projection).toBe(8);
});
