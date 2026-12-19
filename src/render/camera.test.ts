import { test, expect } from "vitest";
import { tile, valley } from "../core/valley";
import { pickTile, zoomAround, tilePixels } from "./camera";

test("picking in CSS pixels after pan and pointer-anchored zoom", () => {
  const anchor = { x: 428, y: 414 };
  const panned = {
    left: anchor.x - 13.5 * tilePixels,
    top: anchor.y - 16.5 * tilePixels,
    tileSize: tilePixels,
  };
  const zoomed = zoomAround(panned, anchor, 60);
  expect(pickTile(anchor, zoomed)).toBe(valley().stack.at);
  const ridge = { x: anchor.x + 5 * zoomed.tileSize, y: anchor.y };
  expect(pickTile(ridge, zoomed)).toBe(tile(18, 16));
  expect(pickTile({ x: zoomed.left - 1, y: zoomed.top }, zoomed)).toBeNull();
});
