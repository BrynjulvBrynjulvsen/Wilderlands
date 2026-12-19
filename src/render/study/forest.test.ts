import { expect, test } from "vitest";
import { snapshot, tile, valley, type View } from "../../core/valley";
import { tilePixels } from "../camera";
import { planForest } from "./forest";

const original = snapshot(valley());
const at = tile(4, 4);
const center = 4.5 * tilePixels;
const east = tile(5, 4);
const north = tile(4, 3);
const west = tile(3, 4);
const south = tile(4, 5);
function woods(roads: number[]): View {
  return {
    ...original,
    terrain: original.terrain.map(() => "Forest"),
    roads: new Set(roads),
  };
}

test("a woodland road opens only its actual crossings, including turns, forks and ends", () => {
  for (const arms of [
    [east],
    [north, east],
    [north, east, south],
    [north, east, south, west],
    [],
  ]) {
    const { crowns } = planForest(woods([at, ...arms]));
    const connections = arms.length ? arms : [west, east];
    for (const [neighbor, dx, dy] of [
      [north, 0, -1],
      [east, 1, 0],
      [south, 0, 1],
      [west, -1, 0],
    ]) {
      function clearance(step: number) {
        return Math.min(
          ...crowns.map(
            ({ centerX, centerY, diameter }) =>
              Math.max(
                Math.abs(centerX - center - step * dx),
                Math.abs(centerY - center - step * dy),
              ) -
              diameter / 2,
          ),
        );
      }
      if (!connections.includes(neighbor)) {
        expect(clearance(tilePixels / 2)).toBeLessThan(0);
        continue;
      }
      for (let step = 0; step <= tilePixels / 2; step++)
        expect(clearance(step)).toBeGreaterThanOrEqual(
          arms.length ? 6 : Math.min(6, tilePixels / 2 - step),
        );
    }
  }
});

test("harvest thins the same groups and regrowth restores them in place", () => {
  for (const roads of [[], [at, east]]) {
    const view = woods(roads);
    const stages = [2, 1, 0, undefined].map((recovery) =>
      planForest(
        view,
        recovery === undefined ? undefined : new Map([[at, recovery]]),
      ).crowns.filter(
        ({ centerX, centerY }) =>
          Math.max(Math.abs(centerX - center), Math.abs(centerY - center)) < 20,
      ),
    );
    expect(stages[0]).toHaveLength(roads.length ? 7 : 1);
    stages.slice(1).forEach((stage, index) => {
      stage.forEach(({ diameter, ...position }, i) => {
        expect(stages[index][i]).toMatchObject(position);
        expect(diameter).toBeGreaterThan(stages[index][i].diameter);
      });
    });
  }
});

test("road shoulders stay within charted forest", () => {
  const view = woods([at, east]);
  const terrain = view.terrain.map((ground, index) =>
    index === at || index === east ? ground : null,
  );
  const { crowns } = planForest({ ...view, terrain });
  expect(crowns.length).toBeGreaterThan(0);
  for (const crown of crowns) {
    expect(
      Math.abs(crown.centerY - center) + Math.ceil(crown.diameter / 2),
    ).toBeLessThanOrEqual(tilePixels / 2);
  }
});
