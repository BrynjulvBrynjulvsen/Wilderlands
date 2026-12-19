import { Graphics } from "pixi.js";
import { expect, test, vi } from "vitest";
import { tile } from "../../core/grid";
import { tilePixels } from "../camera";
import { drawRoads } from "./roads";

// Both fixtures have a three-pixel drift. Compare the four-pixel carriageway
// immediately before and after the seam, ignoring its irregular verge.
test.each(["horizontal", "vertical"])(
  "%s road halves meet at a displaced crossing",
  (axis) => {
    const horizontal = axis === "horizontal";
    const roads = horizontal
      ? [tile(25, 3), tile(26, 3)]
      : [tile(24, 3), tile(24, 4)];
    const layer = new Graphics();
    const rectangles = vi.spyOn(layer, "rect");
    drawRoads(layer, { roads: new Set(roads), fortress: 0 });
    const boundary = (horizontal ? 26 : 4) * tilePixels;
    const offsets = rectangles.mock.calls.flatMap(
      ([left, top, width, height]) => {
        const distance = horizontal ? left : top;
        const breadth = horizontal ? height : width;
        if (
          breadth !== 4 ||
          (distance !== boundary - 1 && distance !== boundary)
        )
          return [];
        return [(horizontal ? top : left) + breadth / 2];
      },
    );
    layer.destroy();
    const center = ((horizontal ? 3 : 24) + 0.5) * tilePixels;
    expect(offsets).toEqual([center + 3, center + 3]);
  },
);

test("wagon tracks, including fading ends, respect the painted pixel budget", () => {
  const layer = new Graphics();
  const rectangles = vi.spyOn(layer, "rect");
  drawRoads(layer, {
    roads: new Set([tile(11, 16), tile(12, 16)]),
    fortress: tile(10, 16),
  });
  const slices = rectangles.mock.calls;
  const flecks = slices.filter(([, , width, height]) => width === height);
  expect(flecks.length).toBeGreaterThan(0);
  for (const [left, top, width, height] of slices) {
    for (const measure of [left, top, width, height])
      expect(Number.isInteger(measure * 2)).toBe(true);
    expect(width).toBeLessThanOrEqual(1);
    expect(height).toBeLessThanOrEqual(6);
    if (width === height) expect(width).toBe(0.5);
  }
  layer.destroy();
});

test.each([-1, 1])(
  "the narrowed ruts keep the carriageway joined through an elbow toward row offset %i",
  (rowOffset) => {
    const layer = new Graphics();
    const rectangles = vi.spyOn(layer, "rect");
    const roads = new Set([
      tile(9, 10),
      tile(10, 10),
      tile(10, 10 + rowOffset),
    ]);
    drawRoads(layer, { roads, fortress: 0 });
    const horizontal = rectangles.mock.calls.filter(
      ([, , width, height]) => width === 1 && height === 4,
    );
    const vertical = rectangles.mock.calls.filter(
      ([, , width, height]) => width === 4 && height === 1,
    );
    const joined = horizontal.some(([left, top]) =>
      vertical.some(
        ([otherLeft, otherTop]) =>
          otherLeft < left + 1 &&
          left < otherLeft + 4 &&
          otherTop < top + 4 &&
          top < otherTop + 1,
      ),
    );
    expect(joined).toBe(true);
    layer.destroy();
  },
);
