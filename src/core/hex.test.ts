import { expect, test } from "vitest";
import { hexDistance, hexNeighbors } from "./hex";
import { size, tile, valid } from "./grid";
import { valley, snapshot } from "./valley";
import { previewRoute } from "./movement";

test("every valley edge is reciprocal and stays on the map", () => {
  const broken: number[] = [];
  for (let at = 0; at < size * size; at++) {
    const neighbors = hexNeighbors(at);
    if (
      new Set(neighbors).size !== neighbors.length ||
      neighbors.some(
        (next) =>
          !valid(next) ||
          hexDistance(at, next) !== 1 ||
          !hexNeighbors(next).includes(at),
      )
    )
      broken.push(at);
  }
  expect(broken).toEqual([]);
  expect(hexNeighbors(tile(0, 0))).toHaveLength(2);
  expect(hexNeighbors(tile(0, 1))).toHaveLength(5);
  expect(hexNeighbors(tile(0, 2))).toHaveLength(3);
});

test("Northvale's river forces the western expedition through a crossing", () => {
  const game = valley();
  const charted = { ...snapshot(game), terrain: game.terrain };
  const path = previewRoute(charted, tile(6, 16))?.steps.map((step) => step.at);
  expect(path).toContain(tile(8, 13));
  const blocked = game.terrain.slice();
  for (const at of [tile(8, 13), tile(9, 23)]) blocked[at] = "River";
  expect(
    previewRoute({ ...charted, terrain: blocked }, tile(6, 16)),
  ).toBeNull();
});
