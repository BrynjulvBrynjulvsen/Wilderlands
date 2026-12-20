import { hexCenter, hexWidth, hexNeighbors } from "../core/hex";
import { test, expect } from "vitest";
import { tile, valley, size } from "../core/valley";
import { pickTile, zoomAround, tilePixels } from "./camera";

test("picking in CSS pixels after pan and pointer-anchored zoom", () => {
  const anchor = { x: 428, y: 414 };
  const panned = {
    left: anchor.x - hexCenter(valley().stack.at).x / 2,
    top: anchor.y - hexCenter(valley().stack.at).y / 2,
    tileSize: tilePixels,
  };
  const zoomed = zoomAround(panned, anchor, 60);
  expect(pickTile(anchor, zoomed)).toBe(valley().stack.at);
  const ridge = {
    x: anchor.x + (5 * hexWidth * zoomed.tileSize) / 96,
    y: anchor.y,
  };
  expect(pickTile(ridge, zoomed)).toBe(tile(18, 16));
  expect(pickTile({ x: zoomed.left - 1, y: zoomed.top }, zoomed)).toBeNull();
});

test("every root and both sides of each shared edge pick correctly from a panned map", () => {
  for (const tileSize of [24, 48, 60, 96]) {
    const camera = { left: -517, top: 183, tileSize };
    const scale = tileSize / 96;
    for (let at = 0; at < size * size; at++) {
      const p = hexCenter(at);
      function pickTowards(next: number, share: number) {
        const q = hexCenter(next);
        return pickTile(
          {
            x: camera.left + (p.x + (q.x - p.x) * share) * scale,
            y: camera.top + (p.y + (q.y - p.y) * share) * scale,
          },
          camera,
        );
      }
      expect(pickTowards(at, 0)).toBe(at);
      for (const next of hexNeighbors(at))
        expect(pickTowards(next, 0.51)).toBe(next);
    }
  }
});
