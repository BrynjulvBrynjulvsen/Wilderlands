import { Graphics } from "pixi.js";
import { expect, test, vi } from "vitest";
import { size, snapshot, tile, valley, type View } from "../../../core/valley";
import { tilePixels } from "../../camera";
import { drawCityPaths } from "./paths";

const market = tile(4, 4);
const east = market + 1;
const seam = 5 * tilePixels;

function neighborhood(
  districts: readonly Pick<View["city"]["districts"][number], "kind" | "at">[],
): View {
  const view = snapshot(valley());
  return {
    ...view,
    city: {
      ...view.city,
      districts: districts.map(({ at, kind }) => ({ at, kind, buildings: [] })),
    },
    terrain: Array(size * size).fill("Meadow"),
    roads: new Set(),
    visible: new Set([market]),
  };
}

test("a market preview reaches the farm headland and clears without crossing farm rows", () => {
  const farms = neighborhood([
    { kind: "farm", at: east },
    { kind: "farm", at: east + 1 },
  ]);
  const preview = neighborhood([
    ...farms.city.districts,
    { kind: "market", at: market },
  ]);
  const layer = new Graphics();
  drawCityPaths(layer, preview);
  expect(layer.bounds.maxX).toBe(seam + 6);
  drawCityPaths(layer, farms);
  expect(layer.context.instructions).toHaveLength(0);
  layer.destroy();
});

test("one continuous path joins two yards in either construction order", () => {
  const view = neighborhood([
    { kind: "market", at: market },
    { kind: "market", at: east },
  ]);
  const layer = new Graphics();
  const rectangles = vi.spyOn(layer, "rect");
  drawCityPaths(layer, view);
  const first = rectangles.mock.calls.slice();
  expect(
    first.filter(([left, , , height]) => left === seam && height === 4),
  ).toHaveLength(1);
  // Follow the meander itself. Adjacent strips should overlap even at
  // the sharpest part of the bend, with no gaps or double crossings.
  const surface = first.filter(
    ([left, , width, height]) =>
      left >= seam - 10 && left < seam + 10 && width === 1 && height === 2,
  );
  expect(surface).toHaveLength(20);
  surface.forEach(([left, top], index) => {
    expect(left).toBe(seam - 10 + index);
    if (index > 0)
      expect(Math.abs(top - surface[index - 1][1])).toBeLessThan(2);
  });
  rectangles.mockClear();
  drawCityPaths(layer, neighborhood([...view.city.districts].reverse()));
  expect(rectangles.mock.calls).toEqual(first);
  layer.destroy();
});

test.each([market, east])(
  "only one path crosses between markets when tile %i has a road",
  (road) => {
    const view = neighborhood([
      { kind: "market", at: market },
      { kind: "market", at: east },
    ]);
    const layer = new Graphics();
    const rectangles = vi.spyOn(layer, "rect");
    drawCityPaths(layer, { ...view, roads: new Set([road]) });
    const crossings = rectangles.mock.calls.filter(
      ([left, , width, height]) => left === seam && width === 1 && height === 4,
    );
    expect(crossings).toHaveLength(1);
    layer.destroy();
  },
);

test("paths reach known roads and the keep but ignore hidden roads and row wraps", () => {
  const view = neighborhood([{ kind: "market", at: market }]);
  const layer = new Graphics();
  drawCityPaths(layer, {
    ...view,
    roads: new Set([east]),
    fortress: market + size,
  });
  expect(layer.bounds.maxX).toBe(seam + tilePixels / 2 - 2);
  expect(layer.bounds.maxY).toBe(seam + tilePixels / 2);
  const terrain = [...view.terrain];
  terrain[east] = null;
  drawCityPaths(layer, { ...view, terrain, roads: new Set([east]) });
  expect(layer.bounds.maxX).toBeLessThanOrEqual(seam);
  const edge = tile(size - 1, 4);
  drawCityPaths(layer, {
    ...neighborhood([{ kind: "market", at: edge }]),
    roads: new Set([edge + 1]),
  });
  expect(layer.bounds.minX).toBeGreaterThan((size - 1) * tilePixels);
  layer.destroy();
});

test("only study mode tints the remembered side of a crossing", () => {
  const view = neighborhood([
    { kind: "market", at: market },
    { kind: "farm", at: east },
  ]);
  const layer = new Graphics();
  const fills = vi.spyOn(layer, "fill");
  drawCityPaths(layer, view);
  const connected = fills.mock.calls.slice();
  fills.mockClear();
  drawCityPaths(layer, view, "study");
  expect(fills.mock.calls[0]).toEqual(connected[0]);
  expect(fills.mock.calls.at(-1)).not.toEqual(connected.at(-1));
  layer.destroy();
});

test("a solid urban block creates no pedestrian grid", () => {
  const view = neighborhood([
    { kind: "tenements", at: market },
    { kind: "shops", at: east },
    { kind: "terraces", at: market + size },
    { kind: "industry", at: east + size },
  ]);
  const layer = new Graphics();
  drawCityPaths(layer, view);
  expect(layer.context.instructions).toHaveLength(0);
  layer.destroy();
});
