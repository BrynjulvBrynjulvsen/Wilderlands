import { tile, x, y, size } from "../../src/core/grid";

export type Point = { x: number; y: number };
export const width = 2304,
  height = 1536;
export const offset = { x: 384, y: 336 };
export const keep = { x: 336, y: 432 };
// A regular point-up hex occupies the same area as a 96px square.
export const hexWidth = 96 * Math.sqrt(2 / Math.sqrt(3));
export const hexRadius = hexWidth / Math.sqrt(3);
export function hexCenter(at: number): Point {
  const row = y(at) - 16;
  return {
    x: keep.x + hexWidth * (x(at) - 10 + Math.abs(row % 2) / 2),
    y: keep.y + row * hexRadius * 1.5,
  };
}
export function mapPoint(at: number) {
  const local = hexCenter(at);
  return { x: local.x + offset.x, y: local.y + offset.y };
}
export function hexDistance(from: number, to: number) {
  const deltaRow = y(to) - y(from);
  const deltaAxis =
    x(to) - Math.floor(y(to) / 2) - x(from) + Math.floor(y(from) / 2);
  return Math.max(
    Math.abs(deltaRow),
    Math.abs(deltaAxis),
    Math.abs(deltaAxis + deltaRow),
  );
}
// Edge order matches the clockwise corners, starting at the north tip.
export function adjacent(at: number) {
  const row = y(at),
    col = x(at),
    right = col + (row % 2);
  return [
    tile(right, row - 1),
    tile(col + 1, row),
    tile(right, row + 1),
    tile(right - 1, row + 1),
    tile(col - 1, row),
    tile(right - 1, row - 1),
  ];
}
export const cells = Array.from({ length: size * size }, (_, at) => at).filter(
  (at) => {
    const p = mapPoint(at);
    return (
      p.x >= hexWidth / 2 &&
      p.x <= width - hexWidth / 2 &&
      p.y >= hexRadius &&
      p.y <= height - hexRadius
    );
  },
);
const playable = new Set(cells);
export function neighbors(at: number) {
  return adjacent(at).filter(
    (next) => playable.has(next) && hexDistance(at, next) === 1,
  );
}
// Test the exact polygon so the clipped rim cannot select a nearby cell.
export function pick(point: Point) {
  let best: number | null = null;
  let distance = Infinity;
  for (const at of cells) {
    const p = mapPoint(at);
    const dx = Math.abs(point.x - p.x),
      dy = Math.abs(point.y - p.y);
    if (dx > hexWidth / 2 || dx + Math.sqrt(3) * dy > hexWidth) continue;
    const squared = dx * dx + dy * dy;
    if (squared < distance) {
      best = at;
      distance = squared;
    }
  }
  return best;
}
