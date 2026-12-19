import { Graphics } from "pixi.js";
import { expect, test, vi } from "vitest";
import { tile } from "../../core/grid";
import { tilePixels } from "../camera";
import { drawRoads } from "./roads";

// Both fixtures have a three-pixel drift. Compare the six-pixel carriageway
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
          breadth !== 6 ||
          (distance !== boundary - 2 && distance !== boundary)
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
